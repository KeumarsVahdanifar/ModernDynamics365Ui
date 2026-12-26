// Offline Chromium regression for the UCI flyout structure and single-line area labels.
// Run: node tools/test-flyout-scroll.js (PW_PATH can point at an installed Playwright).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PW_PATH || 'playwright');
const css = fs.readFileSync(path.join(__dirname, '../uclient/modern/modern.css'), 'utf8');
(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const page = await browser.newPage();
        const related = Array.from({ length: 20 }, (_, i) => `<div data-id="form-tab-relatedEntity-${i}" style="height:32px">Relationship ${i}</div>`).join('');
        const areas = Array.from({ length: 20 }, (_, i) => `<div data-id="areaswitcherflyout-${i}" style="display:flex;height:24px"><span title="Area ${i}" style="height:16px;line-height:24px;overflow-x:hidden;white-space:nowrap;text-overflow:ellipsis;width:100px">Area ${i} long title</span></div>`).join('');
        await page.setContent(`<html class="m-on"><body><div data-id="related__flyoutRootNode"><div><div id="related" style="max-height:160px;width:220px">${related}</div></div></div><div data-id="area__flyoutRootNode"><div><div id="areas" style="max-height:160px;width:220px">${areas}</div></div></div><div data-id="other__flyoutRootNode"><div><div id="other">Other flyout</div></div></div></body></html>`);
        await page.addStyleTag({ content: css });
        for (const dir of ['ltr', 'rtl']) {
            await page.evaluate(dir => document.documentElement.dir = dir, dir);
            for (const id of ['related', 'areas']) {
                const result = await page.locator('#' + id).evaluate(el => {
                    el.scrollTop = 0;
                    el.scrollTop = el.scrollHeight;
                    return { overflow: getComputedStyle(el).overflowY, top: el.scrollTop, max: el.scrollHeight - el.clientHeight };
                });
                assert.equal(result.overflow, 'auto');
                assert.ok(result.max > 0);
                assert.equal(result.top, result.max);
            }
            const label = await page.locator('[data-id^="areaswitcherflyout-"] > span[title]').first().evaluate(el => ({ x: getComputedStyle(el).overflowX, y: getComputedStyle(el).overflowY, ellipsis: getComputedStyle(el).textOverflow }));
            assert.deepEqual(label, { x: 'hidden', y: 'hidden', ellipsis: 'ellipsis' });
            assert.equal(await page.locator('#other').evaluate(el => getComputedStyle(el).overflowY), 'hidden');
        }
        await page.evaluate(() => document.documentElement.classList.remove('m-on'));
        assert.equal(await page.locator('[data-id^="areaswitcherflyout-"] > span[title]').first().evaluate(el => getComputedStyle(el).overflowY), 'auto');
        console.log('PASS: related and area menus scroll to the final row; area labels have no scrollbar; unrelated and stock styles unchanged (LTR/RTL).');
    } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
