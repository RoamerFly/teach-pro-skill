"""Check repository README presentation without changing teaching resources."""
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
README = (ROOT / 'README.md').read_text(encoding='utf-8')

class ReadmeVisualTests(unittest.TestCase):
    def test_only_repository_readme_centers_the_owl_above_the_title(self):
        intro, end, body = README.partition('</div>')
        self.assertTrue(end and body.strip())
        self.assertTrue(intro.startswith('<div align="center">'))
        self.assertLess(intro.index('<img '), intro.index('<h1>'))
        self.assertIn('width="136" height="136"', intro)
        self.assertNotIn('align="right"', intro)
        local = (ROOT / 'teach-pro/README.md').read_text('utf-8')
        self.assertNotIn('teach-pro.png', local)
        self.assertIn('学途智伴', local.partition('</div>')[0])
        for anchor in re.findall(r'<a href="#([^"]+)">', README):
            self.assertIn('\n## ' + anchor + '\n', README)

    def test_skill_intro_and_current_contributions(self):
        path = 'docs/origin-and-contributions.md'
        visible = re.sub(r'<details\b[^>]*>.*?(?:</details>|\Z)', '', README, flags=re.I | re.S)
        self.assertIn('自适应教学 Skill', visible.partition('\n## ')[0])
        self.assertIn(f'](./{path})', visible)
        package_readme = (ROOT / 'teach-pro/README.md').read_text(encoding='utf-8')
        self.assertIn(f'github.com/RoamerFly/teach-pro-skill/blob/main/{path}', package_readme)
        for intro in (README, package_readme):
            self.assertNotIn('upstream-content-comparison', intro)
            self.assertNotIn('语义保留', intro)
        overview = (ROOT / path).read_text(encoding='utf-8')
        self.assertIn('github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach', overview)
        self.assertIn('](../teach-pro/UPSTREAM-LICENSE)', overview)
        record = 'evals/records/upstream-content-comparison.json'
        self.assertIn(f'](../{record})', overview)
        data = json.loads((ROOT / record).read_text(encoding='utf-8'))
        version_file = (ROOT / 'teach-pro/VERSION.md').read_text(encoding='utf-8')
        version = re.search(r'Version: (\S+)', version_file).group(1)
        self.assertEqual(data['project']['ref'], f'v{version}')
        self.assertEqual(set(re.findall(r'\b\d+\.\d+\.\d+\b', overview)), {version})
        self.assertIn(f"/tree/{data['project']['commit']}/teach-pro", overview)
        self.assertEqual(overview.count('upstream-content-comparison'), 1)
        rows = data['units']['project']
        total = sum(unit['normalized_characters'] for unit in rows)
        self.assertIn(f'{total:,} 个有效字符', overview)
        for label, category in [('新增', 'added'), ('实质改写', 'rewritten'), ('语义保留', 'retained')]:
            sizes = [u['normalized_characters'] for u in rows if u['category'] == category]
            share = 100 * sum(sizes) / total
            self.assertIn(f'| {label} | {len(sizes)} | {sum(sizes):,} | **{share:.2f}%** |', overview)
        self.assertIn(f"{sum(data['runtime']['by_file'].values()):,} 行", overview)

    def test_all_local_links_and_images_exist(self):
        for page in ('README.md', 'docs/origin-and-contributions.md', 'teach-pro/README.md'):
            source = ROOT / page
            for target in re.findall(r'!?\[[^\]\n]*\]\(([^\s)]+)\)', source.read_text(encoding='utf-8')):
                if ':' not in target and not target.startswith('#'):
                    self.assertTrue((source.parent / target.split('#', 1)[0]).exists(), f'{page}: {target}')

    def test_showcase_images_have_descriptive_alt_text(self):
        images = re.findall(r'!\[([^\]]*)\]\(([^)]+)\)', README)
        expected = {p.relative_to(ROOT) for p in (ROOT / 'docs/handbook').glob('*.png')}
        expected.update(Path('example/showcase/subjects') / key / 'preview.png'
                        for key in ('photography', 'economics', 'music'))
        expected.update(Path('docs/studio') / (key + '.gif')
                        for key in ('photography', 'economics', 'music', 'ui'))
        for file, lab in [('B-640', 'lunation'), ('A-640', 'shear'),
                          ('C-640', 'rank'), ('D-revised', 'siren')]:
            preview = f'evals/records/motion-blind/{file}.png'
            expected.add(Path(preview))
            self.assertIn(f'](./{preview})](https://roamerfly.github.io/teach-pro-skill/#lab-{lab})', README)
        self.assertEqual({Path(path) for _, path in images}, expected)
        for key in ('photography', 'economics', 'music', 'ui'):
            branch = ROOT / 'example/showcase/studio' / key
            lesson, = (branch / 'lessons').glob('*.html')
            gif = ROOT / 'docs/studio' / (key + '.gif')
            self.assertTrue(gif.read_bytes().startswith(b'GIF89a'))
            url = 'https://roamerfly.github.io/teach-pro-skill/studio/' + key + '/lessons/' + lesson.name
            preview = re.search(r'!\[([^\]]+)\]\(\./docs/studio/' + key + r'\.gif\)\]\('
                                + re.escape(url) + r'#([a-z0-9-]+)\)', README)
            self.assertIsNotNone(preview, key)
            self.assertIn('id="' + preview[2] + '"', lesson.read_text(encoding='utf-8'))
        for alt, path in images:
            self.assertGreater(len(alt), 12)
            self.assertTrue((ROOT / path).is_file())

    def test_handbook_previews_open_the_matching_experiments(self):
        base = 'https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/'
        previews = {
            'studio-home.png': '',
            'studio-focus-warp.png': 'lessons/0014-s07-warp.html#try-warp',
            'studio-focus-libinputs.png': 'lessons/0003-s04-libinputs.html#try-libinputs',
            'studio-lab-gradients.png': 'lessons/0014-s01-gradients.html#try-gradients',
            'studio-lab-liquid.png': 'lessons/0015-s02-liquid.html#try-liquid',
            'studio-looks.png': 'lessons/0001-s02-looks.html#try-looks',
            'studio-words.png': 'lessons/0001-actions.html#basics',
            'studio-scene11.png': 'lessons/0011-windowing.html#try-windowing',
            'studio-scene15.png': 'lessons/0015-motionlab.html#try-motionlab',
        }
        for name, target in previews.items():
            self.assertRegex(README, r'\[!\[[^\]]+\]\(' + re.escape('./docs/handbook/' + name)
                             + r'\)\]\(' + re.escape(base + target) + r'\)')
        for page in ('atlas', 'gallery', 'briefs'):
            self.assertNotIn(base + 'reference/' + page + '.html', README)
        course = ROOT / 'example/showcase/modern-ui-ux-handbook'
        for url in set(re.findall(r'\]\((' + re.escape(base) + r'[^)]*)\)', README)):
            path, _, anchor = url[len(base):].partition('#')
            html = (course / (path or 'index.html')).read_text(encoding='utf-8')
            if anchor:
                self.assertIn('id="' + anchor + '"', html, url)

    def test_ui_course_lessons_and_examples(self):
        course = ROOT / 'example/showcase/modern-ui-ux-handbook'
        pages = sorted((course / 'lessons').glob('*.html'))
        extra = [p for p in pages if re.match(r'^\d{4}-s\d{2}-', p.name)]
        formal = {p.name[:4] for p in pages if p not in extra}
        self.assertEqual(len(formal), 19)
        self.assertGreaterEqual(len([p for p in extra if p.name.startswith('0001-')]), 4)
        self.assertIn(f'{len(extra)} 节补充课', README)
        self.assertFalse((course / 'handbook.html').exists())
        self.assertFalse((course / 'reference').exists())
        self.assertFalse((course / 'lessons/0002-shape.html').exists())
        index = (course / 'index.html').read_text(encoding='utf-8')
        for parent in formal:
            children = [p for p in extra if p.name.startswith(parent + '-s')]
            self.assertGreaterEqual(len(children), 2, parent)
            main = next(p for p in pages if p not in extra and p.name.startswith(parent + '-'))
            body = main.read_text(encoding='utf-8')
            for child in children:
                self.assertIn(f'href="./{child.name}"', body)
        self.assertEqual(index.count('class="family"'), len(formal))
        self.assertIn('id="focus"', index)
        comparisons = [p for p in extra if '-lib' in p.stem]
        self.assertGreaterEqual(len(comparisons), 6)
        for page in comparisons:
            images = re.findall(r'<img class="swatch"[^>]+src="([^"]+)"', page.read_text(encoding='utf-8'))
            self.assertEqual(len(set(images)), 8, page.name)
            for src in images:
                self.assertTrue((page.parent / src).is_file(), src)
        names = set()
        for page in pages:
            self.assertIn('./lessons/' + page.name, index)
            text = page.read_text(encoding='utf-8')
            self.assertIn('data-teaching-plan="1.0"', text)
            self.assertIn('data-interactive="local-', text)
            self.assertIn('data-homework-question', text)
            if page in extra:
                self.assertIn(page.name[:4], formal)
                self.assertIn('data-lesson-kind="supplement"', text)
                self.assertIn(f'data-related-lesson="{page.name[:4]}"', text)
                self.assertIn(f'data-lesson-number="{page.name[:8]}"', text)
            else:
                self.assertIn('data-lesson-kind="formal"', text)
            words = re.findall(r'<span lang="en">([^<]+)</span>', text)
            self.assertTrue(words)
            for token in ('class="mock"', 'class="clue"', 'data-copy', 'data-add'):
                self.assertEqual(text.count(token), len(words), page.name)
            for word in words:
                self.assertNotIn(word.casefold(), names)
                names.add(word.casefold())
        self.assertIn(f'{len(names)} 个中英文术语', README)
        self.assertIn(f'{len(names)} 组中英文用语', index)

    def test_full_ui_course_and_three_first_lessons(self):
        base = 'https://roamerfly.github.io/teach-pro-skill/'
        for subject in ('photography', 'economics', 'music'):
            root = 'example/showcase/subjects/' + subject + '/'
            prefix = base + 'subjects/' + subject + '/'
            self.assertIn('](' + prefix + ')', README)
            pages = sorted((ROOT / root / 'lessons').glob('*.html'))
            for page in pages:
                self.assertIn('](' + prefix + 'lessons/' + page.name + ')', README)
            lesson = next(p for p in pages if p.name.startswith('0001-') and '-s01-' not in p.name)
            link = prefix + 'lessons/' + lesson.name
            self.assertIn('](' + link + ')', README)
            match = re.search(re.escape('](./' + root + 'preview.png)](' + link + '#') + r'([\w-]+)\)', README)
            self.assertIsNotNone(match, subject)
            self.assertIn('id="' + match[1] + '"', lesson.read_text(encoding='utf-8'))
        for suffix in ('/', '/downloads/modern-ui-ux-handbook.zip'):
            self.assertIn(base.rstrip('/') + suffix, README)
        for file in ('README.md', 'teach-pro/README.md', 'example/showcase/README.md', 'example/showcase/index.html'):
            text = (ROOT / file).read_text(encoding='utf-8')
            self.assertIn('modern-ui-ux-handbook', text)
            self.assertNotRegex(text, r'智鉴|统计学|高等数学|agent-security|/calculus/|/adaptive/|demo\.mp4')
        self.assertIn('Chrome 实际运行页面', README)

if __name__ == '__main__': unittest.main()
