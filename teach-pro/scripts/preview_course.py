"""Locate built course pages and optionally capture an author-defined desktop browser run."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import sys

from check_course import Page


def inventory(root):
    if not (root / 'COURSE.md').is_file() or not (root / 'index.html').is_file():
        raise ValueError('请选择含 COURSE.md 和 index.html 的已构建课程目录')
    files = [root / 'index.html']
    files.extend(sorted((root / 'lessons').glob('*.html')))
    files.extend(sorted((root / 'practice').glob('*.html')))
    files.extend(sorted((root / 'reference').glob('*.html')))
    pages = []
    for file in files:
        if not file.resolve().is_relative_to(root):
            raise ValueError(f'课页指向课程之外：{file.name}')
        parsed = Page(file.read_text(encoding='utf-8-sig'))
        instances = [
            {'attribute': name, 'kind': node.attrs[name], 'id': node.attrs.get('id')}
            for node in parsed.nodes
            for name in ('data-interactive', 'data-view-kind', 'data-quiz')
            if name in node.attrs
        ]
        pages.append({'path': file.relative_to(root).as_posix(), 'instances': instances})
    return pages


def capture_state(tab, output, name, *, mask=None):
    """Compare the visible desktop window with the whole document at the same step."""
    viewport = name + '-viewport.png'
    document = name + '.png'
    options = {'mask': [mask]} if mask is not None else {}
    tab.screenshot(path=output / viewport, **options)
    overflow = tab.evaluate("""() => {
        const root = document.scrollingElement || document.documentElement;
        return Math.max(0, root.scrollWidth - root.clientWidth);
    }""")
    tab.screenshot(path=output / document, full_page=True, **options)
    return {'viewport_image': viewport, 'full_image': document, 'overflow_x_px': overflow}


def capture(page, output, browser_path, width, operations, height=900):
    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError:
        return {'status': 'unverified', 'reason': '可选 Python Playwright 不可用'}
    result = {'status': 'failed', 'page_errors': [], 'observations': [], 'captures': [],
              'viewport': {'width': width, 'height': height}}
    try:
        with sync_playwright() as playwright:
            try:
                browser = playwright.chromium.launch(executable_path=browser_path)
            except Error as exc:
                return {'status': 'unverified', 'reason': '浏览器无法启动，请检查可执行文件'}
            with browser.new_context(viewport=result['viewport'],
                                     service_workers='block') as context:
                context.route('http://**/*', lambda route: route.abort())
                context.route('https://**/*', lambda route: route.abort())
                tab = context.new_page()
                tab.set_default_timeout(3500)
                tab.on('pageerror', lambda error: result['page_errors'].append('页面脚本报错，请在隔离副本复查'))
                tab.goto(page.as_uri(), wait_until='load')
                mask = tab.locator('input,textarea,select,iframe,dialog,[contenteditable],[data-save-key],'
                                   '[data-private],[data-chat],.tutor-chat,[data-author],[data-answer],'
                                   '[data-quiz-feedback],[data-feedback],[data-homework-feedback],'
                                   '[data-solution],[data-rubric],[data-grading],.answer,.quiz-feedback,'
                                   '[data-homework-response],[data-answer-key]')
                result['captures'].append(capture_state(tab, output, 'initial', mask=mask))
                edited = False
                for index, operation in enumerate(operations, 1):
                    selector = operation['selector']
                    target = tab.locator(selector)
                    action = operation['action']
                    edited |= action == 'fill' or (action == 'press' and operation['value'] not in
                                                    ('Tab', 'Shift+Tab', 'Enter', 'Escape', 'Space'))
                    if action == 'click':
                        target.click()
                    elif action == 'fill':
                        target.fill(operation['value'])
                    elif action == 'press':
                        target.press(operation['value'])
                    observed = tab.locator(operation.get('observe', selector))
                    result['observations'].append({
                        'action': action, 'step': index, 'text': None,
                        'visible': observed.is_visible(),
                        'disabled': observed.is_disabled(),
                        'value': None,
                    })
                    if not edited:
                        result['captures'].append(capture_state(tab, output, f'step-{index:02d}', mask=mask))
                    else:
                        result['withheld_after_input'] = True
                if not result['page_errors']:
                    result['status'] = 'captured'
    except (Error, subprocess.SubprocessError) as exc:
        result['reason'] = '浏览器操作中断，请检查页面和步骤'
    return result


def read_operations(path):
    steps = json.loads(path.read_text(encoding='utf-8-sig')) if path else []
    if not isinstance(steps, list):
        raise ValueError('操作文件必须是 JSON 数组')
    for step in steps:
        if not isinstance(step, dict) or step.get('action') not in {'click', 'fill', 'press', 'observe'}:
            raise ValueError('每步 action 必须是 click、fill、press 或 observe')
        if not isinstance(step.get('selector'), str) or not step['selector'].strip():
            raise ValueError('每步需要唯一元素的 CSS selector')
        if 'observe' in step and (not isinstance(step['observe'], str) or not step['observe'].strip()):
            raise ValueError('observe 必须是唯一元素的 CSS selector')
        if step['action'] in {'fill', 'press'} and not isinstance(step.get('value'), str):
            raise ValueError('fill 和 press 需要字符串 value')
    return steps


def resolved_output(requested):
    if requested.is_symlink():
        raise ValueError('截图目录须为全新目录，不能是符号链接')
    try:
        return requested.resolve()
    except RuntimeError as exc:
        raise ValueError('截图路径无法解析') from exc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('course', type=Path, help='已构建的课程目录')
    parser.add_argument('--page', default='index.html', help='课程内的相对课页')
    parser.add_argument('--browser-out', type=Path, help='课程外的全新截图目录。省略时只盘点')
    parser.add_argument('--browser', help='本机 Chrome/Chromium/Edge 可执行文件，可选')
    parser.add_argument('--width', type=int, default=1280, help='桌面浏览器内容区宽度，默认 1280，左右分屏可用 800')
    parser.add_argument('--height', type=int, default=900, help='桌面浏览器内容区高度，默认 900，左右分屏可用 650')
    parser.add_argument('--entry', action='store_true', help='离线实测首课锚点，需指定 --page 与 --browser-out')
    parser.add_argument('--steps', type=Path, help='作者操作 JSON，见 AUTHORING.md')
    parser.add_argument('--json', action='store_true', help='输出机器可读报告')
    args = parser.parse_args()
    status = 0
    try:
        root = args.course.resolve()
        pages = inventory(root)
        if args.page not in {page['path'] for page in pages}:
            raise ValueError('--page 须匹配课程盘点中的相对课页')
        if args.width <= 0:
            raise ValueError('--width 必须大于零')
        if args.height <= 0:
            raise ValueError('--height 必须大于零')
        if args.entry and (not args.browser_out or not args.page.startswith("lessons/")):
            raise ValueError("--entry 请指定 --page lessons/… 和 --browser-out")
        if args.steps and not args.browser_out:
            raise ValueError('--steps 需要 --browser-out')
        result = {
            'entry': 'index.html', 'pages': pages, 'page': args.page,
            'browser': {'status': 'unverified', 'reason': '仅执行了课页盘点'},
            'manual': [
                '在桌面浏览器检查常用窗口、800×650 分屏及 125% 和 200% 缩放，记录实际环境、页面错误与截图。',
                '按本课风险实际操作初态、一次变化及边界，对照正文示范及预期状态。',
            ],
        }
        if args.browser_out:
            operations = read_operations(args.steps)
            requested = args.browser_out
            output = resolved_output(requested)
            skill = Path(__file__).resolve().parents[1]
            if output.is_relative_to(root) or output.is_relative_to(skill):
                raise ValueError('截图目录须在课程与 Skill 目录之外')
            output.parent.mkdir(parents=True, exist_ok=True)
            if resolved_output(requested) != output:
                raise ValueError('截图目录解析结果已变化，请更换目标')
            output.mkdir()
            if args.entry:
                from readability import audit
                result['browser'] = audit(root / args.page, output, args.browser, args.width, args.height, operations)
                (output / 'entry.json').write_text(json.dumps(result['browser'], ensure_ascii=False, indent=2), encoding='utf-8')
            else:
                result['browser'] = capture(root / args.page, output, args.browser, args.width, operations, args.height)
            status = {'captured': 0, 'observed': 0, 'failed': 1, 'unverified': 3, 'review': 4}[result['browser']['status']]
    except (OSError, ValueError) as exc:
        result = {'error': str(exc)}
        status = 2
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    elif status == 2:
        print(result['error'], file=sys.stderr)
    else:
        for page in result['pages']:
            print(f"{page['path']}  ({len(page['instances'])} 个互动或作答实例)")
        print(f"浏览器 {result['browser']['status']}  {result['browser'].get('reason', '')}")
        if args.entry and args.browser_out:
            print(args.browser_out / 'entry.json')
            for env in result['browser'].get('environments', []):
                for label, view in env.get('readings', {}).items():
                    if label == env['name'] and env.get('media') == 'screen':
                        for item in view.get('media', []):
                            if fig := item.get('firstFigure'):
                                size = fig['minSvgTextPx']
                                print(label, f"首图含图注底边 {fig['bottomPx']}/{fig['viewportPx']} px，"
                                      f"横向溢出 {fig['overflowX']} px" + (f"，图中文字最小约 {size} px" if size else ''))
                    if view.get('leaked'):
                        print(label, '反馈提前出现，暂停盲读')
                    elif view['incomplete']:
                        print(label, '请按 issues 核实缺漏位置及对应图文')
        for state in result['browser'].get('captures', []):
            if state['overflow_x_px']:
                print(f"请核对 {state['viewport_image']}，整页横向溢出 {state['overflow_x_px']} px")
        print(*result['manual'], sep='\n')
    return status


if __name__ == '__main__':
    raise SystemExit(main())

