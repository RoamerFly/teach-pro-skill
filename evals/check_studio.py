"""Run with Python Playwright and desktop Chrome against a built showcase directory."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright


def rhythm(lab, reduced):
    get = lab.locator
    media = get('audio')
    play = get('[data-play]')
    play.click()
    lab.page.wait_for_function("document.querySelector('#groove audio').currentTime > 0.75")
    play.click()
    assert media.evaluate('e => e.paused && e.duration > 11.9 && e.duration < 12.1')
    assert float(get('input').input_value()) > .6
    get('[data-later]').press('Enter')
    assert get('[data-index]').inner_text() == '第 9 声'
    get('[data-slow]').click()
    assert media.evaluate('e => e.playbackRate') == .75
    assert '0.89' in get('output').inner_text()
    get('[data-next]').click()
    assert get('[data-index]').inner_text() == '第 10 声'
    get('input').fill('6.25')
    point = get('[data-ball]').get_attribute('transform')
    get('input').fill('6.5')
    assert (point == get('[data-ball]').get_attribute('transform')) == reduced
    get('[data-action=reset]').click()
    assert media.evaluate('e => e.playbackRate === 1 && e.paused && e.currentTime === 0')


def verify(lab, key, reduced):
    page = lab.page
    get = lab.locator
    bar = get('input[type=range]').first
    play = get('[data-play]')
    if key == 'music':
        return rhythm(lab, reduced)
    assert play.is_visible() != reduced
    if not reduced:
        play.click()
        page.wait_for_timeout(620)
        play.click()
        position = bar.input_value()
        assert float(position) > 0
        page.wait_for_timeout(150)
        assert position == bar.input_value()
    get('[data-action=reset]').click()
    if key == 'photography':
        get('[data-half]').press('Enter')
        assert '90 格' in get('[data-gap]').inner_text()
        bar.press('End')
        assert '180 格' in get('[data-gap]').inner_text()
    elif key == 'economics':
        for fee in (2, 3, 5):
            get(f'[data-pay="{fee}"]').press('Enter')
            for minute in (0, 20, 29, 30, 40, 50, 60):
                bar.fill(str(minute))
                diff = max(0, minute // 10 - 2) * fee - 12
                expected = ('多 ' if diff > 0 else '少 ') + str(abs(diff)) + ' 元'
                assert get('[data-diff]').text_content() == (expected if diff else '持平')
    elif key == 'ui':
        def counts():
            return get('[data-count]').inner_text(), get('[data-file]').inner_text()
        get('.more').press('Enter')
        assert counts() == ('0', '0') and get('.options').is_visible()
        page.keyboard.press('Escape')
        assert not get('.options').is_visible()
        get('.more').click()
        get('[data-format=PDF]').click()
        if not reduced:
            assert counts() == ('1', '0')
        get('.phase').filter(has_text='已生成 PDF').wait_for()
        assert counts() == ('1', '1')
        get('[data-route=PNG]').click()
        bar.fill('1.5')
        assert counts() == ('1', '0')
        star = page.locator('[data-star]')
        star.press('Enter')
        assert star.get_attribute('aria-pressed') == 'true'
    get('[data-action=reset]').click()
    assert float(bar.input_value()) == 0


def run(browser, base, width, reduced):
    errors = []
    ctx = browser.new_context(viewport={'width': width, 'height': 850},
                              color_scheme='dark' if reduced else 'light',
                              reduced_motion='reduce' if reduced else 'no-preference',
                              offline=base.startswith('file:///'))
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(base + 'index.html#studio')
    targets = page.locator('.studio-shot').evaluate_all('links => links.map(a => a.href)')
    assert len(targets) == 4
    for target in targets:
        key = target.split('/studio/')[1].split('/')[0]
        page.goto(target)
        lab = page.locator('#' + target.split('#')[1])
        lab.wait_for()
        assert lab.evaluate("e => e.classList.contains('is-interactive')"), target
        page.wait_for_function('''() => {
          const rect = document.querySelector(location.hash).getBoundingClientRect()
          return rect.top < innerHeight / 2 && rect.bottom > 100
        }''')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        verify(lab, key, reduced)
        assert not errors, errors
        print(key, width, 'pass')
    ctx.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel='chrome', args=['--disable-audio-output'])
        for size in (1440, 800, 640):
            run(chrome, Path(sys.argv[1]).resolve().as_uri() + '/', size, size == 800)
        chrome.close()
