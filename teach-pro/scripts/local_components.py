"""Install reviewed local author code, scoped by component type and page instance."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from hashlib import sha256

SKILL = Path(__file__).resolve().parents[1]
ANIME = Path('assets/vendor/anime')
RUNTIME = {
    'anime.umd.min.js': '9df840054841d06180fd6c745210647316baaef08b63b066497c38c4590defd2',
    'anime.LICENSE': '3f3e835a9952cfc2a6ca836fb95b3257c981f24fa3ef51249055acb09931897b',
}


def anime_files():
    files = {}
    for name, expected in RUNTIME.items():
        path = SKILL / ANIME / name
        if not path.is_file():
            raise ValueError('未安装完整的 Anime.js 扩展。将 teach-pro-anime.zip 解压到 SKILL.md 所在目录，'
                             '或用原生控件实现相同的分步观察。')
        data = path.read_bytes()
        if sha256(data).hexdigest() != expected:
            raise ValueError(f'Anime.js 扩展文件校验失败，请重新解压匹配的扩展包：{name}')
        files[name] = data
    return files


def install_anime(course):
    files = anime_files()
    target = Path(course) / ANIME
    if target.is_symlink() or not target.resolve().is_relative_to(Path(course).resolve()):
        raise ValueError('Anime.js 资源目录应位于当前课程内。')
    target.mkdir(parents=True, exist_ok=True)
    for name, data in files.items():
        dest = target / name
        if dest.is_symlink() or (dest.exists() and dest.read_bytes() != data):
            raise ValueError(f'已有不同的动效文件，请先核对：{name}')
        if not dest.exists():
            dest.write_bytes(data)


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
            if 'anime' not in scripts:
                install_anime(course)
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


if __name__ == '__main__':
    try:
        anime_files()
    except ValueError as exc:
        print(json.dumps({'anime': False, 'detail': str(exc)}, ensure_ascii=False))
    else:
        print(json.dumps({'anime': True, 'version': '5.1.0'}))
