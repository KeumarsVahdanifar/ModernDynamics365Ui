// Finds the timeline's empty-state picture (svg_getStartedWall) on any tab and dumps its markup and fills.
module.exports = async (page) => {
    const tabs = await page.$$eval('li[role="tab"]', (ls) => ls.map((l, i) => i + ':' + (l.getAttribute('aria-label') || l.getAttribute('title') || '')));
    const seen = [];
    for (const t of tabs) {
        await page.locator('li[role="tab"]').nth(parseInt(t, 10)).click().catch(() => { });
        await page.waitForTimeout(2500);
        const r = await page.evaluate(() => {
            const e = document.querySelector('[id*="getStartedWall" i], [data-id*="getStartedWall" i], [class*="getStartedWall" i]');
            if (!e) return { svgs: Array.from(document.querySelectorAll('svg[id^="svg_"]')).map((x) => x.id).slice(0, 10), timelines: Array.from(document.querySelectorAll('[data-id*="imeline"], [id*="imeline"]')).map((x) => x.getAttribute('data-id') || x.id).slice(0, 5) };
            const svg = e.tagName.toLowerCase() === 'svg' ? e : e.querySelector('svg') || e;
            const parts = Array.from(svg.querySelectorAll('*')).slice(0, 30).map((n) => { const c = getComputedStyle(n); return n.tagName + ' fill=' + c.fill + ' stroke=' + c.stroke + ' attrFill=' + n.getAttribute('fill') + ' cls=' + (n.getAttribute('class') || ''); });
            return { tag: e.tagName, id: e.id, dataId: e.getAttribute('data-id'), html: e.outerHTML.slice(0, 1800), parts, rect: JSON.stringify(e.getBoundingClientRect()) };
        });
        if (r && r.html) return Object.assign({ tab: t }, r);
        seen.push(t + ': ' + JSON.stringify(r));
    }
    return { notFound: seen };
};
