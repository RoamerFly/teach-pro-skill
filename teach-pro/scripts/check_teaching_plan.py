"""Read-only teaching-plan checks; metadata validity never proves teaching quality."""
from __future__ import annotations

import argparse
from collections import Counter
import json
import math
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

MODES = ('systematic', 'deep-reading', 'long-term', 'qa', 'exam', 'project')
STATES = ('planned', 'introduced', 'explained', 'practiced', 'verified')
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())


def finite_number(value):
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def schedule(key, budget, total, limit=None):
    """Preserve total teaching time, splitting at authored stopping points only."""
    sessions = budget.get('sessions', [{'minutes': total, 'stop': '完成本课'}])
    if not isinstance(sessions, list) or not sessions:
        raise ValueError(f'{key} 的 budget.sessions 需要列出分段安排')
    parts = []
    for part in sessions:
        minutes = part.get('minutes') if isinstance(part, dict) else None
        if not finite_number(minutes) or minutes <= 0 or not isinstance(part.get('stop'), str) or not part['stop'].strip():
            raise ValueError(f'{key} 的每段需要正数 minutes 和学习停点 stop')
        if limit and minutes > limit:
            raise ValueError(f'{key} 超出单次可用时间，请保留教学内容，拆课或用 budget.sessions 分段')
        parts.append(f"{minutes:g} 分钟 · {part['stop'].strip()}")
    if not math.isclose(sum(part['minutes'] for part in sessions), total, rel_tol=0, abs_tol=1e-6):
        raise ValueError(f'{key} 分段总时长与教学、探索、评估预算之和不符')
    return parts


def hidden_inline(style):
    """Literal inline declarations only. Resolve selectors, variables and layout in a browser."""
    props = {}
    for part in re.sub(r'/\*.*?\*/', '', style.lower(), flags=re.S).split(';'):
        name, _, value = part.partition(':')
        props[name.strip()] = re.sub(r'!\s*important\s*$', '', value).strip()
    return (props.get('display') == 'none' or props.get('visibility') in ('hidden', 'collapse')
            or props.get('content-visibility') == 'hidden'
            or bool(re.fullmatch(r'(?:0+(?:\.0*)?|\.0+)%?', props.get('opacity', ''))))


