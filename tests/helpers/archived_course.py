"""Materialize a compatibility fixture from local history, outside public sources."""
import io
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
REF = '5b5b0b2cd5d33cf6dda587d47ba0cae5f5a80d0a'
PATH = 'example/agent-security'


def available():
    return subprocess.run(['git', 'cat-file', '-e', f'{REF}:{PATH}'], cwd=ROOT,
                          capture_output=True).returncode == 0


def extract(folder):
    if not available():
        raise RuntimeError('Compatibility test needs a full Git clone.')
    data = subprocess.check_output(['git', 'archive', '--format=zip', REF, '--', PATH], cwd=ROOT)
    with ZipFile(io.BytesIO(data)) as archive:
        archive.extractall(folder)
    return Path(folder) / PATH


if __name__ == '__main__':
    extract(sys.argv[1])
