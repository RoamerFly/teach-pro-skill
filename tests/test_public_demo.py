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
    def test_ui_download_is_separate_from_trials(self):
        source = {MODULE.SHOWCASE + name: (None, b'content') for name in (
            'index.html', MODULE.COURSE + 'index.html', MODULE.COURSE + 'assets/lesson.js',
            'subjects/music/lessons/0001-beat.html', 'other/index.html', 'assets/demo.mp4', 'cover.html')}
        public = MODULE.select_showcase(source)
        paths = {MODULE.COURSE + 'index.html', MODULE.COURSE + 'assets/lesson.js'}
        self.assertEqual(set(public), paths | {'index.html', 'subjects/music/lessons/0001-beat.html'})
        with ZipFile(io.BytesIO(MODULE.course_archive(public))) as archive:
            self.assertEqual(set(archive.namelist()), paths)
            for name in paths:
                self.assertEqual(archive.read(name), public[name])

    def test_trials_reuse_the_reader_without_local_services_or_private_data(self):
        page = 'subjects/photography/lessons/0001-light.html'
        src = {MODULE.SHOWCASE + name: (None, b'') for name in ('index.html', MODULE.COURSE + 'index.html')}
        src.update({MODULE.SHOWCASE + page: (None, b'<script src="../../../../../teach-pro/assets/course.js"></script>'),
                    'teach-pro/assets/course.js': (None, b'reader'), 'teach-pro/assets/tutor.js': (None, b'private')})
        public = MODULE.select_showcase(src)
        self.assertIn(b'../../shared/course.js', public[page])
        self.assertEqual(public['subjects/shared/course.js'], b'reader')
        self.assertNotIn('subjects/shared/tutor.js', public)
        MODULE.validate(public)
        for item in ('learner.json', 'settings.html', 'NOTES.md', 'learner-chats/x.html',
                     'assets/components/local-test/config.json', 'start-course.cmd', 'assets/other.js'):
            with self.subTest(item=item), self.assertRaises(ValueError):
                MODULE.select_showcase({**src, MODULE.SHOWCASE + 'subjects/music/' + item: (None, b'')})

    def test_showcase_avatar_stays_outside_skill(self):
        icon = MODULE.SHOWCASE + 'assets/teach-pro.png'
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
        self.assertIn('src="./' + icon + '"', (ROOT / 'README.md').read_text('utf-8'))
        self.assertFalse((ROOT / 'teach-pro/assets/teach-pro.png').exists())
        config = (ROOT / 'teach-pro/agents/openai.yaml').read_text('utf-8')
        for key in ('icon_small', 'icon_large'):
            self.assertNotIn(key + ':', config)

    def test_anime_credits_follow_the_bundled_release(self):
        vendor = ROOT / 'teach-pro/assets/vendor'
        provenance = (vendor / 'README.md').read_text(encoding='utf-8')
        url = provenance.split('[Anime.js ')[1].split('](')[1].split(')')[0]
        license_path = 'extensions/anime/assets/vendor/anime/anime.LICENSE'
        readme = (ROOT / 'README.md').read_text(encoding='utf-8')
        self.assertIn(url, readme)
        self.assertIn('](./' + license_path + ')', readme)
        sources = [MODULE.SHOWCASE + path for path in ('index.html', 'motion.html', MODULE.COURSE + 'index.html')]
        sources += [f'extensions/anime/template-library/motion/local-{kind}/{file}'
                    for kind in ('roll', 'trip', 'shear', 'damping', 'relay', 'stable', 'phrase') for file in ('fragment.html', 'component.js', 'component.css')]
        sources += [license_path, 'extensions/anime/assets/vendor/anime/anime.umd.min.js']
        src = {name: (None, (ROOT / name).read_bytes()) for name in sources}
        public = MODULE.select_showcase(src)
        MODULE.add_motion_demo(src, public)
        for page in ('index.html', 'motion.html'):
            self.assertIn(url.encode(), public[page])
            self.assertIn(b'href="motion/anime.LICENSE"', public[page])
        self.assertEqual(public['motion/anime.LICENSE'], (ROOT / license_path).read_bytes())

    def test_course_private_files_are_rejected_before_archiving(self):
        with self.assertRaises(ValueError):
            MODULE.course_archive({MODULE.COURSE + 'learner-chats/private.js': b'data'})

    def test_homepage_leads_with_skill_and_keeps_course_in_case_section(self):
        page = (ROOT / MODULE.SHOWCASE / 'index.html').read_text(encoding='utf-8')
        intro, case = page.split('<section class="block case" id="labs">')
        self.assertIn('学途智伴 · 自适应教学 Skill', intro)
        self.assertIn('href="downloads/teach-pro.zip"', intro)
        self.assertIn('href="downloads/teach-pro-anime.zip"', case)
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

    def test_labs_use_shared_runtime_and_only_publish_selected_files(self):
        folder = ROOT / MODULE.SHOWCASE
        src = {MODULE.SHOWCASE + 'index.html': (None, (folder / 'index.html').read_bytes()),
               MODULE.SHOWCASE + MODULE.COURSE + 'index.html': (None, b''),
               MODULE.SHOWCASE + 'assets/labs/answers.json': (None, b'')}
        for f in (folder / 'assets/labs').iterdir():
            if f.is_file():
                src[f.relative_to(ROOT).as_posix()] = (None, f.read_bytes())
        public = MODULE.select_showcase(src)
        page = public['index.html'].decode()
        self.assertIn('subjects/shared/interactive.js', page)
        self.assertNotIn('../../extensions/', page)
        self.assertNotIn('assets/labs/answers.json', public)
        for lab in ('lunation', 'shear', 'rank', 'siren'):
            self.assertIn(f'href="#lab-{lab}"', page)
            self.assertIn(f'id="lab-{lab}"', page)
            for ext in ('css', 'js'):
                path = f'assets/labs/{lab}.{ext}'
                self.assertIn(path, page)
                self.assertTrue(public[path])

    def test_intro_experiments_have_real_targets(self):
        folder = ROOT / MODULE.SHOWCASE
        links = MODULE.Links()
        links.feed((folder / 'index.html').read_text(encoding='utf-8'))
        for link in links.paths:
            if not link.startswith((MODULE.COURSE, 'subjects/', 'studio/')):
                continue
            page, _, anchor = link.partition('#')
            self.assertTrue((folder / page).is_file(), link)
            if anchor:
                body = (folder / page).read_text(encoding='utf-8')
                self.assertIn(f'id="{anchor}"', body)

    def test_motion_courses_share_player_and_only_publish_lesson_media(self):
        folder = ROOT / MODULE.SHOWCASE
        home = (folder / 'index.html').read_text(encoding='utf-8')
        src = {MODULE.SHOWCASE + name: (None, b'') for name in ('index.html', MODULE.COURSE + 'index.html')}
        for f in (folder / 'studio').rglob('*'):
            if f.is_file():
                src[f.relative_to(ROOT).as_posix()] = (None, f.read_bytes())
        public = MODULE.select_showcase(src)
        for key in (*MODULE.SUBJECTS, 'ui'):
            prefix = 'studio/' + key + '/'
            lesson, = [name for name in public if name.startswith(prefix + 'lessons/')]
            self.assertIn(lesson + '#', home)
            self.assertIn(prefix + 'index.html', home)
            self.assertIn(prefix + 'preview.png', public)
            self.assertIn(b'../../../motion/anime.umd.min.js', public[lesson])
            for invalid in (b'tutor.js', b'sync.js', b'settings.html', b'/api/', b'file:///'):
                self.assertNotIn(invalid, public[lesson])
        self.assertIn('studio/music/media/listen.mp4', public)
        for item in ('music/media/extra.mp4', 'ui/learner.json', 'music/.tutor-settings.json'):
            with self.assertRaises(ValueError):
                MODULE.select_showcase({**src, MODULE.SHOWCASE + 'studio/' + item: (None, b'')})

    def test_public_subjects_are_active_lessons(self):
        folder = ROOT / MODULE.SHOWCASE
        home = (folder / 'index.html').read_text(encoding='utf-8')
        for key in MODULE.SUBJECTS:
            with self.subTest(subject=key):
                trial = folder / 'subjects' / key
                self.assertIn(f'aria-controls="trial-{key}"', home)
                card = home.split(f'id="trial-{key}"', 1)[1].split('</article>', 1)[0]
                pages = sorted((trial / 'lessons').glob('*.html'))
                self.assertEqual(len(pages), 3)
                lesson, = [p for p in pages if p.name.startswith('0001-') and '-s01-' not in p.name]
                for prefix in ('0001-s01-', '0002-'):
                    follow, = [p for p in pages if p.name.startswith(prefix)]
                    self.assertIn(follow.relative_to(folder).as_posix(), card)
                    self.assertIn('data-view-state', follow.read_text(encoding='utf-8'))
                for path in (trial / 'preview.png', trial / 'index.html', lesson):
                    self.assertIn(path.relative_to(folder).as_posix(), card)
                body = lesson.read_text(encoding='utf-8')
                self.assertIn('data-interactive="', body)
                self.assertIn('data-exercise="', body)
                for page in (*pages, trial / 'index.html'):
                    source = page.read_text(encoding='utf-8')
                    for item in pages:
                        title = item.read_text(encoding='utf-8').split('<h1>')[1].split('</h1>')[0]
                        self.assertIn(f'/{item.name}">{title}</a>', source)
                    self.assertIn(f'index.html?subject={key}#subjects', source)
                    self.assertNotRegex(source, r'(?i)(?:settings\.html|/(?:tutor|sync)\.js|localhost|file:///|[A-Z]:\\)')

if __name__ == '__main__': unittest.main()
