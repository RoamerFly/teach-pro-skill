"""Validated numeric scenes. Author strings are escaped at their HTML/SVG boundary."""
from html import escape
from decimal import Decimal, ROUND_HALF_UP
import json
import math
import operator
import re

NAME = re.compile(r"[a-z][a-z0-9_]{0,39}\Z")
REF = re.compile(r"\{([a-z][a-z0-9_]*)\}")
OPS = {"+": operator.add, "-": operator.sub, "*": operator.mul, "/": operator.truediv,
       "min": min, "max": max, "lt": lambda a,b: int(a < b), "eq": lambda a,b: int(a == b),
       "abs": abs, "sqrt": math.sqrt, "if": lambda flag,a,b: a if flag else b}
FIELDS = {"rect": "x y width height", "circle": "cx cy r", "line": "x1 y1 x2 y2",
          "text": "x y", "polyline": "", "polygon": "", "path": ""}
ROLES = {"context", "current", "result", "guide", "label"}
ARITY = {op: (1 if op in ("abs", "sqrt") else 3 if op == "if" else 2) for op in OPS}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def finite(value):
    require(type(value) in (int, float) and abs(value) <= 1e12 and math.isfinite(value),
            "Expected a finite number in the supported range")
    return value


def safe_text(value):
    require(isinstance(value, str) and value.strip(), "Expected nonempty author text")
    return escape(value, quote=True)


def fmt(value):
    rounded = Decimal(float(finite(value))).quantize(Decimal("0.000001"), rounding=ROUND_HALF_UP)
    return format(rounded, "f").rstrip("0").rstrip(".") if rounded else "0"


def refs(expr, depth=0):
    require(depth <= 12, "Expression depth exceeds 12")
    if isinstance(expr, str):
        require(NAME.fullmatch(expr), "Invalid variable name: " + expr)
        return {expr}
    if not isinstance(expr, list):
        finite(expr)
        return set()
    require(expr and isinstance(expr[0], str) and expr[0] in OPS and
            len(expr) == 1 + ARITY[expr[0]], "Invalid operator or arity")
    return set().union(*(refs(child, depth + 1) for child in expr[1:]))


def evaluate(expr, values):
    if isinstance(expr, str):
        return values[expr]
    if not isinstance(expr, list):
        return finite(expr)
    op, *args = expr
    if op == "if":
        return evaluate(args[1] if evaluate(args[0], values) else args[2], values)
    try:
        return finite(OPS[op](*(evaluate(a, values) for a in args)))
    except ArithmeticError as exc:
        raise ValueError(f"Invalid arithmetic for {op}") from exc


def order(inputs, derived):
    require(isinstance(derived, dict) and len(derived) <= 64, "Too many derived values")
    require(not set(inputs) & set(derived), "Duplicate variable")
    known = set(inputs)
    pending = {k: refs(v) for k, v in derived.items()}
    result = []
    while pending:
        ready = [k for k, deps in pending.items() if deps <= known]
        require(ready, "Unknown reference or cycle in derived: " + ", ".join(pending))
        for k in ready:
            known.add(k)
            result.append(k)
            del pending[k]
    return result


def valid_value(control, v):
    finite(v)
    if control["kind"] == "range":
        lo, hi, step = (finite(control[k]) for k in ("min", "max", "step"))
        require(lo <= v <= hi and step > 0 and lo < hi and step <= hi-lo and (hi-lo)/step <= 1e9, "Invalid range value or bounds")
        span = (hi-lo)/step
        require(abs(span-round(span)) < 1e-7, "Range maximum must lie on a step")
        ticks = (v - lo) / step
        require(abs(ticks - round(ticks)) < 1e-7, "Value is off step")
    elif control["kind"] == "toggle":
        require(v in (0, 1), "Toggle expects 0 or 1")
    elif control["kind"] == "choice":
        choices = control["options"]
        require(isinstance(choices, list) and 1 <= len(choices) <= 32, "Invalid options")
        vals = [finite(o["value"]) for o in choices]
        for o in choices:
            safe_text(o["label"])
        require(v in vals and len(vals) == len(set(vals)), "Unknown or duplicate choice")
    else:
        raise ValueError("Unknown input kind")
    return v


def interpolate(template, values):
    return REF.sub(lambda m: fmt(values[m[1]]), template)


