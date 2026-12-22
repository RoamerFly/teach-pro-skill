"""Offline, synthetic observations of real Chromium output, including deliberate failures."""
from pathlib import Path
import json, sys, hashlib, argparse, shutil
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'tests'))
import test_intake as fixture
import readability as reader

PHRASE = '每次不超过12毫升。'
BLOCK = '<span>每次</span><span>不超过</span><span>12</span><span>毫升。</span>'
SHEET = 'position:fixed;inset:0;z-index:2147483600;pointer-events:none;background:#667766'
def overlay(attrs):
    return f'<div aria-hidden="true" style="{SHEET};{attrs}"></div>'
def p(content, style=''):
    return f'<p id="place" style="{style}">{content}</p>'

CASES = {
    'plain': (p(PHRASE), 'ok'),
    'inline': (p(BLOCK), 'ok'),
    'buttons': (p(BLOCK.replace('span','button')), 'ok'),
    'compare': ('<div id="place"><table><tr><th>每次</th><td>不超过</td><td>12</td><td>毫升。</td></tr></table></div>', 'ok'),
    'caption': ('<figure id="place"><svg aria-hidden="true"></svg><figcaption>'+PHRASE+'</figcaption></figure>', 'ok'),
    'partial': (p('<b>限制</b><span style="display:none">'+PHRASE+'</span>'),'bad'),
    'negative': (p(BLOCK.replace('<span>不','<span style="visibility:hidden">不')), 'bad'),
    'unit': (p(BLOCK.replace('<span>毫','<span style="opacity:0">毫')), 'bad'),
    'sheet': ('<style>#place{display:none!important}</style>'+p(PHRASE),'bad'),
    'parent': ('<section style="visibility:hidden">'+p(PHRASE)+'</section>', 'bad'),
    'split': ('<style>@media(max-width:850px){#place span:nth-child(2){display:none}}</style>'+p(BLOCK), 'split'),
    'light': (p(PHRASE,'color:#efffff;background:#efffff'),'bad'),
    'dark': ('<div style="background:#151719">'+p(PHRASE,'color:#161819')+'</div>','bad'),
    'pass-through': (p(PHRASE)+overlay(''),'bad'),
    'edge': (p(PHRASE)+overlay('width:3px'),'ok'),
    'moving': (p(PHRASE)+'<style>@keyframes inout{from{opacity:0}to{opacity:1}}</style>'+overlay('animation:inout 90ms reverse forwards'), 'ok'),
    'duplicate': (p(PHRASE+'<span hidden>'+PHRASE+'</span>'),'ok'),
    'decor': (p('<i hidden aria-hidden="true">★</i>'+PHRASE),'ok'),
    'privacy': (p(PHRASE)+'<details><summary>试读</summary>隐藏参考字串</details><textarea>私人试写字串</textarea><div hidden data-feedback>秘密反馈字串</div><input value="未提交字串">','ok'),
    'leak': (p(PHRASE)+'<div data-homework-feedback>泄题字串</div>','screen'),
    'print-leak': (p(PHRASE)+'<div data-homework-feedback style="display:block!important">泄题字串</div>','bad'),
    'other': (p('<span>签署</span><button>须由</button><span>本人</span>')+'<div hidden data-solution>签署须由本人</div>','ok'),
    'reading': (p('<span>签署</span><button style="opacity:0">须由</button><span>本人</span>'),'bad'),
    'step': (p(PHRASE)+'<button id="show" onclick="document.getElementById(\'place\').hidden=false">再看</button><script>document.getElementById("place").hidden=true</script>','step'),
    'delayed': (p(PHRASE)+'<script>document.getElementById("place").hidden=true</script><button onclick="document.getElementById(\'place\').hidden=false">确认交卷</button>','script'),
    'complex': (p(PHRASE,'background:linear-gradient(90deg,#715525,#eee);color:#794721'),'review'),
    'accessible': (p('<span style="position:absolute;clip-path:inset(50%);width:1px;height:1px">'+PHRASE+'</span>'),'bad'),
    'state': (p(PHRASE)+'<button id="switch" onclick="document.getElementById(\'place\').style.opacity=0">换主题</button>', 'after'),
}

