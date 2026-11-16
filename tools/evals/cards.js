// Phone list: what a record row is made of (the client renders cards instead of the grid on narrow screens).
module.exports = (page) => page.evaluate(() => {
    const sig = (e) => e ? (e.tagName.toLowerCase() + (e.getAttribute('data-id') ? '[' + e.getAttribute('data-id').slice(0, 60) + ']' : '') + (e.id ? '#' + e.id.slice(0, 50) : '') + (e.getAttribute('role') ? '{' + e.getAttribute('role') + '}' : '') + (e.getAttribute('aria-label') ? ' «' + e.getAttribute('aria-label').slice(0, 30) + '»' : '')) : null;
    const out = { rows: document.querySelectorAll('.wj-row[role="row"][aria-rowindex]').length };
    const name = Array.from(document.querySelectorAll('#mainContent *')).find((e) => e.childElementCount === 0 && /آذر ریاحی|^\S.{3,}$/.test(e.textContent.trim()) && e.getBoundingClientRect().top > 120);
    const chain = []; let e = name; for (let i = 0; e && i < 10; i++, e = e.parentElement) chain.push(sig(e) + ' ' + JSON.stringify([e.getBoundingClientRect().top, e.getBoundingClientRect().height].map(Math.round)));
    out.chain = chain;
    out.roles = Array.from(new Set(Array.from(document.querySelectorAll('#mainContent [role]')).map((x) => x.getAttribute('role')))).slice(0, 20);
    out.dataIds = Array.from(new Set(Array.from(document.querySelectorAll('#mainContent [data-id]')).map((x) => x.getAttribute('data-id').replace(/[0-9a-f-]{20,}/g, '…').replace(/\d+/g, 'N')))).slice(0, 40);
    const nb = document.querySelector('[data-id="navbutton"]');
    if (nb) { const cs = getComputedStyle(nb); out.navbutton = { bg: cs.backgroundColor, exp: nb.getAttribute('aria-expanded'), cls: nb.className, parentBg: getComputedStyle(nb.parentElement).backgroundColor, style: nb.getAttribute('style') }; }
    return out;
});
