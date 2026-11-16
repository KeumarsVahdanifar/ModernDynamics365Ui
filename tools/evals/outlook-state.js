module.exports = (page) => page.evaluate(() => {
    const li = document.querySelector('li[data-id="sitemap-entity-New_SubArea"]');
    const r = li && li.getBoundingClientRect();
    const top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    const vis = (e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const covers = Array.from(document.querySelectorAll('body *')).filter((e) => { if (!vis(e)) return false; const cs = getComputedStyle(e); if (cs.position !== 'fixed' && cs.position !== 'absolute') return false; const b = e.getBoundingClientRect(); return r && b.left <= r.left && b.right >= r.right && b.top <= r.top && b.bottom >= r.bottom && +cs.zIndex > 0; }).map((e) => (e.id || e.getAttribute('data-id') || e.className || e.tagName).toString().slice(0, 60) + ' z=' + getComputedStyle(e).zIndex + ' pe=' + getComputedStyle(e).pointerEvents);
    return { li: r && [r.left, r.top, r.width, r.height].map(Math.round), top: top && (top.tagName + ' ' + (top.id || top.getAttribute('data-id') || top.className || '')).slice(0, 100), covers, vt: document.documentElement.className, theming: document.documentElement.classList.contains('m-theming') };
});
