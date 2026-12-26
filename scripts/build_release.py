"""Build reproducible Skill and optional motion packages from a committed Git revision."""
import argparse
import hashlib
import io
import json
import posixpath
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
import re
import subprocess
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
MD_LINK = re.compile(r"(\[[^\]\n]*\]\()([^\s)]+)(\))")
FORBIDDEN = {'learner.json', 'LEARNER-PROFILE.md', 'learning-records', 'learner-submissions', 'learner-chats', 'learner-attachments', '.teach-runtime',
             '.teach-portable', '.teach-asset-backups', '.tutor-settings.json', '__pycache__', '.git', 'node_modules'}
SECRET = re.compile(rb'(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_.-]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{32,}|github_pat_[a-zA-Z0-9_]{22,}|AKIA[A-Z0-9]{16}\b|AIza[\w-]{35}\b')


def digest(data):
    return hashlib.sha256(data).hexdigest()


# Use decimal MB so the limits also hold for importers using MiB.
MAX_MEMBER_BYTES = 1_000_000
MAX_SKILL_BYTES = 10_000_000
MAX_MEMBERS = 300


def check_zip_size(size):
    if size > MAX_SKILL_BYTES:
        raise ValueError('Compressed Skill exceeds 10 MB')


# Entry references are relative to the Skill root. Authoring commands run there too.
ENTRY_FILE = re.compile(r'(?<![\w./-])[\w./-]+\.(?:py|md|json|html|css|js|png|svg|txt|sh|cmd|command|ps1|exe|zip)\b', re.ASCII | re.I)
TOOL_FILE = re.compile(
    r'(?<![\w./-])(?:[\w./-]+\.py|(?:scripts|assets|templates|template-library|references)/[\w./-]+\.[\w]+)\b',
    re.ASCII | re.I,
)
# These three modules are copied to the course root and run there.
COURSE_MODULES = {'serve_course.py', 'tutor_chat.py', 'credential_store.py'}


class ExampleLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attrs):
        self.paths.extend(value for key, value in attrs if key in ('src', 'href', 'poster') and value)


def validate_references(files):
    headings = {}
    for name, (_, data) in files.items():
        if name.endswith('.md'):
            text = data.decode('utf-8')
            targets = [m[2] for m in MD_LINK.finditer(text)]
            body = re.sub(r'https?://[^\s)]+', '', MD_LINK.sub('', text))
            entry = name == 'teach-pro/SKILL.md'
            for path in (ENTRY_FILE if entry else TOOL_FILE).findall(body):
                if not entry and path in COURSE_MODULES:
                    path = 'assets/' + path
                if path.startswith('/') or posixpath.normpath('teach-pro/' + path) not in files:
                    raise ValueError(f'Unresolved Skill file in {name}: {path}')
        elif name.endswith('.html') and name.startswith(('teach-pro/template-library/', 'teach-pro/references/')):
            # Renderer templates use the generated course layout, not their source location.
            parser = ExampleLinks()
            parser.feed(data.decode('utf-8'))
            targets = parser.paths
        else:
            continue
        for target in targets:
            url = urlsplit(target)
            if url.scheme in ('https', 'http', 'mailto', 'data'):
                continue
            resolved = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(url.path))) if url.path else name
            if resolved not in files or not resolved.startswith('teach-pro/') or url.netloc:
                raise ValueError(f'Broken package link in {name}: {target}')
            if url.fragment and resolved.endswith('.md'):
                if resolved not in headings:
                    titles = re.findall(r'^#{1,6}[ \t]+(.+)$', files[resolved][1].decode('utf-8'), re.M)
                    headings[resolved] = {re.sub(r'[^\w -]', '', t.lower()).strip().replace(' ', '-') for t in titles}
                if unquote(url.fragment) not in headings[resolved]:
                    raise ValueError(f'Broken heading in {name}: {target}')


