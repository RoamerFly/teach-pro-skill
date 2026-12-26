"""Build a selected, committed public showcase, never a live course workspace."""
import argparse
import importlib.util
import io
import json
import posixpath
import re
import subprocess
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'example/showcase'
COURSE = 'modern-ui-ux-handbook/'
SUBJECTS = ('photography', 'economics', 'music')
READER = ('style.css', 'course.js', 'interactive.css', 'interactive.js',
          'learning-view.css', 'learning-view.js', 'homework.css', 'homework.js')
TRIAL_FILE = re.compile(
    r'index\.html|(?:lessons|reference)/[a-z0-9-]+\.html|'
    r'assets/components/local-[a-z0-9-]+/component\.(?:js|css)|preview\.png'
)
PREVIEWS = 'docs/handbook/'
SHOWCASE = 'example/showcase/'
FORBIDDEN = {'learner.json', 'LEARNER-PROFILE.md', 'learning-records', 'learner-submissions', 'learner-chats', '.teach-runtime', '.teach-portable', '.teach-asset-backups', '.git', '__pycache__', '.tutor-settings.json', '.env'}
SECRET = re.compile(rb'(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_.-]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{32,}')

def snapshot(ref):
    revision = subprocess.check_output(['git', 'rev-parse', ref], cwd=ROOT, text=True).strip()
    raw = subprocess.check_output(['git', '-c', 'core.autocrlf=false', '-c', 'core.eol=lf',
                                   'archive', '--format=zip', revision, '--', 'teach-pro', 'extensions/anime', PREVIEWS, SHOWCASE], cwd=ROOT)
    with ZipFile(io.BytesIO(raw)) as archive:
        files = {i.filename: (i, archive.read(i)) for i in archive.infolist() if not i.is_dir()}
    return revision, files

def check_public(name, data):
    if FORBIDDEN.intersection(PurePosixPath(name).parts) or SECRET.search(data):
        raise ValueError('Non-public content: ' + name)

class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.paths = []
    def handle_starttag(self, tag, attrs):
        self.paths.extend(value for name, value in attrs if name in {'href', 'src', 'poster'} and value)

def validate(files):
    for name, data in files.items():
        check_public(name, data)
        if not name.endswith('.html'):
            continue
        links = Links(); links.feed(data.decode('utf-8'))
        for target in links.paths:
            parsed = urlsplit(target)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            if parsed.path.startswith('/'):
                raise ValueError('Project Pages absolute path: ' + name + ' -> ' + target)
            resolved = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(parsed.path)))
            if resolved not in files:
                raise ValueError('Missing public link: ' + name + ' -> ' + target)

def load_package_module():
    spec = importlib.util.spec_from_file_location('release_builder', ROOT / 'scripts/build_release.py')
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    return module

def select_showcase(source):
    """Share the reading runtime across public lessons. Keep private course files local."""
    public = {}
    for name, (_, data) in source.items():
        if name.startswith('teach-pro/assets/') and name.removeprefix('teach-pro/assets/') in READER:
            public['subjects/shared/' + posixpath.basename(name)] = data
            continue
        if name.startswith(PREVIEWS) and name.endswith('.png'):
            public[name] = data
            continue
        if not name.startswith(SHOWCASE):
            continue
        rel = name.removeprefix(SHOWCASE)
        if rel == 'index.html':
            data = data.replace(b'../../docs/handbook/', b'docs/handbook/')
            data = data.replace(b'../../extensions/anime/assets/vendor/anime/', b'motion/')
            data = data.replace(b'../../teach-pro/assets/interactive.js', b'subjects/shared/interactive.js')
        elif re.fullmatch(r'assets/labs/(?:lunation|shear|rank|siren)\.(?:css|js)', rel):
            pass
        elif rel.startswith(('studio/', 'subjects/')) and rel != 'subjects/reader.js':
            section, subject, path = rel.split('/', 2)
            allowed = (*SUBJECTS, 'ui') if section == 'studio' else SUBJECTS
            if subject not in allowed or not (
                TRIAL_FILE.fullmatch(path) or rel == 'studio/music/media/listen.mp4'
            ):
                raise ValueError('Unexpected public trial asset: ' + rel)
            if path.endswith('.html'):
                # Keep the same HTML usable from a checkout and from a project Pages subpath.
                folder = posixpath.dirname(name)
                local = posixpath.relpath('teach-pro/assets', folder) + '/'
                shared = posixpath.relpath(SHOWCASE + 'subjects/shared', folder) + '/'
                engine = posixpath.relpath(SHOWCASE + 'motion', folder) + '/'
                vendor = posixpath.relpath('extensions/anime/assets/vendor/anime', folder) + '/'
                data = data.replace(vendor.encode(), engine.encode())
                data = data.replace(local.encode(), shared.encode())
        elif rel not in {'assets/teach-pro.png', 'assets/showcase.css', 'assets/showcase.js',
                          'subjects/reader.js',
                          'assets/moments/moments.js', 'assets/moments/lib.js',
                          'assets/moments/counter-rolls/moment.js', 'assets/moments/counter-rolls/moment.css'}:
            if not rel.startswith(COURSE) or Path(rel).suffix not in {'.html', '.css', '.js', '.png'}:
                continue
        check_public(rel, data)
        public[rel] = data
    for required in ('index.html', COURSE + 'index.html'):
        if required not in public:
            raise ValueError('Missing entry page: ' + required)
    return public


