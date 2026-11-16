// Layout chain from the form command bar up to <body>: where the 10px come from when the record set pane opens.
module.exports = async (page) => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const bar = Array.from(document.querySelectorAll('ul[data-id="CommandBar"]')).find((u) => !u.closest('[data-id="topBar"]') && vis(u));
    const out = []; let e = bar;
    for (let i = 0; e && e !== document.body && i < 14; i++, e = e.parentElement) {
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
        out.push((e.tagName + (e.id ? '#' + e.id : '') + (e.getAttribute('data-id') ? '[' + e.getAttribute('data-id').slice(0, 40) + ']' : '')).slice(0, 70) +
            ' top=' + Math.round(r.top) + ' h=' + Math.round(r.height) + ' left=' + Math.round(r.left) + ' w=' + Math.round(r.width) +
            ' m=' + cs.marginTop + '/' + cs.marginBottom + ' p=' + cs.paddingTop + ' pos=' + cs.position + (cs.transform !== 'none' ? ' tf=' + cs.transform : '') + ' ov=' + cs.overflow);
    }
    const mc = document.getElementById('mainContent');
    const pane = document.querySelector('[id^="recordSetNavigator"], [data-id*="recordSet"], [id*="RecordSet"]');
    return { chain: out, mainContent: mc ? Math.round(mc.getBoundingClientRect().top) + '/' + Math.round(mc.getBoundingClientRect().height) + ' scrollTop=' + mc.scrollTop : null, pane: pane ? (pane.id || pane.getAttribute('data-id')) : null, scrolls: Array.from(document.querySelectorAll('*')).filter((x) => x.scrollTop > 0).slice(0, 6).map((x) => (x.id || x.getAttribute('data-id') || x.tagName) + ':' + x.scrollTop) };
});
