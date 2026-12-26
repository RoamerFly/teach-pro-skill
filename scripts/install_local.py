"""Install this checkout's committed Teach Pro + motion extension into the local Codex profile."""
from datetime import datetime
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile

import build_release


def inspect(path, expected):
    actual = {p.relative_to(path).as_posix(): sha256(p.read_bytes()).hexdigest()
              for p in path.rglob('*') if p.is_file()}
    if actual != expected:
        raise ValueError('Installed files differ from the two archives')
    config = (path / 'agents/openai.yaml').read_text(encoding='utf8')
    if not re.search(r'(?m)^\s*allow_implicit_invocation:\s*false\s*$', config):
        raise ValueError('Manual trigger policy is missing')
    result = subprocess.check_output([sys.executable, '-I', '-X', 'utf8', '-B', 'scripts/local_components.py'],
                                     cwd=path, timeout=30)
    probe = json.loads(result)
    if probe.get('anime') is not True:
        raise ValueError('Anime.js probe failed')
    return probe


def install(home):
    home = Path(home).expanduser().resolve()
    skills, storage = home / 'skills', home / 'teach-pro-backups'
    target = skills / 'teach-pro'
    for path in (skills, storage, target):
        if path.is_symlink() or path.resolve() != path:
            raise ValueError('Expected a local directory, found a redirected path: ' + str(path))
    if target.exists() and 'name: teach-pro' not in (target / 'SKILL.md').read_text(encoding='utf8').splitlines():
        raise ValueError('Existing folder is not Teach Pro')
    skills.mkdir(exist_ok=True, parents=True)
    storage.mkdir(exist_ok=True)
    backup = storage / datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    with tempfile.TemporaryDirectory(dir=home, prefix='.teach-install-') as tmp:
        root = Path(tmp)
        manifest = build_release.build(root)
        staged = root / 'teach-pro'
        expected = {}
        for key in ('archive', 'extension'):
            part = manifest[key]
            file = root / part['file']
            if sha256(file.read_bytes()).hexdigest() != part['sha256']:
                raise ValueError('Archive integrity mismatch')
            with ZipFile(file) as z:
                for n in z.namelist():
                    expected[n.removeprefix('teach-pro/')] = sha256(z.read(n)).hexdigest()
                z.extractall(root if key == 'archive' else staged)
        inspect(staged, expected)
        if target.exists():
            target.rename(backup)
        try:
            staged.rename(target)
            probe = inspect(target, expected)
        except BaseException:
            if not staged.exists() and target.exists():
                target.rename(staged)
            if backup.exists():
                backup.rename(target)
            raise
        return dict(target=str(target), backup=str(backup) if backup.exists() else None,
                    commit=manifest['source_revision'], manual=True, files=len(expected),
                    core_sha256=manifest['archive']['sha256'], addon_sha256=manifest['extension']['sha256'],
                    **probe)


if __name__ == '__main__':
    print(json.dumps(install(os.environ.get('CODEX_HOME') or Path.home() / '.codex'), ensure_ascii=False, indent=2))
