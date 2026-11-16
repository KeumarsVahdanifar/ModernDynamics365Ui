// Every accent swatch inside the Appearance panel (nothing cut off at the edge).
module.exports = (page) => page.evaluate(() => {
    const p = document.querySelector('.m-pop'); if (!p) return null;
    const pr = p.getBoundingClientRect();
    const sw = Array.from(p.querySelectorAll('.m-swatch')).map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width)]; });
    return { vw: innerWidth, panel: [Math.round(pr.left), Math.round(pr.right)], inside: sw.every(([l, r]) => l >= pr.left && r <= pr.right - 10), full: Math.round(pr.right) === innerWidth || null, sizes: sw.map((s) => s[2]) };
});
