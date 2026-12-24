"""Exercise the public trial lessons in a fresh desktop Chrome context (Python Playwright)."""
import json
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


def photograph(frame):
    slider = frame.locator('#frame-lab-x')
    slider.press('Home')
    for x in range(0, 421, 10):
        if x:
            slider.press('ArrowRight')
        assert frame.locator('[data-outline]').get_attribute('x') == str(x)
        assert frame.locator('[data-crop]').get_attribute('viewBox') == f'{x} 0 540 360'
        note = frame.locator('[data-status]').inner_text()
        assert ('船身完整' in note) == (x < 360)
        assert ('手势和人物' in note) == (x > 280)
    frame.locator('[data-action=reset]').click()
    assert slider.input_value() == '0'


def choices(frame):
    slider = frame.locator('#view-afternoon input[type=range]')
    slider.press('Home')
    for minutes in range(60, 121, 5):
        if minutes > 60:
            slider.press('ArrowRight')
        svg = frame.locator('#view-afternoon svg:visible')
        labels = svg.locator('text:visible').all_text_contents()
        assert labels[4] == '已选'
        assert labels[6] == ('最佳备选' if minutes >= 90 else f'差 {90 - minutes} 分钟')
        assert labels[8] == ('可选' if minutes >= 90 else '最佳备选')
        assert svg.locator('line').last.get_attribute('x1') == str(78 + 2 * minutes)
    frame.get_by_role('button', name='复位', exact=True).click()
    assert slider.input_value() == '75'


def rhythm(frame):
    select = frame.locator('[data-notes]')
    cell = frame.locator('[data-change]')
    assert cell.inner_text() == '空'
    select.select_option('2')
    assert cell.inner_text() != '空'
    frame.locator('[data-play=edit]').click()
    frame.locator('[data-stop]:enabled').wait_for()
    frame.locator('[data-stop]').click()
    frame.locator('[data-action=reset]').click()
    assert select.input_value() == '0' and cell.inner_text() == '空'


def check(browser, address, width):
    page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
    page.set_default_timeout(45000)
    issues = []
    page.on('pageerror', lambda error: issues.append(str(error)))
    page.on('response', lambda response: issues.append(response.url) if response.status >= 400 else None)
    page.goto(address.rstrip('/') + '/#subjects', wait_until='domcontentloaded')
    checks = {'photography': photograph, 'economics': choices, 'music': rhythm}
    for slug, exercise in checks.items():
        button = page.locator(f'[aria-controls="trial-{slug}"]')
        button.press('Enter')
        panel = page.locator(f'#trial-{slug}:visible')
        iframe = panel.locator('iframe[data-ready]')
        iframe.scroll_into_view_if_needed()
        assert page.locator('[data-live-lesson]').count() == 1
        frame = iframe.element_handle().content_frame()
        assert frame.url == panel.locator('.primary').evaluate('a => a.href')
        exercise(frame)
        assert frame.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    for slug, exercise in checks.items():
        page.locator(f'[aria-controls="trial-{slug}"]').click()
        targets = page.locator(f'#trial-{slug} .followup a').evaluate_all('aa => aa.map(a => a.href)')
        assert len(targets) == 2
        page.locator(f'#trial-{slug} .actions a:not(.primary)').click()
        assert urlsplit(page.url).path.endswith(f'/subjects/{slug}/index.html')
        page.locator('a[data-reading-link]').nth(2).wait_for()
        assert page.locator('a[data-reading-link]').count() == 3
        page.locator('a[data-reading-link]').first.click()
        page.locator('article.lesson-body').wait_for()
        assert page.locator('article.lesson-body').count() == 1
        assert not page.locator('a[href*="settings.html"]').count()
        exercise(page)
        for target in targets:
            page.locator('.pager-next').click()
            page.wait_for_url(target, wait_until='domcontentloaded')
            assert page.url == target
            controls = page.locator('#compare .view-controls button')
            controls.first.wait_for()
            assert controls.count() >= 2
            for button in controls.all():
                button.click()
                assert page.locator('#compare [data-view-state]:visible h4').inner_text() == button.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            if slug == 'music':
                # The view controls initialize before the separate audio script loads.
                page.wait_for_function("typeof document.querySelector('#play')?.onclick === 'function'")
                page.locator('#play').click()
                page.wait_for_function("document.querySelector('#sound-state').textContent.includes('第一句')")
                page.locator('#stop').click()
            start = page.locator('[data-homework-open]').first
            field = page.locator('dialog[open] textarea:visible').first
            start.click()
            field.fill(target)
            page.locator('dialog[open] .homework-finish').click()
            page.reload()
            start.click()
            assert field.input_value() == target
            page.keyboard.press('Escape')
        page.locator('.tutor-open').click()
        page.locator(f'#trial-{slug}:visible').wait_for()
    assert not issues, issues
    page.close()
    return {'viewport': width, 'subjects': list(checks), 'errors': issues}


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('python evals/check_subjects.py http://127.0.0.1:8000/')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for width in (1440, 800):
            print(json.dumps(check(browser, sys.argv[1], width), ensure_ascii=False))
        browser.close()
