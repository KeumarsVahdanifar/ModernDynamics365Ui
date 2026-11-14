// What sits on top at a few points (dialog backdrops, flyouts) and their z-index chains.
module.exports = async (page) => page.evaluate(() => {
    const chain = (el) => { const out = []; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.zIndex !== 'auto' || cs.position === 'fixed') out.push((e.id || e.getAttribute('data-id') || e.tagName) + ' z=' + cs.zIndex + ' pos=' + cs.position + ' bg=' + cs.backgroundColor); } return out; };
    const pts = [[800, 24], [80, 500], [800, 900]];
    const res = {};
    pts.forEach(([x, y]) => {
        const all = document.elementsFromPoint(x, y).slice(0, 6);
        res[x + ',' + y] = all.map((e) => (e.id || e.getAttribute('data-id') || e.className || e.tagName).toString().slice(0, 50) + ' :: ' + chain(e).slice(0, 4).join(' > '));
    });
    const tb = document.querySelector('[data-id="topBar"]');
    res.topBarChain = tb ? chain(tb) : null;
    return res;
});
