"""Shared template rendering and deployment of a course's local services."""
from __future__ import annotations

from pathlib import Path
import re
import shutil
from launchers import write_entry

SKILL = Path(__file__).resolve().parents[1]


def render(template: str, values: dict[str, str]) -> str:
    text = (SKILL / 'templates' / template).read_text(encoding='utf-8')
    return re.sub(r'\{\{([A-Z_]+)\}\}', lambda match: values.get(match[1], ''), text)


def install_runtime(output: Path, course_slug: str, system=None) -> None:
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', course_slug):
        raise ValueError('Expected a dash-case course slug')
    assets = output / 'assets'
    assets.mkdir()
    for name in ('style.css', 'course.js', 'sync.js', 'interactive.css', 'interactive.js', 'homework.js', 'homework.css', 'tutor.js', 'tutor-settings.js', 'tutor-markdown.js'):
        shutil.copy2(SKILL / 'assets' / name, assets / name)
    shutil.copytree(SKILL / 'assets/vendor', assets / 'vendor', ignore=shutil.ignore_patterns('__pycache__', '*.pyc', 'anime'))
    for name in ('serve_course.py', 'tutor_chat.py', 'credential_store.py'):
        shutil.copy2(SKILL / 'assets' / name, output / name)
    launcher = write_entry(output, system)
    shutil.copy2(SKILL / 'templates/course.gitignore', output / '.gitignore')
    settings = (SKILL / 'assets/course-settings.html').read_text(encoding='utf-8')
    settings = settings.replace('<body class="settings-page">', f'<body class="settings-page" data-course-key="{course_slug}" data-course-launcher="{launcher.name}">')
    (output / 'settings.html').write_text(settings, encoding='utf-8')
