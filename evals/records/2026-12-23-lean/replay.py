"""Compare rendered hidden-state evidence on a clean local course. No learner inputs."""
from pathlib import Path
import hashlib
import json
import sys
from playwright.sync_api import sync_playwright

old, new, page, out, chrome = [Path(x).resolve() for x in sys.argv[1:]]
out.mkdir(parents=True)
sys.path.insert(0, str(new / 'scripts'))
from readability import paint_order

# Compare the listed labels, geometry and explanation with each offline preset.
state = """e => [e.querySelector('h4').textContent, e.querySelector('.scene-reading').textContent,
  ...[...e.querySelectorAll('svg')].map(svg => [...svg.querySelectorAll('text,line,rect,path,circle,polygon,polyline')].map(node =>
    [node.localName,node.textContent,...['x','y','x1','y1','x2','y2','width','height','cx','cy','r','points','d','visibility']
       .map(a=>node.getAttribute(a) || (a==='visibility'?'visible':null))]))]"""


def read(tab, skill):
    code = (skill / 'scripts/entry_probe.js').read_text(encoding='utf8')
    row = tab.evaluate(code, dict(reading=True, paint=paint_order(tab)))
    return {k: row[k] for k in ('issues', 'incomplete', 'fidelity')}


report = {'lesson_sha256': hashlib.sha256(page.read_bytes()).hexdigest(), 'observations': []}
with sync_playwright() as pw:
    app = pw.chromium.launch(executable_path=chrome)
    report['browser'] = app.version
    for w, h in ((1440, 900), (800, 650)):
        tab = app.new_page(offline=True, viewport=dict(width=w, height=h), reduced_motion='reduce')
        tab.set_default_timeout(3800)
        tab.goto(page.as_uri())
        tab.wait_for_timeout(400)
        before, after = [read(tab, path) for path in (old, new)]
        fields = lambda e: (e['anchor'], e['paragraph'], e.get('status', 'hidden'))
        flat = [fields(f) for i in after['issues'] for f in i.get('fragments', [i])]
        assert flat == list(map(fields, before['issues'])), 'lost location or issue'
        assert after['incomplete'] == before['incomplete']
        record = dict(width=w, original=before, current=after, replay=[])
        for n, scene in enumerate(tab.locator('figure.learning-view[data-model]').all()):
            live = scene.locator('[data-scene-frame="live"]')
            def snapshot():
                return live.evaluate(state)
            initial = snapshot()
            buttons = scene.locator('.scene-actions button')
            for i, frame in enumerate(scene.locator('[data-scene-frame="example"]').all()):
                expected = frame.evaluate(state)
                btn = buttons.nth(i)
                assert btn.inner_text() == expected[0]
                btn.focus()
                btn.press('Enter')
                tab.wait_for_timeout(200)
                actual = snapshot()
                assert live.is_visible() and btn.get_attribute('aria-pressed') == 'true'
                row = dict(scene=n, preset=i+1, expected=expected, observed=actual, match=actual == expected)
                record['replay'].append(row)
                # A figure can be taller than the available area below the sticky toolbar.
                # Keep the real viewport and capture both ends instead of stitching through it.
                scene.evaluate("""e => {
                  const bar = document.querySelector('.lesson-toolbar')
                  const offset = (bar ? bar.getBoundingClientRect().height : 0) + 14
                  window.scrollBy({top:e.getBoundingClientRect().top-offset, behavior:'instant'})
                }""")
                tab.wait_for_timeout(150)
                tab.screenshot(path=out/f'{w}-{n}-{i+1}.png')
                if scene.bounding_box()['y'] + scene.bounding_box()['height'] > h:
                    scene.evaluate("e => e.scrollIntoView({block:'end',behavior:'instant'})")
                    tab.wait_for_timeout(150)
                    tab.screenshot(path=out/f'{w}-{n}-{i+1}-controls.png')
            scene.get_by_role('button', name='复位', exact=True).click()
            assert initial == snapshot(), 'reset'
        tab.close()
        report['observations'].append(record)
        print(w, 'issues', len(before['issues']), len(after['issues']),
              'matches', [r['match'] for r in record['replay']])
    app.close()
(out/'result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf8')
assert all(r['match'] for view in report['observations'] for r in view['replay'])
