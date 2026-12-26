"""Preview or update shared course UI assets, with a local backup and rollback."""
from __future__ import annotations
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import shutil
from uuid import uuid4

SKILL = Path(__file__).resolve().parents[1]
NAMES = ('style.css', 'course.js', 'sync.js', 'interactive.js', 'interactive.css', 'homework.js', 'homework.css', 'tutor.js')


OPTIONAL = ('tutor-settings.js', 'tutor-markdown.js', 'learning-view.js', 'learning-view.css')


def digest(data):
    return sha256(data).hexdigest()


# Only replace recognized stock servers. Custom launchers and servers stay local.
SERVICE = 'serve_course.py'
SYNC_SERVICE = '11bfe2285878a443f75ffcb43125b8979072c584c4c3f8c08461ede46144e365'
OLD_SERVICE = '9eba37f03024e24888da84c61f1df7e6b9f30d65d0540834be5360175bef9e2f'


def destination(root, name):
    return root / name if name == SERVICE else root / 'assets' / name


def checked(course):
    if course.is_symlink():
        raise ValueError('Course root must be a real directory')
    root = course.resolve()
    if root.is_relative_to(SKILL) or not (root / 'COURSE.md').is_file():
        raise ValueError('Select an existing course workspace outside the Skill')
    for folder in ('assets', '.teach-asset-backups'):
        if (root / folder).is_symlink() or not (root / folder).resolve().is_relative_to(root):
            raise ValueError('Course asset and backup directories must stay inside the workspace')
    for name in NAMES + OPTIONAL + (SERVICE,):
        target = destination(root, name)
        if target.is_symlink():
            raise ValueError('Refusing symlink asset: ' + name)
    return root


def upgrade(course, apply=False):
    root = checked(Path(course))
    assets = NAMES + tuple(n for n in OPTIONAL if (root / 'assets' / n).is_file())
    changed = [name for name in assets if not (root / 'assets' / name).exists()
               or (root / 'assets' / name).read_bytes() != (SKILL / 'assets' / name).read_bytes()]
    result = {'mode': 'apply' if apply else 'preview', 'files': changed,
              'preserved': 'lesson HTML, save keys, records, chats, settings and credentials'}
    server = root / SERVICE
    if server.is_file() and server.read_bytes() != (SKILL / 'assets' / SERVICE).read_bytes():
        if server.stat().st_nlink == 1 and digest(server.read_bytes().replace(b'\r\n', b'\n')) in (OLD_SERVICE, SYNC_SERVICE):
            changed.append(SERVICE)
        else:
            result['service_warning'] = '已保留自定义或其他版本的课程服务，请核对其逐题同步能力。'
    if not apply or not changed:
        return result
    backup_id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '-' + uuid4().hex[:8]
    backup = root / '.teach-asset-backups' / backup_id
    backup.mkdir(parents=True)
    manifest = {}
    for name in changed:
        target = destination(root, name)
        old = target.read_bytes() if target.exists() else None
        new = (SKILL / 'assets' / name).read_bytes()
        if old is not None:
            (backup / name).write_bytes(old)
        manifest[name] = {'old_sha256': digest(old) if old is not None else None, 'new_sha256': digest(new)}
    (backup / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    (root / 'assets').mkdir(exist_ok=True)
    for name in changed:
        shutil.copy2(SKILL / 'assets' / name, destination(root, name))
    result['backup'] = backup_id
    return result


def rollback(course, backup_id):
    root = checked(Path(course))
    if not backup_id or any(c not in '0123456789TZabcdef-' for c in backup_id):
        raise ValueError('Use the backup identifier returned by --apply')
    backup = root / '.teach-asset-backups' / backup_id
    if backup.is_symlink() or not backup.resolve().is_relative_to(root / '.teach-asset-backups'):
        raise ValueError('Invalid backup directory')
    manifest = json.loads((backup / 'manifest.json').read_text(encoding='utf-8'))
    if not isinstance(manifest, dict) or not manifest or set(manifest) - set(NAMES + OPTIONAL + (SERVICE,)):
        raise ValueError('Invalid backup manifest')
    for name, info in manifest.items():
        target = destination(root, name)
        if not target.is_file() or digest(target.read_bytes()) != info['new_sha256']:
            raise ValueError('Asset changed after upgrade; preserve it before rollback: ' + name)
        if info['old_sha256'] is not None:
            saved = backup / name
            if saved.is_symlink() or digest(saved.read_bytes()) != info['old_sha256']:
                raise ValueError('Backup validation failed: ' + name)
    for name, info in manifest.items():
        target = destination(root, name)
        if info['old_sha256'] is None:
            target.unlink()
        else:
            shutil.copy2(backup / name, target)
    return {'mode': 'rollback', 'files': list(manifest), 'backup': backup_id}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=Path)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument('--apply', action='store_true')
    actions.add_argument('--rollback', metavar='BACKUP_ID')
    args = parser.parse_args()
    try:
        print(json.dumps(rollback(args.course, args.rollback) if args.rollback else upgrade(args.course, args.apply), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError) as error:
        parser.exit(2, f'{type(error).__name__}: {error}\n')
