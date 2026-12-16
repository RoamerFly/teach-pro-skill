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
DEMO = 'example/agent-security/'
SHOWCASE = 'example/showcase/'
FORBIDDEN = {'learner-submissions', 'learner-chats', '.teach-runtime', '.teach-portable', '.teach-asset-backups', '.git', '__pycache__', '.tutor-settings.json', '.env'}
SECRET = re.compile(rb'(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_.-]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{32,}')

def snapshot(ref):
    revision = subprocess.check_output(['git', 'rev-parse', ref], cwd=ROOT, text=True).strip()
    raw = subprocess.check_output(['git', '-c', 'core.autocrlf=false', '-c', 'core.eol=lf',
                                   'archive', '--format=zip', revision, '--', 'teach-pro', DEMO, SHOWCASE], cwd=ROOT)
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

def validate_cover(source):
    record = source.get(SHOWCASE + 'assets/cover-source.json')
    if not record:
        return  # Earlier snapshots did not track composite-cover inputs.
    data = json.loads(record[1])
    for field in ('source', 'embedded_image', 'output', 'legacy_output'):
        name = SHOWCASE + data[field]
        raw = source[name][1] if name in source else None
        if raw is not None and name.endswith('.html'):
            raw = raw.replace(b'\r\n', b'\n')
        if raw is None or sha256(raw).hexdigest() != data[field + '_sha256']:
            raise ValueError('Stale composite cover; run scripts/render_showcase_cover.cjs: ' + name)


def build(output, ref='HEAD'):
    output = Path(output).resolve()
    if output.exists() or output.is_relative_to(SOURCE.resolve()):
        raise ValueError('Use a new output directory outside the source folder')
    revision, source = snapshot(ref)
    validate_cover(source)
    package = load_package_module()
    public = {}
    for name, (_, data) in source.items():
        if name.startswith(SHOWCASE) and Path(name).suffix in {'.html', '.css', '.js', '.png', '.jpg', '.mp4'}:
            public[name.removeprefix(SHOWCASE)] = data
    course_files = {n: (i, d) for n, (i, d) in source.items() if n.startswith(DEMO)}
    for name, (info, data) in course_files.items():
        check_public(name, data)
        rel = name.removeprefix(DEMO)
        if Path(rel).suffix not in {'.html', '.css', '.js'}:
            continue
        if rel.endswith('.html'):
            prefix = posixpath.relpath('assets', posixpath.dirname(rel) or '.')
            data = data.decode('utf-8').replace('</head>', f'  <link rel="stylesheet" href="{prefix}/preview.css">\n</head>').replace('</body>', f'  <script src="{prefix}/preview.js"></script>\n</body>').encode('utf-8')
        public['course/' + rel] = data
    public['course/assets/preview.css'] = public['assets/preview.css']
    public['course/assets/preview.js'] = public['assets/preview.js']
    with io.BytesIO() as raw:
        with ZipFile(raw, 'w', ZIP_DEFLATED) as archive:
            for name, (info, data) in course_files.items():
                package.write_member(archive, name.removeprefix(DEMO), data, info)
        public['downloads/zhijian-agent-course.zip'] = raw.getvalue()
    skill = {n: pair for n, pair in source.items() if n.startswith('teach-pro/')}
    package.validate_skill_files(skill)
    for name, (_, data) in skill.items():
        check_public(name, data)
    with io.BytesIO() as raw:
        with ZipFile(raw, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
            for name, (info, data) in sorted(skill.items()):
                package.write_member(archive, name, data, info)
        public['downloads/teach-pro.zip'] = raw.getvalue()
    # The existing reproducible synthetic fixture is built with frozen Skill resources.
    from tempfile import TemporaryDirectory
    with TemporaryDirectory(prefix='teach-pages-') as temp:
        temp = Path(temp)
        with ZipFile(io.BytesIO(public['downloads/teach-pro.zip'])) as archive:
            archive.extractall(temp)
        subprocess.run([__import__('sys').executable, '-B', str(temp / 'teach-pro/scripts/build_adaptive_example.py'), str(temp / 'adaptive')], check=True, capture_output=True)
        for path in (temp / 'adaptive').rglob('*'):
            if path.is_file() and path.suffix in {'.html', '.css', '.js'}:
                public['adaptive/' + path.relative_to(temp / 'adaptive').as_posix()] = path.read_bytes()
        subprocess.run([__import__('sys').executable, '-B', str(temp / 'teach-pro/scripts/build_interactive_example.py'), str(temp / 'interactive')], check=True, capture_output=True)
        for path in (temp / 'interactive').rglob('*'):
            if path.is_file() and path.suffix in {'.html', '.css', '.js'}:
                rel = path.relative_to(temp / 'interactive').as_posix()
                data = path.read_bytes()
                if rel.endswith('.html'):
                    prefix = posixpath.relpath('assets', posixpath.dirname(rel) or '.')
                    data = data.decode('utf-8').replace('</head>', f'<link rel="stylesheet" href="{prefix}/preview.css"></head>').replace('</body>', f'<script src="{prefix}/preview.js"></script></body>').encode('utf-8')
                public['interactive/' + rel] = data
        public['interactive/assets/preview.css'] = public['assets/preview.css']
        public['interactive/assets/preview.js'] = public['assets/preview.js']
        subprocess.run([__import__('sys').executable, '-B', str(temp / 'teach-pro/scripts/build_deep_example.py'), str(temp / 'deep')], check=True, capture_output=True)
        for path in (temp / 'deep').rglob('*'):
            if path.is_file() and path.suffix in {'.html', '.css', '.js'}:
                rel = path.relative_to(temp / 'deep').as_posix()
                data = path.read_bytes()
                if rel.endswith('.html'):
                    prefix = posixpath.relpath('assets', posixpath.dirname(rel) or '.')
                    data = data.decode('utf-8').replace('</head>', f'<link rel="stylesheet" href="{prefix}/preview.css"></head>').replace('</body>', f'<script src="{prefix}/preview.js"></script></body>').encode('utf-8')
                public['deep/' + rel] = data
        public['deep/assets/preview.css'] = public['assets/preview.css']
        public['deep/assets/preview.js'] = public['assets/preview.js']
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
