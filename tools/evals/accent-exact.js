// Rendered accent colours: probe elements with each token, the primary "New" button, and a grid link.
module.exports = (page) => page.evaluate(() => {
    const probe = (v) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-99px;width:1px;height:1px;background:var(' + v + ')'; document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
    const toHex = (c) => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join(''); };
    const btn = document.querySelector('button[data-id$="NewRecord"], li[data-id$="NewRecord"] button, button[aria-label="New"]');
    const link = document.querySelector('.wj-cell a, a[href]');
    return {
        theme: document.documentElement.getAttribute('data-m-theme'), picked: localStorage.getItem('modernui.accent'), exact: document.documentElement.hasAttribute('data-m-exact'),
        accent: toHex(probe('--m-accent')), hover: toHex(probe('--m-accent-hover')), soft: toHex(probe('--m-accent-soft')), link: toHex(probe('--m-link')), onAccent: toHex(probe('--m-on-accent')),
        newButton: btn ? toHex(getComputedStyle(btn).backgroundColor) + ' text ' + toHex(getComputedStyle(btn).color) : null,
        gridLink: link ? toHex(getComputedStyle(link).color) : null
    };
});
