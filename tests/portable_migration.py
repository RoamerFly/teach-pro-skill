"""Build a new course and exercise it on a fresh runner without Python on PATH."""
import json
import os
from pathlib import Path
import queue
import signal
import subprocess
import sys
import tarfile
import tempfile
import threading
from urllib.request import Request, build_opener, ProxyHandler

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
from launchers import FILES, host_target, host_system
from render_planned_course import render_with_report

ARCHIVE = Path('course.tar.gz')
HTTP = build_opener(ProxyHandler({}))


def prepare(folder):
    target = host_target()
    assert target
    root, report = render_with_report(SKILL / 'references/examples/recipe-ratios',
                                      folder / 'original', runtime=target)
    assert report['runtime'] == target
    assert [x.name for x in root.glob('start-course.*')] == [report['launcher']]
    with tarfile.open(ARCHIVE, 'w:gz', compresslevel=2) as archive:
        archive.add(root, arcname='course')
    print(target, report['launcher'], ARCHIVE.stat().st_size, 'bytes')


def check_service(root, restart):
    entry = root / FILES[host_system()]
    cmd = ([os.environ['COMSPEC'], '/d', '/c', entry.name] if os.name == 'nt' else [str(entry)])
    env = dict(os.environ, PATH=str(root / 'empty'), PYTHONHOME='', PYTHONPATH='',
               HTTPS_PROXY='http://127.0.0.1:1', HTTP_PROXY='http://127.0.0.1:1')
    process = subprocess.Popen(cmd + ['--no-browser', '--port', '0'], cwd=root, env=env,
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                               text=True, encoding='utf-8', errors='replace', start_new_session=os.name != 'nt')
    lines = queue.Queue()
    reader = threading.Thread(target=lambda: [lines.put(line) for line in process.stdout], daemon=True)
    reader.start()
    try:
        while True:
            line = lines.get(timeout=30)
            print(line.strip(), flush=True)
            if 'Course ready: ' in line:
                url = line.split('Course ready: ', 1)[1].strip()
                break
        assert url.startswith('http://127.0.0.1:')
        for path in ('', 'settings.html'):
            with HTTP.open(url + path, timeout=5) as response:
                assert b'<html' in response.read()
        assert json.load(HTTP.open(url+'api/health', timeout=5))['ok']
        lesson = next((root/'lessons').glob('*.html')).stem
        endpoint = url+'api/submissions/'+lesson
        fields = {'sample': '迁移测试'}
        if not restart:
            request = Request(endpoint, data=json.dumps({'fields': fields}).encode(),
                              headers={'Content-Type': 'application/json'})
            with HTTP.open(request, timeout=5) as response:
                assert response.status == 200
        assert json.load(HTTP.open(endpoint, timeout=5))['fields'] == fields
        assert not (root / '.teach-runtime').exists()
    finally:
        if process.poll() is None:
            if os.name == 'nt':
                subprocess.run(['taskkill', '/pid', str(process.pid), '/t', '/f'], capture_output=True)
            else:
                os.killpg(process.pid, signal.SIGTERM)
        process.wait(timeout=10)
        reader.join(5)


def verify(folder):
    with tarfile.open(ARCHIVE) as archive:
        archive.extractall(folder, filter='data')
    root = folder / '课程 with spaces'
    (folder / 'course').rename(root)
    # Only the isolated restore test imports bundled packages, never the Skill builder.
    check = root / 'verify_dependencies.py'
    check.write_text('''import http.server, keyring, ssl, sys
from pathlib import Path
assert Path(sys.prefix).resolve() == Path(".teach-portable").resolve()
if sys.platform == "win32":
    import win32ctypes, keyring.backends.Windows
else:
    import certifi
    assert ssl.create_default_context(cafile=certifi.where()).get_ca_certs()
    if sys.platform == "darwin":
        import keyring.backends.macOS
    else:
        import secretstorage, keyring.backends.SecretService
        from cryptography.hazmat.primitives.ciphers import Cipher
''', encoding='utf-8')
    executable = root / '.teach-portable' / ('python.exe' if os.name == 'nt' else 'bin/python3.13')
    subprocess.run([str(executable), '-I', '-B', check.name], cwd=root, check=True, timeout=45)
    check.unlink()
    check_service(root, False)
    moved = folder / '再次迁移 after writing'
    root.rename(moved)
    check_service(moved, True)
    print(host_target(), 'isolated startup, HTTP, save, relocation and restore passed')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        {'build': prepare, 'verify': verify}[sys.argv[1]](Path(tmp))
