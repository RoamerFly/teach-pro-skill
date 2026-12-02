/* Open a real question entry before interacting with its original field. */
async function openHomework(page, selector) {
  await page.locator('[data-homework-open]').first().waitFor();
  const key = await page.locator(selector).first().evaluate(field => field.closest('.homework-panel')?.dataset.homeworkKey || '');
  if (!key) return;
  const entry = page.locator(`[data-homework-open][data-homework-key="${key}"]`);
  const chain = await entry.evaluate(button => {
    const ids = []; for (let parent = button.parentElement; parent; parent = parent.parentElement)
      if (parent.matches('.content-dialog')) ids.unshift(parent.id);
    return ids;
  });
  for (const popup of (await page.locator('.content-dialog[open]').all()).reverse())
    if (!chain.includes(await popup.getAttribute('id'))) await popup.evaluate(d => d.close());
  const dialog = page.locator('.homework-dialog');
  if (await dialog.evaluate(d => d.open)) {
    if (await page.locator(selector).first().isVisible()) return;
    await page.locator('.homework-close').click();
  }
  for (const id of chain) if (!await page.locator('#' + id).evaluate(d => d.open))
    await page.locator(`[data-content-open="${id}"]`).click();
  await entry.click();
  await page.locator(selector).first().waitFor({state:'visible'});
}
async function closeHomework(page) {
  const dialog = page.locator('.homework-dialog');
  if (await dialog.count() && await dialog.evaluate(d=>d.open)) await page.locator('.homework-close').click();
}
async function recordTools(page) {
  const tools=page.locator('.record-tools');
  if (await tools.count() && !await tools.evaluate(d=>d.open)) await tools.locator('summary').click();
}
module.exports = {openHomework, closeHomework, recordTools};
