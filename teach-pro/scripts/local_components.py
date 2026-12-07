"""Install reviewed local author code, scoped by component type and page instance."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re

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
        assets = meta.get('assets')
        if not isinstance(assets, list) or len(assets) != len(set(assets)):
            raise ValueError(f'{kind}: invalid or duplicate assets')
        for filename in assets:
            if filename not in ('component.css', 'component.js'):
                raise ValueError('Expected local component.css or component.js')
            asset = 'assets/components/' + kind + '/' + filename
            destination = Path(course) / asset
            content = read(prefix + filename)
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text(content, encoding='utf8')
            if filename.endswith('.css'):
                styles[asset] = f'<link rel="stylesheet" href="../{asset}">'
            else:
                scripts[asset] = f'<script src="../{asset}"></script>'
        if 'component.js' not in meta['assets']:
            raise ValueError(f'{kind}: missing registration script')
        return fragment
    result = MARKER.sub(replace,body)
    if '<!-- component:' in result:
        raise ValueError('Invalid local component marker')
    return result, '\n'.join(styles.values()), '\n'.join(scripts.values())
