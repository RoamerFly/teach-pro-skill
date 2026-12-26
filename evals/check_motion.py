"""Run against a built motion.html (file URI or Pages URL)."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


def check_crossing(lab, action, reduced=False):
    """Track travel over occupied slots and verify that every card stays readable."""
    lab.locator('ol').evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
    stats = lab.evaluate(r"""async (root,action)=>{
      const row=root.querySelector('ol'), cards=[...row.children];
      const rects=()=>cards.map(el=>el.getBoundingClientRect());
      const slots=cards.map(c=>c.offsetLeft), stats={frames:0, covered:0, overlap:0, lifted:0, crossing:0};
      root.querySelector(action).click();
      const then=performance.now();
      const atRest=()=>cards.every(el=>new DOMMatrix(getComputedStyle(el).transform).isIdentity);
      let still=0;
      do {
        await new Promise(requestAnimationFrame);
        stats.frames++;
        const boxes=rects(), lane=row.getBoundingClientRect();
        boxes.forEach((a,i)=>{
          const x=a.left+a.width/2, y=a.top+a.height/2;
          if (!cards[i].contains(document.elementFromPoint(x,y))) stats.covered++;
          if (a.top<lane.top-.1 || a.bottom>lane.bottom+.1) stats.covered++;
          for (const b of boxes.slice(i+1)) {
            if (Math.min(a.right,b.right)>Math.max(a.left,b.left)+.1 &&
                Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.1) stats.overlap++;
          }
          if (a.bottom<=lane.top+parseFloat(getComputedStyle(row).paddingTop)) {
            stats.lifted++;
            const dx=new DOMMatrix(getComputedStyle(cards[i]).transform).m41;
            if (slots.every(slot=>Math.abs(slot-cards[i].offsetLeft-dx)>2)) stats.crossing++;
          }
        });
        if (performance.now()-then>5000) throw Error('Cards never settled');
        still=atRest()?still+1:0;
      } while(still<3);
      stats.settled=[...row.children].every((c,i)=>c.offsetLeft===slots[i]);
      return stats;
    }""", action)
    print(action, stats, flush=True)
    assert stats['settled'] and not stats['overlap'] and not stats['covered'], stats
    assert (stats['crossing'] > 0) != reduced, stats
    return stats


def check_boundaries(page):
    for name, cases in [
        ('trip', [('0', '出发'), ('3.99', '行驶'), ('4', '刚停下'), ('4.01', '停留'),
                  ('5.99', '停留'), ('6', '重新出发'), ('6.01', '继续行驶'), ('10', '到达')]),
        ('relay', [('0', '刚发出'), ('.99', '并行收到 0'), ('1', '并行收到 4'),
                   ('1.01', '转发收到 1'), ('4', '转发收到 4')])]:
        lab = page.locator('#' + name)
        for value, text in cases:
            lab.locator('input').fill(value)
            assert text in lab.locator('output').inner_text()
        lab.locator('[data-action=reset]').click()


def check_choices(page, reduced):
    shear = page.locator('#shear')
    slider = shear.locator('input')
    slider.press('End')
    assert '3.61' in shear.locator('output').inner_text()
    handle = shear.locator('[data-handle] rect')
    handle.scroll_into_view_if_needed()
    box = handle.bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x - shear.locator('svg').bounding_box()['width']/3, y, steps=8)
    page.mouse.up()
    assert slider.input_value() == '-2'
    shear.locator('[data-action=reset]').press('Enter')
    page.wait_for_function("document.querySelector('#shear input').value === '0'")
    stable = page.locator('#stable')
    stable.locator('[data-sort]').press('Enter')
    assert stable.locator('li').all_inner_texts() == ['1 乙', '2 丁', '3 甲', '3 丙']
    page.wait_for_timeout(230)
    shifted = stable.locator('li').evaluate_all('els=>els.some(e=>e.style.transform.includes("translate"))')
    assert shifted != reduced
    stable.locator('[data-action=reset]').press('Enter')
    assert stable.locator('li').all_inner_texts() == ['3 甲', '1 乙', '3 丙', '2 丁']
    # Interrupt a live reset with a fresh sort, then repeat at double height.
    check_crossing(stable, '[data-sort]', reduced)
    stable.locator('li').evaluate_all("els=>els.forEach(e=>e.append(document.createElement('br'),'第二行'))")
    check_crossing(stable, '[data-action=reset]', reduced)
    stable.locator('li').evaluate_all("els=>els.forEach(e=>e.replaceChildren(e.firstChild))")
    check_boundaries(page)
    phrase = page.locator('#phrase')
    for i, sentence in enumerate(('Only Lin borrowed one book.', 'Lin only borrowed one book.',
                                  'Lin borrowed only one book.')):
        phrase.locator('[data-focus]').nth(i).press('Enter')
        assert phrase.locator('[data-line]').text_content() == sentence
        assert phrase.locator('button[aria-pressed=true]').count() == 1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def check(chrome, url, width, reduced, output):
    page = chrome.new_page(viewport={'width': width, 'height': 650},
                           offline=url.startswith('file:'), color_scheme='dark' if reduced else 'light',
                           reduced_motion='reduce' if reduced else 'no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('requestfailed', lambda r: errors.append(r.url))
    page.goto(url, timeout=60000)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    check_choices(page, reduced)
    for kind, steps, result, mid, end in [('roll', 2, '2.00', 180, '0.00'), ('trip', 2, '3.00', 5, '5.00'),
                                          ('damping', 4, '0.67', 1, '0.45'), ('relay', 2, '转发收到 2', 2, '转发收到 4')]:
        lab = page.locator('#' + kind)
        play, slider = lab.locator('[data-play]'), lab.locator('input')
        assert play.is_visible() != reduced
        for _ in range(steps):
            lab.locator('[data-step]').press('Enter')
        assert result in lab.locator('output').inner_text()
        assert slider.input_value() == str(mid)
        if not reduced:
            play.click()
            page.wait_for_timeout(350)
            play.click()
            value = slider.input_value()
            assert float(value) > mid
            page.wait_for_timeout(130)
            assert value == slider.input_value()
        slider.press('End')
        assert end in lab.locator('output').inner_text()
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
        final = page.locator('figure:has([data-step]) input').evaluate_all('els=>els.map(e=>e.value)')
        assert final == ['360', '10', '2', '4'], final
        assert '到达' in page.locator('#trip output').inner_text()
        assert page.locator('#trip [data-marker]').get_attribute('cx') == '555'
        page.evaluate("""() => document.querySelectorAll('[data-interactive]').forEach(el => {
          TeachInteractive.destroy(el); TeachInteractive.mount(el);
          el.querySelector('[data-step]')?.click();
          el.querySelector('[data-step]')?.click();
        })""")
        assert page.locator('figure:has([data-step]) input').evaluate_all('els=>els.map(e=>e.value)') == ['180', '5', '0.5', '2']
    page.screenshot(path=output / f'motion-{width}.png', full_page=True)
    page.emulate_media(media='print')
    assert not page.locator('.transport:visible').count()
    assert page.locator('figcaption:visible').count() == 7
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
        for width, reduced in [(1440, False), (800, True), (640, False)]:
            check(chrome, url, width, reduced, output)
        still = chrome.new_page(java_script_enabled=False)
        still.goto(url)
        assert still.locator('figcaption:visible').count() == 7
        assert not still.locator('.transport:visible').count()
        print('static reading pass')
        chrome.close()
