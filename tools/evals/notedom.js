// Form notification markup: ancestors of the message with data-id, background and whether it is inline.
module.exports = async (page) => page.evaluate(() => {
    const msg = document.querySelector('[data-id="warningNotification"], [data-id$="_message"]');
    if (!msg) return 'no notification';
    const out = []; let e = msg;
    for (let i = 0; e && i < 7; i++, e = e.parentElement) {
        const cs = getComputedStyle(e);
        out.push({ tag: e.tagName, dataId: e.getAttribute('data-id'), id: e.id, role: e.getAttribute('role'), bg: cs.backgroundColor, color: cs.color, inlineBg: /background/i.test(e.getAttribute('style') || ''), cls: (e.className || '').toString().split(/\s+/).length });
    }
    const icon = msg.parentElement && msg.parentElement.querySelector('[data-id*="Icon"], [class*="symbolFont"], span[role="img"]');
    return { chain: out, icon: icon ? { dataId: icon.getAttribute('data-id'), color: getComputedStyle(icon).color } : null };
});
