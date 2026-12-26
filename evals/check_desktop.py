"""Inspect initial lesson layouts: python evals/check_desktop.py SITE REPORT.json"""
import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

WIDTHS = (1440, 800, 640)
SIGNALS = ('overflow', 'small', 'clips', 'dead', 'errors')
MEASURE = """() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const svg = all('main svg text')
    .filter(t => t.getClientRects().length && t.textContent.trim())
    .map(t => {
      const m = t.getScreenCTM();
      const size = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.c, m.d);
      return [Math.round(size * 10) / 10, t.textContent.slice(0,32)];
    }).sort((a,b) => a[0] - b[0]);
  const dead = all('a[href^="#"]').filter(t =>
    t.hash && !document.getElementById(decodeURIComponent(t.hash.slice(1)))).map(t => t.hash);
  const clips = all('main :is(button,th,p,h1,h2,h3,label,a)').filter(t =>
    t.clientWidth > 0 && t.scrollWidth - t.clientWidth > 5 &&
    ['hidden','clip'].includes(getComputedStyle(t).overflowX)).map(t => t.innerText.slice(0,25));
  return {overflow:document.documentElement.scrollWidth - innerWidth, svg:svg.length,
          small:svg.filter(x => x[0] < 12).length, min:svg[0], clips, dead};
}"""


def inspect(site):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--disable-audio-output"])
        page = browser.new_page(offline=True, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        for file in sorted(site.glob('**/lessons/*.html')):
            errors.clear()
            page.goto(file.as_uri(), wait_until='load', timeout=8000)
            for width in WIDTHS:
                page.set_viewport_size({'width': width, 'height': 780})
                page.evaluate("""async () => {
                  await document.fonts.ready;
                  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                }""")
                yield dict(path=file.relative_to(site).as_posix(), width=width,
                           errors=list(errors), **page.evaluate(MEASURE))
        browser.close()


if __name__ == '__main__':
    rows = list(inspect(Path(sys.argv[1]).resolve()))
    Path(sys.argv[2]).write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf8')
    for width in WIDTHS:
        subset = [row for row in rows if row['width'] == width]
        print(width, len(subset), {k: sum(bool(r[k]) for r in subset) for k in SIGNALS})
    if not rows or any(row[k] for row in rows for k in SIGNALS):
        raise SystemExit(1)
