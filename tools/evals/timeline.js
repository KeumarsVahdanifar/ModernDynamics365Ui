// The timeline control: every svg / img inside it, with ids and fills (looks for the "get started" picture).
module.exports = (page) => page.evaluate(() => {
    const t = document.querySelector('[data-id="notescontrol-mainTimeline"]') || document.querySelector('[data-id="sec_timeline"]');
    if (!t) return 'no timeline';
    const out = [];
    t.querySelectorAll('svg, img, [data-id*="etStarted" i], [id*="etStarted" i]').forEach((e) => {
        const r = e.getBoundingClientRect(); if (!r.width) return;
        const c = getComputedStyle(e);
        out.push({ tag: e.tagName, id: e.id, dataId: e.getAttribute('data-id'), cls: (e.getAttribute('class') || '').slice(0, 60), size: [Math.round(r.width), Math.round(r.height)], fill: c.fill, color: c.color,
            inner: e.tagName.toLowerCase() === 'svg' ? Array.from(e.querySelectorAll('*')).slice(0, 12).map((n) => n.tagName + '[' + ['fill', 'stroke', 'class', 'style', 'opacity'].map((a) => n.getAttribute(a) ? a + '=' + n.getAttribute(a).slice(0, 40) : '').filter(Boolean).join(' ') + '] -> ' + getComputedStyle(n).fill) : (e.src || '').slice(-60) });
    });
    return { text: t.innerText.replace(/\s+/g, ' ').slice(0, 200), items: out };
});