def validate_skill_files(files):
    """Keep the source layout, metadata and relative references intact."""
    for name in files:
        if name in {'teach-pro/CHANGELOG.md', 'teach-pro/assets/teach-pro.png'} or name.startswith((
                'teach-pro/tests/', 'teach-pro/scripts/test_', 'teach-pro/scripts/build_',
                'teach-pro/references/examples/reconstructed/', 'teach-pro/references/examples/statistics/')):
            raise ValueError('Repository-only file in Skill: ' + name)
    if len(files) > MAX_MEMBERS:
        raise ValueError('Skill exceeds 300 files')
    if sum(len(data) for _, data in files.values()) > MAX_SKILL_BYTES:
        raise ValueError('Extracted Skill exceeds 10 MB')
    for name, (_, data) in files.items():
        if len(data) > MAX_MEMBER_BYTES:
            raise ValueError(f'Skill member exceeds 1 MB: {name} ({len(data)} bytes)')
    text = files['teach-pro/SKILL.md'][1].decode('utf-8').replace('\r\n', '\n')
    match = re.match(r'\A---\n(.*?)\n---(?:\n|\Z)', text, re.S)
    if not match:
        raise ValueError('Missing Skill YAML front matter delimiters')
    header = match[1]
    for field in ('name', 'description'):
        if not re.search(r'^' + field + r': \S', header, re.M):
            raise ValueError('Missing Skill field: ' + field)
    validate_references(files)


def check_member(name, data):
    path = PurePosixPath(name)
    if (not name or path.is_absolute() or '..' in path.parts or '\\' in name or '\x00' in name
            or re.match(r'^[A-Za-z]:', name) or FORBIDDEN.intersection(path.parts)
            or any(part.startswith('.env') for part in path.parts)
            or path.suffix.lower() in {'.pyc', '.pyo', '.key', '.pem', '.bat', '.cmd', '.sh', '.command', '.ps1'}):
        raise ValueError('Excluded archive path: ' + name)
    if SECRET.search(data):
        raise ValueError('Credential-like content in: ' + name)


def write_member(archive, name, data, original=None):
    check_member(name, data)
    # Revision provenance lives in the manifest; ZIP timestamps stay timezone-independent.
    info = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.compress_type = ZIP_DEFLATED
    info.external_attr = (0o100755 if name.endswith(('.sh', '.command')) else 0o100644) << 16
    archive.writestr(info, data)


def extract_archive(archive_path, output):
    output = Path(output).resolve()
    with ZipFile(archive_path) as archive:
        members = [(info, archive.read(info)) for info in archive.infolist() if not info.is_dir()]
        for info, data in members:
            check_member(info.filename, data)
            target = output / info.filename
            if not target.resolve().is_relative_to(output) or target.exists():
                raise ValueError('Unsafe extraction target: ' + info.filename)
        for info, data in members:
            target = output / info.filename
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            target.chmod((info.external_attr >> 16) & 0o777)


def snapshot(ref='HEAD'):
    revision = subprocess.check_output(['git', 'rev-parse', '--verify', ref + '^{commit}'], cwd=ROOT, text=True).strip()
    raw = subprocess.check_output(['git', '-c', 'core.autocrlf=false', '-c', 'core.eol=lf',
                                   'archive', '--format=zip', revision, '--', 'teach-pro', 'extensions/anime'], cwd=ROOT)
    with ZipFile(io.BytesIO(raw)) as archive:
        files = {info.filename: (info, archive.read(info)) for info in archive.infolist() if not info.is_dir()}
    return revision, files


