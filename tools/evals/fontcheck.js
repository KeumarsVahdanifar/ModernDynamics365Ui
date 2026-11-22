// Every visible text (main page + same-origin frames): which font family comes first, and texts not in the chosen font.
module.exports = (page) => page.evaluate(() => {
    const want = (getComputedStyle(document.documentElement).getPropertyValue('--m-font').split(',')[0] || '').replace(/["']/g, '').trim().toLowerCase();
    const tally = {}, off = [];
    const scan = (doc, where) => {
        const w = doc.defaultView;
        doc.querySelectorAll('body *').forEach((e) => {
            const own = Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
            if (!own) return;
            const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
            const ff = w.getComputedStyle(e).fontFamily, first = ff.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
            if (/mdl2|symbol|icon|fabric|awesome|glyph|mono|consolas|courier/i.test(ff)) return;
            tally[where + ':' + first] = (tally[where + ':' + first] || 0) + 1;
            if (first !== want && off.length < 15) off.push(where + ' <' + e.tagName.toLowerCase() + ' ' + (e.getAttribute('data-id') || e.className || '').toString().slice(0, 40) + '> "' + e.textContent.trim().slice(0, 30) + '" = ' + ff.slice(0, 60));
        });
    };
    scan(document, 'main');
    document.querySelectorAll('iframe').forEach((f, i) => { try { if (f.contentDocument && f.contentDocument.body) scan(f.contentDocument, 'frame' + i + '(' + (f.id || f.getAttribute('title') || '').slice(0, 20) + ')'); } catch (e) { } });
    return { want, tally, off };
});
