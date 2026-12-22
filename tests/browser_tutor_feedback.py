"""Optional browser check. Actual packaged assets/clipboard, synthetic tutor history."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright, expect


def verify(browser, url, out, theme):
    ctx = browser.new_context(viewport={'width': 800 if theme == 'dark' else 1260, 'height': 650 if theme == 'dark' else 860},
                              color_scheme=theme, permissions=['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    question = '怎么把两杯的配方换算成五杯？'
    answer = '先求出每杯的用量，再乘以杯数。\n\n```python\nprint(12 / 2 * 5)\n```'
    messages = [dict(id='a', role='user', content=question, status='complete'),
                dict(id='b', role='assistant', content=answer, status='complete', reply_to='a')]
    page.route('**/api/tutor/history/*', lambda r: r.fulfill(json={'messages': messages}))
    page.goto(url)
    assert page.request.get(url.split('/lessons/')[0] + '/LEARNER-PROFILE.md').status == 404
    expect(page.locator('#orientation')).to_contain_text('算出每杯用量')
    pre = page.locator('pre').first
    pre.locator('.copy-code').click()
    expect(pre.locator('.copy-code')).to_have_text('✓ 已复制')
    assert page.evaluate('navigator.clipboard.readText()') == '12 / 2 * 5'
    # Simulate clicking copy while the reopened dialog is refreshing identical history.
    expect(page.locator('.tutor-message')).to_have_count(2)
    page.evaluate('''() => {
        const original = window.fetch;
        window.fetch = async (...args) => {
            const response = await original(...args);
            if (String(args[0]).includes('/api/tutor/history/')) {
                window.fetch = original;
                await new Promise(resolve => window.releaseHistory = resolve);
            }
            return response;
        };
    }''')
    page.locator('.tutor-open').click()
    page.wait_for_function("typeof window.releaseHistory === 'function'")
    status = page.locator('.tutor-notice')
    def check(label, expected, hint):
        b = page.get_by_role('button', name=label, exact=True)
        b.focus()
        b.press('Enter')
        expect(status).to_have_text(hint)
        expect(status).to_be_visible()
        expect(b).to_have_attribute('data-copied', 'true')
        copied = page.evaluate('navigator.clipboard.readText()')
        assert copied.replace('\r\n', '\n') == expected, repr(copied)
        assert page.locator('.tutor-dialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
        return b
    first = check('复制问题', question, '问题已复制')
    page.evaluate('window.releaseHistory()')
    page.wait_for_timeout(150)
    expect(first).to_have_attribute('data-copied', 'true')
    expect(first).to_be_focused()
    reply = check('复制回答', answer, '回答已复制')
    expect(reply.locator('rect')).to_have_count(0)
    expect(page.locator('[data-copied=true]')).to_have_count(1)
    page.screenshot(path=out / (theme + '-copied.png'))
    page.wait_for_timeout(900)
    reply.click()
    page.wait_for_timeout(1250)
    expect(status).to_have_text('回答已复制', timeout=250)
    expect(status).to_be_empty()
    expect(reply.locator('rect')).to_have_count(1)
    check('复制代码', 'print(12 / 2 * 5)\n', '代码已复制')
    page.evaluate("""Object.defineProperty(navigator.clipboard, 'writeText', {
        value: () => Promise.reject(new Error('denied')), configurable: true
    })""")
    reply.click()
    expect(status).to_have_text('复制失败，请选中回答后手动复制')
    expect(status).to_have_attribute('data-state', 'error')
    expect(page.locator('[data-copied=true]')).to_have_count(0)
    expect(reply.locator('rect')).to_have_count(1)
    assert status.bounding_box()['y'] + status.bounding_box()['height'] <= page.locator('.tutor-messages').bounding_box()['y']
    page.screenshot(path=out / (theme + '-denied.png'))
    page.keyboard.press('Escape')
    page.locator('.tutor-open').click()
    expect(status).to_be_empty()
    page.locator('.tutor-more summary').click()
    with page.expect_download():
        page.locator('[data-tutor-export]').click()
    expect(status).to_have_text('已发起聊天记录下载')
    # Synthetic API acknowledgements only. No request goes to a provider.
    page.route('**/api/tutor/bootstrap', lambda r: r.fulfill(json={
        'configured': True, 'token': 'local-fixture', 'settings': {'model': 'test-model'}}))
    page.route('**/api/tutor/models', lambda r: r.fulfill(json={}))
    page.route('**/api/tutor/clear/*', lambda r: r.fulfill(json={'messages': []}))
    page.keyboard.press('Escape')
    page.locator('.tutor-open').click()
    page.locator('[data-tutor-models]').click()
    expect(status).to_have_text('模型列表已刷新')
    page.once('dialog', lambda dialog: dialog.accept())
    page.locator('.tutor-more summary').click()
    page.locator('[data-tutor-clear]').click()
    expect(status).to_have_text('已清空本课聊天')
    expect(page.locator('.tutor-message')).to_have_count(0)
    assert not errors, errors
    print(theme, 'PASS', browser.version)
    ctx.close()


def run(skill, browser_path, out):
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        source = Path(temp) / 'author'
        course = Path(temp) / 'course'
        shutil.copytree(skill / 'references/examples/recipe-ratios', source)
        intake = dict(background='学过除法', purpose='日常配比',
                      intent=dict(source='learner', turn='lesson', basis='只想学会独立换算', sequence=['按份数换算']), outcome='独立换算',
                      availability='单次 5 分钟', session_minutes=5, pace='长期跟学',
                      preferences='先看表格', adaptation='先核对单位，再换人数')
        (source / 'learner.json').write_text(json.dumps(intake), encoding='utf8')
        plan = next((source / 'lesson-plans').glob('*.json'))
        data = json.loads(plan.read_text(encoding='utf8'))
        data['budget']['sessions'] = [dict(minutes=5, stop='算出每杯用量'), dict(minutes=4, stop='完成五杯换算')]
        plan.write_text(json.dumps(data), encoding='utf8')
        body = next((source / 'bodies').glob('*.html'))
        with body.open('a', encoding='utf8') as f:
            f.write('<pre>12 / 2 * 5</pre>')
        result = subprocess.run([sys.executable, '-B', '-X', 'utf8', str(skill / 'scripts/render_planned_course.py'),
                                 str(source), str(course), '--coaching', '--runtime', 'system', '--json'],
                                capture_output=True, encoding='utf8')
        assert result.returncode == 0, result.stderr
        assert json.loads(result.stdout)['intake']['session_limit_checked']
        runtime = subprocess.Popen([sys.executable, '-B', '-X', 'utf8', str(course / 'serve_course.py'),
                                    '--no-browser', '--session-only'], stdout=subprocess.PIPE, encoding='utf8')
        try:
            base = runtime.stdout.readline().strip().split('Course ready: ')[-1].rstrip('/')
            assert base.startswith('http://127.0.0.1:'), base
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=browser_path, headless=True)
                for theme in ('light', 'dark'):
                    verify(browser, base + '/' + data['page'], out, theme)
                browser.close()
        finally:
            runtime.terminate()
            runtime.wait(timeout=10)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('skill', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--browser')
    args = parser.parse_args()
    run(args.skill.resolve(), args.browser, args.out)
