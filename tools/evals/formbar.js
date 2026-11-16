// Form command bar + form notifications: what is there, where, and in which colours.
module.exports = async (page) => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const bar = Array.from(document.querySelectorAll('ul[data-id="CommandBar"]')).find((u) => !u.closest('[data-id="topBar"]') && vis(u));
    const buttons = bar ? Array.from(bar.querySelectorAll(':scope > li')).map((li) => {
        const b = li.querySelector('button'); const r = li.getBoundingClientRect();
        return { id: (b && b.getAttribute('data-id') || li.id || '').slice(0, 70), label: (b && (b.getAttribute('aria-label') || b.textContent.trim()) || '').slice(0, 30), x: Math.round(r.left), w: Math.round(r.width), y: Math.round(r.top), h: Math.round(r.height) };
    }) : [];
    const barRect = bar ? bar.getBoundingClientRect() : null;
    // anything clickable next to the back button / before the bar (record set navigator etc.)
    const near = Array.from(document.querySelectorAll('button, [role="button"]')).filter((b) => {
        if (!vis(b) || b.closest('[data-id="topBar"]') || (bar && bar.contains(b))) return false;
        const r = b.getBoundingClientRect(); return barRect && Math.abs(r.top - barRect.top) < 30;
    }).map((b) => ({ id: (b.getAttribute('data-id') || b.id || '').slice(0, 60), label: (b.getAttribute('aria-label') || b.title || b.textContent.trim()).slice(0, 40), x: Math.round(b.getBoundingClientRect().left) }));
    const notes = Array.from(document.querySelectorAll('[data-id="notificationWrapper"] *, [id^="global-notification"] *, [data-id*="notification"] *')).filter((e) => vis(e) && e.childNodes.length && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())).slice(0, 8).map((e) => {
        const cs = getComputedStyle(e); let bg = 'transparent', p = e;
        while (p && (bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)')) { bg = getComputedStyle(p).backgroundColor; p = p.parentElement; }
        return { tag: e.tagName, id: (e.getAttribute('data-id') || e.id || '').slice(0, 50), text: e.textContent.trim().slice(0, 50), color: cs.color, bg, fill: cs.webkitTextFillColor };
    });
    return { url: location.search.slice(0, 120), barX: barRect && Math.round(barRect.left), barW: barRect && Math.round(barRect.width), buttons, near, notes };
});
