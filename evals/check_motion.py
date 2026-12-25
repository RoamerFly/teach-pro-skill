"""Run against a built motion.html (file URI or Pages URL)."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


def check(chrome, url, width, reduced, output):
    page = chrome.new_page(viewport={'width': width, 'height': 650},
                           offline=url.startswith('file:'), color_scheme='dark' if reduced else 'light',
                           reduced_motion='reduce' if reduced else 'no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('requestfailed', lambda r: errors.append(r.url))
    page.goto(url, timeout=60000)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for kind, steps, result in [('roll', 2, '2.00'), ('trip', 2, '3.00')]:
        lab = page.locator('#' + kind)
        play, slider = lab.locator('[data-play]'), lab.locator('input')
        assert play.is_visible() != reduced
        for _ in range(steps):
            lab.locator('[data-step]').press('Enter')
        assert result in lab.locator('output').inner_text()
        assert slider.input_value() == ('180' if kind == 'roll' else '5')
        if not reduced:
            play.click()
            page.wait_for_timeout(350)
            play.click()
            value = slider.input_value()
            assert float(value) > (180 if kind == 'roll' else 5)
            page.wait_for_timeout(130)
            assert value == slider.input_value()
        slider.press('End')
        assert ('0.00' if kind == 'roll' else '5.00') in lab.locator('output').inner_text()
        lab.locator('[data-action=reset]').click()
        assert slider.input_value() == '0'
        for _ in range(steps):
            lab.locator('[data-step]').click()
    if not reduced:
        page.evaluate("""() => {
          window.intervals = [];
          let last = performance.now();
          const sample = now => { intervals.push(now-last); last=now;
            if (intervals.length < 60) requestAnimationFrame(sample); };
          document.querySelectorAll('[data-play]').forEach(b => b.click());
          requestAnimationFrame(sample);
        }""")
        page.wait_for_function('intervals.length === 60')
        print('60 frame intervals, median ms', page.evaluate('intervals.slice(1).sort((a,b)=>a-b)[29]'))
        page.wait_for_function("Array.from(document.querySelectorAll('[data-play]')).every(b=>b.textContent==='播放')")
        assert page.locator('input').evaluate_all('els=>els.map(e=>e.value)') == ['360', '10']
        page.evaluate("""() => document.querySelectorAll('[data-interactive]').forEach(el => {
          TeachInteractive.destroy(el); TeachInteractive.mount(el);
          el.querySelector('[data-step]').click();
          el.querySelector('[data-step]').click();
        })""")
        assert page.locator('input').evaluate_all('els=>els.map(e=>e.value)') == ['180', '5']
    page.screenshot(path=output / f'motion-{width}.png', full_page=True)
    page.emulate_media(media='print')
    assert not page.locator('.transport:visible').count()
    assert page.locator('figcaption:visible').count() == 2
    page.pdf(path=output / f'motion-{width}.pdf', format='A4')
    assert not errors, errors
    page.close()
    print(width, 'pass')


if __name__ == '__main__':
    url, folder = sys.argv[1:]
    output = Path(folder)
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel='chrome', args=['--disable-gpu'])
        print(chrome.version)
        for width, reduced in [(1440, False), (800, True)]:
            check(chrome, url, width, reduced, output)
        still = chrome.new_page(java_script_enabled=False)
        still.goto(url)
        assert still.locator('figcaption:visible').count() == 2
        assert not still.locator('.transport:visible').count()
        print('static reading pass')
        chrome.close()
