"""Prepare a verified, relocatable interpreter and a Markdown-generated course entry."""
from __future__ import annotations

import argparse
import platform
import shutil
import tarfile
from launchers import FILES, host_target, template
import hashlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
from zipfile import BadZipFile, ZipFile

SKILL = Path(__file__).resolve().parents[1]
# python.org embeddable archive followed by the pure-Python PyPI wheels for Windows.
SOURCES = [
    [
        "https://www.python.org/ftp/python/3.14.10/python-3.14.10-embed-amd64.zip",
        "90905e64a840557d8c1bc4f5b74db3d7ee85e3ffb217611cac1c7813acea4159"
    ],
    [
        "https://files.pythonhosted.org/packages/81/db/e655086b7f3a705df045bf0933bdd9c2f79bb3c97bfef1384598bb79a217/keyring-25.7.0-py3-none-any.whl",
        "be4a0b195f149690c166e850609a477c532ddbfbaed96a404d4e43f8d5e2689f"
    ],
    [
        "https://files.pythonhosted.org/packages/7f/66/b15ce62552d84bbfcec9a4873ab79d993a1dd4edb922cbfccae192bd5b5f/jaraco.classes-3.4.0-py3-none-any.whl",
        "f662826b6bed8cace05e7ff873ce0f9283b5c924470fe664fff1c2f00f581790"
    ],
    [
        "https://files.pythonhosted.org/packages/f2/58/bc8954bda5fcda97bd7c19be11b85f91973d67a706ed4a3aec33e7de22db/jaraco_context-6.1.2-py3-none-any.whl",
        "bf8150b79a2d5d91ae48629d8b427a8f7ba0e1097dd6202a9059f29a36379535"
    ],
    [
        "https://files.pythonhosted.org/packages/02/36/ecc85bc96c273dc8a11273ed4782272975e6338d4a3e9228621175edf0e3/jaraco_functools-4.6.0-py3-none-any.whl",
        "99e3dc0060c5cbe8fcd1cdb36258e2a65ca40f1566b2033b12abb1bb44dd3c30"
    ],
    [
        "https://files.pythonhosted.org/packages/5d/57/3c4b1c6f2e0cc29ba023802458ea3d2a996f87085559e4a5f2192d549532/more_itertools-11.2.1-py3-none-any.whl",
        "35a7377edd1dd6608dcb2cdf534ded55ea32d49448875ad042cd3f879fb1ded0"
    ],
    [
        "https://files.pythonhosted.org/packages/de/3d/8161f7711c017e01ac9f008dfddd9410dff3674334c233bde66e7ba65bbf/pywin32_ctypes-0.2.3-py3-none-any.whl",
        "8a1513379d709975552d202d942d9837758905c8d01eb82b8bcc30918929e7b8"
    ]
]
LEGACY_CMD = ('13fd63d3e790bd6cb7538a0239117369caac21e2c2a7de3ff17c14a647a78df8',
              '280269d9feb29c88ac69d50bac925903db00646fcf22d8e0a18fa4895e5fd753')


PINS = json.loads(Path(__file__).with_name('portable-sources.json').read_text('utf-8'))
TARGETS = ('windows-x64', 'macos-arm64', 'macos-x64', 'linux-arm64', 'linux-x64')
LEGACY_SH = ('3c48e1e04c652bf5ee59962f9cc2a1db0b2c26aa1f7f02915ced8a3ed2e61b87',
              'af9f4d7c16d94d652b1405534db9978b9868e31f905051d9405feebb43e4e348')


def default_cache():
    return Path(os.environ.get('LOCALAPPDATA') or Path.home() / '.cache') / 'TeachPro' / 'downloads'


def cached_bytes(cache, url, digest):
    """The builder only consumes local, pinned archives. Never fetch or launch them."""
    path = cache / url.rsplit('/', 1)[1]
    if path.is_symlink() or not path.is_file():
        raise FileNotFoundError(f'Missing regular file in local runtime cache: {path.name}. '
                                'Supply a verified cache or select --runtime system.')
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'SHA-256 mismatch: {path.name}. Replace the cached archive before retrying.')
    return data


def cached_archive(cache, url, digest):
    return ZipFile(io.BytesIO(cached_bytes(cache, url, digest)))


def unpack_python(data, runtime):
    """Copy only regular files from the pinned install-only tree, never extract links."""
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for item in archive:
            if not item.isfile():
                continue
            rel = Path(item.name)
            if not rel.parts or rel.parts[0] != 'python' or '..' in rel.parts or '\\' in item.name:
                raise ValueError('Unexpected runtime archive member: ' + item.name)
            dest = runtime / rel.relative_to('python')
            if not dest.resolve().is_relative_to(runtime.resolve()):
                raise ValueError('Invalid runtime path')
            dest.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(item) as source, dest.open('xb') as output:
                shutil.copyfileobj(source, output)
            dest.chmod(0o755 if item.mode & 0o111 else 0o644)


def runtime_sources(target):
    if target not in TARGETS:
        raise ValueError('Unsupported portable target: ' + str(target))
    if target == 'windows-x64':
        return SOURCES
    arch = target.split('-')[1]
    linux = target.startswith('linux-')
    packages = ['certifi']
    if linux:
        packages += ['SecretStorage', 'jeepney', 'pycparser', 'cffi-' + arch, 'cryptography-' + arch]
    return [PINS[target]] + SOURCES[1:-1] + [PINS[name] for name in packages]


