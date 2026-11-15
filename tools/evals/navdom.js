// Markup of one site-map row (tags + attributes, no text) to pick stable selectors.
module.exports = async (page) => page.evaluate(() => {
    const lis = Array.from(document.querySelectorAll('li[data-id^="sitemap-"], li[role="treeitem"]')).filter((l) => /^(Home|Recent|Causality Assessment)$/.test((l.getAttribute('aria-label') || l.textContent).trim())).slice(0, 3);
    const li = lis[0];
    if (!li) return Array.from(document.querySelectorAll('[role=treeitem]')).slice(0,4).map((l)=>l.getAttribute('data-id')+'|'+l.getAttribute('aria-label')).join(', ');
    const walk = (e, d) => {
        const attrs = Array.from(e.attributes).filter((a) => a.name !== 'style' && a.name !== 'class').map((a) => a.name + '="' + String(a.value).slice(0, 40) + '"').join(' ');
        const cls = e.className && typeof e.className === 'string' ? ' .' + e.className.split(/\s+/).length + 'cls' : '';
        let s = '  '.repeat(d) + '<' + e.tagName.toLowerCase() + ' ' + attrs + cls + '>' + (e.children.length ? '' : ' "' + e.textContent.trim().slice(0, 30) + '"') + '\n';
        for (const c of e.children) s += walk(c, d + 1);
        return s;
    };
    return lis.map((l) => walk(l, 0)).join(String.fromCharCode(10));
});
