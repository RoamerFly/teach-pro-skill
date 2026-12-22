"""Handwritten synthetic controls. Supply a fresh output directory."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'teach-pro/scripts'))
from render_planned_course import render_with_report


def put(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not isinstance(value, str):
        value = json.dumps(value, ensure_ascii=False, indent=2)
    path.write_text(value, encoding='utf-8')


def build(base, name, title, request, paragraphs, skill, future, adapt=None):
    key = '0001-' + name
    author = base/name/'author'
    lesson = dict(id=key, title=title, summary=request, takeaway=skill, review=future)
    intention = dict(source='learner', basis=request, turn='lesson', sequence=[skill,future])
    put(author/'course.json',dict(slug=name,title=title,description=request,lessons=[lesson],intent=intention))
    entry = dict(scope='path', level='new', approach='systematic', first_decision='#rule',
                 orientation=dict(object='#start',relationship='#parts',place='#why'),
                 bridges=[dict(concept_id='relation',anchor='#start')],
                 stages=[dict(id='begin',title=title,requires=[],capability=skill),
                         dict(id='continue',title=future,requires=['begin'],capability=future)])
    concept = dict(concept_id='relation',name=title,importance='core',prerequisites=[],depth=3,
                   aliases=[],status='explained',teaching_anchor='#rule',source_ids=[],examples=['#example'])
    chapter = dict(chapter_id='chapter',anchor='#chapter',question=title,depends_on=[],concept_ids=['relation'],
                   reasoning_chain=[skill,paragraphs[4]],worked_example_anchors=['#example'],
                   variation_anchor='#change',boundaries=paragraphs[5],transition=future)
    plan = dict(schema_version='1.0',lesson_id=key,page='lessons/'+key+'.html',mode='systematic',
                course_entry=entry,stage_id='begin',goals=[skill],sources=[],concepts=[concept],
                starting_point=dict(assumptions=['具备日常生活经验'],self_report=[],verified=[]),
                chapters=[chapter],exercises=[],interactions=[],
                budget=dict(teaching_minutes=5,exploration_minutes=1,assessment_minutes=0,
                            exception_reason='用于独立读者核查的短示范，无作答任务。'))
    put(author/'lesson-plans'/(key+'.json'),plan)
    body = ''.join(f'<p id="{k}">{v}</p>' for k,v in zip(['start','parts','why','rule','example','change'],paragraphs))
    put(author/'bodies'/(key+'.html'),f'<section id="chapter"><h2>{title}</h2>{body}</section>')
    if adapt:
        adapt(author)
    _, result = render_with_report(author,base/name/'course',require_entry=True)
    print(name, result['entry_review'])


def run(target, adapt=None):
    target.mkdir(parents=True)
    route = ['从家门到书店走了两百米，缩到纸上成了两厘米。手指沿这段线走一半，就相当于沿路走了一百米。',
             '尺子量一厘米，路上就对应一百米。比例尺写成 1∶10000 时，两边要用相同单位。一米有一百厘米，所以一百米正好有一万厘米。',
             '先弄清图上一小段代表多远，下一步才能把一条折线的各段路程加起来。']
    ending = ['比例尺为 1∶10000。将图距乘一万，再将所得厘米数除以一百，得到米数。',
              '图上量出三厘米，3 × 10000 = 30000，30000 ÷ 100 = 300，所以要走三百米。',
              '同一张图上沿路量四厘米，走四百米。遇到弯路就贴着路线分段量。']
    for key, opening in [('a',route),('c',['欢迎学习。','练习很重要。','请仔细阅读。'])]:
        build(target,key,'这段路要走多远？','从零开始认地图，逐步学会按图选步行路线',opening+ending,
              '将图上长度换成路程','比较两条步行路线',adapt)
    build(target,'b','听见停顿里面的拍子','从零学节奏，最终跟朋友合奏。会录音，还不识谱。',
          ['跟我拍桌子。咚、咚、空、咚。嘴里匀速念一二三四，第三下手抬在空中，嘴里的三仍然准时到。',
           '像走路时一步一个落点，每一个数就是一拍。第三拍的安静也占了一个落点，叫作休止。',
           '合奏前先守住这段安静，同伴在第三拍出声，你到第四拍进来，两个人就能接上。',
           '我让脚跟轻点四次。第三次脚跟落下，手等着，第四次脚跟落下才拍桌子。',
           '若第二声刚响完就拍下一声，脚跟才点到三，手已经提前一拍。这时让手跟着脚数到四再落下。',
           '换成第二拍安静，脚仍点四次，手只在一、三、四落下。把数拍声和桌响一起录进去，回放时听第二声数拍是否只有人声。'],
          '听见空拍后按时接上','与同伴轮流进入',adapt)


if __name__ == '__main__':
    run(Path(sys.argv[1]))