def add_motion_demo(source, public):
    """Build the live gallery from the shipped examples, with no learner files."""
    page = source[SHOWCASE + 'motion.html'][1]
    for kind in ('roll', 'trip', 'shear', 'damping', 'relay', 'stable', 'phrase'):
        prefix = 'extensions/anime/template-library/motion/local-' + kind + '/'
        fragment = source[prefix + 'fragment.html'][1].replace(b'{{instance}}', kind.encode())
        page = page.replace(f'<!-- {kind} -->'.encode(), fragment)
        for ext in ('css', 'js'):
            public[f'motion/{kind}.{ext}'] = source[prefix + 'component.' + ext][1]
    for name in ('anime.umd.min.js', 'anime.LICENSE'):
        public['motion/' + name] = source['extensions/anime/assets/vendor/anime/' + name][1]
    public['motion.html'] = page


def course_archive(public):
    with io.BytesIO() as raw:
        with ZipFile(raw, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
            for name, data in sorted(public.items()):
                if name.startswith(COURSE):
                    check_public(name, data)
                    archive.writestr(name, data)
        return raw.getvalue()


def build(output, ref='HEAD'):
    output = Path(output).resolve()
    if output.exists() or output.is_relative_to(SOURCE.resolve()):
        raise ValueError('Use a new output directory outside the source folder')
    revision, source = snapshot(ref)
    package = load_package_module()
    public = select_showcase(source)
    add_motion_demo(source, public)
    for subject in SUBJECTS:
        prefix = f'subjects/{subject}/'
        if prefix + 'index.html' not in public or prefix + 'preview.png' not in public or not any(
                path.startswith(prefix + 'lessons/') for path in public):
            raise ValueError('Incomplete trial: ' + subject)
    for asset in READER:
        if 'subjects/shared/' + asset not in public:
            raise ValueError('Missing reading asset: ' + asset)
    public['downloads/modern-ui-ux-handbook.zip'] = course_archive(public)
    skill = {n: pair for n, pair in source.items() if n.startswith('teach-pro/')}
    package.validate_skill_files(skill)
    for name, (_, data) in skill.items():
        check_public(name, data)
    with io.BytesIO() as raw:
        with ZipFile(raw, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
            for name, (info, data) in sorted(skill.items()):
                package.write_member(archive, name, data, info)
        public['downloads/teach-pro.zip'] = raw.getvalue()
    package.check_zip_size(len(public['downloads/teach-pro.zip']))
    public['downloads/teach-pro-anime.zip'] = package.extension_archive(source, skill)
    public['.nojekyll'] = b''
    validate(public)
    report = {'source_revision': revision, 'status': 'pass', 'local_links': 'pass',
              'credential_scan': 'pass', 'new_model_calls': 0, 'files': [
                  {'path': n, 'bytes': len(d), 'sha256': sha256(d).hexdigest()} for n, d in sorted(public.items())]}
    public['build-audit.json'] = json.dumps(report, ensure_ascii=False, indent=2).encode('utf-8')
    for name, data in public.items():
        target = output / name; target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(data)
    print(json.dumps({'status': 'pass', 'source_revision': revision, 'public_files': len(public), 'output': str(output)}, ensure_ascii=False))
    return report

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__); parser.add_argument('output'); parser.add_argument('--ref', default='HEAD')
    args = parser.parse_args(); build(args.output, args.ref)