def attribute(name, value):
    return f' {name}="{escape(str(value), quote=True)}"'


def expand_shapes(items, depth=0):
    """Compose author conveniences into the same bindable geometry as hand-built scenes."""
    require(isinstance(items, list) and 1 <= len(items) <= 160 and depth < 5, "Invalid graphic group")
    for item in items:
        tag = item["shape"]
        role = item.get("role", "context")
        if tag == "group":
            for child in expand_shapes(item["children"], depth + 1):
                child = dict(child)
                if "when" in item:
                    child["when"] = ["if", item["when"], child.get("when", 1), 0]
                yield child
        elif tag == "arrow":
            # The triangular head follows the same endpoint and orientation as the shaft.
            x, y, ex, ey = (item[k] for k in ("x1", "y1", "x2", "y2"))
            dx, dy = ["-", ex, x], ["-", ey, y]
            length = ["sqrt", ["+", ["*", dx, dx], ["*", dy, dy]]]
            unit_x, unit_y = ["/", dx, ["max", length, 1e-9]], ["/", dy, ["max", length, 1e-9]]
            back_x, back_y = ["-", ex, ["*", 7, unit_x]], ["-", ey, ["*", 7, unit_y]]
            condition = {"when": item["when"]} if "when" in item else {}
            yield dict(shape="line", role=role, x1=x, y1=y, x2=ex, y2=ey, **condition)
            yield dict(shape="polygon", role=role, **condition, points=[[ex, ey],
                       [["-", back_x, ["*", 3, unit_y]], ["+", back_y, ["*", 3, unit_x]]],
                       [["+", back_x, ["*", 3, unit_y]], ["-", back_y, ["*", 3, unit_x]]]])
        elif tag == "grid":
            x, y, width, height = (finite(item[k]) for k in ("x", "y", "width", "height"))
            cols, rows = item["columns"], item["rows"]
            require(type(cols) is int and type(rows) is int and 1 <= cols <= 32 and 1 <= rows <= 32
                    and width > 0 and height > 0, "Invalid grid extent or subdivisions")
            condition = {"when": item["when"]} if "when" in item else {}
            for i in range(cols + 1):
                at = x + width * i / cols
                yield dict(shape="line", role=role, x1=at, x2=at, y1=y, y2=y+height, **condition)
            for i in range(rows + 1):
                at = y + height * i / rows
                yield dict(shape="line", role=role, y1=at, y2=at, x1=x, x2=x+width, **condition)
        else:
            yield item


def shape_html(item, values):
    tag = item["shape"]
    require(tag in FIELDS and item.get("role", "current") in ROLES, "Unknown graphic or role")
    attrs = attribute("class", "ink-" + item.get("role", "current"))
    binding = {}
    def number(expr):
        require(refs(expr) <= values.keys(), "Unknown graphic variable")
        return evaluate(expr, values)
    if "when" in item:
        attrs += attribute("visibility", "visible" if number(item["when"]) else "hidden")
        binding["visibility"] = item["when"]
    for key in FIELDS[tag].split():
        expr = item[key]
        v = number(expr)
        require(key not in ("r","width","height") or v >= 0, "Negative graphic dimension")
        attrs += attribute(key, fmt(v))
        binding[key] = expr
    if tag in ("polyline", "polygon", "path"):
        parts = item["points"] if tag != "path" else item["commands"]
        require(isinstance(parts,list) and 1 <= len(parts) <= 256, "Invalid point/command count")
        chunks = []
        for p in parts:
            require(isinstance(p,list) and p, "Expected coordinate list")
            if tag == "path":
                require(isinstance(parts[0],list) and parts[0] and parts[0][0] == "M", "Path must start with a move")
                require(p[0] in ("M","L","Q","C","Z") and len(p)-1 == {"M":2,"L":2,"Q":4,"C":6,"Z":0}[p[0]], "Invalid path command")
                chunks.append(p[0]+" "+" ".join(fmt(number(n)) for n in p[1:]))
            else:
                require(len(p)==2, "Expected coordinate pair")
                chunks.append(",".join(fmt(number(n)) for n in p))
        key = "d" if tag == "path" else "points"
        attrs += attribute(key, " ".join(chunks))
        binding[key] = parts
    text = ""
    if tag == "text":
        template = item["text"]
        safe_text(template)
        text = escape(interpolate(template, values))
        binding["text"] = template
    attrs += attribute("data-draw", json.dumps(binding, ensure_ascii=False, separators=(",",":")))
    return f"<{tag}{attrs}>{text}</{tag}>"


