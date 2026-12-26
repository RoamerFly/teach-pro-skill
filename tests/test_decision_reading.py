"""Paired, subject-independent checks. Only synthetic observations enter this fixture."""
import itertools
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import test_intake
from test_entry_evidence import row
from next_step import decide
from learner_profile import review_scope


def advice(rows, **options):
    return decide(dict(observations=list(rows),needs=[dict(id='a',action='目标判断',**options)]))['dependencies'][0]


class Evidence(unittest.TestCase):
    def test_outcome_is_not_erased_by_assistance(self):
        sample = [row('application')]
        twice = sample + [row('delayed', task='2', date='2026-01-02')]
        work = [row('work',verified=True,equivalent=True)]
        for kind in ['attempt','transfer','delayed','application','guided','work','difficulty']:
            for name in ['辨别重音','取舍构图','比较两个单位']:
                for base in [[],sample,twice,work]:
                    for help_type in ['hint','none','unknown']:
                        added = row(kind, observed=name, date='2026-01-03', result='gap',task=name,
                                    verified=True,equivalent=True,help=help_type)
                        for rows in itertools.permutations(base + [added]):
                            answer=advice(rows)
                            self.assertEqual(answer['state'],'conflict' if base else 'gap')
                            self.assertEqual(answer['observations'][rows.index(added)]['role'],'gap')

    def test_ai_effect_and_completion_apply_to_the_target_action(self):
        action = row('application', help='ai', event='first')
        for result in ('correct', 'gap'):
            for extra in ({}, {'effect':'unknown'}, {'effect':'replaced'},
                          {'effect':'access','finished':False}):
                self.assertEqual(advice([dict(action, result=result, **extra)])['state'], 'unknown')
        self.assertEqual(advice([dict(action, effect='cue')])['state'], 'guided')
        self.assertEqual(advice([dict(action, effect='cue', result='gap')])['state'], 'gap')
        independent = dict(action, effect='access')
        self.assertEqual(advice([independent])['state'], 'sample')
        transfer = row('transfer', task='changed', event='second')
        self.assertEqual(advice([independent, transfer])['state'], 'ready')
        self.assertNotEqual(advice([dict(action, effect='cue'), transfer])['state'], 'ready')

    def test_guided_and_unobserved(self):
        for kind in ['attempt','application','transfer','delayed','guided']:
            cue=row(kind,help='hint')
            self.assertEqual(advice([cue])['state'],'guided')
            self.assertEqual(advice([dict(cue,result='unknown')])['state'],'unknown')
            self.assertEqual(advice([dict(cue,effect='replaced',result='gap')])['state'],'unknown')
        maybe=row('guided',help='hint')
        del maybe['result']
        self.assertEqual(advice([maybe])['state'],'unknown')
        yes=row('application',event='one')
        later=row('delayed',task='two',date='2026-01-02')
        self.assertEqual(advice([yes,dict(later,event='one')])['state'],'sample')
        self.assertEqual(advice([yes,dict(later,date=None)])['state'],'sample')
        self.assertEqual(advice([yes,later,dict(cue,date='2026-01-03')])['state'],'guided')
        self.assertEqual(advice([yes,later,dict(cue,date='2026-01-03')],recheck=True)['state'],'guided')
        self.assertEqual(advice([cue,yes,later])['state'],'ready')

    def test_scope_aids_and_authorship(self):
        read=row('application',conditions='朗读',help='access')
        for effect,state in [('access','sample'),('cue','guided'),('unknown','unknown'),('replaced','unknown')]:
            self.assertEqual(advice([dict(read,effect=effect)])['state'],state)
        for observed in ('用留白交代关系','用大小对比交代关系'):
            art=row('work',observed=observed,verified=True,equivalent=True)
            self.assertEqual(advice([art])['state'],'ready')
            self.assertEqual(advice([dict(art,verified=False)])['state'],'unknown')
            self.assertEqual(advice([dict(art,help='hint')])['state'],'guided')
        a=advice([read,row('difficulty',actor='teacher'),row('difficulty',applicable=False),
                  row('difficulty',id='b'),row('application',actor='feedback',result='gap')])
        self.assertEqual(a['state'],'sample')
        self.assertEqual(a['evidence_indices'],[0])
        self.assertEqual(len(a['observations']),4)

    def test_explicit_resolution(self):
        old=row('difficulty',event='err',result='gap')
        new=row('application',date='2026-01-02',resolves=['err'],resolution='换材料独立复核原来错处')
        for diff in [dict(date='2025-12-31'),dict(resolution=''),dict(resolves=[]),dict(event='err'),dict(date=None)]:
            self.assertEqual(advice([old,new|diff])['state'],'conflict')
        self.assertEqual(advice([old,dict(new,help='hint')])['state'],'gap')
        for proof in [new,dict(new,date=None,after='err')]:
            result=advice([proof,old])
            self.assertEqual(result['state'],'sample')
            self.assertEqual(result['observations'][1]['role'],'resolved')
            self.assertEqual(proof['resolution'],new['resolution'])
        self.assertEqual(advice([new,old,row('difficulty')])['state'],'conflict')


