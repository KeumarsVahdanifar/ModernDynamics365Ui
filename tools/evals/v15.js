// 1.5 checks: version, theme/accent tokens, transition classes, logo tile colour, classic-look switch, grid diag.
module.exports = (page) => page.evaluate(() => {
    const H = document.documentElement, cs = getComputedStyle(H), M = window.ModernUI || {};
    const sw = document.getElementById('m-on-switch'), r = sw && sw.getBoundingClientRect();
    let diag = null; try { diag = M.diag ? JSON.parse(M.diag()) : null; } catch (e) { diag = String(e); }
    return {
        version: M.version, active: M.active, reason: M.reason, theme: H.getAttribute('data-m-theme'),
        classes: H.className, h: H.style.getPropertyValue('--m-h'), c: H.style.getPropertyValue('--m-c'), accent: localStorage.getItem('modernui.accent'),
        logo: H.style.getPropertyValue('--m-brand-logo').slice(0, 90), logoBg: H.style.getPropertyValue('--m-brand-bg'), logoBgAttr: H.hasAttribute('data-m-logo-bg'),
        tile: (() => { const s = document.querySelector('[data-id="dynamics-button"] > span'); return s ? getComputedStyle(s, '::before').backgroundColor : null; })(),
        onSwitch: sw ? { text: sw.textContent, rect: [r.left, r.top, r.width, r.height].map(Math.round), parent: sw.parentNode.getAttribute('data-id'), next: sw.nextElementSibling && sw.nextElementSibling.getAttribute('role') } : null,
        grids: diag && diag.grids, redrawn: diag && diag.redrawn
    };
});
