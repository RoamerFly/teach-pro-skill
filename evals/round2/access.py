"""Keep visual and browser accessibility observations distinct. No screen reader inference."""
from pathlib import Path
import sys
import json
import shutil
from playwright.sync_api import sync_playwright
from visual import CASES, PHRASE, reader

out=Path(sys.argv[2]).resolve()
out.mkdir(parents=True)
shutil.copytree(sys.argv[1],out/'course')
lesson=next((out/'course/lessons').glob('*.html'))
original=lesson.read_text(encoding='utf8')
start=original.index('<p id="place">')
stop=original.index('</p>',start)+4
data={}
with sync_playwright() as pw:
    app=pw.chromium.launch(executable_path=sys.argv[3])
    page=app.new_page(offline=True)
    for key in ['plain','buttons','accessible','sheet','negative','pass-through','step']:
        html=CASES[key][0]
        lesson.write_text(original[:start]+html+original[stop:],encoding='utf8')
        page.goto(lesson.as_uri())
        page.wait_for_timeout(300)
        def snapshot():
            node=page.locator('#place')
            tree=node.aria_snapshot()
            markup=page.locator('article').inner_html()
            state=reader.observe(page,[dict(id='place',roles=['place'])])[0]['status']
            text=reader.initial_reading(page)
            assert markup==page.locator('article').inner_html()
            return dict(state=state,tree=tree,visual_wording=PHRASE in ''.join(text.split()))
        first=data[key]=snapshot()
        if key=='step':
            page.locator('#show').press('Enter')
            data['replay']=snapshot()
    app.close()
lesson.write_text(original,encoding='utf8')
(out/'paths.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
assert PHRASE in data['accessible']['tree'] and not data['accessible']['visual_wording']
assert PHRASE in data['pass-through']['tree'] and data['pass-through']['state']=='covered'
assert not data['step']['visual_wording'] and data['replay']['visual_wording']
assert data['buttons']['visual_wording'] and data['buttons']['tree'].count('button')==4
print('visual / accessibility tree / keyboard replay verified')