def install_unix(runtime, cache, target):
    if target != host_target():
        raise ValueError('Prepare this portable course on the target operating system and architecture.')
    if target.startswith('linux-') and platform.libc_ver()[0] != 'glibc':
        raise ValueError('Portable Linux requires glibc 2.28+.')
    sources = runtime_sources(target)
    unpack_python(cached_bytes(cache, *sources[0]), runtime)
    for pair in sources[1:]:
        with cached_archive(cache, *pair) as wheel:
            wheel.extractall(runtime / 'lib/python3.13/site-packages')
    return sources


def validate_layout(runtime, target):
    # The archive hashes establish identity. These checks catch incomplete assembly.
    if target == 'windows-x64':
        required = ['python.exe', 'python314.dll', 'python314.zip', 'python314._pth',
                    'Lib/site-packages/keyring/__init__.py', 'Lib/site-packages/win32ctypes/__init__.py']
    else:
        required = ['bin/python3.13', 'lib/python3.13/http/server.py',
                    'lib/python3.13/site-packages/keyring/__init__.py',
                    'lib/python3.13/site-packages/certifi/cacert.pem']
        if target.startswith('linux-'):
            required.append('lib/python3.13/site-packages/secretstorage/__init__.py')
        if not os.access(runtime / 'bin/python3.13', os.X_OK):
            raise ValueError('Missing executable permissions on portable Python.')
    for name in required:
        path = runtime / name
        if path.is_symlink() or not path.is_file() or not path.stat().st_size:
            raise ValueError('Incomplete portable runtime: ' + name)


def install(course, cache=None, target='windows-x64'):
    if target not in TARGETS:
        raise ValueError('Unsupported portable target: ' + str(target))
    course = Path(course).resolve()
    dest = course / '.teach-portable'
    if course.is_relative_to(SKILL) or not all((course / name).is_file() for name in
                                              ('index.html', 'serve_course.py', 'COURSE.md')):
        raise ValueError('Select a built course outside the Skill directory.')
    if dest.exists() or dest.is_symlink():
        raise FileExistsError(f'Keep the existing portable runtime aside before replacing it: {dest}')
    if cache is None:
        cache = default_cache()
    cache = Path(cache).resolve()
    if cache.is_relative_to(course):
        raise ValueError('Use a cache outside the course directory.')
    with tempfile.TemporaryDirectory(dir=course, prefix='.portable-build-') as temp:
        runtime = Path(temp) / 'runtime'
        if target != 'windows-x64':
            sources = install_unix(runtime, cache, target)
        else:
            sources = SOURCES
            install_windows(runtime, cache)
        validate_layout(runtime, target)
        (runtime / 'RUNTIME-ORIGIN.json').write_text(json.dumps(sources, indent=2), encoding='ascii')
        runtime.rename(dest)
    return dest


def install_windows(runtime, cache):
    for url, digest in SOURCES:
        with cached_archive(cache, url, digest) as archive:
            archive.extractall(runtime if url.endswith('.zip') else runtime / 'Lib/site-packages')
    (runtime / 'python314._pth').write_text('python314.zip\n.\nLib/site-packages\n..\n', encoding='ascii')


def attach(course, mode, cache=None):
    if mode not in ('auto', 'system', *TARGETS):
        raise ValueError('Unknown course runtime: ' + str(mode))
    if mode == 'system':
        return mode
    target = host_target() if mode == 'auto' else mode
    try:
        if target == 'windows-x64':
            install(course, cache)
        else:
            install(course, cache, target)
        return target
    except (OSError, ValueError, tarfile.TarError, BadZipFile) as exc:
        if mode != 'auto':
            raise
        print(f'Portable runtime unavailable ({exc}). Using system Python 3.10+. '
              'For portability, supply a verified local cache and rebuild with an explicit runtime.', file=sys.stderr)
        return 'system'


def add_to_existing(course, cache=None, target=None):
    target = target or host_target()
    if target not in TARGETS:
        raise ValueError('Choose a supported desktop target.')
    system = target.split('-')[0]
    course = Path(course).resolve()
    launcher = course / FILES[system]
    content = template(system)
    if launcher.is_symlink() or (launcher.exists() and
            (not launcher.is_file() or launcher.stat().st_nlink != 1)):
        raise ValueError('Expected a regular course launcher.')
    if launcher.exists():
        old = launcher.read_bytes().replace(b'\r\n', b'\n')
        legacy = LEGACY_CMD if system == 'windows' else LEGACY_SH
        if old != content.replace(b'\r\n', b'\n') and hashlib.sha256(old).hexdigest() not in legacy:
            raise ValueError('Custom launcher detected. Preserve it and review ' + launcher.name)
    ignore = course / '.gitignore'
    if ignore.is_symlink() or (ignore.exists() and (not ignore.is_file() or ignore.stat().st_nlink != 1)):
        raise ValueError('Expected a regular course .gitignore')
    dest = install(course, cache, target)
    if not ignore.exists() or b'.teach-portable/' not in ignore.read_bytes().splitlines():
        with ignore.open('ab') as stream:
            stream.write(b'\n.teach-portable/\n')
    with tempfile.TemporaryDirectory(dir=course) as temp:
        entry = Path(temp) / launcher.name
        entry.write_bytes(content)
        if system != 'windows':
            entry.chmod(0o755)
        entry.replace(launcher)
    return dest


def main(default=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=Path)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--runtime', choices=TARGETS, default=default)
    args = parser.parse_args()
    try:
        print(add_to_existing(args.course, args.cache, args.runtime))
    except (OSError, ValueError, tarfile.TarError, BadZipFile) as error:
        parser.exit(1, str(error) + '\n')


if __name__ == '__main__':
    main()
