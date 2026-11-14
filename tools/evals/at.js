// Ancestor chain (id / data-id / role / position / box-shadow) of the element at AT_X,AT_Y.
module.exports = async (page) => page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    const out = [];
    for (let e = el; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        out.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id.slice(0, 60) : '') + (e.getAttribute('data-id') ? ' [data-id=' + e.getAttribute('data-id').slice(0, 70) + ']' : '') + (e.getAttribute('role') ? ' role=' + e.getAttribute('role') : '') +
            ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' pos=' + cs.position + (cs.boxShadow !== 'none' ? ' SHADOW' : '') + (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ' bg' : '') + ' .' + String(e.className).trim().split(/\s+/).slice(0, 4).join('.'));
    }
    return out.slice(0, 16).join('\n');
}, [+(process.env.AT_X || 800), +(process.env.AT_Y || 500)]);
