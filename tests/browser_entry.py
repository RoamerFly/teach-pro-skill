"""Reproduce desktop visibility failures on an isolated copy, never on learner files."""
import argparse
import json
import math
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'teach-pro/scripts'))
from check_course import check_course
from readability import observe, targets

P = '<p id="place">首课先找出每份，下一步再改变份数。</p>'
CASES = {
    'normal': P,
    'direct': P.replace('<p ', '<p style="visibility:hidden" '),
    'ancestor': '<div style="visibility:hidden">' + P + '</div>',
    'external': '<link rel="stylesheet" href="../assets/probe.css">' + P,
    'transparent': '<div style="opacity:0">' + P + '</div>',
    'zero': '<div style="height:0;width:0;overflow:hidden">' + P + '</div>',
    'overlay': '<div style="position:fixed;inset:0;z-index:9999999;background:white"></div>' + P,
    'responsive': '<style>@media(max-width:850px){#place{display:none}}</style>' + P,
    'optional': '<details><summary>可选</summary>' + P + '</details>',
    'answer': '<div data-homework-feedback hidden>' + P + '</div>',
    'post-submit': P + '<button onclick="document.getElementById(&quot;place&quot;).hidden=false">提交后查看</button>'
                   '<script>document.getElementById("place").hidden=true;</script>',
    'removed': P + '<script>document.getElementById("place").replaceChildren()</script>',
    'screen-reader-only': '<div style="clip-path:inset(50%);position:absolute;width:1px;height:1px">' + P + '</div>',
    'scroll': '<div style="height:150vh"></div>' + P,
    'horizontal': '<div tabindex="0" style="overflow:auto"><div style="width:1600px;padding-left:1100px">' + P + '</div></div>',
    'diagram': '<figure><svg aria-hidden="true"><circle r="1"/></svg><figcaption>' + P + '</figcaption></figure>',
    'replay': P + '<button id="go" onclick="document.getElementById(\'demo\').hidden=false">跟做</button><p id="demo" hidden>每人六克</p>',
}
POSITIVE = {'normal', 'scroll', 'horizontal', 'diagram', 'replay'}


def run(source, output, browser):
    output.mkdir(parents=True)
    results = []
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        root = Path(temp).resolve() / 'copy'
        shutil.copytree(source, root)
        page = next((root / 'lessons').glob('*.html'))
        text = page.read_text(encoding='utf-8')
        start = text.index('<p id="place">')
        end = text.index('</p>', start) + 4
        (root / 'assets/probe.css').write_text('#place{visibility:hidden}', encoding='utf8')
        driver = pw.chromium.launch(executable_path=browser)
        for name, replacement in CASES.items():
            page.write_text(text[:start] + replacement + text[end:], encoding='utf8')
            errors = check_course(root)['issues']
            for width in ([1440, 800] if name == 'responsive' else [800]):
                tab = driver.new_page(viewport=dict(width=width, height=650), offline=True)
                tab.set_default_timeout(2400)
                tab.goto(page.as_uri())
                tab.wait_for_timeout(100)
                if name == 'scroll':
                    tab.keyboard.press('PageDown')
                    tab.keyboard.press('PageDown')
                    tab.wait_for_timeout(400)
                    assert tab.evaluate('scrollY > 200')
                if name == 'replay':
                    tab.locator('#go').press('Enter')
                    assert tab.locator('#demo').is_visible()
                if name == 'horizontal':
                    pane = tab.locator('div[tabindex="0"]:has(#place)')
                    pane.press('ArrowRight')
                    tab.wait_for_timeout(300)
                    assert pane.evaluate('e=>e.scrollLeft > 0')
                items = targets(root, page)
                row = observe(tab, [x for x in items if x['id'] == 'place'])[0]
                passed = name in POSITIVE or (name == 'responsive' and width > 850)
                if name in ('responsive', 'scroll', 'diagram', 'horizontal', 'overlay'):
                    tab.screenshot(path=output / f'{name}-{width}.png')
                results.append(dict(case=name, width=width, expected_visible=passed, actual=row['status'],
                                    structural=sorted({i['code'] for i in errors})))
                tab.close()
        driver.close()
        page.write_text(text, encoding='utf8')
        zoom = []
        for factor in [1.25, 2]:
            profile = Path(temp) / str(factor)
            d = profile / 'Default'
            d.mkdir(parents=True)
            (d/'Preferences').write_text(json.dumps({'partition':{'default_zoom_level':{'x':math.log(factor)/math.log(1.2)}}}),encoding='utf8')
            with pw.chromium.launch_persistent_context(profile, executable_path=browser, headless=True,
                    offline=True, viewport={'width':1440,'height':900}) as ctx:
                tab = ctx.new_page()
                tab.goto(page.as_uri())
                tab.wait_for_timeout(350)
                metrics = tab.evaluate('({width:innerWidth,ratio:devicePixelRatio,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth})')
                states = observe(tab, targets(root,page))
                zoom.append(dict(factor=factor, metrics=metrics, anchors=[r['status'] for r in states]))
                # The last probe can leave a scrollable page between frames. Capture the actual explanation.
                tab.locator('#place').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
                tab.wait_for_timeout(350)
                assert tab.locator('#place').evaluate("e=>{const r=e.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight}")
                tab.screenshot(path=output / f'zoom-{factor}.png')
                if factor == 1.25:
                    tab.pdf(path=output/'print.pdf',format='A4')
    report = dict(browser=driver.version, cases=results, zoom=zoom)
    (output/'matrix.json').write_text(json.dumps(report, indent=2), encoding='utf8')
    print(json.dumps(report))
    assert all(r['expected_visible'] == (r['actual']=='visible') and r['actual'] != 'inspect' for r in results)
    assert all(abs(z['metrics']['ratio']-z['factor']) < .03 and z['metrics']['overflow'] <= 1
               and set(z['anchors']) == {'visible'} for z in zoom)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('course', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('browser')
    args = cli.parse_args()
    run(args.course, args.output, args.browser)
