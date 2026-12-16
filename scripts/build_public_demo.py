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
PREVIEWS = 'docs/handbook/'
SHOWCASE = 'example/showcase/'
FORBIDDEN = {'learner-submissions', 'learner-chats', '.teach-runtime', '.teach-portable', '.teach-asset-backups', '.git', '__pycache__', '.tutor-settings.json', '.env'}
SECRET = re.compile(rb'(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_.-]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{32,}')

def snapshot(ref):
    revision = subprocess.check_output(['git', 'rev-parse', ref], cwd=ROOT, text=True).strip()
    raw = subprocess.check_output(['git', '-c', 'core.autocrlf=false', '-c', 'core.eol=lf',
                                   'archive', '--format=zip', revision, '--', 'teach-pro', PREVIEWS, SHOWCASE], cwd=ROOT)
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
    """Publish the landing page and one static course from the same snapshot."""
    public = {}
    for name, (_, data) in source.items():
        if name == 'teach-pro/assets/teach-pro.png':
            public['assets/teach-pro.png'] = data
            continue
        if name.startswith(PREVIEWS) and name.endswith('.png'):
            public[name] = data
            continue
        if not name.startswith(SHOWCASE):
            continue
        rel = name.removeprefix(SHOWCASE)
        if rel == 'index.html':
            data = data.replace(b'../../docs/handbook/', b'docs/handbook/')
            data = data.replace(b'../../teach-pro/assets/teach-pro.png', b'assets/teach-pro.png')
        elif rel not in {'assets/showcase.css', 'assets/showcase.js',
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
