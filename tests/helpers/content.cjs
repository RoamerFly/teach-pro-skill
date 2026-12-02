async function openContent(page, selector) {
 await page.waitForFunction(()=>document.querySelector('main')?.dataset.contentPanelsReady==='true');
 const button=page.locator(selector).locator(':scope > [data-content-open]').first();
 const id=await button.getAttribute('aria-controls');const dialog=page.locator('#'+id);
 if(!await dialog.evaluate(d=>d.open))await button.click();
 await dialog.waitFor({state:'visible'});return dialog;
}
async function closeContent(page) {
 for(const dialog of (await page.locator('.content-dialog[open]').all()).reverse())await dialog.evaluate(d=>d.close());
}
module.exports={openContent,closeContent};
