"""Run on an isolated course. Usage: check.py REPO NEW_OUT CHROME [--baseline]."""
from pathlib import Path
import hashlib
import json
import shutil
import sys
import time
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
root, out, chrome = [Path(p).resolve() for p in sys.argv[1:4]]
sys.path.insert(0, str(root/'tests'))
import test_intake
import readability as rd
assert Path(rd.__file__).resolve().is_relative_to(root)
out.mkdir(parents=True)
course = out/'control'
fixture = test_intake.InterviewTests()
fixture.setUp()
try:
    fixture.path_course()
    fixture.build()
    shutil.copytree(fixture.target, course)
finally:
    fixture.doCleanups()
page = next((course/'lessons').glob('*.html'))
original = page.read_text(encoding='utf8')
a = original.index('<p id="place">')
z = original.index('</p>', a)+4

def save(name, value):
    (out/name).write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding='utf8')

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

cases = json.loads((HERE/'original.json').read_text(encoding='utf8'))
if (HERE/'mix.json').exists():
    cases.update(json.loads((HERE/'mix.json').read_text(encoding='utf8')))
save('source.json', {p.name:digest(p) for p in [Path(rd.__file__),Path(rd.__file__).with_name('entry_probe.js'),
                                               Path(__file__),*HERE.glob('*.json')]})
results=[]
with sync_playwright() as pw:
    driver = pw.chromium.launch(executable_path=str(chrome))
    for mode,w,h,js,tone in [('desktop',1280,900,True,'light'),('split',800,650,True,'dark'),
                             ('static',1280,900,False,'light'),('print',1280,900,False,'light')]:
        with driver.new_context(viewport=dict(width=w,height=h),java_script_enabled=js,offline=True,color_scheme=tone) as ctx:
            tab=ctx.new_page()
            tab.emulate_media(media='print' if mode=='print' else 'screen')
            for name,(html,expect,phrase) in cases.items():
                if name.startswith('pair-') and mode!='desktop':
                    continue
                page.write_text(original[:a]+html+original[z:],encoding='utf8')
                tab.goto(page.as_uri())
                tab.evaluate("()=>document.fonts.ready")
                tab.wait_for_timeout(90)
                tab.locator('#place').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
                dest=out/name
                dest.mkdir(exist_ok=True)
                png=dest/(mode+'.png')
                tab.screenshot(path=png,mask=[tab.locator('textarea,[data-private],[data-feedback]')])
                before=tab.evaluate("()=>[document.documentElement.outerHTML,scrollY,scrollX,document.activeElement.id]")
                start=time.monotonic()
                obs=rd.observe(tab,[dict(id='place',roles=['concept'])])[0]
                view=rd.probe(tab,reading=True)
                same=before==tab.evaluate("()=>[document.documentElement.outerHTML,scrollY,scrollX,document.activeElement.id]")
                text=view.pop('text')
                (dest/(mode+'.txt')).write_text(text,encoding='utf8')
                save(name+'/'+mode+'.json',dict(anchor=obs,reading=view))
                seen=obs['status']
                kind='review' if seen=='inspect' else 'ok' if seen=='visible' else 'fail'
                count=''.join(text.split()).count(''.join(phrase.split())) if phrase else None
                results.append(dict(name=name,env=mode,expected=expect,actual=seen,match=kind==('ok' if expect=='text' else expect),
                                    count=count,missing=view['incomplete'],restored=same,sentinel='QX' in text,
                                    time=round(time.monotonic()-start,3),image=digest(png)))
            save('checks.json',results)
    driver.close()
page.write_text(original,encoding='utf8')
for group in [['pair-none','pair-space','pair-line','pair-comment'],['pair-cover-plain','pair-cover-strong']]:
    assert len({r['image'] for r in results if r['name'] in group})==1
bad=[r for r in results if not r['match'] or r['sentinel'] or not r['restored'] or
     (r['expected'] in ['ok','text'] and (r['count']!=1 or r['missing']))]
print(len(results),len(bad),sorted({r['name'] for r in bad}))
if bad:
    sys.exit(1)
