"""Exercise the collapsed navigation geometry and focus in a desktop browser."""

import os
from pathlib import Path
import unittest

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


ASSETS = Path(__file__).resolve().parents[1] / "teach-pro/assets"
PAGE = """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport"
content="width=device-width, initial-scale=1"></head>
<body data-course-key="sidebar-test">
<a class="skip-link" href="#main">跳到正文</a>
<div class="page-shell">
  <aside class="sidebar" id="course-sidebar">
    <div class="sidebar-actions">
      <a class="sidebar-home" href="#main">首页</a>
      <div class="course-settings-nav"><a class="sidebar-settings" href="#main">设置</a></div>
    </div>
    <nav><a href="#main">正文</a></nav>
  </aside>
  <main class="content lesson-page" id="main">
    <header class="lesson-toolbar"><div class="lesson-toolbar-context">课程</div></header>
    <article class="lesson-body"><section><p style="height: 120vh">正文</p></section></article>
  </main>
</div>
</body></html>"""


@unittest.skipUnless(sync_playwright, "additional desktop check requires Playwright")
class SidebarBrowserTest(unittest.TestCase):
    def test_collapsed_navigation_is_separate_from_reading_and_keyboard_accessible(self):
        with sync_playwright() as playwright:
            engine = playwright.chromium
            chromium = os.environ.get("TEACH_PRO_CHROMIUM")
            if chromium:
                browser = engine.launch(executable_path=chromium)
            elif Path(engine.executable_path).is_file():
                browser = engine.launch()
            else:
                try:
                    browser = engine.launch(channel="chrome")
                except Exception as error:
                    if "distribution 'chrome' is not found" not in str(error):
                        raise
                    self.skipTest("additional desktop check requires installed Chromium or Chrome")
            page = browser.new_page(viewport={"width": 800, "height": 650})

            def serve_fixture(route):
                name = route.request.url.rsplit("/", 1)[-1]
                if name in {"style.css", "course.js"}:
                    route.fulfill(path=ASSETS / name)
                else:
                    markup = PAGE.replace("</head>", '<link rel="stylesheet" href="style.css"></head>')
                    markup = markup.replace("</body>", '<script src="course.js"></script></body>')
                    route.fulfill(content_type="text/html; charset=utf-8", body=markup)

            page.route("https://course.test/**", serve_fixture)
            page.goto("https://course.test/index.html")
            handle = page.get_by_role("button", name="展开左侧导航")
            self.assertEqual(handle.get_attribute("aria-expanded"), "false")
            page.evaluate("window.scrollTo(0, 170)")
            controls = page.evaluate("""() => {
                const body = document.querySelector('main').getBoundingClientRect();
                return [...document.querySelectorAll('.sidebar-collapse, .sidebar-home, .sidebar-settings')]
                    .map(node => {
                        const box = node.getBoundingClientRect();
                        return {clearance: body.left - box.right, hit: node.contains(
                            document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))};
                    });
            }""")
            self.assertEqual(len(controls), 3)
            for control in controls:
                self.assertGreaterEqual(control["clearance"], 4)
                self.assertTrue(control["hit"])

            page.keyboard.press("Tab")
            self.assertTrue(page.locator(".skip-link:focus-visible").count())
            page.keyboard.press("Tab")
            self.assertTrue(page.locator(".sidebar-collapse:focus-visible").count())
            page.keyboard.press("Enter")
            self.assertEqual(page.get_by_role("button", name="收起左侧导航").get_attribute("aria-expanded"), "true")
            page.keyboard.press("Space")
            self.assertEqual(handle.get_attribute("aria-expanded"), "false")
            page.keyboard.press("Tab")
            self.assertTrue(page.locator(".sidebar-home:focus-visible").count())
            self.assertFalse(page.locator(".sidebar-scroll").is_visible())
            page.reload()
            self.assertEqual(handle.get_attribute("aria-expanded"), "false")
