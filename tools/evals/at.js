// Ancestor chains (id / data-id / role / aria-label / position) of the elements at AT_POINTS="x,y;x,y".
module.exports = async (page) => page.evaluate((pts) => pts.map(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    const out = ['@' + x + ',' + y];
    for (let e = el; e && e !== document.body && out.length < 12; e = e.parentElement) {
        const cs = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        out.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id.slice(0, 60) : '') + (e.getAttribute('data-id') ? ' [data-id=' + e.getAttribute('data-id').slice(0, 80) + ']' : '') + (e.getAttribute('role') ? ' role=' + e.getAttribute('role') : '') +
            (e.getAttribute('aria-label') ? ' aria-label=' + e.getAttribute('aria-label').slice(0, 40) : '') + (e.getAttribute('data-icon-name') ? ' icon=' + e.getAttribute('data-icon-name') : '') +
            ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' pos=' + cs.position + ' .' + String(e.className).trim().split(/\s+/).slice(0, 4).join('.'));
    }
    return out.join('\n  ');
}).join('\n'), (process.env.AT_POINTS || '800,500').split(';').map((p) => p.split(',').map(Number)));
