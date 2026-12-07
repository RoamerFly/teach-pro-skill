"""Compile local declarative learning views. All learner-visible strings are text."""
from html import escape
import json
import re
from math import isfinite
from design_patterns import catalog
from scene_v2 import compile_scene

MARKER = re.compile(r'<!-- learning-view: ([a-z][a-z0-9-]{0,63}) -->')


def label(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("A learning view needs meaningful text")
    return escape(value, quote=True)


def coordinate(value):
    if type(value) not in (int, float) or not isfinite(value) or not 0 <= value <= 100:
        raise ValueError("View coordinates must be finite percentages between 0 and 100")
    return str(value)


def quantity(expression, inputs, depth=0):
    if depth > 12:
        raise ValueError("Numeric expression exceeds nesting limit")
    if isinstance(expression, str):
        expression = inputs[expression]
    if type(expression) in (float, int) and isfinite(expression):
        return expression
    if isinstance(expression, list) and len(expression) == 3:
        op, left, right = expression
        a = quantity(left, inputs, depth + 1)
        b = quantity(right, inputs, depth + 1)
        if op == "+": return a + b
        if op == "-": return a - b
        if op == "*": return a * b
    raise ValueError("Expected a number, parameter or binary arithmetic operation")


def drawing(items, inputs):
    shapes = []
    fields = {"line": ("x1", "y1", "x2", "y2"), "circle": ("cx", "cy", "r"),
              "rect": ("x", "y", "width", "height")}
    for item in items:
        tag = item["shape"]
        if tag not in fields or item["role"] not in ("context", "current", "result"):
            raise ValueError("Unknown geometry or visual role")
        attrs = " ".join(f'{k}="{coordinate(quantity(item[k], inputs))}"' for k in fields[tag])
        shapes.append(f'<{tag} class="view-{item["role"]}" {attrs}><title>{label(item["label"])}</title></{tag}>')
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + "".join(shapes) + '</svg>' if shapes else ''


def compile_views(body, lesson, read):
    seen = set()
    def replace(match):
        key = match[1]
        if key in seen:
            raise ValueError("Repeated learning view: " + key)
        seen.add(key)
        raw = read(f"views/{lesson}/{key}.json")
        if len(raw.encode("utf8")) > 128 * 1024:
            raise ValueError(f"views/{key}: scene exceeds 128 KiB")
        def unique(pairs):
            result = {}
            for name, value in pairs:
                if name in result:
                    raise ValueError(f"views/{key}: duplicate key {name}")
                result[name] = value
            return result
        try:
            spec = json.loads(raw, object_pairs_hook=unique)
        except RecursionError as exc:
            raise ValueError(f"views/{key}: JSON nesting exceeds parser capacity") from exc
        if not isinstance(spec, dict):
            raise ValueError(f"views/{key}: expected a scene object")
        if spec.get("version") == 2:
            if set(spec.get("patterns", [])) - catalog().keys():
                raise ValueError(f"views/{key}: unknown pattern")
            return compile_scene(key, spec)
        if spec.get("version") != 1 or not spec.get("states"):
            raise ValueError("Expected learning view v1 with at least one state")
        if spec.get("patterns") and set(spec["patterns"]) - catalog().keys():
            raise ValueError("Unknown referenced pattern")
        frames = []
        for state in spec["states"]:
            inputs = state.get("values", {})
            if any(type(v) not in (int, float) or not isfinite(v) for v in inputs.values()):
                raise ValueError("State inputs require finite numbers")
            explanation = re.sub(r"\{([a-z][a-z0-9_]*)\}", lambda m: str(quantity(m[1], inputs)),
                                 label(state["explanation"]))
            frames.append('<section data-view-state><h4>' + label(state["name"]) + '</h4>'
                          + drawing(state.get("geometry", spec.get("geometry", [])), inputs) + '<p>' + explanation + '</p></section>')
        return (f'<figure class="learning-view" data-view-kind="scene" id="view-{key}"><figcaption>{label(spec["goal"])}</figcaption>'
                + "".join(frames) + '</figure>')
    result = MARKER.sub(replace, body)
    if '<!-- learning-view:' in result:
        raise ValueError("Invalid learning view marker")
    return result
