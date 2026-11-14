// Outline of a same-origin iframe's document (FRAME_SEL, default #AppLandingPage).
module.exports = async (page) => page.evaluate((sel) => {
    const f = document.querySelector(sel);
    const d = f && f.contentDocument;
    if (!d) return 'no frame / not same-origin';
    const desc = (el) => {
        const cs = d.defaultView.getComputedStyle(el); const r = el.getBoundingClientRect();
        return el.tagName.toLowerCase() + (el.id ? '#' + el.id.slice(0, 40) : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 5).join('.') : '') +
            ' {' + Math.round(r.width) + 'x' + Math.round(r.height) + (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ' bg ' + cs.backgroundColor : '') + ' fg ' + cs.color + ' ' + cs.fontFamily.slice(0, 30) + '}' +
            (el.getAttribute('style') ? ' style="' + el.getAttribute('style').slice(0, 80) + '"' : '') +
            (Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim()).length ? ' "' + el.textContent.trim().slice(0, 30) + '"' : '');
    };
    const lines = ['sheets: ' + Array.from(d.styleSheets).map((s) => (s.href || 'inline').split('/').pop().slice(0, 40) + ':' + (() => { try { return s.cssRules.length; } catch (e) { return 'x'; } })()).join(', ')];
    const walk = (el, depth) => { if (depth > 9 || lines.length > 140) return; lines.push('  '.repeat(depth) + desc(el)); Array.from(el.children).slice(0, 6).forEach((c) => walk(c, depth + 1)); };
    walk(d.body, 0);
    return lines.join('\n');
}, process.env.FRAME_SEL || '#AppLandingPage');
