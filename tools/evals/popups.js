// Runs ModernUI.openInStandard() and openInClassic() and inspects the tabs they open (then closes them).
module.exports = async (page) => {
    const out = {};
    for (const fn of ['openInStandard', 'openInClassic']) {
        const pop = page.context().waitForEvent('page', { timeout: 20000 });
        await page.evaluate((f) => window.ModernUI[f](), fn);
        const p = await pop;
        await p.waitForLoadState('domcontentloaded').catch(() => { });
        await p.waitForTimeout(12000);
        out[fn] = await p.evaluate(() => ({
            url: location.pathname + location.search.slice(0, 140) + location.hash, title: document.title.slice(0, 60),
            modern: window.ModernUI ? { active: window.ModernUI.active, reason: window.ModernUI.reason } : null,
            uci: !!document.getElementById('shell-container'), classic: !!document.getElementById('contentIFrame0'),
            error: /Error Report/i.test(document.body ? document.body.innerText.slice(0, 200) : '')
        })).catch((e) => String(e));
        await p.close().catch(() => { });
    }
    out.thisTab = await page.evaluate(() => ({ active: window.ModernUI.active, off: sessionStorage.getItem('modernui.off') }));
    return out;
};
