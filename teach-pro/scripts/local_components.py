"""Install reviewed local author code, scoped by component type and page instance."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil

MARKER = re.compile(r'<!-- component: (local-[a-z][a-z0-9-]{0,48}) ([a-z][a-z0-9-]{0,48}) -->')


class Fragment(HTMLParser):
    def __init__(self):
        super().__init__()
        self.roots = []
        self.ids = []
        self.text = []

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag in ('script','style','iframe','link','object','embed') or any(k.startswith('on') for k in attrs):
            raise ValueError('Place reviewed scripts/styles in their local component files')
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if 'data-interactive' in attrs:
            self.roots.append((attrs['data-interactive'], attrs.get('id')))

    def handle_data(self, data):
        self.text.append(data.strip())


def assemble(body, read, course):
    seen = set()
    fragment_ids = set()
    styles, scripts = {}, {}
    def replace(match):
        kind, instance = match.groups()
        prefix = 'components/' + kind + '/'
        meta = json.loads(read(prefix + 'component.json'))
        if instance in seen or meta.get('type') != kind or meta.get('version') != 1:
            raise ValueError(f'Invalid component identity: {kind}/{instance}')
        seen.add(instance)
        for field in ('goal', 'inputs', 'outputs', 'initial', 'checks', 'fallback'):
            if field not in meta or meta[field] is None or meta[field] == '':
                raise ValueError(f'{kind}: missing {field}')
        fragment = read(prefix + 'fragment.html').replace('{{instance}}', instance)
        parser = Fragment()
        parser.feed(fragment)
        if parser.roots != [(kind, instance)] or len(parser.ids) != len(set(parser.ids)) or not any(parser.text):
            raise ValueError(f'{instance}: expected one matching root, unique IDs and static text')
        if fragment_ids.intersection(parser.ids):
            raise ValueError(f'{instance}: repeated fragment ID; prefix local IDs with {{{{instance}}}}')
        fragment_ids.update(parser.ids)
        assets = meta.get('assets')
        if not isinstance(assets, list) or 'component.js' not in assets:
            raise ValueError(f'{prefix}component.json: list component.js in assets; add component.css if used')
        if not all(name in ('component.js', 'component.css') for name in assets) or len(assets) != len(set(assets)):
            raise ValueError(f'{prefix}component.json: assets accepts component.js and component.css once each')
        motion = meta.get('motion')
        if motion is not None and motion != 'anime':
            raise ValueError(f'{prefix}component.json: expected motion "anime"')
        if motion:
            vendor = Path('assets/vendor/anime')
            target = Path(course) / vendor
            if not target.exists():
                shutil.copytree(Path(__file__).resolve().parents[1] / vendor, target)
            scripts['anime'] = '<script src="../assets/vendor/anime/anime.umd.min.js"></script>'
        for filename in assets:
            asset = 'assets/components/' + kind + '/' + filename
            destination = Path(course) / asset
            content = read(prefix + filename)
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text(content, encoding='utf8')
            if filename.endswith('.css'):
                styles[asset] = f'<link rel="stylesheet" href="../{asset}">'
            else:
                scripts[asset] = f'<script src="../{asset}"></script>'
        return fragment
    result = MARKER.sub(replace,body)
    if '<!-- component:' in result:
        raise ValueError('Invalid local component marker')
    return result, '\n'.join(styles.values()), '\n'.join(scripts.values())
