"""Read-only course structure checks. No learner files, network or semantic grading."""
from __future__ import annotations

import argparse
import importlib.util
import json
import re
from dataclasses import dataclass, field
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

# Loaded by path as this checker is also imported directly by third-party hosts.
_plan_spec = importlib.util.spec_from_file_location('teach_pro_plan_check', Path(__file__).with_name('check_teaching_plan.py'))
_plan_module = importlib.util.module_from_spec(_plan_spec)
_plan_spec.loader.exec_module(_plan_module)
check_teaching_plans = _plan_module.check_teaching_plans

VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
COUNT_RE = re.compile(r'(\d+)\s*道选择题\s*(?:[+＋和、]|与)\s*(\d+)\s*道(?:开放|自述)题')
REQUIRED = ('index.html', 'settings.html', 'serve_course.py', 'tutor_chat.py', 'credential_store.py',
            'assets/style.css', 'assets/course.js', 'assets/sync.js',
            'assets/tutor.js', 'assets/tutor-settings.js', 'assets/tutor-markdown.js',
            'assets/vendor/marked.umd.js', 'assets/vendor/purify.min.js',
            'assets/vendor/marked.LICENSE', 'assets/vendor/dompurify.LICENSE',
            'assets/vendor/dompurify.LICENSE-MPL')


@dataclass
class Node:
    tag: str
    attrs: dict
    line: int
    parent: Node | None = None
    children: list = field(default_factory=list)
    text: list = field(default_factory=list)

    def ancestors(self):
        parent = self.parent
        while parent is not None:
            yield parent
            parent = parent.parent

    def descendants(self):
        for child in self.children:
            yield child
            yield from child.descendants()


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.nodes, self.stack, self.issues, self.authoring_warnings = [], [], [], []
        self.feed(text)
        self.close()
        if re.search(r'\{\{[A-Z][A-Z0-9_]*\}\}', text):
            self.issues.append((1, 'TEMPLATE', '仍有未替换的模板插槽'))
        if self.rawdata.strip().startswith('<'):
            self.issues.append((self.getpos()[0], 'HTML_ATTRIBUTE', '标签或引号未完整结束'))

    def handle_starttag(self, tag, attrs):
        line = self.getpos()[0]
        names = [name for name, _ in attrs]
        if len(names) != len(set(names)):
            self.issues.append((line, 'HTML_ATTRIBUTE', '存在重复属性'))
        if any(any(char in name for char in '\"\'<=`') for name in names):
            self.issues.append((line, 'HTML_ATTRIBUTE', '属性名异常；检查引号是否转义'))
        node = Node(tag, dict(attrs), line, self.stack[-1] if self.stack else None)
        if node.parent:
            node.parent.children.append(node)
        self.nodes.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_data(self, data):
        for node in self.stack:
            if node.tag in {'h2', 'h3', 'h4', 'a'} or 'data-quiz-feedback' in node.attrs:
                node.text.append(data)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.stack.pop()

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                return


class TeachingBalance(HTMLParser):
    """Text-volume hint, separate from structural validity and pedagogical judgment."""
    def __init__(self, text):
        super().__init__()
        self.stack = []
        self.teaching = self.exercises = 0
        self.has_body = False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        main, body, exercise, skip = self.stack[-1][1:] if self.stack else (False, False, False, False)
        main = main or tag == 'main'
        body = body or 'lesson-body' in attrs.get('class', '').split()
        exercise = exercise or 'data-homework' in attrs or 'data-quiz' in attrs or attrs.get('data-exercise') == 'open'
        skip = skip or (tag in {'script', 'style', 'textarea', 'input', 'select', 'button', 'noscript'}
                        and not (tag == 'button' and 'data-annotation' in attrs))
        self.has_body = self.has_body or body
        if tag not in VOID:
            self.stack.append((tag, main, body, exercise, skip))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if not self.stack:
            return
        _, main, body, exercise, skip = self.stack[-1]
        if main and not skip:
            count = len(re.sub(r'\s+', '', data))
            if exercise:
                self.exercises += count
            elif body:
                self.teaching += count


