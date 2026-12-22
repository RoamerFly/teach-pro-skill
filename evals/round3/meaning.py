"""Independent cases. Keep answer key separate from reader. Inputs: repo, new out, Chrome."""
from pathlib import Path
import hashlib
import json
import random
import sys
from playwright.sync_api import sync_playwright

root,out,exe=map(Path,sys.argv[1:4])
sys.path.insert(0,str(root/'teach-pro/scripts'))
import readability as rd

out.mkdir(parents=True)
blind=out/'reader'
blind.mkdir()
key=[]
items=json.loads(Path(__file__).with_name('criteria.json').read_text(encoding='utf8'))
cases=[(g,i,x) for g in items for i,x in enumerate(g['cases'])]
random.Random(7673).shuffle(cases)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(exe))
    p=browser.new_page(offline=True,java_script_enabled=False)
    for n,(group,i,x) in enumerate(cases):
        code=f'R{n+1:02d}'
        p.set_content('<!doctype html><meta charset="UTF-8"><style>body{font:20px sans-serif}td,th{padding:6px}</style><main><article>'+x['html']+'</article></main>')
        view=rd.probe(p,reading=True)
        text=view.pop('text')
        p.locator('article').screenshot(path=out/(code+'.png'))
        (blind/(code+'.txt')).write_text(group['question']+'\n'+text,encoding='utf8')
        key.append(dict(code=code,name=group['name'],variant=i,view=view,sha=hashlib.sha256(text.encode()).hexdigest()))
    browser.close()
(out/'key.json').write_text(json.dumps(key,ensure_ascii=False,indent=1),encoding='utf8')
print(len(key),[x['code'] for x in key if x['view']['incomplete']])
assert not any(x['view']['incomplete'] for x in key)