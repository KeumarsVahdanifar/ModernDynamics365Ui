// Elements under a few points (env PROBE_POINTS="x,y;x,y"), with the styles that make boxes visible; plus the top bar tree.
module.exports = (page) => page.evaluate((pts) => {
    const sig = (e) => (e.tagName.toLowerCase() + (e.getAttribute('data-id') ? '[' + e.getAttribute('data-id').slice(0, 50) + ']' : '') + (e.id ? '#' + e.id.slice(0, 40) : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.split(/\s+/).slice(0, 2).join('.').slice(0, 40) : ''));
    const out = {};
    pts.forEach(([x, y]) => {
        out[x + ',' + y] = document.elementsFromPoint(x, y).slice(0, 12).map((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return sig(e) + ' bg=' + cs.backgroundColor + ' rad=' + cs.borderRadius + ' sh=' + (cs.boxShadow === 'none' ? '-' : 'Y') + ' bd=' + cs.borderWidth + ' ' + cs.borderColor + ' r=' + [r.left, r.top, r.width, r.height].map(Math.round).join(','); });
    });
    const tb = document.querySelector('[data-id="topBar"]');
    const tree = [];
    const walk = (e, d) => { if (d > 7) return; for (const c of e.children) { const cs = getComputedStyle(c); const r = c.getBoundingClientRect(); if (c.getAttribute('data-id') || c.id || c.tagName === 'BUTTON' || c.tagName === 'UL' || c.tagName === 'LI') tree.push('  '.repeat(d) + sig(c) + ' disp=' + cs.display + ' r=' + [r.left, r.top, r.width, r.height].map(Math.round).join(',') + (c.children.length ? '' : ' «' + c.textContent.trim().slice(0, 20) + '»')); walk(c, d + 1); } };
    if (tb) walk(tb, 0);
    out.topBarTree = tree.slice(0, 80);
    return out;
}, (process.env.PROBE_POINTS || '400,75;20,70;250,24').split(';').map((p) => p.split(',').map(Number)));
