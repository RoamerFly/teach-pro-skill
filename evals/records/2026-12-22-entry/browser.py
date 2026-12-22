"""Verify the actual authored lesson, keyboard switches, layout, paper and generated continuations."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from controls import put
from readability import observe, targets

base, out = map(lambda p: Path(p).resolve(), sys.argv[1:3])
out.mkdir(parents=True)
results = []
with sync_playwright() as pw:
    driver = pw.chromium.launch(channel='chrome')
    for index in range(5):
        root = base/str(index)/'course'
        page = root/'lessons'/('0002-portions.html' if index else '0001-milk.html')
        for width, theme in [(1440,'light'),(800,'dark')]:
            tab = driver.new_page(offline=True,viewport=dict(width=width,height=900 if width>800 else 650),
                                  color_scheme=theme, reduced_motion='reduce')
            errors = []
            tab.on('pageerror',lambda exc: errors.append(str(exc)))
            tab.set_default_timeout(3000)
            tab.goto(page.as_uri())
            tab.wait_for_timeout(250)
            tag = f'{index}-{width}'
            top = tab.locator('main article.lesson-body p').first
            top.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            tab.wait_for_timeout(200)
            free = top.evaluate("""p=>{const r=p.getBoundingClientRect();
                return [r.top,r.bottom-1].every(y=>p.contains(document.elementFromPoint(r.x+10,y+0.1)))}""")
            tab.screenshot(path=out/(tag+'-opening.png'))
            report = dict(index=index,width=width,theme=theme,opening_clear=free,
                          overflow=tab.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth'),
                          errors=errors)
            states = observe(tab, targets(root,page))
            report['anchors'] = {o['id']:o['status'] for o in states}
            if not index:
                view = tab.locator('#view-markings')
                sel = view.locator('select')
                checks = []
                for name, units, aligned in [('三格','3',1),('十二格','12',2),('复位','6',2)]:
                    view.get_by_role('button',name=name,exact=True).press('Enter')
                    expect(sel).to_have_value(units)
                    expect(view).to_contain_text(f'有 {aligned} 个对准格线')
                    checks.append([units,aligned])
                    view.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
                    tab.wait_for_timeout(120)
                    tab.screenshot(path=out/(tag+'-'+units+'.png'))
                report['keyboard'] = checks
                tab.locator('.homework-open[data-homework-key="lesson-0001-yogurt"]').click()
                expect(tab.locator('#yogurt-answer')).to_be_visible()
                tab.keyboard.press('Escape')
                tab.emulate_media(media='print')
                tab.pdf(path=out/(tag+'.pdf'),format='A4')
            tab.close()
            results.append(report)
    put(out/'observations.json',dict(browser=driver.version,rows=results))
    driver.close()
for item in results:
    print(item['index'],item['width'],item['opening_clear'],item['overflow'],item['errors'],
          {k:v for k,v in item['anchors'].items() if v != 'visible'})
assert all(item['opening_clear'] and item['overflow'] <= 1 and not item['errors'] and
           set(item['anchors'].values()) == {'visible'} for item in results)
