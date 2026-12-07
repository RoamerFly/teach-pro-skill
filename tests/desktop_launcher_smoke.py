"""Exercise the shipped launcher, service, and loopback HTML under the host OS."""
from pathlib import Path
import json
import os
import platform
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
from urllib.request import urlopen

def run(course):
    parent = tempfile.TemporaryDirectory(prefix="teach-launch-")
    try:
        root = Path(parent.name) / "课程 with spaces"
        shutil.copytree(course, root)
        launcher = {"Windows": "start-course.cmd", "Linux": "start-course.sh",
                    "Darwin": "start-course.command"}[platform.system()]
        cmd = (["cmd.exe", "/d", "/c", launcher] if os.name == "nt"
               else ["/bin/sh", "./" + launcher])
        proc = subprocess.Popen(cmd + ["--no-browser", "--session-only", "--port", "0"],
                                cwd=root, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                text=True, encoding="utf-8", errors="replace",
                                env=dict(os.environ, PYTHONUNBUFFERED="1", PYTHONUTF8="1"),
                                start_new_session=os.name != "nt")
        import queue
        lines = queue.Queue()
        reader = threading.Thread(target=lambda: [lines.put(s) for s in proc.stdout], daemon=True)
        reader.start()
        try:
            while True:
                line = lines.get(timeout=20)
                if "Course ready: " in line:
                    url = line.split("Course ready: ",1)[1].strip()
                    assert url.startswith("http://127.0.0.1:")
                    with urlopen(url, timeout=5) as res:
                        assert res.status == 200 and "<html" in res.read().decode("utf8")
                    print(json.dumps(dict(system=platform.platform(), launcher=launcher,
                          python=platform.python_version(), http=200, path=root.name),ensure_ascii=False))
                    break
        finally:
            if os.name == "nt":
                subprocess.run(["taskkill","/pid",str(proc.pid),"/t","/f"],capture_output=True)
            else:
                os.killpg(proc.pid, signal.SIGTERM)
            proc.wait(timeout=10)
    finally:
        parent.cleanup()

if __name__ == "__main__":
    run(Path(sys.argv[1]).resolve())

