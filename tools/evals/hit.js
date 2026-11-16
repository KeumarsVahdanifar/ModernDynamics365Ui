// What is on top of the record set navigator button?
module.exports = async (page) => page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('[id^="collapseExpandBtn"]'));
    const desc = (e) => e ? (e.tagName + (e.id ? '#' + e.id : '') + (e.getAttribute('data-id') ? '[data-id=' + e.getAttribute('data-id') + ']' : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 120) : null;
    return all.map((b) => {
        const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const top = document.elementFromPoint(x, y);
        const chain = []; let p = top; for (let i = 0; p && i < 5; i++, p = p.parentElement) chain.push(desc(p));
        return { el: desc(b), tag: b.tagName, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], visibility: cs.visibility, display: cs.display, pe: cs.pointerEvents, disabled: b.disabled || b.getAttribute('aria-disabled'), expanded: b.getAttribute('aria-expanded'), topIsSelf: top === b || b.contains(top), topChain: chain };
    });
});
