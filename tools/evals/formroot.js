// The form's scroll containers: ids, sizes, overflow, and which elements actually scroll.
module.exports = (page) => page.evaluate(() => {
    const root = document.querySelector('[data-id="editFormRoot"]');
    if (!root) return null;
    const out = [];
    root.querySelectorAll('*').forEach((e) => {
        const cs = getComputedStyle(e);
        const scrolls = /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2;
        if ((e.id && /main|section|tab|scroll|form/i.test(e.id)) || scrolls) {
            const r = e.getBoundingClientRect();
            out.push((e.id || e.getAttribute('data-id') || e.tagName).slice(0, 60) + ' r=' + [r.top, r.height].map(Math.round) + ' ovY=' + cs.overflowY + ' sh/ch=' + e.scrollHeight + '/' + e.clientHeight + (scrolls ? ' SCROLLS' : ''));
        }
    });
    return out.slice(0, 40);
});
