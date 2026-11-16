// #mainContent and its ancestors: sizing model and which one scrolls.
module.exports = async (page) => page.evaluate(() => {
    const mc = document.getElementById('mainContent');
    if (!mc) return 'no #mainContent';
    const out = []; let e = mc;
    for (let i = 0; e && e !== document.documentElement && i < 6; i++, e = e.parentElement) {
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        out.push((e.tagName + (e.id ? '#' + e.id : '') + (e.getAttribute('data-id') ? '[' + e.getAttribute('data-id') + ']' : '')) +
            ' top=' + Math.round(r.top) + ' h=' + Math.round(r.height) + ' scrollH=' + e.scrollHeight + ' clientH=' + e.clientHeight + ' scrollTop=' + e.scrollTop +
            ' display=' + cs.display + ' dir=' + cs.flexDirection + ' flex=' + cs.flex + ' height=' + cs.height + ' inlineH=' + (e.style.height || '-') + ' ov=' + cs.overflow + ' mb=' + cs.marginBottom + ' mt=' + cs.marginTop);
    }
    const kids = Array.from(mc.parentElement.children).map((k) => (k.tagName + (k.id ? '#' + k.id : '') + (k.getAttribute('data-id') ? '[' + k.getAttribute('data-id') + ']' : '')) + ' h=' + Math.round(k.getBoundingClientRect().height));
    return { chain: out, siblings: kids };
});
