// Top bar flex facts: display / flex / widths of the bar and its two groups, and whether anything leaves the screen.
module.exports = (page) => page.evaluate(() => {
    const tb = document.querySelector('[data-id="topBar"]');
    if (!tb) return null;
    const d = (e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { d: cs.display, f: cs.flex, jc: cs.justifyContent, mw: cs.minWidth, pad: cs.paddingInlineStart, r: [r.left, r.width].map(Math.round) }; };
    const kids = Array.from(tb.children).map(d);
    const out = Array.from(tb.querySelectorAll('button, a')).filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && r.left > -1000; }).map((b) => b.getAttribute('data-id') || b.id);
    const pill = document.querySelector('[data-id="appBreadCrumbText"]');
    return { vw: innerWidth, bar: d(tb), kids, offscreen: out, pill: pill ? [pill.textContent, pill.scrollWidth, pill.clientWidth] : null };
});
