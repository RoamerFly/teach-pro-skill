"""Build offline previews from the author files used in a normal course."""
from html import escape
import json
import re
from pathlib import Path
from scene_v2 import compile_scene

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "template-library"


def page(title, content, prefix="../../", styles=(), scripts=()):
    css = [prefix + "assets/" + name + ".css" for name in ("style", "interactive", "learning-view")]
    links = "".join(f'<link rel="stylesheet" href="{escape(name)}">' for name in [*css, *styles])
    js = "".join(f'<script src="{escape(name)}"></script>' for name in scripts)
    return ('<!doctype html><html lang="zh-CN" data-theme="auto"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{escape(title)}</title>{links}</head><body><main class="reference-gallery">'
            + content + "</main>" + js + "</body></html>")


def build():
    directory = LIB / "showcases"
    cards = []
    for source in sorted(directory.glob("*.json")):
        spec = json.loads(source.read_text("utf8"))
        if spec["version"] != 2:
            continue
        title = escape(spec["goal"])
        figure = compile_scene(source.stem, spec)
        scripts = ["../../assets/interactive.js", "../../assets/learning-view.js"]
        (directory / (source.stem + ".html")).write_text(
            page(spec["goal"], '<a href="index.html">全部图解</a>' + figure, scripts=scripts), "utf8")
        svg = re.search(r"<svg\b.*?</svg>", figure, re.S)[0]
        preview = re.sub(r' data-draw="[^"]*"', '', svg)
        cards.append(f'<li><a href="{source.stem}.html"><span class="gallery-plate" aria-hidden="true">{preview}</span>'
                     f'<strong>{title}</strong></a><p>{escape(spec["views"][0]["label"])}</p></li>')
    originals = []
    for source in sorted(directory.glob("curated/local-*/component.json")):
        meta = json.loads(source.read_text("utf8"))
        case = source.parent
        fragment = (case / "fragment.html").read_text("utf8").replace("{{instance}}", "reference")
        after = "".join(f"<h2>{label}</h2><p>{escape(meta[key])}</p>" for label, key in (
            ("读图与适用条件", "design"), ("迁移到其他领域", "transfer")))
        link = '<a href="../../index.html">全部图解</a>'
        (case / "demo.html").write_text(page(meta["title"], link + fragment + after, "../../../../",
            ["component.css"], ["../../../../assets/interactive.js", "component.js"]), "utf8")
        relative = case.relative_to(directory).as_posix()
        image = f'<img src="{relative}/preview.png" alt="" loading="lazy">' if (case / "preview.png").is_file() else ""
        originals.append(f'<li><a href="{relative}/demo.html">{image}<strong>{escape(meta["title"])}</strong></a>'
                         f'<p>{escape(meta["mechanism"])} · {escape(meta["goal"])}</p></li>')
    catalog = ('<h1>教学图解选读</h1><nav aria-label="筛选图解" hidden data-gallery-filter>'
               '<button type="button" data-kind="all" aria-pressed="true">全部</button> '
               '<button type="button" data-kind="original" aria-pressed="false">原创操作</button> '
               '<button type="button" data-kind="scene" aria-pressed="false">声明式图解</button></nav>'
               '<section data-family="original"><h2>直接操作与推理</h2><ul class="gallery-plates">'
               + "".join(originals) + '</ul></section><section data-family="scene"><h2>参数与状态图解</h2>'
               '<ul class="gallery-plates">' + "".join(cards) + '</ul></section>')
    (directory / "index.html").write_text(page("教学图解选读", catalog, scripts=["gallery.js"]), "utf8")


if __name__ == "__main__":
    build()
