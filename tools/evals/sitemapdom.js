// Site map pane: ancestors of a site-map row up to the pane, and the pane's children (to place a footer button).
module.exports = (page) => page.evaluate(() => {
    const d = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.getAttribute('data-id') ? '[data-id=' + e.getAttribute('data-id').slice(0, 40) + ']' : '') + (e.getAttribute('role') ? '[role=' + e.getAttribute('role') + ']' : '');
    const rect = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); };
    const li = document.querySelector('li[data-id^="sitemap-entity-"]');
    if (!li) return 'no site map row';
    const chain = []; let e = li;
    while (e && e !== document.body) { chain.push(d(e) + ' ' + rect(e) + ' ov=' + getComputedStyle(e).overflowY + ' disp=' + getComputedStyle(e).display); e = e.parentElement; }
    const nav = li.closest('[data-id="navbar-container"], nav, #areaSwitcherId') || li.parentElement;
    return { off: !(window.ModernUI && window.ModernUI.active), reason: window.ModernUI && window.ModernUI.reason, chain, navKids: Array.from((document.querySelector('[data-id="navbar-container"]') || nav).children).map((c) => d(c) + ' ' + rect(c)) };
});
