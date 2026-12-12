"""Check repository README presentation without changing teaching resources."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
README = (ROOT / 'README.md').read_text(encoding='utf-8')

class ReadmeVisualTests(unittest.TestCase):
    def test_upstream_credit_and_comparison_are_visible_in_intro(self):
        intro = README.partition('\n## ')[0]
        visible = re.sub(r'<details\b[^>]*>.*?(?:</details>|\Z)', '', intro, flags=re.I | re.S)
        self.assertIn('github.com/mattpocock/skills/', visible)
        self.assertIn('/skills/productivity/teach', visible)
        self.assertIn('upstream-content-comparison.md', visible)
        for category in ('新增', '实质改写', '语义保留'):
            self.assertRegex(visible, rf'\d+(?:\.\d+)?%\s*{category}')

    def test_all_local_links_and_images_exist(self):
        for target in re.findall(r'!?\[[^\]\n]*\]\(([^\s)]+)\)', README):
            if ':' not in target and not target.startswith('#'):
                self.assertTrue((ROOT / target.split('#', 1)[0]).exists(), target)

    def test_showcase_images_have_descriptive_alt_text(self):
        images = re.findall(r'!\[([^\]]*)\]\(([^)]+)\)', README)
        legacy = {'workflow.png', 'course-preview.png', 'homework-preview.png',
                  'tutor-preview.png', 'settings-preview.png'}
        self.assertTrue(legacy.issubset({Path(path).name for _, path in images}))
        for alt, path in images:
            self.assertGreater(len(alt), 12)
            self.assertTrue((ROOT / path).is_file())

    def test_handbook_previews_open_the_matching_experiments(self):
        base = 'https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/'
        previews = {
            'home.png': '',
            'compose.png': '#group-11',
            'spring.gif': 'lessons/0011-motion.html#lab-motion',
            'liquid.gif': 'lessons/0012-liquid.html#lab-liquid',
            'glass.png': 'lessons/0004-material.html#lab-material',
            'approval.png': 'lessons/0017-agent.html#lab-agent',
        }
        for name, target in previews.items():
            self.assertRegex(README, r'\[!\[[^\]]+\]\(' + re.escape('./docs/handbook/' + name)
                             + r'\)\]\(' + re.escape(base + target) + r'\)')
        for page in ('atlas', 'gallery', 'briefs'):
            self.assertIn(base + 'reference/' + page + '.html', README)
        course = ROOT / 'example/showcase/modern-ui-ux-handbook'
        for url in set(re.findall(r'\]\((' + re.escape(base) + r'[^)]*)\)', README)):
            path, _, anchor = url[len(base):].partition('#')
            html = (course / (path or 'index.html')).read_text(encoding='utf-8')
            if anchor:
                self.assertIn('id="' + anchor + '"', html, url)

    def test_ui_field_guide(self):
        course = ROOT / 'example/showcase/modern-ui-ux-handbook'
        html = (course / 'index.html').read_text(encoding='utf-8')
        groups = re.findall(r'<section id="group-([0-9]+)" class="group">(.*?)</section>', html, re.S)
        self.assertEqual([n for n, _ in groups], [str(n) for n in range(1, 17)])
        ids = set()
        for _, group in groups:
            cards = re.findall(r'<article id="([^"]+)"[^>]*>(.*?)</article>', group, re.S)
            self.assertEqual(len(cards), 10)
            for key, content in cards:
                self.assertNotIn(key, ids)
                ids.add(key)
                for token in ('class="sample"', '<small lang="en">', '<p>', '复制提示词', '加入需求'):
                    self.assertIn(token, content)
        self.assertTrue((course / 'handbook.html').is_file())

    def test_online_course_and_video_links_are_present(self):
        for suffix in ('/', '/#video', '/#experience'):
            self.assertIn('https://roamerfly.github.io/teach-pro-skill' + suffix, README)

    def test_model_settings_preview_is_collapsed(self):
        self.assertIn('<summary>查看统一模型与上下文设置界面</summary>', README)
        details = next(block for block in README.split('<details>')[1:] if '<summary>查看统一模型与上下文设置界面</summary>' in block).split('</details>', 1)[0]
        self.assertIn('settings-preview.png', details)

    def test_showcase_keeps_skill_identity_and_actual_capture_label(self):
        self.assertIn('自适应教学 Skill', README)
        self.assertIn('实际两轮回答', README)

if __name__ == '__main__': unittest.main()
