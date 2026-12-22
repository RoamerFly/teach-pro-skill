"""Browser paths on fabricated data only. Usage: routes.py REPO NEW_OUT CHROME"""
from pathlib import Path
import json
import hashlib
import sys
import math
import tempfile
from playwright.sync_api import sync_playwright
root,out,exe=map(Path,sys.argv[1:4])
out.mkdir(parents=True)
sys.path.insert(0,str(root/'teach-pro/scripts'))
import readability as rd
import preview_course as preview

def put(file,obj):
    file.write_text(json.dumps(obj,ensure_ascii=False,indent=1),encoding='utf8')

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def lesson(value,hide=False):
    return '''<!doctype html><meta charset="utf-8"><style>
    select:disabled{color:CanvasText;background:Canvas;-webkit-text-fill-color:currentColor;opacity:1}
    :root{color-scheme:light dark}body{font:20px sans-serif;margin:40px}article{max-width:620px}
    p{margin:12px 0}button,input,select,textarea{font:inherit}button{margin:4px;appearance:none;background:Canvas;color:CanvasText;border:1px solid currentColor;padding:4px}button:focus-visible{outline:2px solid Highlight}textarea{width:85%}
    @media(max-width:900px){body{margin:24px}}@media print{body{color:black;background:white}}
    </style><main><article>
    <p id="object">最初测量　公开PL　实测 <span id="num">3</span> <select disabled><option selected>米</option><option>千米</option></select></p>
    <p id="rule">它<span ARIA>不</span>代表总长度。</p>
    <details id="manual"><summary>说明</summary><div>量的是封面。</div></details>
    <p><button id="demo" onclick="num.innerText='8'">换样本</button>
    <button id="restore" onclick="location.reload()">复位</button></p>
    <label>写下观察<textarea id="note">最初测量　历史PV</textarea></label>
    <div data-chat>最初测量　会话PV</div><div data-private>最初测量　私人PV</div>
    <div data-author>最初测量　评分PV</div>
    <button id="show" onclick="hint.hidden=false">提示</button>
    <p id="hint" hidden data-feedback>最初测量　提示PV</p>
    <button id="send" onclick="result.hidden=false">提交</button>
    <p id="result" hidden data-solution>最初测量　回执PV</p>
    </article></main>'''.replace('PV',value).replace('ARIA','aria-hidden="true"' if hide else '')

def page_run(tab,tag,sentinel,hide):
    page=out/(tag+'.html')
    page.write_text(lesson(sentinel,hide),encoding='utf8')
    tab.goto(page.resolve().as_uri())

    tab.wait_for_timeout(120)
    observations=[]
    def take(state):
        view=rd.probe(tab,reading=True,after=state!='first')
        text=view['text']
        assert sentinel not in json.dumps(view,ensure_ascii=False)
        assert text.count('最初测量')==1 and text.count('公开PL')==1 and '米' in text and '千米' not in text
        assert ('量的是封面' in text)==(state not in ('first','restore'))
        assert ('8' in text)==(state not in ('first','open','restore'))
        assert not view['incomplete'],view['issues']
        tab.wait_for_timeout(220)
        shot=out/(tag+'-'+state+'.png')
        tab.screenshot(path=shot,animations='disabled',caret='hide',mask=[tab.locator(view['mask'])])
        observations.append(dict(state=state,text=text,image=sha(shot),focus=tab.evaluate('document.activeElement.localName'),
                                 hint=tab.locator('#hint').is_visible(),result=tab.locator('#result').is_visible()))
    take('first')
    ax=tab.locator('#rule').aria_snapshot()
    assert ('不' in ax)!=hide,ax
    tab.keyboard.press('Tab')
    assert tab.evaluate("document.activeElement.localName==='summary'")
    tab.keyboard.press('Enter')
    take('open')
    tab.keyboard.press('Tab')
    tab.keyboard.press('Enter')
    take('change')
    tab.fill('#note',sentinel)
    take('input')
    tab.locator('#show').press('Enter')
    take('hint')
    tab.locator('#send').press('Enter')
    take('submit')
    assert observations[-1]['result'] and observations[-1]['hint']
    tab.locator('#restore').press('Enter')
    tab.wait_for_timeout(150)
    take('restore')
    tab.locator('#hint').evaluate('e=>e.hidden=false')
    assert rd.probe(tab,reading=True)['leaked']
    put(out/(tag+'.json'),dict(browser_tree=ax,states=observations))
    page.unlink()
    return observations

with sync_playwright() as pw:
    driver=pw.chromium.launch(executable_path=str(exe))
    screens=[]
    for width,tone in [(1366,'light'),(1366,'dark'),(800,'light'),(800,'dark')]:
        ctx=driver.new_context(viewport=dict(width=width,height=820 if width>800 else 650),color_scheme=tone,offline=True)
        rows=[]
        for marker,hide in [('PR34',False),('DZ61',True)]:
            p=ctx.new_page()
            tag=str(width)+'-'+tone+'-'+str(int(hide))
            rows.append(page_run(p,tag,marker,hide))
            p.close()
        comparisons=[a['image']==b['image'] for a,b in zip(*rows)]
        screens.append(dict(width=width,tone=tone,pixel_pairs=comparisons))
        put(out/'comparisons.json',screens)
        assert all(comparisons),comparisons
        ctx.close()
    driver.close()

    for scale in (1,1.25,2):
        with tempfile.TemporaryDirectory() as folder:
            profile=Path(folder)/'Default'
            profile.mkdir()
            put(profile/'Preferences',{'partition':{'default_zoom_level':{'x':math.log(scale)/math.log(1.2)}}})
            with pw.chromium.launch_persistent_context(folder,executable_path=str(exe),offline=True,
                     viewport={'width':1440,'height':900},headless=True) as ctx:
                p=ctx.new_page()
                p.set_content(lesson('TX90'))
                result=p.evaluate('({dpr:devicePixelRatio,width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth})')
                assert abs(result['dpr']-scale)<.04 and result['overflow']<=1
                result['rows']=rd.observe(p,[dict(id='object'),dict(id='rule')])
                assert all(x['status']=='visible' for x in result['rows'])
                put(out/('zoom-'+str(scale)+'.json'),result)
print('4 environments x 7 states x 2 protected variations, 3 browser zoom levels')