def inspect_html(text):
    page = Page(text)
    ids, keys = set(), set()
    for node in page.nodes:
        for attribute, seen, code in [('id', ids, 'DUPLICATE_ID'), ('data-save-key', keys, 'SAVE_KEY')]:
            value = node.attrs.get(attribute)
            if value is not None:
                if not value or value in seen:
                    page.issues.append((node.line, code, '标识为空或重复'))
                seen.add(value)
        if 'data-quiz' not in node.attrs:
            continue
        children = list(node.descendants())
        radios = [child for child in children if child.tag == 'input' and child.attrs.get('type') == 'radio']
        values = [child.attrs.get('value') for child in radios]
        names = {child.attrs.get('name') for child in radios}
        if not radios or not all(values) or len(values) != len(set(values)) or len(names) != 1 or None in names or '' in names:
            page.issues.append((node.line, 'QUIZ_OPTIONS', '单选组需共用 name，且选项 value 非空、唯一'))
        if sum(child.attrs.get('data-correct') == 'true' for child in radios) != 1:
            page.issues.append((node.line, 'QUIZ_ANSWER', '单选题需恰好一个正确选项'))
        answer = (node.attrs.get('data-correct-answer') or '').strip()
        if answer and answer in values:
            page.authoring_warnings.append((node.line, 'QUIZ_ANSWER_LABEL',
                'data-correct-answer 应写可读答案；此处是内部选项值，运行时尝试读正确选项标签'))
        for radio in radios:
            if 'data-explanation' in radio.attrs:
                page.authoring_warnings.append((radio.line, 'QUIZ_FEEDBACK_ATTRIBUTE',
                    '单选项的错因使用 data-feedback；data-explanation 仅作为旧写法兼容'))
            if radio.attrs.get('data-correct') != 'true' and not (
                (radio.attrs.get('data-feedback') or '').strip()
                or (radio.attrs.get('data-explanation') or '').strip()
            ):
                page.authoring_warnings.append((radio.line, 'QUIZ_WRONG_REASON',
                    '为本选项提供具体错因；核对共用解析是否足以解释此选项'))
        if not any('data-quiz-submit' in child.attrs for child in children) or not any('data-quiz-feedback' in child.attrs for child in children):
            page.issues.append((node.line, 'QUIZ_STRUCTURE', '提交按钮和反馈区须在测验容器内'))
    page.authoring_warnings.extend(outline_warnings(page))
    return page


def exercise_warnings(page):
    """Check declared exercise ownership and fallback structure, without judging the answer text."""
    questions = [node for node in page.nodes if 'data-quiz' in node.attrs or node.attrs.get('data-exercise') == 'open']
    if not questions:
        return
    ownership = {id(question): question for question in questions}
    by_id = {node.attrs['id']: node for node in page.nodes if node.attrs.get('id')}

    def owner(node):
        return next((parent for parent in node.ancestors() if id(parent) in ownership), None)

    def marked_feedback(node):
        attrs = node.attrs
        return (any(name in attrs for name in ('data-homework-feedback', 'data-answer'))
                or 'answer' in (attrs.get('class') or '').split())

    def closed_details(node, stop=None):
        for container in (node, *node.ancestors()):
            if container is stop:
                break
            if container.tag == 'details' and 'open' not in container.attrs:
                summary = next(iter(container.children), None)
                if summary is not None and summary.tag == 'summary':
                    return True
        return False

    for question in questions:
        children = [node for node in question.descendants() if owner(node) is question]
        refs = set((question.attrs.get('aria-describedby') or '').split())
        for field in children:
            if field.attrs.get('data-save-key'):
                refs.update((field.attrs.get('aria-describedby') or '').split())
        referenced = [by_id[ref] for ref in refs if ref in by_id]
        if not any('data-homework-question' in child.attrs for child in children) and not any(
                (owner(ref) is None or owner(ref) is question) and 'hidden' not in ref.attrs and not marked_feedback(ref)
                for ref in referenced):
            yield (question.line, 'EXERCISE_QUESTION', '用 data-homework-question 标出题干，或用 aria-describedby 指向题干。')
        for child in children:
            if 'data-quiz-feedback' in child.attrs and (child.children or ''.join(child.text).strip()):
                yield (child.line, 'EXERCISE_FEEDBACK_EXPOSED', '运行时反馈区初始应为空，静态解析应折叠。')
        feedback = [child for child in children if marked_feedback(child) or child.tag == 'details']
        if not any(closed_details(node, question) for node in feedback):
            yield (question.line, 'EXERCISE_STATIC_FEEDBACK', '每道正式题内部须有默认折叠、可独立打开的 details/summary 解析。')

    for node in page.nodes:
        question = owner(node)
        if not marked_feedback(node) and not (question is not None and 'data-content-panel' in node.attrs):
            continue
        if question is None:
            if any(sum(id(child) in ownership for child in parent.descendants()) > 1
                   for parent in node.ancestors() if parent.tag not in {'html', 'body', 'main'}):
                yield (node.line, 'EXERCISE_SHARED_FEEDBACK', '疑似跨题共用解析；将反馈分别放入各正式题。')
        elif not closed_details(node, question):
            yield (node.line, 'EXERCISE_FEEDBACK_EXPOSED', '已标记的题目反馈须置于该题的默认折叠 details 内。')


