"""Desktop action feedback on generated course pages. Model responses use isolated fixtures."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LESSON = '/lessons/0001-mean-and-median.html'


def exercise(page, course, base, shot):
    get = page.locator
    page.goto(base + '/index.html')
    button = get('.sidebar-collapse')
    before = button.get_attribute('aria-expanded')
    button.click()
    assert button.get_attribute('aria-expanded') != before
    button.click()
    expect(button).to_have_attribute('aria-expanded', before)
    for lesson in sorted((course / 'lessons').glob('*.html')):
        page.goto(base + '/lessons/' + lesson.name)
        get('[data-action="reset"]').first.click()
        message = get('[data-action="reset"]').first.get_attribute('data-reset-notice')
        assert message
        expect(get('.course-notice')).to_have_text(message)
        get('[data-action="reset"]').first.click()
        expect(get('.course-notice')).to_have_text(message)
        if get('[data-action="record"]').count():
            get('[data-action="record"]').first.click()
            expect(get('.course-notice')).to_have_text('实验数据已填入本课记录')
            assert get('[data-experiment-record]').first.input_value()
            expect(get('.course-notice')).to_be_in_viewport()
    page.goto(base + '/practice/entry-assessment.html')
    get('.homework-open').first.click()
    get('[data-quiz-submit]').click()
    expect(get('[data-quiz-feedback]')).to_contain_text('请先选择')
    expect(get('[data-quiz-feedback]')).to_be_in_viewport()
    get('.homework-finish').click()
    expect(get('[data-homework-error]')).to_be_visible()
    expect(get('[data-quiz] input').first).to_be_focused()
    get('[value="mean-30"]').check()
    expect(get('[data-homework-error]')).to_be_hidden()
    get('[data-quiz-submit]').click()
    expect(get('[data-quiz-feedback]')).to_contain_text('回答正确')
    expect(get('.homework-save')).to_have_text('已写入课程目录')
    shot('quiz')
    get('[data-homework-reset]').click()
    expect(get('[data-homework-error]')).to_have_text('本题已重置')
    expect(get('[data-quiz-feedback]')).to_be_empty()
    page.keyboard.press('Escape')
    page.goto(base + LESSON)
    get('.homework-open').first.click()
    get('#stats-prediction').fill('中位数不变')
    expect(get('.homework-save')).to_have_text('正在同步…')
    expect(get('.homework-save')).to_have_text('已写入课程目录')
    page.keyboard.press('Escape')
    get('.record-tools summary').click()
    with page.expect_download() as download:
        get('[data-save-export]').click()
    data = json.loads(download.value.path().read_text(encoding='utf8'))
    assert '中位数不变' in data['fields'].values()
    expect(get('.course-notice')).to_have_text('已发起学习记录下载')
    expect(get('.record-tools summary')).to_be_focused()
    page.once('dialog', lambda dialog: dialog.dismiss())
    get('.record-tools summary').click()
    get('[data-save-clear]').click()
    expect(get('#stats-prediction')).to_have_value('中位数不变')
    page.once('dialog', lambda dialog: dialog.accept())
    get('.record-tools summary').click()
    get('[data-save-clear]').click()
    expect(get('.course-notice')).to_contain_text('已清空本页')
    expect(get('#stats-prediction')).to_have_value('')
    shot('clear')
    page.evaluate("() => { URL.createObjectURL = () => { throw Error('test') } }")
    get('.record-tools summary').click()
    get('[data-save-export]').click()
    expect(get('.course-notice')).to_contain_text('下载未启动')
    page.goto((course / LESSON.lstrip('/')).as_uri())
    get('.homework-open').first.click()
    get('#stats-prediction').fill('本地作答')
    expect(get('.homework-save')).to_have_text('已保存到浏览器')
    page.evaluate("() => { Storage.prototype.setItem = () => { throw Error('test') } }")
    get('#stats-prediction').fill('未保存')
    expect(get('.homework-save')).to_contain_text('保存失败')
    shot('storage')
    page.keyboard.press('Escape')
    expect(get('.course-notice')).to_contain_text('保存失败')
    get('[data-action="record"]').first.click()
    expect(get('.course-notice')).to_contain_text('实验记录已填入，浏览器保存失败')


def settings_and_chat(page, base, shot):
    get = page.locator
    # Hold fetch at the UI boundary to check the intermediate state without timing sleeps.
    page.add_init_script("""const original = window.fetch;
    window.fetch = async (...args) => {
        if (window.hold && String(args[0]).includes(window.hold)) {
            await new Promise(r => window.resumeRequest = r);
        }
        return original(...args);
    };""")

    def hold(route):
        page.evaluate('route => { window.hold = route; window.resumeRequest = null; }', '/api/tutor/' + route)

    def resume():
        page.wait_for_function("typeof window.resumeRequest === 'function'")
        page.evaluate("window.hold = ''; window.resumeRequest()")

    config = dict(configured=True, token='fixture', key_saved=True, settings=dict(
        model='demo', provider='fixture', mode='cloud', kind='custom', base_url='https://example.invalid/v1'))
    messages = [dict(role='user', id=k, content=k, status='complete') for k in ('first', 'second')]
    page.route('**/api/tutor/**', lambda r: r.abort())
    for route, response in {
        'bootstrap': config, 'models': dict(models=[dict(id='demo', name='demo')]),
        'config': config, 'test': dict(message='模拟测试成功'), 'disconnect': dict(configured=False),
        'forget': dict(configured=False), 'history/*': dict(messages=messages, active_path=['first']),
        'branch/*': dict(messages=messages, active_path=['second']),
        'upload': dict(attachments=[dict(name='demo.txt', id='file', mime='text/plain')])
    }.items():
        page.route('**/api/tutor/' + route, lambda r, request, data=response: r.fulfill(json=data))
    page.goto(base + '/settings.html')
    get('[data-key-toggle]').click()
    expect(get('[data-key-toggle]')).to_have_attribute('aria-pressed', 'true')
    expect(get('[name="api_key"]')).to_have_attribute('type', 'text')
    get('[data-key-toggle]').click()
    status = get('.tutor-status')
    for route, selector, outcome in [
        ('models', '[data-settings-models]', '已获取'), ('config', '.tutor-config [type="submit"]', '设置已启用'),
        ('test', '[data-settings-test]', '模拟测试成功'), ('forget', '[data-settings-forget]', '已删除本机密钥'),
        ('disconnect', '[data-settings-disconnect]', '连接已断开')
    ]:
        if route == 'forget':
            page.once('dialog', lambda d: d.accept())
        if route == 'disconnect':
            page.reload()
        target = get(selector)
        hold(route)
        label = target.inner_text()
        target.click()
        expect(target).to_have_attribute('aria-busy', 'true')
        expect(target).to_be_disabled()
        assert label != target.inner_text()
        if route == 'models':
            assert target.evaluate("el=>getComputedStyle(el).opacity==='1'")
            shot('busy')
        resume()
        expect(status).to_contain_text(outcome)
        expect(target).to_have_text(label)
        assert not target.get_attribute('aria-busy')
    page.route('**/api/tutor/models', lambda r: r.fulfill(status=500, json={'error': '模拟请求失败'}))
    get('[data-settings-models]').click()
    expect(status).to_have_text('模拟请求失败')
    if not status.evaluate('s=>s.getBoundingClientRect().bottom<=innerHeight'):
        expect(get('.course-notice')).to_have_text('模拟请求失败')
    expect(get('[data-settings-models]')).to_be_enabled()
    page.goto(base + LESSON)
    get('.tutor-open').click()
    get('[data-tutor-edit]').click()
    get('.tutor-edit textarea').fill('  ')
    get('.tutor-edit .button--primary').click()
    expect(status).to_contain_text('请填写问题')
    expect(get('.tutor-edit textarea')).to_be_focused()
    get('.tutor-edit').get_by_text('取消').click()
    notice = get('.tutor-notice')
    hold('branch')
    get('[aria-label="下一个版本"]').click()
    expect(notice).to_have_text('正在切换版本…')
    resume()
    expect(notice).to_have_text('已切换对话版本')
    expect(get('.tutor-message-body')).to_contain_text('second')
    hold('upload')
    get('[data-tutor-files]').set_input_files(dict(name='demo.txt', mimeType='text/plain', buffer=b'demo'))
    expect(notice).to_have_text('正在添加附件…')
    expect(get('[data-tutor-edit]')).to_be_disabled()
    resume()
    expect(notice).to_have_text('已添加附件')
    get('[aria-label="移除附件：demo.txt"]').click()
    hold('bootstrap')
    get('#tutor-message').fill('测试取消发送')
    get('.tutor-send').click()
    expect(notice).to_have_text('正在发送…')
    get('.tutor-send').click()
    expect(notice).to_have_text('正在停止…')
    shot('cancel')
    resume()
    expect(notice).to_have_text('已取消发送')
    expect(get('#tutor-message')).to_have_value('测试取消发送')
    expect(get('.tutor-send')).to_be_enabled()

    # Keep a synthetic stream open. Reject the first stop and finish the stream on retry.
    page.evaluate("""() => {
        const original = window.fetch;
        let stopCount = 0;
        window.fetch = async (url, ...args) => {
            if (url.includes('/chat-stream/')) {
                const stream = new ReadableStream({ start(controller) {
                    function push(event, status) {
                        const data = {messages: [{id: 'msg', role: 'user', content: 'sample', status}]};
                        controller.enqueue(new TextEncoder().encode(JSON.stringify({event,data}) + '\\n'));
                    }
                    push('pending','pending');
                    window.finish = () => { push('done','stopped'); controller.close(); };
                }});
                return new Response(stream, {headers: {'Content-Type':'application/x-ndjson'}});
            }
            if (url.includes('/stop/')) {
                if (++stopCount === 1) return Response.json({error: '模拟停止失败'}, {status: 503});
                window.finish();
                return Response.json({});
            }
            return original(url, ...args);
        };
    }""")
    get('.tutor-send').click()
    expect(get('.is-streaming')).to_be_visible()
    get('.tutor-send').click()
    expect(status).to_have_text('模拟停止失败')
    expect(get('.tutor-send')).to_be_enabled()
    get('.tutor-send').click()
    expect(get('.tutor-send')).to_have_attribute('aria-label', '发送问题')
    expect(get('.tutor-message-note')).to_have_text('已停止生成')
    expect(notice).to_be_empty()


def run(output, browser_path):
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        course = Path(tmp) / 'course'
        subprocess.run([sys.executable, '-B', str(ROOT / 'scripts/build_interactive_example.py'), str(course)],
                       check=True, cwd=ROOT)
        runtime = subprocess.Popen([sys.executable, '-B', '-X', 'utf8', str(course / 'serve_course.py'),
                                    '--no-browser', '--session-only'], stdout=subprocess.PIPE,
                                   stderr=subprocess.DEVNULL, encoding='utf8')
        try:
            base = runtime.stdout.readline().strip().split('Course ready: ')[-1].rstrip('/')
            assert base.startswith('http://127.0.0.1:'), base
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=browser_path, headless=True)
                for theme, width, height in [('light', 1360, 810), ('dark', 800, 640)]:
                    ctx = browser.new_context(viewport=dict(width=width, height=height), color_scheme=theme)
                    page = ctx.new_page()
                    page.set_default_timeout(5000)
                    errors = []
                    page.on('pageerror', lambda exc: errors.append(str(exc)))

                    def shot(name):
                        page.screenshot(path=output / (theme + '-' + name + '.png'))
                        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), name

                    try:
                        exercise(page, course, base, shot)
                        settings_and_chat(page, base, shot)
                        assert not errors, errors
                    except Exception:
                        page.screenshot(path=output / 'failed.png')
                        print(errors)
                        raise
                    ctx.close()
                    print(theme, 'PASS', browser.version)
                browser.close()
        finally:
            runtime.terminate()
            runtime.wait(timeout=10)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out', type=Path)
    parser.add_argument('--browser')
    args = parser.parse_args()
    run(args.out, args.browser)