def run(out, browser):
    out.mkdir(parents=True)
    t=fixture.InterviewTests()
    t.setUp()
    try:
        t.path_course()
        t.build()
        course=out/'control'
        shutil.copytree(t.target, course)
    finally:
        t.doCleanups()
    tests=[]
    lesson=next((course/'lessons').glob('*.html'))
    original=lesson.read_text('utf8')
    begin=original.index('<p id="place">')
    end=original.index('</p>',begin)+4
    sources={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in [Path(reader.__file__),Path(reader.__file__).with_name('entry_probe.js'),Path(__file__)]}
    with sync_playwright() as pw:
        driver=pw.chromium.launch(executable_path=browser)
        for env,w,h,js,theme in [('static',1280,900,False,'light'),('desktop',1440,900,True,'light'),
                                 ('split',800,650,True,'dark'),('print',1280,900,False,'light')]:
            ctx=driver.new_context(java_script_enabled=js,offline=True,viewport=dict(width=w,height=h),color_scheme=theme)
            tab=ctx.new_page()
            tab.emulate_media(media='print' if env=='print' else 'screen')
            for name,(snippet,flag) in CASES.items():
                lesson.write_text(original[:begin]+snippet+original[end:],encoding='utf8')
                tab.goto(lesson.as_uri())
                tab.wait_for_timeout(170 if name=='moving' else 48)
                for stage in (['first','then'] if flag in ('after','step') and js else ['first']):
                    if stage=='then':
                        tab.reload()
                        tab.locator('#switch' if flag=='after' else '#show').press('Enter')
                        tab.emulate_media(color_scheme='light' if theme=='dark' else 'dark')
                    row=reader.observe(tab,[dict(id='place',roles=['place'])],env=='print')[0]
                    prefix=out/(env+'-'+name+'-'+stage)
                    tab.locator('#place').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
                    tab.screenshot(path=str(prefix)+'.png')
                    first=reader.initial_reading(tab)
                    bad=(flag=='screen' and env!='print') or (flag in ('script','step') and js and stage=='first') or (flag=='split' and w==800) or (stage=='then' and flag=='after')
                    exp='bad' if bad else flag if flag in ('bad','review') else 'ok'
                    text=''.join(first.split())
                    count=text.count('签署须由本人' if name in ('other','reading') else PHRASE)
                    leaks='字串' in text
                    status=row['status']
                    outcome='ok' if status=='visible' else 'review' if status=='inspect' else 'bad'
                    if outcome=='ok' and exp=='bad': result='miss'
                    elif outcome=='bad' and exp=='ok':result='false_block'
                    elif outcome=='review':result='review'
                    elif exp=='review':result='unexpected'
                    else:result='detected' if exp=='bad' else 'passed'
                    Path(str(prefix)+'.txt').write_text(first,encoding='utf8')
                    tests.append(dict(case=name,env=env,stage=stage,expected=exp,actual=status,
                                      verdict=result,phrase_count=count,leaked=leaks))
            ctx.close()
        driver.close()
        lesson.write_text(original,encoding='utf8')
        from collections import Counter
        results=dict(source=str(reader.__file__),sha=sources,browser=driver.version,counts=dict(Counter(t['verdict'] for t in tests)),tests=tests)
        (out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
        errors=[t for t in tests if t['verdict'] in ('miss','false_block','unexpected') or t['leaked'] or (t['expected']=='ok' and t['phrase_count']!=1)]
        print(results['counts'],len(errors),[(r['env'],r['case'],r['actual']) for r in errors][:18])
        if errors or any(t['verdict']=='review' and t['expected']!='review' for t in tests):
            raise SystemExit(1)

if __name__=='__main__':
    run(Path(sys.argv[1]).resolve(),sys.argv[2])
