"""Desktop smoke checks on built courses, using an isolated Chrome profile."""
import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def verify(page, root, out):
    lesson = root / 'lessons/0001-mean-and-median.html'
    page.goto(lesson.as_uri())
    get = page.locator
    record = get('.homework-open[data-homework-key="lesson-0001-outlier-record"]')
    record.click()
    expect(get('.experiment-empty').first).to_be_visible()
    expect(get('.homework-panel.is-current')).not_to_contain_text('已提交')
    page.screenshot(path=out / 'empty.png')
    page.get_by_text('前往实验', exact=True).first.click()
    expect(get('.homework-dialog')).to_be_hidden()
    get('[data-action=record]').first.click()
    expect(record).to_have_text('已记录')
    page.reload()
    record.click()
    expect(get('#stats-record')).to_be_visible()
    assert get('#stats-record').input_value()
    expect(get('.experiment-empty').first).to_be_hidden()
    page.screenshot(path=out / 'record.png')
    page.keyboard.press('Escape')
    draft = get('.homework-open[data-homework-key="lesson-0001-evidence"]')
    draft.click()
    get('#lesson-evidence').fill('?')
    page.keyboard.press('Escape')
    page.reload()
    expect(draft).to_have_text('继续作答')
    draft.click()
    expect(get('.homework-list [aria-current=step] small')).to_have_text('草稿')
    get('#lesson-evidence').fill('0')
    get('.homework-finish').click()
    page.reload()
    expect(draft).to_have_text('已作答')
    draft.click()
    get('#lesson-evidence').fill('替换')
    expect(draft).to_have_text('继续作答')
    get('[data-homework-reset]').click()
    page.keyboard.press('Escape')
    expect(draft).to_have_text('开始作答')
    page.emulate_media(media='print')
    expect(get('#practice .homework-paper')).to_be_visible()
    expect(get('#lesson-evidence')).to_be_hidden()
    page.emulate_media(media='screen')
    page.evaluate("getSelection().selectAllChildren(document.querySelector('#intuition p'))")
    get('.tutor-open').click()
    expect(get('.tutor-empty')).to_contain_text('start-course')
    expect(get('.tutor-send')).to_be_hidden()
    expect(get('[data-selection-text]')).to_contain_text('五位同学')
    get('#tutor-message').fill('为什么平均是30？')
    get('.tutor-copy-draft').click()
    expect(get('.tutor-copy-draft')).to_have_text('已复制')
    text = page.evaluate('navigator.clipboard.readText()')
    assert '五位同学' in text and '为什么平均是30？' in text
    page.screenshot(path=out / 'copy.png')
    page.keyboard.press('Escape')
    get('.tutor-open').click()
    expect(get('#tutor-message')).to_have_value('为什么平均是30？')
    assert page.locator('script[src*="tutor-markdown"],script[src*="purify.min"],script[src*="marked.umd"]').count() == 0
    page.goto((root / 'settings.html').as_uri())
    expect(get('[data-settings-current]')).to_be_in_viewport()
    expect(get('[data-settings-current]')).to_contain_text('start-course')
    expect(get('.tutor-config')).to_be_hidden()


def home(page, root, out):
    page.goto((root / 'index.html').as_uri())
    expect(page.locator('main [data-reading-link]')).to_have_count(1)
    expect(page.locator('main')).not_to_contain_text('继续学习')
    page.locator('.chapter-links a').first.click()
    page.wait_for_function("""() => {
        const saved = JSON.parse(localStorage.getItem(document.body.dataset.courseKey + ':last-reading'));
        return saved?.page === location.pathname.split('/').pop() && saved.hash === location.hash;
    }""")
    page.goto((root / 'index.html').as_uri())
    expect(page.locator('[data-resume]')).to_contain_text('继续学习')
    assert '#' in page.locator('[data-resume]').get_attribute('href')
    page.screenshot(path=out / 'resume.png')


def service_states(page, root, out):
    # Only the UI state machine is under test. Stub the local endpoint without credentials.
    url = 'http://127.0.0.1:8123/lessons/0001-mean-and-median.html'
    def respond(route):
        path = route.request.url.split(':8123/', 1)[1].split('?')[0]
        if path == 'api/tutor/bootstrap':
            if mode == 'broken':
                route.fulfill(status=503, json={'error': '测试断开'})
            else:
                route.fulfill(json={'token': 'test', 'configured': mode == 'ready',
                                    'settings': {'model': 'mock'} if mode == 'ready' else {}})
        elif path.startswith('api/tutor/history/'):
            route.fulfill(json={'messages': []})
        elif path.startswith('api/'):
            route.fulfill(json={'fields': {}})
        elif (root / path).is_file() and (root / path).resolve().is_relative_to(root):
            route.fulfill(path=root / path)
        else:
            route.abort()
    page.route('http://127.0.0.1:8123/**', respond)
    mode = 'broken'
    page.goto(url)
    page.locator('.tutor-open').click()
    expect(page.locator('.tutor-empty')).to_contain_text('连接中断')
    mode = 'unconfigured'
    page.locator('.tutor-empty button').click()
    expect(page.locator('.tutor-empty a')).to_have_text('连接答疑模型')
    mode = 'ready'
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(page.locator('.tutor-suggestions button')).to_have_count(3)
    page.locator('.tutor-suggestions button').first.click()
    expect(page.locator('.tutor-send')).to_be_enabled()
    page.screenshot(path=out / 'connected.png')
    assert not page.evaluate("performance.getEntriesByType('resource').some(r => /tutor-markdown/.test(r.name))")


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('interactive', type=Path, help='Course created by scripts/build_interactive_example.py')
    parser.add_argument('recipe', type=Path, help='Built recipe-ratios course')
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        errors = []
        for theme in ('light', 'dark'):
            page = browser.new_page(viewport={'width': 800, 'height': 650}, color_scheme=theme,
                                    permissions=['clipboard-read', 'clipboard-write'], reduced_motion='reduce')
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.set_default_timeout(3500)
            folder = args.out / theme
            folder.mkdir(exist_ok=True)
            verify(page, args.interactive.resolve(), folder)
            home(page, args.recipe.resolve(), folder)
            service_states(page, args.interactive.resolve(), folder)
            assert not errors, errors
            print('PASS', theme, browser.version)
            page.close()
        browser.close()
