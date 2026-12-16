import importlib.util
from pathlib import Path
import unittest
import io
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('public_demo', ROOT / 'scripts/build_public_demo.py')
MODULE = importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(MODULE)

class PublicDemoTests(unittest.TestCase):
    def test_browser_course_records_not_selected(self):
        with self.assertRaises(ValueError): MODULE.check_public('course/learner-submissions/a.json', b'{}')
    def test_runtime_not_selected(self):
        with self.assertRaises(ValueError): MODULE.check_public('course/.teach-runtime/key', b'{}')
        with self.assertRaises(ValueError): MODULE.check_public('course/.teach-portable/python.exe', b'{}')
    def test_credential_pattern_rejected(self):
        with self.assertRaises(ValueError): MODULE.check_public('a.txt', b'sk-' + b'x' * 32)
    def test_private_key_rejected(self):
        with self.assertRaises(ValueError): MODULE.check_public('a.txt', b'-----BEGIN PRIVATE KEY-----')
    def test_relative_links(self):
        MODULE.validate({'index.html': b'<a href="course/index.html#go">go</a>', 'course/index.html': b'<a href="../index.html">back</a>'})
    def test_missing_link_rejected(self):
        with self.assertRaises(ValueError): MODULE.validate({'index.html': b'<img src="missing.png">'})
    def test_project_absolute_link_rejected(self):
        with self.assertRaises(ValueError): MODULE.validate({'index.html': b'<a href="/course/">go</a>'})
    def test_external_links_allowed(self):
        MODULE.validate({'index.html': b'<a href="https://example.com/">go</a>'})
    def test_only_ui_course_is_published_and_downloaded(self):
        source = {MODULE.SHOWCASE + name: (None, b'content') for name in (
            'index.html', MODULE.COURSE + 'index.html', MODULE.COURSE + 'assets/lesson.js',
            'other/index.html', 'assets/demo.mp4', 'cover.html')}
        public = MODULE.select_showcase(source)
        paths = {MODULE.COURSE + 'index.html', MODULE.COURSE + 'assets/lesson.js'}
        self.assertEqual(set(public), paths | {'index.html'})
        with ZipFile(io.BytesIO(MODULE.course_archive(public))) as archive:
            self.assertEqual(set(archive.namelist()), paths)
            for name in paths:
                self.assertEqual(archive.read(name), public[name])

    def test_shared_skill_avatar_and_local_page_paths(self):
        icon = 'teach-pro/assets/teach-pro.png'
        image = (ROOT / icon).read_bytes()
        self.assertTrue(image.startswith(b'\x89PNG\r\n\x1a\n'))
        self.assertLess(len(image), 2_000_000)
        page = (ROOT / MODULE.SHOWCASE / 'index.html').read_bytes()
        source = {icon: (None, image), MODULE.SHOWCASE + 'index.html': (None, page),
                  MODULE.SHOWCASE + MODULE.COURSE + 'index.html': (None, b'course')}
        public = MODULE.select_showcase(source)
        self.assertEqual(public['assets/teach-pro.png'], image)
        self.assertIn(b'src="assets/teach-pro.png"', public['index.html'])
        self.assertIn(b'href="assets/teach-pro.png"', public['index.html'])
        self.assertNotIn(b'../../teach-pro/', public['index.html'])
        for name, path in [('README.md', './' + icon), ('teach-pro/README.md', './assets/teach-pro.png')]:
            self.assertIn('src="' + path + '"', (ROOT / name).read_text('utf-8'))
        config = (ROOT / 'teach-pro/agents/openai.yaml').read_text('utf-8')
        for key in ('icon_small', 'icon_large'):
            self.assertIn(key + ': "./assets/teach-pro.png"', config)

    def test_course_private_files_are_rejected_before_archiving(self):
        with self.assertRaises(ValueError):
            MODULE.course_archive({MODULE.COURSE + 'learner-chats/private.js': b'data'})

    def test_homepage_leads_with_skill_and_keeps_course_in_case_section(self):
        page = (ROOT / MODULE.SHOWCASE / 'index.html').read_text(encoding='utf-8')
        intro, case = page.split('<section class="block case" id="labs">')
        self.assertIn('学途智伴 · 自适应教学 Skill', intro)
        self.assertIn('href="downloads/teach-pro.zip"', intro)
        self.assertNotIn(MODULE.COURSE, intro)
        self.assertEqual(intro.count('data-level="'), 3)
        self.assertEqual(intro.count('data-step="'), 4)
        self.assertIn('assets/moments/moments.js', page)
        self.assertIn('data-moment="counter-rolls"', case)
        self.assertIn('class="closing block install"', case)
        self.assertEqual(intro.count('data-plan="'), 6)
        self.assertIn('href="modern-ui-ux-handbook/index.html"', case)
        self.assertIn('href="downloads/modern-ui-ux-handbook.zip"', case)
        links = MODULE.Links()
        links.feed(page)
        for link in links.paths:
            if link.startswith('#'):
                self.assertIn(f'id="{link[1:]}"', page)

    def test_intro_experiments_have_real_targets(self):
        folder = ROOT / MODULE.SHOWCASE
        links = MODULE.Links()
        links.feed((folder / 'index.html').read_text(encoding='utf-8'))
        for link in links.paths:
            if not link.startswith(MODULE.COURSE):
                continue
            page, _, anchor = link.partition('#')
            body = (folder / page).read_text(encoding='utf-8')
            if anchor:
                self.assertIn(f'id="{anchor}"', body)

if __name__ == '__main__': unittest.main()
