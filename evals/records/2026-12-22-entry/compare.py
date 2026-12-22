"""Run the same synthetic inputs under an extracted baseline and the local checkout in separate processes."""
from pathlib import Path
import json
import sys
import shutil

root = Path(sys.argv[1]).resolve()
sys.path[:0] = [str(root/'teach-pro/scripts'), str(root/'tests')]
from render_planned_course import render_with_report
import test_intake

out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True)
rows = {}
for case in ('normal','empty','topic','project','hidden','two'):
    source = out.parent/'fixtures'/case
    if not source.exists():
        # Build each fixture once with the unmodified old test helper.
        t = test_intake.InterviewTests()
        t.setUp()
        entry = t.path_course()
        body = next((t.source/'bodies').glob('*.html'))
        html = body.read_text(encoding='utf8')
        if case == 'empty':
            html = '<p id="object">欢迎学习</p><p id="relation">练习很重要</p><p id="place">请仔细阅读</p>' + html[html.index('<section'):]
        if case == 'topic':
            t.learner.update(outcome='我要从零开始长期系统学习整套餐饮配方与成本核算，独立开店')
            del t.learner['foundations']
            t.plan['course_entry'] = dict(scope='topic',level='new',approach='systematic')
            del t.plan['stage_id']
        if case == 'project':
            entry['approach'] = 'project'
            t.learner['project_request'] = '为了求职'
        if case == 'hidden':
            html = html.replace('id="place"', 'id="place" style="visibility:hidden"')
        if case == 'two':
            manifest = t.source/'course.json'
            data = json.loads(manifest.read_text(encoding='utf8'))
            key = data['lessons'][0]['id'].replace('0001','0002')
            data['lessons'].append(dict(data['lessons'][0],id=key))
            manifest.write_text(json.dumps(data),encoding='utf8')
            body.with_name(key+'.html').write_text(html.replace('0001','0002'),encoding='utf8')
            follow = dict(t.plan,stage_id='apply',lesson_id=key,page='lessons/'+key+'.html')
            del follow['course_entry']
            t.plan_file.with_name(key+'.json').write_text(json.dumps(follow),encoding='utf8')
        body.write_text(html,encoding='utf8')
        t.plan_file.write_text(json.dumps(t.plan),encoding='utf8')
        (t.source/'learner.json').write_text(json.dumps(t.learner),encoding='utf8')
        shutil.copytree(t.source,source)
        t.doCleanups()
    if '--adapt' in sys.argv:
        old = source
        source = out/'adapted'/case
        shutil.copytree(old,source)
        file = next((source/'lesson-plans').glob('0001*.json'))
        plan = json.loads(file.read_text(encoding='utf8'))
        entry = plan['course_entry']
        if entry['scope'] == 'path':
            entry['first_decision'] = '#per-cup'
            for stage,action in zip(entry['stages'],['求每份用量','按人数调整原料']):
                stage['capability'] = action
        file.write_text(json.dumps(plan),encoding='utf8')
        intake = source/'learner.json'
        learner = json.loads(intake.read_text(encoding='utf8'))
        learner['intent'] = dict(source='learner', basis=learner['outcome'], turn='lesson',
            sequence=['换算配比','核算成本'] if case=='topic' else ['求每份用量','调整配方'])
        intake.write_text(json.dumps(learner),encoding='utf8')
    dest = out/case
    try:
        _, report = render_with_report(source,dest,coaching=True)
        row = dict(strict='pass')
    except ValueError as exc:
        msg = str(exc)
        row = dict(strict='rejected',reason=msg)
        try:
            _,report = render_with_report(source,dest)
        except ValueError:
            rows[case] = dict(row,compatibility='rejected')
            continue
    row['semantic'] = report['semantic_review']
    row['progress'] = report['teaching_plan'].get('progress')
    row['warnings'] = [x['code'] for x in report['plan_warnings']]
    rows[case] = row
    print(case,row['strict'],row['warnings'])
(out/'comparison.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