def compile_scene(key, s):
    try:
        return _compile(key, s)
    except (ValueError, KeyError, TypeError, OverflowError) as exc:
        raise ValueError(f"views/{key}: {exc}") from exc


def _compile(key, s):
    require(isinstance(key, str) and re.fullmatch(r"[a-z][a-z0-9-]{0,79}", key), "Invalid scene ID")
    layout = s.get("composition", "paired" if len(s["views"]) > 1 else "figure")
    require(layout in ("figure", "paired", "annotated", "inline"), "Unknown scene composition")
    inputs, derived = s["inputs"], s.get("derived", {})
    require(isinstance(inputs, dict) and 1 <= len(inputs) <= 12, "Expected 1–12 inputs")
    require(all(NAME.fullmatch(k) for k in (*inputs, *derived)), "Invalid variable ID")
    sequence = order(inputs, derived)
    initial = {}
    for k, control in inputs.items():
        safe_text(control["label"])
        initial[k] = valid_value(control, control["initial"])
    presets = s.get("presets", [])
    require(isinstance(presets,list) and len(presets) <= 16, "Too many presets")
    views = s["views"]
    require(isinstance(views,list) and 1 <= len(views) <= 6, "Expected 1–6 views")
    geometry = []
    for v in views:
        require(2 == len(v["size"]) and all(0 < finite(n) <= 4000 for n in v["size"]), "Invalid canvas")
        shapes = []
        for shape in expand_shapes(v["shapes"]):
            require(len(shapes) < 320, "Expanded geometry exceeds 320 shapes per view")
            shapes.append(shape)
        geometry.append(shapes)
    feedback = s["feedback"]
    safe_text(feedback)
    safe_text(s["fallback"])
    require(type(s.get("remember", False)) is bool, "remember must be true or false")
    model = dict(inputs=inputs, derived=derived, order=sequence, presets=presets)
    states = []
    def frame(name, changes, first):
        require(isinstance(changes,dict) and set(changes) <= initial.keys(), "Unknown preset input")
        values = dict(initial)
        for k, v in changes.items():
            values[k] = valid_value(inputs[k], v)
        for k in sequence:
            values[k] = evaluate(derived[k], values)
        drawings = []
        for v, shapes in zip(views, geometry):
            title = safe_text(v["label"])
            size = " ".join(map(fmt,v["size"]))
            graphics = "".join(shape_html(shape, values) for shape in shapes)
            template = v.get("description")
            if template is None:
                labels = [interpolate(shape["text"], values) for shape in shapes if shape["shape"] == "text"
                          and ("when" not in shape or evaluate(shape["when"], values))]
                description = " · ".join(dict.fromkeys(labels)) or interpolate(feedback, values)
                binding = ""
            else:
                safe_text(template)
                description = interpolate(template, values)
                binding = attribute("data-description", template)
            drawings.append(f'<div class="scene-panel"><p>{title}</p><svg role="img" aria-label="{title}" viewBox="0 0 {size}">'
                            f'<desc{binding}>{escape(description)}</desc>{graphics}</svg></div>')
        kind = "live" if first else "example"
        return (f'<section data-view-state data-scene-frame="{kind}"><h4>{safe_text(name)}</h4><div class="scene-panels">'
                + "".join(drawings) + '</div><p class="scene-reading" aria-live="polite"'
                + attribute("data-template", feedback) + '>' + escape(interpolate(feedback, values)) + '</p></section>')
    states.append(frame(s.get("initial_label","起始示范"), {}, True))
    for preset in presets:
        states.append(frame(preset["label"], preset["values"], False))
    attrs = attribute("data-model", json.dumps(model, ensure_ascii=False,separators=(",",":")))
    if s.get("remember"):
        attrs += ' data-remember="true"'
    return (f'<figure class="learning-view" data-view-kind="scene" data-composition="{layout}" data-interactive="scene" id="view-{key}"{attrs}>'
            + f'<figcaption>{safe_text(s["goal"])}</figcaption>' + "".join(states)
            + f'<p class="scene-takeaway">{safe_text(s["fallback"])}</p><p data-interactive-error hidden></p></figure>')
