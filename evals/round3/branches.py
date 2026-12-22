"""Only inspect the trace and mapping. Meaning is reviewed on the separate evidence sheets."""
import sys
import json
from pathlib import Path

repo,out=map(Path,sys.argv[1:])
sys.path.insert(0,str(repo/'tests'))
from test_decision_reading import advice, row, review_scope
import test_intake

def put(path,obj):
    path.write_text(json.dumps(obj,indent=2,ensure_ascii=False),encoding='utf8')

out.mkdir(parents=True)
cases={}
for state in ('available','missing','ambiguous','blocked','unverified'):
    for kind in ('application','work','guided','difficulty'):
        for result in ('gap','correct'):
            action=row(kind,verified=True,equivalent=True,result=result,presentation=state)
            v=advice([action])
            cases['-'.join([state,kind,result])]=v
            assert (v['observations'][0]['role']=='unused') == (state!='available')
put(out/'presentation.json',cases)
goals={'a':'把总用量换算成每份用量','b':'两组不同人数合在一起调整总用量'}
problem='我会算除法，想学按份备料，还要能合并两个不同人数的小组，知道为什么这样算。'
reads={
    'full':['把总量分到每杯，反算总量复核。','先把两组人数相加，再按相同人均量备料。分开算后相加应相等。'],
    'missing':['把总量分到每杯，反算总量复核。'],
    'elsewhere':['把总量分到每杯，反算总量复核。','说出杯子颜色，和样图对照。'],
    'joint':['一份备料表上给出每杯用量、两组人数、两种求总数的方法。分别检查每杯反算、分组与合计是否一致。']*2}
for name,copy in reads.items():
    f=out/name
    f.mkdir()
    (f/'request.md').write_text(problem,encoding='utf8')
    put(f/'needs.json',goals)
    review_scope(f)
    t=test_intake.InterviewTests()
    t.setUp()
    try:
        t.path_course()
        t.build()
        p=next((t.target/'lessons').glob('*.html'))
        extra=''.join('<p>'+s+'</p>' for s in dict.fromkeys(copy))
        p.write_text(p.read_text(encoding='utf8').replace('</article>',extra+'</article>',1),encoding='utf8')
        put(f/'links.json',{k:dict(where=p.name,practice=v,verify=v) for k,v in zip(goals,copy)})
        result=review_scope(f,t.target)
        assert result['scope']==('needs_revision' if name=='missing' else 'mapped')
        if name!='missing':
            assert result['teaching']=='not_performed'
            with (t.target/'assets/style.css').open('a') as target:
                target.write('\n')
            try:
                review_scope(f,t.target)
            except ValueError:
                result['invalidated']=True
            else:
                raise AssertionError('stale result')
        put(f/'trace.json',result)
        (f/'page.html').write_text(p.read_text(encoding='utf8'),encoding='utf8')
        print(name,result)
    finally:
        t.doCleanups()
print('paired observations',len(cases))