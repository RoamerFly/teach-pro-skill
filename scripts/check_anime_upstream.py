"""Compare the pinned offline runtime with GitHub and npm. Never install or execute a download."""
import base64
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import tarfile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / 'extensions/anime/assets/vendor/anime'
REGISTRY = 'https://registry.npmjs.org/animejs/'
REPO = 'https://github.com/juliangarnier/anime.git'


def get(url):
    with urlopen(url, timeout=25) as response:
        data = response.read(16_000_001)
        if len(data) > 16_000_000:
            raise ValueError('Unexpectedly large response')
        return data


def check():
    code = (VENDOR / 'anime.umd.min.js').read_bytes()
    pinned = re.search(rb'@version v([0-9.]+)', code[:512])[1].decode()
    latest = json.loads(get(REGISTRY + 'latest'))['version']
    meta = json.loads(get(REGISTRY + pinned))
    refs = subprocess.check_output(['git', 'ls-remote', REPO, 'HEAD', 'refs/tags/v*'],
                                   timeout=40, text=True)
    refs = {name: rev for rev, name in (line.split() for line in refs.splitlines())}
    tags = [n.removeprefix('refs/tags/v') for n in refs if re.fullmatch(r'refs/tags/v\d+\.\d+\.\d+', n)]
    github = max(tags, key=lambda v: tuple(map(int, v.split('.'))))
    tag = 'refs/tags/v' + pinned
    commit = refs.get(tag + '^{}', refs[tag])
    print(f'Installed {pinned} | npm latest {latest} | GitHub stable tag {github}')
    print(f'GitHub HEAD {refs["HEAD"]} | pinned tag {commit}')
    if meta['gitHead'] != commit or meta['version'] != pinned:
        raise ValueError('Pinned tag and npm commit disagree')
    raw = get(REGISTRY + '-/animejs-' + pinned + '.tgz')
    if 'sha512-' + base64.b64encode(hashlib.sha512(raw).digest()).decode() != meta['dist']['integrity']:
        raise ValueError('npm archive integrity mismatch')
    with tarfile.open(fileobj=io.BytesIO(raw), mode='r:gz') as package:
        for local, path in [('anime.umd.min.js', 'dist/bundles/anime.umd.min.js'), ('anime.LICENSE', 'LICENSE.md')]:
            entry = package.getmember('package/' + path)
            expected = (VENDOR / local).read_bytes()
            if not entry.isfile() or entry.size != len(expected) or package.extractfile(entry).read() != expected:
                raise ValueError('Official file differs from local copy: ' + local)
            print(local, hashlib.sha256(expected).hexdigest())
    if latest != pinned or github != pinned:
        raise SystemExit('Stable versions differ. Review release notes and rerun the gallery before updating the pin.')
    print('Verified offline bundle and license. No changes made.')


if __name__ == '__main__':
    check()
