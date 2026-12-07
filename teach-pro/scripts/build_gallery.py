"""Regenerate the bundled offline previews from the same compiler used by course pages."""
from html import escape
import json
import re
from pathlib import Path
from scene_v2 import compile_scene

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "template-library"


def build():
    css = ''.join(f'<link rel="stylesheet" href="../../assets/{name}.css">' for name in ('style','interactive','learning-view'))
    scripts = ''.join(f'<script src="../../assets/{name}.js"></script>' for name in ('interactive','learning-view'))
    cards = []
    def page(title, content, interactive=True):
        return ('<!doctype html><html lang="zh-CN" data-theme="auto"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1">'
                f'<title>{escape(title)}</title>{css}</head><body><main class="reference-gallery">'
                + content + '</main>'+(scripts if interactive else '')+'</body></html>')
    directory = LIB / 'showcases'
    for source in sorted(directory.glob('*.json')):
        spec = json.loads(source.read_text('utf8'))
        if spec['version'] != 2:
            continue
        title = escape(spec['goal'])
        figure = compile_scene(source.stem,spec)
        (directory / (source.stem+'.html')).write_text(page(spec['goal'], '<a href="index.html">全部图解</a>'+figure),'utf8')
        # This is the compiler's own initial graphic, without interactive bindings.
        svg = re.search(r"<svg\b.*?</svg>", figure, re.S)[0]
        preview = re.sub(r' data-draw="[^"]*"', '', svg)
        cards.append(f'<li><a href="{source.stem}.html"><span class="gallery-plate" aria-hidden="true">{preview}</span>'
                     f'<strong>{title}</strong></a><p>{escape(spec["views"][0]["label"])}</p></li>')
    (directory/'index.html').write_text(page('教学图解选读','<h1>教学图解选读</h1><ul class="gallery-plates">'+''.join(cards)+'</ul>',False),'utf8')


if __name__ == '__main__':
    build()
