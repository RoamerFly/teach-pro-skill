"""Offline first reading and optional Chromium observations. No user data or external model."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit

from check_teaching_plan import Anchors


def targets(root, page):
    path = root / 'lesson-plans' / (page.stem + '.json')
    if not path.resolve().is_relative_to(root) or not path.is_file():
        raise ValueError('请选择带公开计划的正式课')
    plan = json.loads(path.read_text(encoding='utf-8-sig'))
    parsed = Anchors(page.read_text(encoding='utf-8-sig'))
    points = {}

    def add(ref, role):
        url = urlsplit(ref)
        if url.path and url.path != plan['page']:
            return
        key = unquote(url.fragment)
        points.setdefault(key, []).append(role)

    entry = plan.get('course_entry', {})
    for role, ref in entry.get('orientation', {}).items():
        add(ref, role)
    if 'landscape' in entry:
        for role in ('overview', 'contrast', 'transfer'):
            add(entry['landscape'][role], 'field_' + role)
        for area in entry['landscape']['areas']:
            if 'intro' in area:
                add(area['intro'], 'field_intro')
        for item in entry['landscape'].get('foundations', []):
            add(item['distinction'], 'field_distinction')
    for bridge in entry.get('bridges', []):
        add(bridge['anchor'], 'bridge')
    if 'first_decision' in entry:
        add(entry['first_decision'], 'decision')
    for concept in plan['concepts']:
        if concept['status'] in ('explained', 'practiced'):
            add(concept['teaching_anchor'], 'concept')
            for ref in concept['examples']:
                add(ref, 'example')
    for chapter in plan['chapters']:
        for ref in chapter['worked_example_anchors']:
            add(ref, 'example')
    for task in plan['exercises']:
        add(task['anchor'], 'question')
    return [dict(id=k, roles=sorted(set(points[k]))) for k in sorted(
        points, key=lambda k: parsed.ids[k][0][1] if k in parsed.ids else -1)]


def paint_order(tab):
    """Reduce Chromium's paint snapshot in memory. Never serialize DOM values or attributes."""
    # Detaching a secondary debugging session resets print emulation in Chromium.
    # Keep exactly one observation session for the life of this isolated page.
    session = getattr(tab, '_reading_snapshot', None)
    if session is None:
        session = tab._reading_snapshot = tab.context.new_cdp_session(tab)
        # A new target session otherwise reverts to screen on the next navigation.
        if tab.evaluate("matchMedia('print').matches"):
            session.send('Emulation.setEmulatedMedia', {'media': 'print'})
    snap = session.send('DOMSnapshot.captureSnapshot',
                        {'computedStyles': [], 'includePaintOrder': True})
    doc, strings = snap['documents'][0], snap['strings']
    nodes, layout = doc['nodes'], doc['layout']
    pseudo = {i: strings[v] for i, v in zip(nodes['pseudoType']['index'], nodes['pseudoType']['value'])}
    excluded = set(nodes['shadowRootType']['index'])
    indices, names = {}, []
    for i, typ in enumerate(nodes['nodeType']):
        if nodes['parentIndex'][i] in excluded:
            excluded.add(i)
        if typ == 1 and i not in excluded and i not in pseudo:
            indices[i] = len(names)
            names.append(strings[nodes['nodeName'][i]].lower())
    orders = [0] * len(names)
    generated = []
    for i, order, box in zip(layout['nodeIndex'], layout['paintOrders'], layout['bounds']):
        if i in indices:
            orders[indices[i]] = order
        elif i in pseudo and nodes['parentIndex'][i] in indices and box[2] and box[3]:
            generated.append([indices[nodes['parentIndex'][i]], pseudo[i], order, box])
    return dict(names=names, orders=orders, generated=generated)


def probe(tab, **options):
    source = Path(__file__).with_name('entry_probe.js').read_text(encoding='utf-8')
    return tab.evaluate(source, dict(options, paint=paint_order(tab)))


def observe(tab, items, printing=False, *, after=False):
    rows = probe(tab, items=items, print=printing, after=after)
    for row in rows:
        text = row.pop('text')
        row['text_digest'] = hashlib.sha256(text.encode('utf8')).hexdigest()
    return rows


def initial_reading(tab):
    return probe(tab, reading=True)['text']


TIPS = {
    'partial': '按片段序号复查缺失关系、否定或单位，核实同一时刻有无完整等价表述',
    'contrast': '核对文字与合成背景的对比度',
    'leak': '首次可见反馈，暂停盲读，核实作答前展示条件',
    'hidden': '核对目标、父级、反馈条件与脚本替换，恢复先行正文',
    'transparent': '检查文字颜色、透明度与字号',
    'missing': '恢复正文定位和首次解释',
    'order': '检查脚本重排与前置先后',
    'covered': '移开固定遮罩并复查键盘路径',
    'clipped': '解除裁切或在图旁提供完整可视说明',
    'empty': '检查文本范围与实际布局',
    'inspect': '重看原片段与实际顺序，核对叠层、画面或控件能否提供等价依据',
}


