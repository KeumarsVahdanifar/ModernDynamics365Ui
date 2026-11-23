// Every image in the top bar (img, svg, background images): where it sits, its size, whether it shows, and its parents.
module.exports = (page) => page.evaluate(() => {
    const tb = document.querySelector('[data-id="topBar"]') || document.querySelector('#topBar') || document.body;
    const path = (e) => { const p = []; for (let n = e; n && n !== document.body && p.length < 6; n = n.parentElement) p.push(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.getAttribute('data-id') ? '[data-id=' + n.getAttribute('data-id') + ']' : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.') : '')); return p.join(' < '); };
    const box = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { r: [r.left, r.top, r.width, r.height].map(Math.round), shown: !!(r.width && r.height) && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0 }; };
    const out = [];
    tb.querySelectorAll('img').forEach((e) => out.push(Object.assign({ kind: 'img', src: (e.getAttribute('src') || '').slice(0, 120), alt: e.alt, title: e.title }, box(e), { path: path(e) })));
    tb.querySelectorAll('*').forEach((e) => { const bg = getComputedStyle(e).backgroundImage; if (bg && bg !== 'none' && !/gradient/.test(bg)) out.push(Object.assign({ kind: 'bg', bg: bg.slice(0, 120) }, box(e), { path: path(e) })); });
    // anything that looks like a logo or app icon by id/class/data-id
    tb.querySelectorAll('[id*="logo" i], [class*="logo" i], [data-id*="logo" i], [id*="icon" i][id*="app" i], [data-id*="appIcon" i]').forEach((e) => out.push(Object.assign({ kind: 'named', html: e.outerHTML.slice(0, 300) }, box(e), { path: path(e) })));
    const first = tb.firstElementChild;
    return { modern: !!(window.ModernUI && window.ModernUI.active), tb: tb.getAttribute('data-id') || tb.id, topHtml: tb.outerHTML.slice(0, 2500), items: out };
});
