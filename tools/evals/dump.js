// Dump elements for env PROBE_SEL (selectors separated by ||): tag/ids/role + bg/color/radius/border, and a compact tree under the first match.
module.exports = (page) => page.evaluate((sels) => {
    const sig = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id.slice(0, 60) : '') + (e.getAttribute('data-id') ? '[' + e.getAttribute('data-id').slice(0, 90) + ']' : '') + (e.getAttribute('role') ? '{' + e.getAttribute('role') + '}' : '') + (e.getAttribute('aria-label') ? '«' + e.getAttribute('aria-label').slice(0, 40) + '»' : '');
    const sty = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return 'bg=' + c.backgroundColor + ' fg=' + c.color + ' rad=' + c.borderRadius + ' bd=' + c.borderTopWidth + ' ' + c.borderTopColor + ' r=' + [r.left, r.top, r.width, r.height].map(Math.round); };
    const out = {};
    for (const s of sels) {
        const els = Array.from(document.querySelectorAll(s)).slice(0, 4);
        out[s] = els.map((e) => sig(e) + ' ' + sty(e) + ' «' + (e.textContent || '').trim().slice(0, 30) + '»');
        if (els[0]) { const tree = []; const walk = (n, d) => { if (d > 9 || tree.length > 70) return; for (const c of n.children) { tree.push('  '.repeat(d) + sig(c) + (c.children.length ? '' : ' «' + c.textContent.trim().slice(0, 25) + '»')); walk(c, d + 1); } }; walk(els[0], 0); out[s + ' TREE'] = tree; }
    }
    return out;
}, (process.env.PROBE_SEL || 'body').split('||'));