def classify(rows, report, baseline):
    for row in rows:
        if (row['status'] == 'visible' and 'question' not in row['roles']
                and row['text_digest'] != baseline[row['id']]):
            row['status'] = 'inspect'
        if row['status'] != 'visible':
            row['action'] = TIPS[row['status']]
            if row['status'] != 'inspect':
                report['status'] = 'failed'
            elif report['status'] == 'observed':
                report['status'] = 'review'


def fingerprint(page, steps):
    """Version the public lesson, dependencies and action sequence without recording entries."""
    # Normalize both sides of the containment check (short paths, /var aliases).
    root = page.parent.parent.resolve()
    page = root / page.parent.name / page.name
    state = hashlib.sha256()
    files = [page, root / 'lesson-plans' / (page.stem + '.json'),
             Path(__file__), Path(__file__).with_name('entry_probe.js')]
    for group in ('assets', 'media'):
        files.extend(sorted(p for p in (root / group).rglob('*') if p.is_file() and
                            not p.is_symlink() and p.resolve().is_relative_to(root)))
    for file in files:
        state.update((file.relative_to(root).as_posix() if file.is_relative_to(root) else file.name).encode())
        with file.open('rb') as stream:
            for chunk in iter(lambda: stream.read(65536), b''):
                state.update(chunk)
        state.update(b'\x00')
    # Filled values are deliberately outside the comparable evidence set.
    safe = [{k:v for k,v in step.items() if k in ('action', 'selector', 'observe') or
             k == 'value' and step['action'] == 'press'} for step in steps]
    state.update(json.dumps(safe, sort_keys=True).encode())
    return state.hexdigest()