class Anchors(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.ids, self.stack, self.exercises, self.links = {}, [], [], set()
        self.blocks = {}
        self.body_start = {}
        self.body_end = {}
        self.block_number = 0
        self.required = False
        self.kind = None
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        hidden = ('hidden' in attrs or (attrs.get('aria-hidden') or '').lower() == 'true'
                  or hidden_inline(attrs.get('style') or '')
                  or tag == 'template' or (tag == 'dialog' and 'open' not in attrs)
                  or any(item[1] for item in self.stack))
        # A closed disclosure is readable on demand but is not a static fallback.
        hidden = hidden or (tag == 'details' and 'open' not in attrs)
        answer = any(k in attrs for k in ('data-homework', 'data-homework-response', 'data-homework-feedback')) or 'data-quiz' in attrs or attrs.get('data-exercise') == 'open' or any(item[2] for item in self.stack)
        if tag == 'main' and 'data-teaching-plan' in attrs:
            self.required = True
        if tag == 'main':
            self.kind = attrs.get('data-lesson-kind')
        if attrs.get('id'):
            self.ids.setdefault(attrs['id'], []).append((self.getpos()[0], len(self.ids), hidden, answer, attrs))
        if 'data-quiz' in attrs or attrs.get('data-exercise') == 'open':
            self.exercises.append(attrs.get('id'))
        if tag in ('script', 'link'):
            self.links.add(attrs.get('src' if tag == 'script' else 'href', ''))
        if tag not in VOID:
            # Count distinct, readable teaching blocks. Keep UI labels, answers,
            # headings and hidden fallbacks out of both the count and the report.
            excluded = (hidden or answer or 'data-interactive' in attrs
                        or tag in ('script', 'style', 'template', 'nav', 'button', 'select',
                                   'textarea', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6')
                        or (bool(self.stack) and self.stack[-1][3]))
            if tag in ('p', 'li', 'pre', 'figcaption', 'blockquote', 'dt', 'dd', 'tr', 'math', 'div', 'section'):
                self.block_number += 1
                block = self.block_number
            else:
                block = self.stack[-1][5] if self.stack else 0
            self.stack.append((tag, hidden, answer, bool(excluded), attrs.get('id'), block))

    def handle_data(self, data):
        if not self.stack or self.stack[-1][3] or not data.strip():
            return
        in_body = any(f[0] == 'article' for f in self.stack) and any(f[0] == 'main' for f in self.stack)
        for frame in self.stack:
            if frame[4]:
                if in_body:
                    # A container ID alone can precede the task while all its text follows it.
                    self.body_start.setdefault(frame[4], len(self.ids))
                    self.body_end[frame[4]] = len(self.ids)
                blocks = self.blocks.setdefault(frame[4], {})
                blocks.setdefault(self.stack[-1][5], []).append(data)

    def passages(self, reference):
        fragment = unquote(urlsplit(reference).fragment)
        return {re.sub(r'\s+', '', ''.join(parts)) for parts in self.blocks.get(fragment, {}).values()}

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                return


def review_depth(plan, page, concepts, chapters):
    """Flag review candidates, never grade understanding from length or metadata."""
    if plan['mode'] not in ('systematic', 'long-term', 'project', 'deep-reading'):
        return []

    def local(ref):
        return urlsplit(ref).path in ('', plan['page'])

    results = []
    for key, chapter in chapters.items():
        core = [concepts[c] for c in dict.fromkeys(chapter['concept_ids'])
                if concepts[c]['importance'] == 'core' and concepts[c]['depth'] >= 3
                and concepts[c]['status'] in ('explained', 'practiced')
                and local(concepts[c]['teaching_anchor'])]
        if not core or not local(chapter['anchor']):
            continue
        body = page.passages(chapter['anchor'])
        # A lab revisiting an earlier concept isn't a second first explanation.
        attrs = page.ids[unquote(urlsplit(chapter['anchor']).fragment)][0][4]
        if ('data-interactive' in attrs or 'data-view-kind' in attrs) and all(
                c['teaching_anchor'] != chapter['anchor'] for c in core):
            continue
        examples = chapter['worked_example_anchors'] or list(dict.fromkeys(
            ref for c in core for ref in c['examples']))
        passages = {ref: page.passages(ref) for ref in examples if local(ref)}
        samples = set().union(*passages.values())
        variation = chapter.get('variation_anchor')
        signals = []
        if len(set(chapter['reasoning_chain'])) < 2 or len(body) < 3:
            signals.append('复核从起点到结果的中间步骤、完整示范与条件变化。图表或合段讲解可直接核读')
        if not examples or any(not excerpt for excerpt in passages.values()):
            signals.append('定位可离线读到的完整示范，检查锚点是否只含标题或控件')
        elif any(not body.intersection(excerpt) for excerpt in passages.values()):
            signals.append('示范在本节容器以外，核对示范与目标的对应关系')
        distinct = {frozenset(v) for v in passages.values() if v}
        if 1 < len(core) and len(distinct) < len(core) and all(local(ref) for ref in examples):
            signals.append('多个核心操作共用少量示范，逐项走通。独立决策按先修拆开讲')
        if variation:
            if variation in examples or (local(variation) and not (page.passages(variation) - samples)):
                signals.append('变式缺少独立于原例的可读内容，说明条件改变后的判断与结果')
        elif any(c['depth'] >= 4 for c in core):
            signals.append('独立应用或迁移目标需定位不同条件下的决策，补充 variation_anchor 便于核读')
        results.append(dict(chapter=key, anchor=chapter['anchor'], core=[c['concept_id'] for c in core],
                            blocks=len(body), worked=examples, variation=variation, review=signals))
    return results


def schema_errors(value, schema, document, location='$'):
    """Small stdlib validator for this bundled schema's documented vocabulary."""
    if '$ref' in schema:
        target = document
        for part in schema['$ref'][2:].split('/'):
            target = target[part]
        yield from schema_errors(value, target, document, location)
        return
    kind = schema.get('type')
    matches = {'object': isinstance(value, dict), 'array': isinstance(value, list),
               'string': isinstance(value, str), 'integer': type(value) is int,
               'number': finite_number(value),
               'boolean': type(value) is bool}
    if kind and not matches[kind]:
        yield location, '需要类型 ' + kind
        return
    if 'const' in schema and value != schema['const']:
        yield location, '值必须为 ' + repr(schema['const'])
    if 'enum' in schema and value not in schema['enum']:
        yield location, '请使用以下值之一：' + '、'.join(map(str, schema['enum']))
    if 'anyOf' in schema and all(any(schema_errors(value, option, document, location)) for option in schema['anyOf']):
        yield location, '缺少章节标题 title（旧计划可用 question）'
    if isinstance(value, dict):
        for key in schema.get('required', []):
            if key not in value:
                yield location + '.' + key, '缺少必需字段'
        for key, child in schema.get('properties', {}).items():
            if key in value:
                yield from schema_errors(value[key], child, document, location + '.' + key)
    if isinstance(value, list):
        if len(value) < schema.get('minItems', 0):
            yield location, '数组项目不足'
        for index, child in enumerate(value):
            yield from schema_errors(child, schema.get('items', {}), document, f'{location}[{index}]')
    if isinstance(value, str):
        if len(value) < schema.get('minLength', 0) or ('pattern' in schema and not re.search(schema['pattern'], value)):
            yield location, '字符串长度或格式不符合契约'
    if type(value) in (int, float):
        if value < schema.get('minimum', -math.inf) or value > schema.get('maximum', math.inf):
            yield location, '数值超出契约范围'


def check_field_opening(entry, page, concepts, action, passage, error):
    """Check public evidence before the first coached decision, not mastery or prose quality."""
    field = entry['landscape']
    loc = '$.course_entry.landscape'
    opening = entry.get('orientation', {})
    if not action or not opening:
        error(loc, 'FIELD_OPENING', '用 orientation 标出开场，first_decision 定位首次带做')
        return

    def span(ref, path):
        start = passage(ref, path)
        if start is None:
            return None
        end = page.body_end[unquote(urlsplit(ref).fragment)]
        if end >= action:
            error(path, 'FIELD_OPENING', '请定位首次带做之前读完的具体讲解，避开跨越示范的整章：' + ref)
        return start, end

    place = span(opening['place'], '$.course_entry.orientation.place')

    def before_choice(ref, path):
        interval = span(ref, path)
        if interval and place and interval[1] >= place[0]:
            error(path, 'FIELD_CHOICE', '先解释共同基础与方向差异，再用 orientation.place 说明选取本次判断的依据')
        return interval

    for role in ('object', 'relationship'):
        before_choice(opening[role], '$.course_entry.orientation.' + role)
    for role in ('overview', 'contrast'):
        before_choice(field[role], loc + '.' + role)
    # Disallow a single container or copies of one passage standing in for multiple directions.
    readings = []
    for i, area in enumerate(field['areas']):
        path = f'{loc}.areas[{i}]'
        if ('intro' in area) == ('defer' in area):
            error(path, 'FIELD_AREA', '给出这一方向在开场的 intro，或用 defer 说明后置所需的先修')
        elif 'intro' in area:
            before_choice(area['intro'], path + '.intro')
            labels = {''.join(area[k].split()).casefold().rstrip('。？?') for k in ('name', 'question')}
            readings.append({p for p in page.passages(area['intro']) if p.casefold().rstrip('。？?') not in labels})
        elif entry['stages'] and entry['stages'][0]['id'] in area['stages']:
            error(path, 'FIELD_AREA', '首阶段涉及的方向需要可见讲解')
    counts = Counter(p for body in readings for p in body)
    if len(readings) < 2 or any(not any(counts[p] == 1 for p in body) for body in readings):
        error(loc, 'FIELD_AREA', '至少并看两个方向，每个 intro 须有独立可读内容，定位到具体段落或表格行')

    seen = set()
    for i, item in enumerate(field['foundations']):
        key = item['concept_id']
        path = f'{loc}.foundations[{i}]'
        concept = concepts.get(key)
        if key in seen or not concept or concept['status'] not in ('explained', 'practiced'):
            error(path, 'FIELD_FOUNDATION', '逐个引用本课实际解释的基础概念，核对 concept_id 和 status：' + key)
            continue
        seen.add(key)
        ref = concept['teaching_anchor']
        definition = before_choice(ref, '$.concepts.' + key + '.teaching_anchor')
        boundary = before_choice(item['distinction'], path + '.distinction')
        if definition and page.passages(ref) == {''.join(concept['name'].split())}:
            error(path, 'FIELD_FOUNDATION', '概念名称之后还需用熟悉的现象解释含义：' + key)
        if definition and boundary and (definition[1] >= boundary[0]
                or not (page.passages(item['distinction']) - page.passages(ref))):
            error(path, 'FIELD_DISTINCTION', '先从熟悉的现象解释含义，再用另一段说明相邻概念或适用边界：' + key)


def check_course_entry(entry, first, page, concepts, positions, verified, exercises, anchor, error, missing):
    """Validate the observable bridge from course entry to the first lesson."""
    base = '$.course_entry'
    if entry['scope'] == 'topic':
        if entry.get('stages') or entry.get('bridges') or entry.get('orientation') or entry.get('landscape'):
            error(base, 'ENTRY_SCOPE', '多阶段学习请用 path，单个问题用 topic')
        return {}
    stages = {}
    for index, stage in enumerate(entry.get('stages', [])):
        loc = f'{base}.stages[{index}]'
        if stage['id'] in stages:
            error(loc, 'ENTRY_STAGE', '阶段标识重复')
        for dep in stage['requires']:
            if dep not in stages:
                error(loc, 'ENTRY_ORDER', '阶段先修须在前面列出：' + dep)
        if not stage.get('capability', '').strip():
            missing(loc, 'ENTRY_CAPABILITY', 'capability 请写本阶段结束后能独立作出的判断或操作')
        stages[stage['id']] = stage
    if not stages:
        error(base, 'ENTRY_STAGE', '先列出从基础到目标的阶段与依赖，再选第一课')

    def passage(ref, loc):
        pos = anchor(ref, loc, static=True, teaching=True)
        if not pos:
            return None
        fragment = unquote(urlsplit(ref).fragment)
        if pos[0] != first or fragment not in page.body_start:
            error(loc, 'ENTRY_BODY', '起点依据须指向首课正文里的可见讲解：' + ref)
            return None
        return page.body_start[fragment]

    # A supporting skill can help with delivery but cannot discharge a different root.
    roots = {key for key, item in concepts.items() if not item['prerequisites'] and key not in verified}
    seen = set()
    for index, item in enumerate(entry.get('bridges', [])):
        key = item['concept_id']
        loc = f'{base}.bridges[{index}]'
        if key not in roots:
            reason = ('请核对 concepts 中的概念 ID' if key not in concepts else
                      '已有核验依据，从 bridges 移除此项' if key in verified else
                      '已有先修，保留正文铺垫，从 bridges 移除此项')
            error(loc, 'ENTRY_BRIDGE', f'{key} · {reason}')
            continue
        if key in seen:
            error(loc, 'ENTRY_BRIDGE', f'{key} · 铺垫重复，保留首次引入的一个锚点')
            continue
        seen.add(key)
        pos = passage(item['anchor'], loc)
        target = positions.get(key)
        if pos is not None and target and (target[0] != first or pos >= target[1]):
            error(loc, 'ENTRY_ORDER', '先从熟悉的情境引入，再使用概念：' + key)
    for key in sorted(roots - seen):
        error(base, 'ENTRY_BRIDGE', '请补上从已知经验到起始概念的讲解：' + key)

    decision = entry.get('first_decision')
    action = passage(decision, base + '.first_decision') if decision else None
    if not decision:
        missing(base, 'ENTRY_DECISION', '用 first_decision 定位首个陌生判断的带做段落，实读其中间步骤')
    if action is not None:
        for task in exercises.values():
            if task['kind'] == 'formal':
                pos = anchor(task['anchor'], '$.exercises')
                if pos and pos[0] == first and action >= pos[1]:
                    error(base, 'ENTRY_ORDER', '首个陌生判断的带做须先于正式题')
    orientation = entry.get('orientation')
    landscape = entry.get('landscape')
    # A definition can appear early even if the learner will apply it later.
    foundations = {item['concept_id'] for item in (landscape or {}).get('foundations', [])}
    if entry['level'] == 'new' and entry['approach'] == 'systematic' and not orientation:
        error(base, 'ENTRY_ORIENTATION', '零基础系统课先说明研究对象、主要关系和本课位置，提供正文锚点')
    if orientation:
        points = [passage(orientation[k], base + '.orientation.' + k)
                  for k in ('object', 'relationship', 'place')]
        if None not in points:
            if len(set(points)) != len(points):
                error(base, 'ENTRY_ORIENTATION', '为对象、关系和位置分别定位实际解释段落')
            demands = [p[1] for key, p in positions.items()
                       if p and p[0] == first and concepts[key]['depth'] >= 3
                       and key not in verified and key not in foundations]
            for task in exercises.values():
                if task['kind'] == 'formal' and task['required']:
                    pos = anchor(task['anchor'], '$.exercises')
                    if pos and pos[0] == first:
                        demands.append(pos[1])
            if action is not None and max(points) > action:
                error(base, 'ENTRY_ORDER', '在首个陌生判断前或同一段内完成铺垫')
            if demands and max(points) >= min(demands):
                error(base, 'ENTRY_ORDER', '先建立整体认识，再进入跟做、独立操作或必答题')
    if landscape:
        loc = base + '.landscape'
        assigned, names, questions = set(), set(), set()
        for i, area in enumerate(landscape['areas']):
            at = f'{loc}.areas[{i}]'
            for key, known in [('name', names), ('question', questions)]:
                normalized = ''.join(area[key].split()).casefold().rstrip('。？?')
                if not normalized or normalized in known:
                    error(at, 'FIELD_DUPLICATE', '请按各方向独有的问题划分，合并重复名称与问题')
                known.add(normalized)
            ids = area['stages']
            if len(set(ids)) != len(ids) or not set(ids) <= stages.keys():
                error(at, 'FIELD_STAGE', '每个方向只引用实际阶段 ID，同一阶段填一次')
            assigned.update(ids)
        if stages.keys() - assigned:
            error(loc, 'FIELD_STAGE', '以下阶段还没有对应的领域问题：' + '、'.join(sorted(stages.keys() - assigned)))
        if not action:
            error(loc, 'FIELD_ORDER', '用 first_decision 定位首个陌生判断')
        if foundations:
            check_field_opening(entry, page, concepts, action, passage, error)
        elif any('intro' in area or 'defer' in area for area in landscape['areas']):
            error(loc, 'FIELD_FOUNDATION', '给方向加了开场定位后，请一并定位开场基础概念的解释与辨析')
        roles = ('overview', 'contrast', 'transfer')
        refs = [landscape[k] for k in roles]
        points = [passage(landscape[k], loc + '.' + k) for k in roles]
        if None not in points:
            overview, contrast, transfer = points
            if action and not (overview < action < transfer and contrast < transfer):
                error(loc, 'FIELD_ORDER', '先交代领域关系，再带做首个判断。对照另一类问题后回到可迁移的判断')
            if (action and entry['level'] == 'new' and entry['approach'] == 'systematic'
                    and contrast >= action):
                missing(loc + '.contrast', 'FIELD_OPENING',
                        '零基础领域入门先并看另一场合的问题与不同方法，再进入首个陌生判断。请核对开头实际讲解。')
            readings = [page.passages(ref) for ref in refs]
            if len(set(points)) < 3 or any(not (body - other) for i, body in enumerate(readings)
                                            for j, other in enumerate(readings) if i != j):
                error(loc, 'FIELD_PASSAGE', '全景、不同问题的对照和迁移分别指向有独立内容的正文段落')
    return stages


FIRST_READ = '教学内容待复核。核对原需求、起点、首个独立判断和可见示范。'


def naming_clusters(page, taught):
    """Use the innermost public anchor once per paragraph, including unplanned definitions."""
    paragraphs = {block: (ref, ''.join(parts)) for ref in page.body_start
                  for block, parts in page.blocks[ref].items()}
    mentions = {}
    for concept in taught:
        ref = unquote(urlsplit(concept['teaching_anchor']).fragment)
        names = re.split('[、,，]', concept['name'])
        if len(names) > 1:
            names[-1:] = re.split(r'以及|与|和|\s+and\s+', names[-1], maxsplit=1)
        for term in map(str.strip, names):
            for block in page.blocks.get(ref, {}):
                if block in paragraphs and term and term in paragraphs[block][1]:
                    mentions.setdefault(block, set()).add(term)
                    break
    # A single planned idea can introduce multiple names in the actual explanation.
    naming = re.compile(r'(?:称为|称作|简称|记作|叫[作做]?)\s*(?=[\w“「])')
    return list(dict.fromkeys('#' + ref for block, (ref, passage) in sorted(paragraphs.items())
                              if len(mentions.get(block, ())) >= 3 or len(naming.findall(passage)) >= 3))


def first_read_prompt(plan, page, concepts):
    """Use the public reading order as a review cue, never as a semantic verdict."""
    entry = plan.get('course_entry') or {}
    field = entry.get('landscape')
    if not field or entry['level'] != 'new' or entry['approach'] != 'systematic':
        return FIRST_READ

    def start(ref):
        return page.body_start.get(unquote(urlsplit(ref).fragment), math.inf)

    prompt = '对照首图和 opening.txt，遮住案例试讲领域全貌。读者能在哪里先独立判断一次，再核对依据？'
    taught = [c for c in concepts.values() if c['status'] in ('explained', 'practiced')
              and urlsplit(c['teaching_anchor']).path in ('', plan['page'])]
    overview = start(field['overview'])
    if overview != math.inf:
        early = {c['teaching_anchor'] for c in taught if c['depth'] >= 3
                 and start(c['teaching_anchor']) < overview}
        if early:
            prompt += ('全景前已引入后续操作所用概念（' + '、'.join(sorted(early, key=lambda r: (start(r), r))) +
                       '）。逐处核对，先讲共同含义，分支术语移到用时。')
    dense = naming_clusters(page, taught)
    if dense:
        prompt += '同段集中命名，复读' + '、'.join(dense) + '。保留当下要用的名称，其余先说作用，移到第一次使用时再教。'
    if plan.get('interactions'):
        prompt += '对照示范逐步操作，分别说明哪些结果当下改变、哪些要等下一步。'
    return prompt


def check_teaching_plans(course, strict=False, require_entry=False):
    """Only public lesson HTML, lesson-plans JSON and asset existence are inspected."""
    root = Path(course).resolve()
    if not root.is_dir():
        raise ValueError('课程目录不存在')
    issues, warnings, checked, exceptions = [], [], [], []
    pages = {}
    depth_review = {}
    for folder in ('lessons', 'practice', 'reference'):
        directory = root / folder
        if directory.resolve().is_relative_to(root) and directory.is_dir():
            for path in sorted(directory.glob('*.html')):
                if path.resolve().is_relative_to(root):
                    pages[path.relative_to(root).as_posix()] = Anchors(path.read_text(encoding='utf-8-sig'))

    def emit(file, location, code, message, warning=False):
        (warnings if warning else issues).append({'file': file, 'line': 1, 'location': location, 'code': code, 'message': message})

    def safe_local(value, allowed):
        if not isinstance(value, str):
            return None
        parsed = urlsplit(value)
        if parsed.scheme or parsed.netloc or parsed.query or '\\' in value:
            return None
        target = (root / unquote(parsed.path)).resolve()
        if not target.is_relative_to(root) or not any(target.is_relative_to(root / folder) for folder in allowed):
            return None
        return target

    lessons = {name: page for name, page in pages.items() if name.startswith('lessons/')}
    plan_dir = root / 'lesson-plans'
    plans = []
    if plan_dir.resolve().is_relative_to(root) and plan_dir.is_dir():
        plans = [p for p in sorted(plan_dir.glob('*.json')) if p.resolve().is_relative_to(root)]
    schema = (json.loads((Path(__file__).resolve().parents[1] / 'schemas/teaching-plan.schema.json').read_text(encoding='utf-8'))
              if plans else None)
    formal = sorted(name for name, page in lessons.items()
                    if page.kind != 'supplement' and not re.match(r'lessons/\d{4}-s\d{2}-', name))
    first = formal[0] if formal else None
    entry, stages, visited = None, {}, set()
    first_read = FIRST_READ
    found = set()
    for path in plans:
        file = path.relative_to(root).as_posix()
        try:
            def unique_keys(pairs):
                value = {}
                for key, item in pairs:
                    if key in value:
                        raise ValueError('重复 JSON 字段: ' + key)
                    value[key] = item
                return value
            plan = json.loads(path.read_text(encoding='utf-8-sig'), object_pairs_hook=unique_keys)
        except (ValueError, OSError, UnicodeError) as error:
            emit(file, '$', 'PLAN_JSON', '计划必须为 UTF-8 JSON，且字段唯一；' + str(error))
            continue
        if not isinstance(plan, dict):
            emit(file, '$', 'PLAN_SCHEMA', '计划顶层必须为对象')
            continue
        malformed = list(schema_errors(plan, schema, schema))
        if malformed:
            for location, message in malformed:
                emit(file, location, 'PLAN_SCHEMA', message + '；参见 schemas/teaching-plan.schema.json')
            continue
        page_name = plan.get('page')
        expected = 'lessons/' + path.stem + '.html'
        found.add(expected)
        if page_name != expected or plan.get('lesson_id') != path.stem:
            emit(file, '$.page', 'PLAN_ID', 'lesson_id、计划文件名和 page 须一致；预期 ' + expected)
        if not isinstance(page_name, str) or page_name not in lessons:
            emit(file, '$.page', 'PLAN_PAGE', 'page 必须对应课程内已有 lessons/*.html')
            continue
        found.add(page_name)
        checked.append(file)
        page = pages[page_name]

        errors_before = len(issues)

        def precedes(first, second):
            if first[0] == second[0]:
                return first[1] < second[1]
            # Split systematic tutorials may cite previously taught formal pages.
            # Numbering, rather than filesystem time or alphabetical order, is authoritative.
            def ordinal(name):
                match = re.fullmatch(r'lessons/(\d{4})-(?!s\d{2}-).+\.html', name)
                return int(match[1]) if match and pages[name].kind != 'supplement' else None
            left, right = ordinal(first[0]), ordinal(second[0])
            return left is not None and right is not None and left < right

        def error(location, code, message):
            emit(file, location, code, message)

        def objects(key):
            values = plan.get(key)
            if not isinstance(values, list) or any(not isinstance(value, dict) for value in values):
                error('$.' + key, 'PLAN_SCHEMA', key + ' 必须为对象数组')
                return []
            return values

        def strings(value, location, nonempty=False):
            if not isinstance(value, list) or any(not isinstance(item, str) or not item.strip() for item in value) or (nonempty and not value):
                error(location, 'PLAN_SCHEMA', '需要' + ('非空' if nonempty else '') + '字符串数组')
                return []
            return value

        def text(value, location):
            if not isinstance(value, str) or not value.strip():
                error(location, 'PLAN_SCHEMA', '需要非空文字，说明实际内容')
                return ''
            return value

        def anchor(value, location, before=None, static=False, teaching=False):
            if not isinstance(value, str):
                error(location, 'PLAN_ANCHOR', '需要实际正文锚点，如 #definition 或 lessons/0001-intro.html#definition')
                return None
            parsed = urlsplit(value)
            target_name = parsed.path or page_name
            if (parsed.scheme or parsed.netloc or parsed.query or not parsed.fragment
                    or target_name not in pages):
                error(location, 'PLAN_ANCHOR', '锚点须指向公开课程 HTML 中的已有 id')
                return None
            matches = pages[target_name].ids.get(unquote(parsed.fragment), [])
            if len(matches) != 1:
                error(location, 'PLAN_ANCHOR', '锚点不存在或重复：' + value)
                return None
            node = matches[0]
            if (static or teaching) and node[2]:
                error(location, 'PLAN_STATIC', '正文证据请放到初始可见的正文，检查本节点和父级的隐藏、弹窗与折叠状态')
            if teaching and node[3]:
                error(location, 'PLAN_ANSWER_TEACHING', '题目或答案区中的首次解释不能作为先教证据；请补到正文')
            result = (target_name, node[1])
            if before and not precedes(result, before):
                error(location, 'PLAN_ORDER', '本课讲授证据须位于所依赖的题目或概念之前')
            return result

        def index(values, key, location):
            result = {}
            for position, value in enumerate(values):
                item_id = value.get(key)
                if not isinstance(item_id, str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]*', item_id):
                    error(f'{location}[{position}].{key}', 'PLAN_ID', '需要稳定的字母/数字/点/下划线/连字符 ID')
                elif item_id in result:
                    error(f'{location}[{position}].{key}', 'PLAN_DUPLICATE_ID', '重复 ID：' + item_id)
                else:
                    result[item_id] = value
            return result

        def dag(nodes, dependency, location):
            graph = {}
            for key, value in nodes.items():
                deps = strings(value.get(dependency), location + '.' + key + '.' + dependency)
                graph[key] = deps
                for dep in deps:
                    if dep not in nodes:
                        error(location + '.' + key, 'PLAN_REFERENCE', '未知依赖：' + dep)
            active, complete = set(), set()
            def visit(key):
                if key in active:
                    error(location + '.' + key, 'PLAN_CYCLE', '依赖有环；先修须形成有向无环图')
                    return
                if key in complete:
                    return
                active.add(key)
                for dep in graph.get(key, []):
                    if dep in nodes:
                        visit(dep)
                active.remove(key)
                complete.add(key)
            for key in graph:
                visit(key)

        if plan.get('schema_version') != '1.0':
            error('$.schema_version', 'PLAN_SCHEMA', '当前支持 schema_version="1.0"')
        if plan.get('mode') not in MODES:
            error('$.mode', 'PLAN_SCHEMA', '未知交付模式：' + str(plan.get('mode')))
        strings(plan.get('goals'), '$.goals', True)
        sources = index(objects('sources'), 'source_id', '$.sources')
        for key, source in sources.items():
            text(source.get('version'), '$.sources.' + key + '.version')
            anchor(source.get('anchor'), '$.sources.' + key + '.anchor')
        concepts = index(objects('concepts'), 'concept_id', '$.concepts')
        chapters = index(objects('chapters'), 'chapter_id', '$.chapters')
        exercises = index(objects('exercises'), 'exercise_id', '$.exercises')
        interactions = index(objects('interactions'), 'interaction_id', '$.interactions')
        if not concepts or not chapters:
            error('$', 'PLAN_SCHEMA', '至少需要一个概念和一个章节；不强制题目或互动数量')
        dag(concepts, 'prerequisites', '$.concepts')
        dag(chapters, 'depends_on', '$.chapters')
        starting = plan.get('starting_point')
        verified = {}
        if not isinstance(starting, dict):
            error('$.starting_point', 'PLAN_SCHEMA', '起点须区分 assumptions、self_report、verified')
        else:
            strings(starting.get('assumptions'), '$.starting_point.assumptions')
            strings(starting.get('self_report'), '$.starting_point.self_report')
            prior = starting.get('verified')
            if not isinstance(prior, list) or any(not isinstance(item, dict) for item in prior):
                error('$.starting_point.verified', 'PLAN_SCHEMA', 'verified 必须为证据对象数组')
            else:
                for pos, item in enumerate(prior):
                    loc = f'$.starting_point.verified[{pos}]'
                    if text(item.get('concept_id'), loc + '.concept_id') and text(item.get('evidence'), loc + '.evidence'):
                        if anchor(item.get('anchor'), loc + '.anchor'):
                            verified[item['concept_id']] = item
        for key in verified:
            if key not in concepts:
                error('$.starting_point.verified', 'PLAN_REFERENCE', '掌握证据的概念须在 concepts 声明：' + key)
        positions = {}
        for key, concept in concepts.items():
            loc = '$.concepts.' + key
            text(concept.get('name'), loc + '.name')
            strings(concept.get('aliases', []), loc + '.aliases')
            if concept.get('importance') not in ('core', 'supporting', 'optional') or concept.get('status') not in STATES:
                error(loc, 'PLAN_SCHEMA', 'importance 或 status 不在约定枚举内')
            depth = concept.get('depth')
            if type(depth) is not int or not 1 <= depth <= 5:
                error(loc + '.depth', 'PLAN_SCHEMA', 'depth 必须为 1–5 整数')
            positions[key] = anchor(concept.get('teaching_anchor'), loc + '.teaching_anchor', teaching=True)
            examples = strings(concept.get('examples'), loc + '.examples')
            if concept.get('importance') == 'core' and concept.get('status') in STATES[2:] and not examples:
                error(loc + '.examples', 'PLAN_EXAMPLE', '核心已讲概念需要至少一个完整示范锚点')
            for example in examples:
                anchor(example, loc + '.examples', teaching=True)
            for source in strings(concept.get('source_ids'), loc + '.source_ids'):
                if source not in sources:
                    error(loc + '.source_ids', 'PLAN_REFERENCE', '来源不存在：' + source)
            if concept.get('status') == 'verified' and key not in verified:
                error(loc + '.status', 'PLAN_EVIDENCE', 'verified 需要 starting_point.verified 中的可追溯学习证据')
        for key, concept in concepts.items():
            for dep in concept.get('prerequisites', []) if isinstance(concept.get('prerequisites'), list) else []:
                if dep in concepts and dep not in verified and positions.get(dep) and positions.get(key):
                    if not precedes(positions[dep], positions[key]):
                        error('$.concepts.' + key, 'PLAN_ORDER', '先修概念 ' + dep + ' 须先讲；总览可独立标为预览')
        if page_name != first and 'course_entry' in plan:
            emit(file, '$.course_entry', 'ENTRY_SCOPE', '整门范围由首节正式课声明，请在后续课只写 stage_id',
                 warning=not require_entry)
        if page_name == first:
            def missing(location, code, message):
                emit(file, location, code, message, warning=not require_entry)

            entry = plan.get('course_entry')
            if entry:
                stages = check_course_entry(entry, first, page, concepts, positions, verified, exercises, anchor, error, missing)
                if entry['scope'] == 'topic' and 'stage_id' in plan:
                    error('$.stage_id', 'ENTRY_SCOPE', '有阶段归属时请核对整门路线并使用 path')
            elif require_entry or plan['mode'] in ('long-term', 'systematic'):
                emit(file, '$.course_entry', 'ENTRY_MISSING',
                     '尚未核对整门课的起点。先区分目标领域与辅助技能，声明学习范围和方式，再对照首课铺垫。',
                     warning=not require_entry)
        if page_name != first and entry and entry['scope'] == 'topic' and 'stage_id' in plan:
            error('$.stage_id', 'ENTRY_SCOPE', '首课标为 topic，后续阶段缺少整门课路线')
        if stages and page_name in formal:
            stage = plan.get('stage_id')
            if stage not in stages:
                error('$.stage_id', 'ENTRY_STAGE', '请标明本课所属的已规划阶段')
            else:
                if page_name == first and stage != next(iter(stages)):
                    error('$.stage_id', 'ENTRY_ORDER', '首课须对应路线起点，后续目标放在后面的阶段')
                for dep in stages[stage]['requires']:
                    if dep not in visited:
                        error('$.stage_id', 'ENTRY_ORDER', '缺少前一阶段的正式课：' + dep)
                visited.add(stage)
        chapter_positions = {}
        taught = set()
        for key, chapter in chapters.items():
            loc = '$.chapters.' + key
            chapter_positions[key] = anchor(chapter.get('anchor'), loc + '.anchor')
            for field in ('reasoning_chain', 'worked_example_anchors'):
                values = strings(chapter.get(field), loc + '.' + field)
                if field == 'worked_example_anchors':
                    for value in values:
                        anchor(value, loc + '.' + field, teaching=True)
            for value in strings(chapter.get('concept_ids'), loc + '.concept_ids', True):
                if value not in concepts:
                    error(loc + '.concept_ids', 'PLAN_REFERENCE', '讲授概念不存在：' + value)
                taught.add(value)
            if 'variation_anchor' in chapter:
                variation = anchor(chapter['variation_anchor'], loc + '.variation_anchor',
                                   teaching=True, static=True)
                if variation and variation[0] != page_name and not precedes(variation, (page_name, 0)):
                    error(loc + '.variation_anchor', 'PLAN_ORDER', '变式须来自本页或先前正式课')
            text(chapter.get('boundaries'), loc + '.boundaries')
            text(chapter.get('transition'), loc + '.transition')
        for key, chapter in chapters.items():
            for dep in chapter.get('depends_on', []) if isinstance(chapter.get('depends_on'), list) else []:
                if chapter_positions.get(key) and chapter_positions.get(dep) and not precedes(chapter_positions[dep], chapter_positions[key]):
                    error('$.chapters.' + key, 'PLAN_ORDER', '章节依赖须在当前章之前')
        for key in concepts.keys() - taught - verified.keys():
            error('$.concepts.' + key, 'PLAN_COVERAGE', '概念未映射到章节，也无先前掌握证据')
        formal_minutes = 0
        for key, exercise in exercises.items():
            loc = '$.exercises.' + key
            position = anchor(exercise.get('anchor'), loc + '.anchor')
            if type(exercise.get('required')) is not bool or exercise.get('kind') not in ('formal', 'diagnostic', 'exploration'):
                error(loc, 'PLAN_SCHEMA', '题目需标明 required 布尔值和 kind')
            minutes = exercise.get('minutes')
            if not finite_number(minutes) or minutes < 0:
                error(loc + '.minutes', 'PLAN_SCHEMA', '耗时须为非负有限数值')
            else:
                formal_minutes += minutes  # Includes diagnostic and renamed activities.
            depth = exercise.get('required_depth')
            if type(depth) is not int or not 1 <= depth <= 5:
                error(loc + '.required_depth', 'PLAN_SCHEMA', '所需深度须为 1–5 整数')
                depth = 5
            required = strings(exercise.get('required_concepts'), loc + '.required_concepts', True)
            strings(exercise.get('operations'), loc + '.operations', True)
            text(exercise.get('transfer'), loc + '.transfer')
            evidence = exercise.get('teaching_evidence')
            if not isinstance(evidence, list) or any(not isinstance(item, dict) for item in evidence):
                error(loc + '.teaching_evidence', 'PLAN_SCHEMA', '需要 concept_id 与 anchor 组成的讲授证据数组')
                evidence = []
            mapped = {}
            for item in evidence:
                cid = item.get('concept_id')
                if not isinstance(cid, str) or cid not in concepts:
                    error(loc + '.teaching_evidence', 'PLAN_REFERENCE', '讲授证据引用未知概念')
                    continue
                mapped[cid] = anchor(item.get('anchor'), loc + '.teaching_evidence.' + cid, before=position if cid not in verified else None, teaching=True)
            scaffolded = exercise.get('kind') in ('diagnostic', 'exploration') and exercise.get('required') is False
            for cid in required:
                concept = concepts.get(cid)
                if not concept:
                    error(loc, 'PLAN_REFERENCE', '题目要求未声明的概念：' + cid)
                    continue
                if cid not in verified and not scaffolded:
                    if concept.get('status') not in STATES[2:] or type(concept.get('depth')) is not int or concept['depth'] < depth:
                        error(loc, 'PLAN_UNTAUGHT', '题目要求的概念尚未按所需深度讲解：' + cid)
                    if not mapped.get(cid):
                        error(loc, 'PLAN_EVIDENCE', '缺少题目前的实际讲授证据：' + cid)
                    if positions.get(cid) and position and not precedes(positions[cid], position):
                        error(loc, 'PLAN_ORDER', '概念首次讲授在题目之后：' + cid)
                if exercise.get('required') and concept.get('importance') == 'optional' and cid not in verified:
                    error(loc, 'PLAN_OPTIONAL_DEPENDENCY', '必做题不得隐藏依赖选读概念：' + cid)
            examples = strings(exercise.get('answer_example_anchors'), loc + '.answer_example_anchors', not scaffolded)
            for value in examples:
                anchor(value, loc + '.answer_example_anchors', before=position, teaching=True)
        declared = {urlsplit(item.get('anchor', '')).fragment for item in exercises.values() if isinstance(item.get('anchor'), str) and urlsplit(item['anchor']).path in ('', page_name)}
        for value in page.exercises:
            if not value or value not in declared:
                error('$.exercises', 'PLAN_EXERCISE_COVERAGE', 'HTML 作答区必须有稳定 id 并纳入全局题量预算：' + str(value))
        for key, interaction in interactions.items():
            loc = '$.interactions.' + key
            value = interaction.get('anchor')
            anchor(value, loc + '.anchor')
            if isinstance(value, str):
                parsed = urlsplit(value)
                matches = pages.get(parsed.path or page_name, page).ids.get(parsed.fragment, [])
                if matches and (parsed.fragment != key or (matches[0][4].get('data-interactive') or matches[0][4].get('data-view-kind')) != interaction.get('type')):
                    error(loc, 'PLAN_INTERACTION', 'interaction_id、HTML id、type 与 data-interactive 必须一致')
            anchor(interaction.get('static_anchor'), loc + '.static_anchor', static=True)
            for cid in strings(interaction.get('concept_ids'), loc + '.concept_ids', True):
                if cid not in concepts:
                    error(loc + '.concept_ids', 'PLAN_REFERENCE', '互动目标概念不存在：' + cid)
            for field in ('type', 'model', 'expected_output'):
                text(interaction.get(field), loc + '.' + field)
            strings(interaction.get('inputs'), loc + '.inputs')
            strings(interaction.get('states'), loc + '.states', True)
            design = interaction.get('design')
            if isinstance(design, dict) and design.get('pattern_ids'):
                from design_patterns import catalog
                names = catalog()
                for name in strings(design['pattern_ids'], loc + '.design.pattern_ids'):
                    if name not in names:
                        error(loc + '.design.pattern_ids', 'PLAN_PATTERN', '找不到设计模式：' + name)
            for asset in strings(interaction.get('assets'), loc + '.assets'):
                target = safe_local(asset, ('assets',))
                if not target or not target.is_file():
                    error(loc + '.assets', 'PLAN_ASSET', '互动资产须为课程内已有 assets/ 文件：' + asset)
                elif not any((root / page_name).parent.joinpath(unquote(urlsplit(link).path)).resolve() == target for link in page.links if not urlsplit(link).scheme):
                    error(loc + '.assets', 'PLAN_ASSET_REFERENCE', '计划声明的共享资产未在当前 HTML 引用：' + asset)
        actual_interactions = {key for key, nodes in page.ids.items() if nodes[0][4].get('data-interactive') or nodes[0][4].get('data-view-kind')}
        for key in actual_interactions - interactions.keys():
            error('$.interactions', 'PLAN_INTERACTION_COVERAGE', 'HTML 教学互动未纳入计划：' + key)
        budget = plan.get('budget')
        if not isinstance(budget, dict):
            error('$.budget', 'PLAN_SCHEMA', '需要全局学习活动时间预算')
        else:
            values = [budget.get(key) for key in ('teaching_minutes', 'exploration_minutes', 'assessment_minutes')]
            if (any(not finite_number(value) or value < 0 for value in values)
                    or not finite_number(sum(values)) or sum(values) <= 0):
                error('$.budget', 'PLAN_SCHEMA', '三项时间预算须为非负有限数值且总计大于零')
            else:
                teaching, exploration, assessment = values
                reason = budget.get('exception_reason')
                if reason:
                    text(reason, '$.budget.exception_reason')
                    exceptions.append({'file': file, 'reason': reason})
                if assessment < formal_minutes:
                    error('$.budget.assessment_minutes', 'PLAN_BUDGET', '评估预算少于所有题目（含诊断/预测）耗时总计')
                total = sum(values)
                if 'sessions' in budget:
                    try:
                        schedule(file, budget, total)
                    except ValueError as exc:
                        error('$.budget.sessions', 'PLAN_SESSIONS', str(exc))
                count = sum(item.get('kind') == 'formal' for item in exercises.values())
                if plan.get('mode') != 'exam' and not reason and (assessment / total > .15 or count > (8 if plan.get('delivery') == 'multi-chapter' else 3)):
                    emit(file, '$.budget', 'PLAN_BUDGET_REVIEW', '教学型模式正式作答超过 15% 或推荐题量；精简重复任务，必要例外须写明理由', True)
        if len(issues) == errors_before:
            if page_name == first:
                first_read = first_read_prompt(plan, page, concepts)
            rows = review_depth(plan, page, concepts, chapters)
            if rows:
                depth_review[page_name] = rows
            for row in rows:
                if row['review']:
                    emit(file, '$.chapters.' + row['chapter'], 'PLAN_DEPTH_REVIEW',
                         row['anchor'] + ' · ' + '。'.join(row['review']), True)
    for name, page in lessons.items():
        if name not in found:
            emit(name, 'main', 'PLAN_MISSING', '新课须先建立 lesson-plans/' + Path(name).stem + '.json；旧课可继续使用，补计划后再做语义审查', not (strict or page.required))
    if require_entry and (not first or first not in found):
        emit(first or 'lessons', '$.course_entry', 'ENTRY_MISSING', '请提供首节正式课及其起点计划')
    landscape = (entry or {}).get('landscape')
    coverage = []
    if landscape:
        for area in landscape['areas']:
            coverage.append({'name': area['name'], 'planned': area['stages'],
                             'intro': area.get('intro'), 'deferred': 'defer' in area,
                             'with_lessons': [s for s in area['stages'] if s in visited]})
    return {'valid': not issues, 'plans_checked': len(checked), 'plan_files': checked, 'issues': issues,
            'field_review': {'areas': coverage, 'semantic_review': 'not_performed'},
            'scope_review': {'status': 'not_performed', 'basis': 'public_structure_only'},
            'first_read': {'status': 'not_performed', 'page': first, 'next': first_read},
            'progress': {'covered_stages': [k for k in stages if k in visited],
                         'learner_evidence': 'not_assessed'},
            'course_entry': {k: entry[k] for k in ('scope', 'level', 'approach')} if entry else None,
            'warnings': warnings, 'depth_review': depth_review, 'budget_exceptions': exceptions, 'semantic_review': 'not_performed',
            'limits': '结构结果与教学复核、学员表现分别记录。校验公开计划、引用和顺序。解释、依据与示范深度需结合正文复核。检查器不读取答案、聊天或密钥。'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=Path)
    parser.add_argument('--require-entry', action='store_true', help='require a first-lesson entry decision')
    parser.add_argument('--strict-plans', action='store_true', help='require a plan for every lesson, including legacy pages')
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    try:
        report = check_teaching_plans(args.course, args.strict_plans, require_entry=args.require_entry)
    except (ValueError, OSError, UnicodeError):
        print(json.dumps({'error': '无法读取课程公开文件'}, ensure_ascii=False))
        return 2
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(f"教学计划结构：{'通过' if report['valid'] else '未通过'}；计划 {report['plans_checked']}；语义未审查")
        for item in report['issues'] + report['warnings']:
            print(f"{item['file']} {item['location']} [{item['code']}] {item['message']}")
        print(report['limits'])
    return 0 if report['valid'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
