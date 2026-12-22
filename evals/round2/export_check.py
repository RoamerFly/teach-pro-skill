"""Exercise --entry itself, not just JS observations. Use a synthetic visual/control."""
import json
from pathlib import Path
import shutil
import subprocess
import sys

from visual import ROOT, CASES

out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True)
test = out/'course'
shutil.copytree(sys.argv[1],test)
lesson = next((test/'lessons').glob('*.html'))
original = lesson.read_text(encoding='utf8')
a = original.index('<p id="place">')
z = original.index('</p>',a)+4
results={}
for case,expected in [('plain',0), ('partial',1), ('complex',4), ('print-leak',1), ('state',1), ('missing',3)]:
    snippet=CASES.get(case, CASES['plain'])[0]
    lesson.write_text(original[:a]+snippet+CASES['privacy'][0].split('</p>',1)[1]+original[z:],encoding='utf8')
    target=out/case
    browser=sys.argv[3] if case!='missing' else str(out/'absent')
    args=[sys.executable,'-B',str(ROOT/'teach-pro/scripts/preview_course.py'),str(test),
          '--json','--entry','--page','lessons/'+lesson.name,'--browser-out',str(target),'--browser',browser]
    if case=='state':
        steps=out/'steps.json'
        steps.write_text(json.dumps([dict(action='press',selector='#switch',value='Enter')]),encoding='utf8')
        args += ['--steps',str(steps)]
    proc=subprocess.run(args,capture_output=True)
    (out/(case+'.log')).write_bytes(proc.stdout+proc.stderr)
    report=json.loads((target/'entry.json').read_text(encoding='utf8'))
    assert proc.returncode==expected,(case,proc.returncode)
    assert '字串' not in json.dumps(report,ensure_ascii=False)
    assert all('字串' not in p.read_text(encoding='utf8') for p in target.glob('*.txt'))
    if case=='complex':
        assert len(list(target.glob('*-*.png')))>=4
    if case=='state':
        assert report['environments'][1]['after_steps']!=report['environments'][1]['anchors']
    if case=='print-leak':
        assert not list(target.glob('*.png'))
    results[case]=dict(exit=proc.returncode,status=report['status'])
lesson.write_text(original,encoding='utf8')
(out/'results.json').write_text(json.dumps(results,indent=2),encoding='utf8')
print(results)