# Match an explicit heading marker, leaving years, version names and measurements alone.
HEADING_PREFIX = re.compile(r'^(?:0[1-9][0-9]*[\s、．.)：:]|[1-9][0-9]?[、．)]|'
                            r'[1-9][0-9]?\.[ 　]+|第[一二三四五六七八九十百0-9]+[章节][\s：:])')


def outline_warnings(page):
    by_id = {node.attrs['id']: node for node in page.nodes if node.attrs.get('id')}
    warned_lines = set()
    for link in page.nodes:
        href = link.attrs.get('href') or ''
        if link.tag != 'a' or not href.startswith('#') or href == '#lesson-tutor':
            continue
        if not any('data-toc' in parent.attrs for parent in link.ancestors()):
            continue
        target = by_id.get(unquote(href[1:]))
        if target is None:
            continue
        heading = next((node for node in [target, *target.descendants()]
                        if node.tag in {'h2', 'h3', 'h4'}), None)
        for node in (link, heading):
            if node is not None and node.line not in warned_lines and HEADING_PREFIX.match(''.join(node.text).strip()):
                warned_lines.add(node.line)
                yield (node.line, 'OUTLINE_NUMBER_PREFIX',
                       '本目录或标题疑似手写章节号；页面会自动编号，请在浏览器复核')


def visual_warnings(root, file, page, text):
    """Review hints, not CSS cascade evaluation or contrast measurements."""
    svg_nodes = [node for node in page.nodes if node.tag == 'svg']
    if not svg_nodes:
        return []
    sources = [text]
    for node in page.nodes:
        if node.tag != 'link' or 'stylesheet' not in (node.attrs.get('rel') or '').split():
            continue
        url = urlsplit(node.attrs.get('href') or '')
        if url.scheme or url.netloc:
            continue
        target = (file.parent / unquote(url.path)).resolve()
        if (target.is_relative_to(root / 'assets') and target.suffix == '.css'
                and target.is_file()):
            sources.append(target.read_text(encoding='utf-8-sig'))
    defined = set(re.findall(r'(--[\w-]+)\s*:', '\n'.join(sources)))
    warnings = []
    for svg in svg_nodes:
        children = list(svg.descendants())
        paints = ' '.join(node.attrs.get(attr) or '' for node in [svg, *children]
                          for attr in ('fill', 'stroke', 'style'))
        missing = sorted(set(re.findall(r'var\(\s*(--[\w-]+)', paints)) - defined)
        if missing:
            warnings.append((svg.line, 'SVG_COLOR_VAR',
                'SVG 颜色变量未在本页或直接引用的本地样式中找到定义：'
                + ', '.join(missing) + '；核对回退颜色与深色主题。'))
        box = (svg.attrs.get('viewbox') or '').replace(',', ' ').split()
        try:
            width = float(box[2]) if len(box) == 4 else 0
        except ValueError:
            width = 0
        ancestor = svg.parent
        while ancestor and ancestor.tag != 'figure':
            ancestor = ancestor.parent
        wide = ancestor and 'visual-figure--wide' in (ancestor.attrs.get('class') or '').split()
        if width >= 600 and any(node.tag == 'text' for node in children) and not wide:
            warnings.append((svg.line, 'SVG_TEXT_SCALE',
                '宽 SVG 包含文字但未使用宽图容器；请在桌面分屏和浏览器放大时检查字号，必要时用 '
                'visual-figure--wide 与 --diagram-min-width 保持图内滚动。'))
    return warnings


