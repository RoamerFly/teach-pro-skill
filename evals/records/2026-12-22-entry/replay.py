"""Rebuild preserved Agent prose with deterministic teacher annotations, using synthetic evidence only."""
from html import escape
from pathlib import Path
import json
import sys
import shutil
from controls import ROOT, put
from next_step import decide
from render_planned_course import render_with_report
from check_course import check_course

HERE = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def cohort(code):
    def row(ability, kind, source, observed, **extra):
        return dict(id=ability, kind=kind, actor='learner', conditions='独立新题', help='none',
                    result='correct', source=source, observed=observed) | extra
    needs = [dict(id='division',action='为两种单份选择共同刻度')]
    if code in '戊己':
        needs = [dict(id='listen',action='听出问价句'), dict(id='speak',action='开口问价'),
                 dict(id='price',action='听清价钱')]
    records = {
        '甲':[dict(id='division',kind='sync',source='状态',conditions='空白同步')],
        '乙':[row('division','guided','酸奶','数出了五格和两格',conditions='教师给出分格法',help='hint')],
        '丙':[row('division','application','酸奶','独立通分并说明',task='A',date='2026-01-01'),
              row('division','delayed','隔日题','换分母并解释原量',task='B',date='2026-01-02')],
        '丁':[row('division','work','配方卡','演示两种刻度且可说明',equivalent=True,verified=True)],
        '戊':[row('listen','application','录音1','辨认问价',task='L1'),
              row('listen','application','录音2','辨认问价',task='L2')],
        '己':[row('speak','application','场景1','独立问价',task='S1',date='2026-01-01'),
              row('speak','delayed','场景2','独立问价',task='S2',date='2026-01-02'),
              row('price','guided','听力','依赖字幕辨认价格',conditions='字幕提示',help='hint')]
    }
    return dict(needs=needs,observations=records[code])


def follow(author, text):
    file = author/'course.json'
    meta = read(file)
    key = '0002-portions'
    meta['lessons'].append(dict(id=key,title=text['title'],summary='从每一份的格数算出取多份时的位置。',
                                takeaway=text['takeaway'],review=text['review']))
    put(file,meta)
    parts = {k: escape(v).replace('\n\n','</p><p>').replace('\n','<br>') for k,v in text.items()}
    body = """<section id="group"><h2>每份占几格？</h2><p>{opening}</p>
<div id="explain"><p>{explanation}</p></div>
<h3>从一份到多份</h3><div id="worked"><p>{worked}</p></div>
<h3>换个条件</h3><div id="change"><p>{variation}</p></div></section>
<section id="transfer" data-exercise="open" data-homework-title="换一份配方"><h2>换一份配方</h2>
<p data-homework-question>{task}</p><div data-homework-response>
<label for="answer">我的配方</label><textarea id="answer" data-save-key="lesson-0002-portions"></textarea>
<details data-homework-feedback><summary>核对用量</summary><p>{feedback}</p></details></div></section>
"""
    put(author/'bodies'/(key+'.html'),body.format(**parts))
    topic = '用共同刻度改写多份用量，按组反查原量'
    earlier = 'lessons/0001-milk.html'
    concept = dict(concept_id='scale',name='共同刻度',importance='supporting',aliases=[],status='explained',
                   prerequisites=[],depth=4,teaching_anchor=earlier+'#decision',source_ids=[],examples=[earlier+'#new-pair'])
    extended = dict(concept,concept_id='groups',name=topic,importance='core',prerequisites=['scale'],
                    teaching_anchor='#explain',examples=['#worked'])
    chapter = dict(chapter_id='group',anchor='#group',question='每份占几格？',depends_on=[],concept_ids=['scale','groups'],
                   reasoning_chain=['确定共同刻度','求每份格数','按份数取格并还原'],
                   worked_example_anchors=['#worked'],variation_anchor='#change',
                   boundaries='同一量杯，整格对齐',transition=text['review'])
    q = dict(exercise_id='transfer',anchor='#transfer',kind='formal',required=True,required_depth=4,minutes=2,
             required_concepts=['scale','groups'],operations=['选择刻度','改写并核对份量'],
             teaching_evidence=[dict(concept_id='scale',anchor='#explain'),dict(concept_id='groups',anchor='#worked')],
             answer_example_anchors=['#worked'],transfer='换配方，按同样步骤换算并说明')
    put(author/'lesson-plans'/(key+'.json'),dict(schema_version='1.0',lesson_id=key,page='lessons/'+key+'.html',
        mode='long-term',stage_id='rewrite',goals=[topic],sources=[],starting_point=dict(
        assumptions=['可参照前课量杯图'],self_report=[],verified=[]),concepts=[concept,extended],
        chapters=[chapter],exercises=[q],interactions=[],budget=dict(teaching_minutes=10,exploration_minutes=3,assessment_minutes=2)))


def run(output, adapt=None):
    output.mkdir(parents=True)
    notes = read(HERE/'next.json')
    first = None
    for index, code in enumerate('首甲乙丙丁戊己'):
        base = output/str(index)
        if index:
            state = cohort(code)
            result = decide(state)
            put(base/'snapshot.json',state)
            put(base/'decisions.json',result)
            print(code, [n['state'] for n in result['dependencies']])
            if index > 4:
                put(base/'lesson.md','\n\n'.join(notes[code].values()))
                continue
        author = base/'author'
        shutil.copytree(HERE/'author',author)
        shutil.copyfile(HERE/'synthetic-intake.json',author/'learner.json')
        if adapt:
            adapt(author)
        if index:
            follow(author,notes[code])
        course,report = render_with_report(author,base/'course',coaching=True,runtime='system')
        if index:
            record = result['dependencies'][0]
            summary = '共同刻度 · ' + record['state'] + ' · ' + record['support']
            put(course/'learning-records/0001-decision.md', '# 模拟复测 · ' + summary + '\n依据见工作副本的 snapshot.json。')
            for name in ('ROADMAP.md','LEARNER-PROFILE.md'):
                with (course/name).open('a',encoding='utf8') as f:
                    f.write('\n## 当前衔接 · 模拟证据\n' + summary + '\n')
        article = (course/'lessons/0001-milk.html').read_text(encoding='utf8').split('<article class="lesson-body teaching-article">')[1].split('</article>')[0]
        if first is None:
            first = article
        assert first == article
        assert check_course(course,strict_plans=True,strict_exercises=True,require_entry=True)['structurally_valid']
        put(base/'report.json',report)
        print(code,report['structurally_valid'],report['plan_warnings'])


if __name__ == '__main__':
    run(Path(sys.argv[1]))
