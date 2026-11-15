// Site-map label geometry: why a label truncates (font, size, spacing, available width).
module.exports = async (page) => page.evaluate(() => {
    const out = [];
    for (const li of document.querySelectorAll('li[data-id^="sitemap-entity-"]')) {
        const span = Array.from(li.querySelectorAll('span')).find((s) => s.textContent.trim() && s.children.length === 0);
        if (!span || !/Causality|Request Drugs|FDA/.test(span.textContent)) continue;
        const cs = getComputedStyle(span), lr = li.getBoundingClientRect(), sr = span.getBoundingClientRect();
        const img = li.querySelector('img'), ir = img ? img.getBoundingClientRect() : null;
        const chain = []; let e = span;
        while (e && e !== li) { const c = getComputedStyle(e); chain.push(e.tagName + ' w' + Math.round(e.getBoundingClientRect().width) + ' p' + c.paddingLeft + '/' + c.paddingRight + ' m' + c.marginLeft + '/' + c.marginRight); e = e.parentElement; }
        out.push({
            text: span.textContent.trim(), font: cs.fontFamily.slice(0, 30) + ' ' + cs.fontSize + ' ' + cs.fontWeight, ls: cs.letterSpacing,
            li: Math.round(lr.left) + '..' + Math.round(lr.right), span: Math.round(sr.left) + '..' + Math.round(sr.right),
            scroll: span.scrollWidth + '/' + span.clientWidth, icon: ir ? Math.round(ir.left) + '..' + Math.round(ir.right) : '-', chain
        });
    }
    return out;
});