def check_course(root, strict_plans=False, strict_exercises=False, require_entry=False):
    root = Path(root).resolve()
    if not root.is_dir():
        raise ValueError('课程目录不存在')
    issues, pages, texts, warnings = [], {}, {}, []
    balances, teaching_warnings = [], []

    def issue(file, line, code, message):
        issues.append({'file': file, 'line': line, 'code': code, 'message': message})

    def inside(file):
        return file.resolve().is_relative_to(root)

    for relative in REQUIRED:
        file = root / relative
        if not inside(file) or not file.is_file():
            issue(relative, 1, 'MISSING_COMPONENT', '默认课程组件不存在或位于课程目录之外')
    course_script = root / 'assets/course.js'
    if course_script.is_file() and 'homework.js' in course_script.read_text(encoding='utf-8-sig'):
        for relative in ('assets/homework.js', 'assets/homework.css'):
            if not (root / relative).is_file():
                issue(relative, 1, 'MISSING_COMPONENT', '作业弹窗组件未部署')
    candidates = [root / 'index.html', root / 'settings.html']
    for folder in ('lessons', 'practice', 'reference'):
        directory = root / folder
        if inside(directory) and directory.is_dir():
            candidates.extend(sorted(directory.glob('*.html')))
    for file in candidates:
        if not file.is_file() or not inside(file):
            continue
        relative = file.relative_to(root).as_posix()
        text = file.read_text(encoding='utf-8-sig')
        texts[relative] = text
        page = inspect_html(text)
        pages[file.resolve()] = page
        for line, code, message in page.authoring_warnings:
            teaching_warnings.append({'file': relative, 'line': line, 'code': code, 'message': message})
        for line, code, message in visual_warnings(root, file, page, text):
            warnings.append({'file': relative, 'line': line, 'code': code, 'message': message})
        if relative.startswith(('lessons/', 'practice/')):
            for line, code, message in exercise_warnings(page):
                if strict_exercises:
                    issue(relative, line, code, message)
                else:
                    teaching_warnings.append({'file': relative, 'line': line, 'code': code, 'message': message})
        for line, code, message in page.issues:
            issue(relative, line, code, message)
        for view in (n for n in page.nodes if n.attrs.get('data-view-kind')):
            if not any('data-view-state' in n.attrs for n in view.descendants()):
                issue(relative, view.line, 'VIEW_STATE', 'Missing static state explanation')
            for tag, attr, asset in [('link','href','learning-view.css'), ('script','src','learning-view.js')]:
                if not any(n.tag == tag and n.attrs.get(attr) == '../assets/' + asset for n in page.nodes):
                    issue(relative, view.line, 'VIEW_ASSET', 'Missing view dependency: ' + asset)
        interactive = [n for n in page.nodes if n.attrs.get('data-interactive')]
        if interactive:
            scripts = {n.attrs.get('src', '').split('/')[-1] for n in page.nodes if n.tag == 'script'}
            styles = {n.attrs.get('href', '').split('/')[-1] for n in page.nodes if n.tag == 'link'}
            if 'anime.umd.min.js' in scripts:
                license_file = root / 'assets/vendor/anime/anime.LICENSE'
                if not inside(license_file) or not license_file.is_file():
                    issue(relative, 1, 'MOTION_LICENSE', '请随课程保留 Anime.js 的 MIT 许可。')
            if 'interactive.js' not in scripts or 'interactive.css' not in styles:
                issue(relative, 1, 'INTERACTIVE_ASSETS', '交互页需加载共享interactive.js与interactive.css')
            for lab in interactive:
                if not lab.attrs.get('id'):
                    issue(relative, lab.line, 'INTERACTIVE_ID', '交互实例需有稳定唯一id')
                if lab.attrs.get('data-interactive') == 'annotation':
                    children = list(lab.descendants())
                    notes = [n for n in children if 'data-annotation-note' in n.attrs]
                    note_ids = {n.attrs.get('id') for n in notes if n.attrs.get('id')}
                    for button in (n for n in children if n.attrs.get('data-annotation-ref')):
                        if (button.attrs['data-annotation-ref'] not in note_ids or button.tag != 'button'
                                or 'data-annotation' not in button.attrs):
                            issue(relative, button.line, 'ANNOTATION_TARGET', '点读按钮需对应本区域内的句旁讲解id')
                    if any('hidden' in n.attrs for n in notes):
                        issue(relative, lab.line, 'ANNOTATION_STATIC', '句旁讲解在初始HTML可见，交互脚本挂载后再组织显示')
                if lab.attrs.get('data-interactive') == 'walkthrough':
                    children = list(lab.descendants())
                    steps = [n for n in children if 'data-walkthrough-step' in n.attrs]
                    controls = [n for n in children if 'data-walkthrough-go' in n.attrs]
                    step_ids = [n.attrs.get('id') for n in steps]
                    targets = [n.attrs.get('data-walkthrough-go') for n in controls]
                    if (len(steps) < 2 or not all(step_ids) or len(set(step_ids)) != len(steps)
                            or len(targets) != len(steps) or set(targets) != set(step_ids)
                            or any(n.tag != 'button' for n in controls)):
                        issue(relative, lab.line, 'WALKTHROUGH_STEPS', '分步讲读需至少两个独立步骤，入口按钮与步骤id一一对应')
                    if any('hidden' in n.attrs for n in steps):
                        issue(relative, lab.line, 'WALKTHROUGH_STATIC', '初始HTML保留全部讲读步骤可见，脚本挂载后再增强')
                for field in lab.descendants():
                    if 'data-experiment-record' in field.attrs and (field.tag != 'textarea' or not field.attrs.get('data-save-key') or 'hidden' in field.attrs):
                        issue(relative, field.line, 'INTERACTIVE_RECORD', '正式实验记录使用预声明的可见textarea与保存键')
        sidebar = next((node for node in page.nodes if 'sidebar' in (node.attrs.get('class') or '').split()), None)
        nav = next((node for node in sidebar.descendants() if node.tag == 'nav'), None) if sidebar else None
        if not nav or 'course-settings-nav' not in (nav.attrs.get('class') or '').split():
            issue(relative, 1, 'SETTINGS_NAV', '左侧首个导航应为课程设置')
        elif not any(child.tag == 'a' and (file.parent / unquote(urlsplit(child.attrs.get('href') or '').path)).resolve() == root / 'settings.html' for child in nav.descendants()):
            issue(relative, nav.line, 'SETTINGS_NAV', '设置入口未指向当前课程 settings.html')
        if relative.startswith('lessons/'):
            balance = TeachingBalance(text)
            if balance.has_body:
                balances.append({'file': relative, 'teaching_characters': balance.teaching,
                                 'exercise_characters': balance.exercises})
                if balance.exercises > balance.teaching:
                    teaching_warnings.append({'file': relative, 'line': 1, 'code': 'EXERCISE_DENSITY',
                                              'message': '题干与解析文字量超过课堂讲解；复核并精简重复题目，补足必要示范与解释。交互教学价值需人工判断。'})
            for exercise in (n for n in page.nodes if n.attrs.get('data-exercise') == 'open'):
                children = list(exercise.descendants())
                fields = [n for n in children if n.attrs.get('data-save-key') and
                          (n.tag in {'textarea', 'select'} or n.tag == 'input' and n.attrs.get('type', 'text') in {'text', 'number', 'search', 'email', 'url', 'tel'})]
                if not fields:
                    issue(relative, exercise.line, 'EXERCISE_INPUT', '开放练习需在题后提供自动保存输入字段')
                else:
                    first_hint = next((i for i, n in enumerate(children) if n.tag == 'details'), len(children))
                    if children.index(fields[0]) > first_hint:
                        issue(relative, fields[0].line, 'EXERCISE_INPUT_ORDER', '回答框应位于提示和解析之前')
                    for field in fields:
                        if not any(n.tag == 'label' and n.attrs.get('for') == field.attrs.get('id') for n in children):
                            issue(relative, field.line, 'EXERCISE_INPUT_LABEL', '题后回答框需有对应标签')
            footer = next((n for n in page.nodes if n.attrs.get('id') == 'learning-input'), None)
            if footer and sum(n.tag == 'textarea' for n in footer.descendants()) > 1:
                warnings.append({'file': relative, 'line': footer.line, 'code': 'GROUPED_ANSWERS',
                                 'message': '旧页答案集中在课末；建议原位移动到各题后，保留原保存键，课末只留疑难。'})
            if not any(node.attrs.get('id') == 'learning-input' for node in page.nodes):
                issue(relative, 1, 'TUTOR_ANCHOR', '缺少课末学习记录锚点')
            if not any(node.tag == 'script' and urlsplit(node.attrs.get('src') or '').path == '../assets/tutor.js' for node in page.nodes):
                issue(relative, 1, 'TUTOR_SCRIPT', '课页未加载默认答疑组件')
    for file, page in pages.items():
        relative = file.relative_to(root).as_posix()
        if relative.startswith('lessons/'):
            main = next((node for node in page.nodes if node.tag == 'main'), None)
            kind = main.attrs.get('data-lesson-kind') if main else None
            supplement_id = re.fullmatch(r'(\d{4})-s\d{2}-.+', file.stem)
            if kind is not None and kind not in ('formal', 'supplement'):
                issue(relative, main.line, 'LESSON_KIND', '课程类型应为 formal 或 supplement')
            if supplement_id or kind == 'supplement':
                related = main.attrs.get('data-related-lesson') if main else None
                if kind != 'supplement' or not supplement_id or related != supplement_id[1]:
                    issue(relative, main.line if main else 1, 'LESSON_RELATION', '补充页分类、文件关联编号与 data-related-lesson 不一致')
                elif not any(other.parent == file.parent and other.stem.startswith(related + '-')
                             and not re.fullmatch(r'\d{4}-s\d{2}-.+', other.stem)
                             and not any(n.tag == 'main' and n.attrs.get('data-lesson-kind') == 'supplement'
                                         for n in other_page.nodes)
                             for other, other_page in pages.items()):
                    issue(relative, main.line, 'LESSON_PARENT', '补充页关联的正式课不存在')
        for node in page.nodes:
            for attribute in ('href', 'src'):
                value = node.attrs.get(attribute)
                if not value:
                    continue
                url = urlsplit(value)
                if url.scheme in ('https', 'http', 'mailto', 'data', 'tel') or value.startswith('//'):
                    continue  # Never fetch or claim verification of external resources.
                if url.scheme:
                    issue(relative, node.line, 'LINK_SCHEME', '链接使用不支持的协议')
                    continue
                destination = (file.parent / unquote(url.path)).resolve() if url.path else file
                if not inside(destination):
                    issue(relative, node.line, 'OUTSIDE_COURSE', '本地链接越出课程目录')
                elif not destination.is_file():
                    issue(relative, node.line, 'MISSING_LINK', '本地链接或资产目标不存在')
                elif url.fragment and destination in pages and not any(item.attrs.get('id') == unquote(url.fragment) for item in pages[destination].nodes):
                    issue(relative, node.line, 'MISSING_ANCHOR', '链接锚点不存在')
    assessment = pages.get((root / 'practice/entry-assessment.html').resolve())
    counts = None
    if assessment:
        for node in assessment.nodes:
            if 'data-quiz' in node.attrs and not node.attrs.get('data-save-key'):
                issue('practice/entry-assessment.html', node.line, 'ASSESSMENT_UNSAVED', '影响起点的评估选择题缺少作答保存标识')
        choice = sum('data-quiz' in node.attrs for node in assessment.nodes)
        opened = sum(node.tag == 'textarea' and 'data-save-key' in node.attrs for node in assessment.nodes)
        counts = {'choice': choice, 'open_inputs': opened}
        count_sources = dict(texts)
        file = root / 'ENTRY-ASSESSMENT.md'
        if inside(file) and file.is_file():
            count_sources['ENTRY-ASSESSMENT.md'] = file.read_text(encoding='utf-8-sig')
        for relative, text in count_sources.items():
            for match in COUNT_RE.finditer(unescape(re.sub(r'<[^>]*>', '', text)) if relative.endswith('.html') else text):
                if (int(match[1]), int(match[2])) != (choice, opened):
                    issue(relative, 1, 'ASSESSMENT_COUNT', '题型数量描述与评估页输入结构不一致')
    plan_report = check_teaching_plans(root, strict=strict_plans, require_entry=require_entry)
    issues.extend(plan_report['issues'])
    planned_pages = {'lessons/' + Path(name).stem + '.html' for name in plan_report['plan_files']}
    for balance in balances:
        if balance['file'] in planned_pages and balance['exercise_characters'] > .25 * balance['teaching_characters']:
            teaching_warnings.append({'file': balance['file'], 'line': 1, 'code': 'EXERCISE_DENSITY_25',
                                      'message': '题面/选项/解析字符量超过核心教学量 25%；检查全局负担及计划例外。另计公式、代码和图解的学习时间，结合实际作答评估理解。'})
    return {'structurally_valid': not issues, 'pages_checked': len(pages),
            'assessment_counts': counts, 'issues': issues, 'visual_warnings': warnings,
            'content_balance': balances, 'teaching_warnings': teaching_warnings,
            'teaching_plan': plan_report,
            'plan_warnings': plan_report['warnings'],
            'semantic_review': 'not_performed',
            'limits': '教学内容待复核，学员能力待独立表现支持。结构检查覆盖课程文件、链接结构和教学计划。学员能力、概念、外链、播放和模型连接分别实测。检查器不读取答案、聊天或密钥配置。'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=Path)
    parser.add_argument('--json', action='store_true', help='print JSON; does not write a report file')
    parser.add_argument('--strict-exercises', action='store_true', help='require new-course formal exercise markup')
    parser.add_argument('--require-entry', action='store_true', help='require the first formal lesson to document the course entry')
    parser.add_argument('--strict-plans', action='store_true', help='require teaching plans for all lesson pages, including legacy pages')
    args = parser.parse_args()
    try:
        report = check_course(args.course, strict_plans=args.strict_plans, strict_exercises=args.strict_exercises, require_entry=args.require_entry)
    except (ValueError, OSError) as error:
        print(json.dumps({'error': type(error).__name__, 'message': '无法读取课程公开文件'}, ensure_ascii=False))
        return 2
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(f"结构检查：{'通过' if report['structurally_valid'] else '未通过'}；页面：{report['pages_checked']}")
        for issue in report['issues']:
            print(f"{issue['file']}:{issue['line']} [{issue['code']}] {issue['message']}")
        for warning in report['visual_warnings']:
            print(f"{warning['file']}:{warning['line']} [复核 {warning['code']}] {warning['message']}")
        for warning in report['teaching_warnings']:
            print(f"{warning['file']}:{warning['line']} [复核 {warning['code']}] {warning['message']}")
        for warning in report['plan_warnings']:
            print(f"{warning['file']}:{warning['line']} [计划复核 {warning['code']}] {warning['message']}")
        print(report['limits'])
    return 0 if report['structurally_valid'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
