// Clicks tabs (by position) until the timeline shows, waits for it, then dumps its pictures (evals/timeline.js).
module.exports = async (page) => {
    const n = await page.locator('li[role="tab"]').count();
    for (let i = 0; i < n; i++) {
        await page.locator('li[role="tab"]').nth(i).click().catch(() => { });
        await page.waitForTimeout(1500);
        if (await page.locator('[data-id="notescontrol-mainTimeline"]').count()) { await page.waitForTimeout(7000); return Object.assign({ tab: i }, await require('./timeline.js')(page)); }
    }
    return 'no timeline on ' + n + ' tabs';
};
