"""Unmodified and mismatched course scopes, plus real CLI decisions on synthetic observations."""
from pathlib import Path
import itertools, json, sys, subprocess, hashlib
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tests'))
import test_field_map
import next_step, learner_profile

def save(p,x):
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf8')

def samples():
    def row(kind, task='C', day=3, **kw):
        return dict(id='unit', source='record '+task, conditions='新版',actor='learner',kind=kind,
                    date=f'2026-03-0{day}',task=task,help='none',observed='合成表现',result='correct')|kw
    twice=[row('application','A',1),row('delayed','B',2)]
    sample=twice[:1]
    work=[row('work','W',1,verified=True,equivalent=True)]
    difficulty=row('difficulty','X',1,result='gap',event='r')
    for key,history in [('empty',[]),('once',sample),('twice',twice),('work',work),('open',[difficulty]),
                        ('resolved',[difficulty,*sample,dict(twice[1],resolves=['r'],resolution='改正后同条件复核')])]:
        for kind in ['attempt','application','transfer','delayed','guided']:
            for result,help in [('gap','hint'),('gap','none'),('correct','hint'),('unknown','hint')]:
                yield '-'.join([key,kind,help,result]),history+[row(kind,result=result,help=help)]
        yield key,history
    for case,r in [('teacher',dict(actor='teacher')),('access',dict(help='access')),
                   ('replace',dict(help='access',effect='replaced')),('scaffold',dict(help='access',effect='cue')),
                   ('other',dict(id='other')),('obsolete',dict(kind='copy'))]:
        yield case,[row('application')|r]
    yield 'reimport',[*twice,twice[1]]
    yield 'same',[*sample,dict(twice[1],task='A')]
    yield 'same_day',[*sample,dict(twice[1],date='2026-03-01')]

def scopes(out):
    cases={}
    # Requirements are fixed before constructing alternatives. These are reviewer
    # annotations for this synthetic fixture, never a classifier for free text.
    brief = dict(procure='人数变化时重算用量',layout='安排座位并保证通行',joint='用布局解释补给次数影响')
    anchors = dict(procure=dict(where='apply',practice='换人数',verify='复算人均份额'),
                   layout=dict(where='room',practice='画座位平面图',verify='沿通道走一遍'),
                   joint=dict(where='combine',practice='改变补给次数',verify='对照图表说明通道是否足够'))
    for name in ['full','focused','topic']:
        f=out/name
        save(f/'needs.json',brief)
        (f/'request.md').write_text('我从零系统学社区聚餐的餐饮设计，希望既能按人数计算采购量，又能布置座位和通道，最后用同一份宴会方案说明两者怎么相互影响。今天先学算饮料用量。会除法，喜欢看示范，不想一直按项目走。',encoding='utf8')
        if hasattr(learner_profile,'review_scope'):
            learner_profile.review_scope(f)
        t=test_field_map.FieldMapTests()
        t.setUp()
        try:
            x=t.t
            target=x.learner['outcome']='聚餐能备料、分配桌位和通道，把采购和布局汇入同一份宴会方案'
            intent=x.learner['intent']
            intent.update(basis=target,sequence=['计算用量','比较份数'])
            if name=='full':
                t.entry['stages'].append(dict(id='combine',title='联合复核',requires=['room','apply'],
                      capability='并排核对采购表和座位图，比较补给次数改变时通道够不够用'))
                for part in t.field['areas']:part['stages'].append('combine')
                intent['sequence']+=['座位与通道','整体验收']
            else:
                intent['breadth']='focused'
                t.entry.pop('landscape')
                t.entry['stages'].pop()
                if name=='topic':
                    x.plan.pop('stage_id')
                    x.learner.pop('foundations')
                    x.plan['course_entry']=dict(scope='topic',level='new',approach='systematic')
                    intent['sequence']=['计算用量']
            res=x.build()
            cases[name]=res['entry_review']
            if hasattr(learner_profile,'review_scope'):
                refs={k:v.copy() for k,v in anchors.items()}
                if name=='topic':
                    refs['procure']['where']=next((x.target/'lessons').glob('*.html')).name
                save(f/'links.json',refs)
                checked=learner_profile.review_scope(f,x.target)
                assert checked.get('missing',[])==([] if name=='full' else [2,3])
                assert cases[name]['scope']=='unreviewed'
                save(f/'result.json',checked)
            save(out/(name+'.json'),dict(entry=x.plan['course_entry'],review=res['entry_review']))
        finally:t.doCleanups()
    return cases

if __name__=='__main__':
    out=Path(sys.argv[1])
    out.mkdir()
    decisions={}
    for key,rows in samples():
        snap=dict(needs=[dict(id='unit',action='判断一个量的范围')],observations=rows)
        result=next_step.decide(snap)
        decisions[key]=dict(input=snap,output=result)
    for key in ['twice-application-hint-gap','empty-transfer-hint-correct','work-attempt-hint-gap']:
        p=out/(key+'.json')
        save(p,decisions[key]['input'])
        completed=subprocess.run([sys.executable,'-B','-X','utf8',next_step.__file__,str(p)],capture_output=True,check=True)
        assert json.loads(completed.stdout)==decisions[key]['output']
    save(out/'decisions.json',decisions)
    print(len(decisions),[decisions[k]['output']['dependencies'][0]['state'] for k in ('twice-application-hint-gap','empty-transfer-hint-correct')])
    save(out/'report.json',dict(source={m.__file__:hashlib.sha256(Path(m.__file__).read_bytes()).hexdigest() for m in [next_step,learner_profile]},scope=scopes(out)))
