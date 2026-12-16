"""Attach the pinned Windows x64 embeddable Python and keyring to a desktop course."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile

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
LEGACY_CMD = '13fd63d3e790bd6cb7538a0239117369caac21e2c2a7de3ff17c14a647a78df8'


def cached_archive(cache, url, digest):
    path = cache / url.rsplit('/', 1)[1]
    if path.exists():
        data = path.read_bytes()
    else:
        with urlopen(url, timeout=30) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'SHA-256 mismatch: {path.name}. Remove this cached archive and retry.')
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            verified = Path(tmp) / path.name
            verified.write_bytes(data)
            verified.replace(path)
    return ZipFile(io.BytesIO(data))


def install(course, cache=None):
    course = Path(course).resolve()
    dest = course / '.teach-portable'
    if course.is_relative_to(SKILL) or not all((course / name).is_file() for name in
                                              ('index.html', 'serve_course.py', 'COURSE.md')):
        raise ValueError('Select a built course outside the Skill directory.')
    if dest.exists() or dest.is_symlink():
        raise FileExistsError(f'Keep the existing portable runtime aside before replacing it: {dest}')
    if cache is None:
        cache = Path(os.environ.get('LOCALAPPDATA') or Path.home() / '.cache') / 'TeachPro' / 'downloads'
    if Path(cache).resolve().is_relative_to(course):
        raise ValueError('Use a cache outside the course directory.')
    with tempfile.TemporaryDirectory(dir=course, prefix='.portable-build-') as temp:
        runtime = Path(temp) / 'runtime'
        for url, digest in SOURCES:
            with cached_archive(cache, url, digest) as archive:
                archive.extractall(runtime if url.endswith('.zip') else runtime / 'Lib/site-packages')
        (runtime / 'python314._pth').write_text('python314.zip\n.\nLib/site-packages\n..\n', encoding='ascii')
        (runtime / 'RUNTIME-ORIGIN.json').write_text(json.dumps(SOURCES, indent=2), encoding='ascii')
        if sys.platform == 'win32':
            subprocess.run([str(runtime / 'python.exe'), '-X', 'utf8', '-B', '-c',
                            'import ssl, http.server, keyring, win32ctypes, importlib.metadata as m; '
                            'assert m.version("keyring") == "25.7.0"'],
                           cwd=runtime, check=True, timeout=20)
        runtime.rename(dest)
    return dest


def attach(course, mode, cache=None):
    if mode not in ('auto', 'system', 'windows-x64'):
        raise ValueError('Unknown course runtime: ' + str(mode))
    if mode == 'system' or (mode == 'auto' and sys.platform != 'win32'):
        return 'system'
    try:
        install(course, cache)
        return 'windows-x64'
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        if mode != 'auto':
            raise
        print(f'Windows portable runtime unavailable ({exc}). Using system Python 3.10+. '
              'Run portable_windows.py on the course before copying it to a PC without Python.', file=sys.stderr)
        return 'system'


def add_to_existing(course, cache=None):
    """Upgrade only the known stock launcher. Keep course-specific services intact."""
    launcher = course / 'start-course.cmd'
    template = (SKILL / 'assets/start-course.cmd').read_bytes()
    if launcher.is_symlink() or not launcher.is_file() or launcher.stat().st_nlink != 1:
        raise ValueError('Expected an existing start-course.cmd')
    old = launcher.read_bytes().replace(b'\r\n', b'\n')
    if old != template.replace(b'\r\n', b'\n') and hashlib.sha256(old).hexdigest() != LEGACY_CMD:
        raise ValueError('Custom launcher detected. Preserve it and review start-course.cmd before upgrading.')
    ignore = course / '.gitignore'
    if ignore.is_symlink() or (ignore.exists() and (not ignore.is_file() or ignore.stat().st_nlink != 1)):
        raise ValueError('Expected a regular course .gitignore')
    dest = install(course, cache)
    if not ignore.exists() or b'.teach-portable/' not in ignore.read_bytes().splitlines():
        with ignore.open('ab') as stream:
            stream.write(b'\n.teach-portable/\n')
    launcher.write_bytes(template)
    return dest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=Path)
    parser.add_argument('--cache', type=Path)
    args = parser.parse_args()
    try:
        print(add_to_existing(args.course, args.cache))
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        parser.exit(1, str(error) + '\n')
