/* Open a real question entry before interacting with its original field. */
async function openHomework(page, selector) {
  await page.locator('[data-homework-open]').first().waitFor();
  const key = await page.locator(selector).first().evaluate(field => field.closest('.homework-panel')?.dataset.homeworkKey || '');
  if (!key) return;
  const dialog = page.locator('.homework-dialog');
  if (await dialog.evaluate(d => d.open)) {
    if (await page.locator(selector).first().isVisible()) return;
    await page.locator('.homework-close').click();
  }
  await page.locator(`[data-homework-open][data-homework-key="${key}"]`).click();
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
