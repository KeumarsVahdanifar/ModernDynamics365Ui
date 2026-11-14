// Dark-mode leak detector: visible elements that still paint light backgrounds/borders or dark text.
module.exports = async (page) => page.evaluate(() => {
    const lum = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c); if (!m) return null; const a = m[4] == null ? 1 : +m[4]; if (a < 0.5) return null; return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255; };
    const sig = (el) => {
        let s = el.tagName.toLowerCase();
        const d = el.getAttribute('data-id'); if (d) s += '[data-id=' + d.replace(/[0-9a-f-]{20,}/g, '…').slice(0, 50) + ']';
        else if (el.id) s += '#' + el.id.replace(/[0-9a-f-]{20,}/g, '…').slice(0, 40);
        const r = el.getAttribute('role'); if (r) s += '[role=' + r + ']';
        if (typeof el.className === 'string' && el.className.trim()) s += '.' + el.className.trim().split(/\s+/).filter((c) => c.length > 2).slice(0, 3).join('.');
        const p = el.parentElement; if (p) { const pd = p.getAttribute('data-id') || p.id || ''; if (pd) s = '(' + pd.replace(/[0-9a-f-]{20,}/g, '…').slice(0, 30) + ') > ' + s; }
        return s;
    };
    const out = {};
    const add = (k, el, extra) => { const key = k + ' ' + sig(el) + ' ' + extra; out[key] = (out[key] || 0) + 1; };
    for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
        if (el.closest('.m-pal, .m-pop, .m-tools')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
        const inl = el.getAttribute('style') || '';
        const bl = lum(cs.backgroundColor);
        if (bl != null && bl > 0.6) add('BG', el, cs.backgroundColor + (/background/.test(inl) ? ' INLINE:' + inl.match(/background[^;]*/)[0].slice(0, 50) : ''));
        for (const side of ['Top', 'Bottom', 'Left', 'Right']) {
            if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') { const l = lum(cs['border' + side + 'Color']); if (l != null && l > 0.6) add('BD-' + side, el, cs['border' + side + 'Color'] + (/border/.test(inl) ? ' INLINE' : '')); }
        }
        const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
        if (hasText) { const tl = lum(cs.color); if (tl != null && tl < 0.3) add('FG', el, cs.color + (/color/.test(inl) ? ' INLINE:' + (inl.match(/(^|;)\s*color[^;]*/) || [''])[0].slice(0, 40) : '')); }
    }
    return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, v]) => v + '  ' + k).join('\n');
});
