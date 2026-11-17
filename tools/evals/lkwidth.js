module.exports = (page) => page.evaluate(() => {
    const f = document.querySelector('.m-lk-frame'), w = f.contentWindow, d = f.contentDocument;
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(), cs = w.getComputedStyle(e); return { tag: e.tagName + '#' + e.id + '.' + (e.className || '').toString().slice(0, 40), r: [r.left, r.top, r.width, r.height].map(Math.round), pos: cs.position, minW: cs.minWidth, w: cs.width, disp: cs.display, l: cs.left, ri: cs.right, b: cs.bottom }; };
    const chain = []; let e = d.getElementById('butBegin'); for (let i = 0; e && i < 7; i++, e = e.parentElement) chain.push(box(e));
    return { frameW: f.clientWidth, docSW: d.documentElement.scrollWidth, bodySW: d.body.scrollWidth, body: box(d.body), main: box(d.getElementById('DlgHdBodyContainer')), footer: box(d.getElementById('crmDialogFooter')), grid: box(d.getElementById('crmGrid')), search: box(d.getElementById('searchArea')), chain };
});
