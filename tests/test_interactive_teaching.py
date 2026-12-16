"""Integration checks of the teaching fixture, context and non-destructive upgrades."""
import importlib.util
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'teach-pro'
sys.path.insert(0, str(ROOT / 'scripts'))
sys.path.insert(0, str(SKILL / 'scripts'))
from build_interactive_example import build
from check_course import check_course, TeachingBalance
from upgrade_assets import upgrade, rollback

spec = importlib.util.spec_from_file_location('interactive_tutor', SKILL / 'assets/tutor_chat.py')
tutor = importlib.util.module_from_spec(spec)
sys.path.insert(0, str(SKILL / 'assets'))
spec.loader.exec_module(tutor)


class InteractiveTeachingTests(unittest.TestCase):
    def test_annotation_text_and_notes_are_teaching_context(self):
        parser = tutor.LessonText()
        parser.feed('<main><p>研究包含<button data-annotation="样本来源的讲解">40名学生</button>，'
                    '<button data-annotation="" data-annotation-ref="note">随机分组</button>。</p>'
                    '<section id="note">随机分配与自愿参加分别说明分配和来源。</section>'
                    '<button>发送</button><textarea>学员原始答案另存</textarea></main>')
        text = ''.join(parser.text)
        for fragment in ('40名学生', '样本来源的讲解', '随机分组', '分别说明分配和来源'):
            self.assertIn(fragment, text)
        self.assertEqual(text.count('随机分配与自愿参加'), 1)
        self.assertNotIn('发送', text)
        self.assertNotIn('学员原始答案另存', text)

    def test_annotation_content_counts_as_teaching_and_targets_are_checked(self):
        balance = TeachingBalance('<main><article class="lesson-body"><p>原文<button data-annotation="解释">证据</button>'
                                  '<button>清除标注</button></p></article></main>')
        self.assertEqual(balance.teaching, 4)
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            page = course / 'lessons/0004-reading-evidence.html'
            source = page.read_text(encoding='utf-8')
            for content, code in [
                (source.replace('data-annotation-ref="reading-note-sample"', 'data-annotation-ref="missing-note"'), 'ANNOTATION_TARGET'),
                (source.replace('id="reading-note-sample" data-annotation-note', 'id="reading-note-sample" data-annotation-note hidden'), 'ANNOTATION_STATIC')]:
                with self.subTest(code=code):
                    page.write_text(content, encoding='utf-8')
                    self.assertIn(code, {i['code'] for i in check_course(course)['issues']})

    def test_tutor_reads_inline_diagram_description_with_question(self):
        parser = tutor.LessonText()
        parser.feed('<main><p>求蓝色部分代表的值。</p>'
                    '<svg role="img" aria-label="总量40，蓝色部分占一半"><rect width="20"/></svg>'
                    '<svg aria-hidden="true" aria-label="装饰性边框"></svg>'
                    '<textarea data-save-key="blue-value">已保存的私有原文</textarea></main>')
        text = ''.join(parser.text)
        self.assertIn('[图解] 总量40，蓝色部分占一半', text)
        self.assertNotIn('装饰性边框', text)
        self.assertNotIn('已保存的私有原文', text)
        self.assertIn('blue-value', parser.fields)

    def test_fixture_links_assets_and_original_save_keys_are_valid(self):
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            result = check_course(course)
            self.assertTrue(result['structurally_valid'], result['issues'])
            self.assertEqual(result['pages_checked'], 7)
            # These legacy pages predate explicit question and static feedback markup.
            self.assertCountEqual([(x['file'], x['code']) for x in result['teaching_warnings']], [
                ('lessons/0001-mean-and-median.html', 'EXERCISE_QUESTION'),
                ('lessons/0002-gradient-descent.html', 'EXERCISE_QUESTION'),
                ('lessons/0003-binary-search.html', 'EXERCISE_QUESTION'),
                ('practice/entry-assessment.html', 'EXERCISE_QUESTION'),
                ('practice/entry-assessment.html', 'EXERCISE_STATIC_FEEDBACK'),
            ])
            self.assertEqual(len(result['content_balance']), 4)
            for balance in result['content_balance']:
                self.assertGreaterEqual(balance['teaching_characters'], balance['exercise_characters'])
            for name in ('interactive.js', 'interactive.css'):
                self.assertEqual((course / 'assets' / name).read_bytes(), (SKILL / 'assets' / name).read_bytes())
            page = course / 'lessons/0001-mean-and-median.html'
            self.assertIn('data-save-key="lesson-0001-evidence"', page.read_text(encoding='utf-8'))
            for slug in ('0001-mean-and-median', '0002-gradient-descent', '0003-binary-search', '0004-reading-evidence'):
                data = tutor.lesson_context(course, slug)
                self.assertTrue(data['text'])
                parser = tutor.LessonText()
                parser.feed((course / 'lessons' / (slug + '.html')).read_text(encoding='utf-8'))
                self.assertTrue(parser.fields)
                self.assertNotIn('undefined', data['text'])
            context = tutor.lesson_context(course, '0002-gradient-descent')
            self.assertIn('x_next', context['text'])
            self.assertIn('0<η<1/a', context['text'])
            self.assertNotIn('TeachInteractive.register', context['text'])
            for explanation in ('先把方向变成位移', '在新位置重新判断坡度', '把单步计算连成轨迹'):
                self.assertIn(explanation, context['text'])

    def test_checker_catches_broken_walkthrough_and_missing_static_explanations(self):
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            page = course / 'lessons/0002-gradient-descent.html'
            source = page.read_text(encoding='utf-8')
            cases = [
                (source.replace('data-walkthrough-go="gradient-step-two"', 'data-walkthrough-go="gradient-step-one"'), 'WALKTHROUGH_STEPS'),
                (source.replace('id="gradient-step-three"', 'id="wrong-target"'), 'WALKTHROUGH_STEPS'),
                (source.replace('id="gradient-step-three" data-walkthrough-step', 'id="gradient-step-three" data-walkthrough-step hidden'), 'WALKTHROUGH_STATIC'),
            ]
            for content, expected in cases:
                with self.subTest(expected=expected):
                    page.write_text(content, encoding='utf-8')
                    self.assertIn(expected, {i['code'] for i in check_course(course)['issues']})

    def test_checker_catches_incomplete_interactive_deployment(self):
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            page = course / 'lessons/0002-gradient-descent.html'
            page.write_text(page.read_text(encoding='utf-8').replace('<script src="../assets/interactive.js"></script>', ''), encoding='utf-8')
            self.assertIn('INTERACTIVE_ASSETS', {i['code'] for i in check_course(course)['issues']})

    def test_upgrade_preview_apply_and_rollback_preserve_all_learner_state(self):
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            style = course / 'assets/style.css'
            style.write_text('old-custom-style', encoding='utf-8')
            tutor_script = course / 'assets/tutor.js'
            tutor_script.write_text('old-tutor-script', encoding='utf-8')
            keep = {}
            for name in ('lessons/0001-mean-and-median.html', 'COURSE.md', 'settings.html', 'learner-submissions/a.json', 'learner-chats/a.json', '.tutor-settings.json'):
                p = course / name
                if not p.exists():
                    p.parent.mkdir(exist_ok=True); p.write_text('synthetic-local-state', encoding='utf-8')
                keep[name] = p.read_bytes()
            self.assertEqual(upgrade(course)['files'], ['style.css', 'tutor.js'])
            self.assertEqual(style.read_text(encoding='utf-8'), 'old-custom-style')
            result = upgrade(course, True)
            self.assertEqual(style.read_bytes(), (SKILL / 'assets/style.css').read_bytes())
            self.assertEqual(tutor_script.read_bytes(), (SKILL / 'assets/tutor.js').read_bytes())
            rollback(course, result['backup'])
            self.assertEqual(style.read_text(encoding='utf-8'), 'old-custom-style')
            self.assertEqual(tutor_script.read_text(encoding='utf-8'), 'old-tutor-script')
            self.assertEqual({name: (course / name).read_bytes() for name in keep}, keep)

    def test_rollback_checks_current_content_and_identifier(self):
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            style = course / 'assets/style.css'; style.write_text('old', encoding='utf-8')
            result = upgrade(course, True); style.write_text('later-edit', encoding='utf-8')
            with self.assertRaises(ValueError): rollback(course, result['backup'])
            with self.assertRaises(ValueError): rollback(course, '../escape')
            self.assertEqual(style.read_text(encoding='utf-8'), 'later-edit')


if __name__ == '__main__':
    unittest.main()
