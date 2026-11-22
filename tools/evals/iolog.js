// What the form's IntersectionObservers saw (installed by the "js:" hook in the tour).
module.exports = (page) => page.evaluate(() => (window.__io || []).map((o) => {
    let rr = null; try { const r = o.root && o.root.getBoundingClientRect(); rr = r && [r.top, r.height].map(Math.round); } catch (e) { }
    return { root: o.root ? (o.root.id || o.root.getAttribute('data-id') || o.root.tagName) : null, rootNow: rr, rootAtCreate: o.rr, margin: o.margin, observed: o.targets.length, hits: o.hits.slice(0, 12), misses: o.targets.filter((t) => !o.hits.some((h) => h.startsWith(t))).slice(0, 12) };
}));