def extension_archive(source, skill):
    """Overlay relative to SKILL.md. Reject stray files and any collision with core."""
    prefix = 'extensions/anime/'
    overlay = {n[len(prefix):]: pair for n, pair in source.items() if n.startswith(prefix)}
    expected = {'assets/vendor/anime/anime.umd.min.js', 'assets/vendor/anime/anime.LICENSE',
                'template-library/motion/README.md', 'template-library/motion/capabilities.md'}
    for kind in ('roll', 'trip', 'shear', 'damping', 'relay', 'stable', 'phrase'):
        expected.update(f'template-library/motion/local-{kind}/{name}'
                        for name in ('component.css', 'component.js', 'component.json', 'fragment.html'))
    if set(overlay) != expected:
        raise ValueError('Unexpected or missing Anime.js extension files: ' + str(sorted(set(overlay) ^ expected)))
    installed = {'teach-pro/' + n: pair for n, pair in overlay.items()}
    if skill.keys() & installed.keys():
        raise ValueError('Anime.js extension overlaps the base Skill')
    validate_skill_files({**skill, **installed})
    # Compare against the pin in the packaged source, without executing that source.
    loader = skill['teach-pro/scripts/local_components.py'][1].decode('utf8')
    for name in ('anime.umd.min.js', 'anime.LICENSE'):
        if digest(overlay['assets/vendor/anime/' + name][1]) not in loader:
            raise ValueError('Anime.js extension checksum mismatch: ' + name)
    with io.BytesIO() as raw:
        with ZipFile(raw, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
            for name, (info, data) in sorted(overlay.items()):
                write_member(archive, name, data, info)
        return raw.getvalue()


def build_files(files, output, revision, tag=None, extract=False):
    source = files
    files = {n: pair for n, pair in files.items() if not n.startswith('extensions/anime/')}
    extension = extension_archive(source, files) if len(source) != len(files) else None
    for name, (_, data) in files.items():
        if not name.startswith('teach-pro/'):
            raise ValueError('Only the Skill directory belongs in a Skill release')
        check_member(name, data)
    for required in ['SKILL.md', 'VERSION.md', 'UPSTREAM-LICENSE', 'assets/vendor/marked.LICENSE', 'assets/vendor/dompurify.LICENSE']:
        if 'teach-pro/' + required not in files:
            raise ValueError('Missing release file: ' + required)
    match = re.search(r'^- Version: (\S+)\s*$', files['teach-pro/VERSION.md'][1].decode('utf-8'), re.M)
    if not match or not re.fullmatch(r'\d+\.\d+\.\d+', match[1]):
        raise ValueError('Use a stable version such as 1.2.0 in VERSION.md')
    version = match[1]
    if tag is not None and tag != 'v' + version:
        raise ValueError('Release tag and VERSION.md do not match')
    output = Path(output)
    if output.is_symlink():
        raise ValueError('Output must not be a symlink')
    output = output.resolve()
    if output.is_relative_to((ROOT / 'teach-pro').resolve()):
        raise ValueError('Output must be outside the Skill directory')
    if output.exists() and (not output.is_dir() or any(output.iterdir())):
        raise FileExistsError('Use a new or empty output directory')
    validate_skill_files(files)
    output.mkdir(parents=True, exist_ok=True)
    filename = f'Teach-Pro-{version}-skill.zip' if tag else 'teach-pro.zip'
    archive_path = output / filename
    with ZipFile(archive_path, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        for name, (info, data) in sorted(files.items()):
            write_member(archive, name, data, info)
    check_zip_size(archive_path.stat().st_size)
    with ZipFile(archive_path) as archive:
        if archive.testzip() is not None:
            raise ValueError('ZIP integrity check failed: ' + filename)
    manifest = {'version': version, 'channel': 'stable' if tag else 'development',
                'layout': 'unified', 'source_revision': revision, 'minimum_python': '3.10',
                'archive': {'file': filename, 'bytes': archive_path.stat().st_size,
                            'sha256': digest(archive_path.read_bytes()), 'members': len(files),
                            'source_byte_parity': True}}
    if extension:
        extra = f'Teach-Pro-{version}-anime.zip' if tag else 'teach-pro-anime.zip'
        (output / extra).write_bytes(extension)
        with ZipFile(io.BytesIO(extension)) as archive:
            if archive.testzip() is not None:
                raise ValueError('Invalid Anime.js extension ZIP')
            manifest['extension'] = {'file': extra, 'bytes': len(extension), 'sha256': digest(extension),
                                     'members': len(archive.namelist()), 'extract_into': 'teach-pro/'}
    if extract:
        extract_archive(archive_path, output)
    manifest_path = output / 'release-manifest.json'
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    sums = {filename: manifest['archive']['sha256']}
    if extension:
        sums[extra] = digest(extension)
    sums[manifest_path.name] = digest(manifest_path.read_bytes())
    (output / 'SHA256SUMS').write_text(''.join(f'{sha}  {name}\n' for name, sha in sorted(sums.items())), encoding='utf-8')
    return manifest


def build(output, ref='HEAD', tag=None, extract=False):
    revision, files = snapshot(ref)
    return build_files(files, output, revision, tag, extract)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--ref', default='HEAD')
    parser.add_argument('--tag', help='Require a matching stable version tag, for example v1.2.0')
    parser.add_argument('--extract', action='store_true')
    args = parser.parse_args()
    print(json.dumps(build(args.output, args.ref, args.tag, args.extract), ensure_ascii=False, indent=2))