def audit(page, output, browser_path, width, height, steps):
    try:
        from playwright.sync_api import sync_playwright, Error, TimeoutError as BrowserTimeout
    except ImportError:
        return dict(status='unverified', reason='待安装可选的 Python Playwright 后实测')
    root = page.parent.parent
    items = targets(root, page)
    cutoff = next((v['id'] for v in items if 'place' in v['roles']), None) if any(
        'field_distinction' in v['roles'] for v in items) else None
    if not items:
        return dict(status='unverified', reason='无可测锚点，请实读首个判断与示范')
    report = dict(page=page.relative_to(root).as_posix(), status='observed', environments=[],
                  assistive_technology='unverified', keyboard='unverified',
                  probe_sha256=hashlib.sha256(Path(__file__).with_name('entry_probe.js').read_bytes()).hexdigest(),
                  sha256=hashlib.sha256(page.read_bytes()).hexdigest())
    report.update(material_sha256=fingerprint(page, steps), teaching='unverified',
                  learning='unverified', structure='see_course_report')
    baseline = {}
    try:
        with sync_playwright() as pw:
            try:
                browser = pw.chromium.launch(executable_path=browser_path)
            except Error:
                return dict(status='unverified', reason='未能启动浏览器，检查 --browser 路径')
            report['version'] = browser.version
            for name, w, h, js, theme in [
                    ('static', width, height, False, 'light'), ('desktop', width, height, True, 'light'),
                    ('split', 800, 650, True, 'dark'), ('print', width, height, False, 'light')]:
                env = dict(name=name, width=w, height=h, script=js, theme=theme)
                report['environments'].append(env)
                with browser.new_context(viewport=dict(width=w, height=h), java_script_enabled=js,
                                         color_scheme=theme, offline=True, service_workers='block') as ctx:
                    tab = ctx.new_page()
                    tab.set_default_timeout(4000)
                    tab.emulate_media(media='print' if name == 'print' else 'screen')
                    tab.goto(page.as_uri())
                    # JS-disabled contexts cannot resolve timers or animation promises.
                    for _ in range(15):
                        if tab.evaluate('''() => document.fonts.status === "loaded" &&
                                !document.getAnimations().some(a=>a.playState==="running" &&
                                Number.isFinite(a.effect.getComputedTiming().endTime))'''):
                            break
                        tab.wait_for_timeout(50)
                    tab.wait_for_timeout(250)
                    env['media'] = tab.evaluate("matchMedia('print').matches ? 'print' : 'screen'")
                    env['actual_tone'] = tab.evaluate("matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'")
                    if env['media'] != ('print' if name == 'print' else 'screen') or env['actual_tone'] != theme:
                        if report['status'] != 'failed':
                            report.update(status='unverified', reason='当前媒体或主题与请求不一致')
                    rows = env['anchors'] = observe(tab, items, name == 'print')
                    if name == 'static':
                        baseline = {r['id']: r['text_digest'] for r in rows}
                    classify(rows, report, baseline)

                    def capture(label, records, after=False):
                        # Capture pre-action pixels only. Keep each comparison tied to its own frame.
                        view = probe(tab, reading=True, after=after, stopBefore=cutoff if label == 'static' else None)
                        opening = view.pop('opening', None)
                        if opening and not view.get('leaked'):
                            # Keep framing separate so reading the opening never gives away the recap.
                            env['focus'] = {
                                key: tab.locator(selector).all_inner_texts() for key, selector in (
                                    ('title', 'main .lesson-toolbar-context h1:visible'),
                                    ('summary', 'main .lesson-toolbar-context .lead:visible'),
                                    ('goals', 'main > #orientation:visible'),
                                    ('chapters', 'article.lesson-body > section > h2:visible, article.lesson-body > h2:visible'),
                                    ('takeaway', 'main > #mental-model > p:visible'))
                            }
                            excerpt = output / 'opening.txt'
                            excerpt.write_text(opening, encoding='utf-8')
                            view['opening'] = {'file': excerpt.name, 'sha256': hashlib.sha256(excerpt.read_bytes()).hexdigest()}
                        mask = tab.locator(view.pop('mask') + ',[data-homework-response]') if 'mask' in view else None
                        path = 'reading.txt' if label == 'static' else label + '.txt'
                        text = view.pop('text')
                        if view.get('leaked'):
                            text = '〔首次阅读已泄题，暂停使用〕'
                            report['blind_use'] = 'blocked'
                        (output / path).write_text(text, encoding='utf-8')
                        view['sha256'] = hashlib.sha256((output / path).read_bytes()).hexdigest()
                        view['state'] = label
                        view['visual'] = ('failed' if any(r['status'] not in ('visible', 'inspect') for r in records)
                                          else 'review' if any(r['status'] == 'inspect' for r in records) else 'observed')
                        view['file'] = path
                        env.setdefault('readings', {})[label] = view
                        if view.get('leaked'):
                            report['status'] = 'failed'
                        elif view['incomplete'] and report['status'] == 'observed':
                            report['status'] = 'review'
                        if after or view.get('leaked') or mask is None:
                            return
                        for i, row in enumerate(records):
                            if row['status'] == 'visible' or row['status'] == 'missing':
                                continue
                            tab.evaluate("""id=>document.getElementById(id)?.scrollIntoView(
                                {block:'center',inline:'center',behavior:'instant'})""", row['id'])
                            row['image'] = f'{label}-{i}.png'
                            tab.screenshot(path=output / row['image'], mask=[mask])
                        tab.evaluate("()=>window.scrollTo({top:0,left:0,behavior:'instant'})")
                        view['overview'] = label + '.png'
                        tab.screenshot(path=output / view['overview'], mask=[mask])

                    capture(name, rows)
                    if js and steps:
                        edited = False
                        for n, op in enumerate(steps, 1):
                            el = tab.locator(op['selector'])
                            if op['action'] == 'press' and op['value'] not in (
                                    'Enter', 'Tab', 'Shift+Tab', 'Escape', 'ArrowUp', 'ArrowDown',
                                    'ArrowLeft', 'ArrowRight', 'Home', 'End'):
                                edited = True
                            if op['action'] == 'click':
                                el.click()
                            elif op['action'] == 'press':
                                el.press(op['value'])
                                report['keyboard'] = 'specified_keys_only'
                            elif op['action'] == 'fill':
                                el.fill(op['value'])
                                edited = True
                            env.setdefault('steps', []).append(tab.locator(op.get('observe', op['selector'])).is_visible())
                            tab.wait_for_timeout(250)
                            if edited:
                                if report['status'] == 'observed':
                                    report['status'] = 'review'
                                env.setdefault('withheld_from_step', n)
                                env.setdefault('states', []).append([])
                                continue
                            current = observe(tab, items, after=True)
                            env.setdefault('states', []).append(current)
                            classify(current, report, baseline)
                            capture(f'{name}-step{n}', current, after=True)
                        env['after_steps'] = env['states'][-1]
                        if not all(env['steps']) and report['status'] != 'failed':
                            report['status'] = 'review'
                    waiting = env['readings'][name].get('panels', {})
                    env['unseen_panels'] = [key for key in waiting if not any(
                        r.get('panels', {}).get(key) == 'shown' for r in env['readings'].values())]
                    if env['unseen_panels'] and report['status'] == 'observed':
                        report['status'] = 'review'
            browser.close()
    except BrowserTimeout:
        if report['status'] != 'failed':
            report['status'] = 'unverified'
        report['reason'] = '观测超时，未完成的路径须重测'
    except Error:
        report.update(status='failed', reason='观测中断，请检查页面、操作与浏览器状态')
    return report