class Scope(unittest.TestCase):
    def test_offer_stage_choice_and_retraction(self):
        lesson=test_intake.InterviewTests()
        lesson.setUp()
        self.addCleanup(lesson.doCleanups)
        entry=lesson.path_course()
        selection=dict(source='learner',at='首次',scope='course',choice='project',summary='围绕成果')
        lesson.learner['project_request']=[dict(selection,submitted=False)]
        with self.assertRaisesRegex(ValueError,'PROJECT_SOURCE'):
            lesson.build()
        lesson.learner['project_request']=[dict(selection,scope='apply')]
        self.assertEqual(lesson.build()['entry_review']['scope'],'unreviewed')
        lesson.target=lesson.target.with_name('next')
        lesson.learner['project_request']=[selection]
        with self.assertRaisesRegex(ValueError,'PROJECT_SOURCE'):
            lesson.build()
        entry['approach']='project'
        lesson.build()
        lesson.target=lesson.target.with_name('revised')
        lesson.learner['project_request'].append(dict(selection,at='改口',choice='systematic',summary='按先后关系学'))
        with self.assertRaisesRegex(ValueError,'PROJECT_SOURCE'):
            lesson.build()
        entry['approach']='systematic'
        lesson.build()

    def test_need_first_and_invalidation(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d)
            request=f/'request.md'
            request.write_text('短期先练读图，长期学会复核和选路。',encoding='utf8')
            (f/'needs.json').write_text('{"x":"读图","y":"选路"}',encoding='utf8')
            c=f/'course'
            (c/'lesson-plans').mkdir(parents=True)
            (c/'lessons').mkdir()
            for name in ['ROADMAP.md','MISSION.md','LEARNER-PROFILE.md','index.html','lessons/one.html']:
                (c/name).write_text(name,encoding='utf8')
            with self.assertRaises(ValueError):review_scope(f,c)
            self.assertEqual(review_scope(f)['scope'],'unreviewed')
            one=dict(where='one.html',practice='换例',verify='复述')
            for where in [None,'absent']:
                links={'x':one}
                if where:links['y']=dict(one,where=where)
                (f/'links.json').write_text(json.dumps(links),encoding='utf8')
                self.assertEqual(review_scope(f,c)['missing'],[2])
            (f/'links.json').write_text(json.dumps(dict(x=one,y=one)),encoding='utf8')
            self.assertEqual(review_scope(f,c)['teaching'],'not_performed')
            for target in [request,c/'MISSION.md',c/'lessons/one.html']:
                original=target.read_bytes()
                target.write_bytes(original+b'!')
                with self.assertRaises(ValueError):review_scope(f,c)
                target.write_bytes(original)
            self.assertEqual(review_scope(f,c)['scope'],'mapped')
            (c/'assets').mkdir()
            (c/'assets/new.css').write_text('p{opacity:0}',encoding='utf8')
            with self.assertRaises(ValueError):review_scope(f,c)


class History(unittest.TestCase):
    def test_strict_entry_points(self):
        root=Path(__file__).resolve().parents[1]/'evals/records/2026-12-22-entry'
        with tempfile.TemporaryDirectory() as out:
            for name in ('controls','replay'):
                raw=subprocess.run([sys.executable,'-B','-X','utf8',str(root/(name+'.py')),
                                    str(Path(out)/name)],capture_output=True)
                self.assertNotEqual(raw.returncode,0)
                self.assertIn(b'INTENT_BREADTH',raw.stderr)
                current=subprocess.run([sys.executable,'-B','-X','utf8',str(root/'current.py'),
                                        name,str(Path(out)/('adapted-'+name))],capture_output=True)
                self.assertEqual(current.returncode,0,current.stderr.decode('utf8','replace')[-500:])
