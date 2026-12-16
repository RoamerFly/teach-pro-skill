"""Materialize one platform entry from the documented Markdown defaults."""
from pathlib import Path
import platform
import re
import sys

TEMPLATES = Path(__file__).resolve().parents[1] / 'templates/launchers.md'
FILES = {'windows': 'start-course.cmd', 'linux': 'start-course.sh', 'macos': 'start-course.command'}


def host_system():
    return {'win32': 'windows', 'linux': 'linux', 'darwin': 'macos'}.get(sys.platform)


def host_target():
    arch = {'amd64': 'x64', 'x86_64': 'x64', 'aarch64': 'arm64', 'arm64': 'arm64'}.get(platform.machine().lower())
    system = host_system()
    if arch and system:
        return f'{system}-{arch}'
    return None


def template(system):
    name = FILES[system]
    text = TEMPLATES.read_text(encoding='utf-8')
    blocks = re.findall(r'^## ' + re.escape(name) + r'\n\n```(?:bat|sh)\n(.*?)^```$', text, re.M | re.S)
    if len(blocks) != 1 or 'serve_course' not in blocks[0]:
        raise ValueError('Expected one complete startup template for ' + name)
    code = blocks[0].replace('\n', '\r\n') if system == 'windows' else blocks[0]
    return code.encode('utf-8')


def write_entry(course, system=None):
    system = system or host_system()
    if system not in FILES:
        raise ValueError('Choose a target desktop system: windows, macos or linux.')
    path = Path(course) / FILES[system]
    data = template(system)
    with path.open('xb') as output:
        output.write(data)
    if system != 'windows':
        path.chmod(0o755)
    return path
