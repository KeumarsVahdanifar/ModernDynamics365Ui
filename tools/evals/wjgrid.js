// Wijmo grids on the visible tab: rows in the grid's data vs. rows drawn, viewport, and how to reach the control.
module.exports = (page) => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const ctl = (h) => (window.wijmo && wijmo.Control && wijmo.Control.getControl(h)) || h['wj-Control'] || null;
    return {
        wijmoGlobal: !!window.wijmo,
        hostKeys: (() => { const h = document.querySelector('.wj-flexgrid'); return h ? Object.keys(h).filter((k) => /wj|ctrl|control/i.test(k)) : null; })(),
        grids: Array.from(document.querySelectorAll('.wj-flexgrid')).filter(vis).map((h) => {
            const g = ctl(h), r = h.getBoundingClientRect();
            const drawn = h.querySelectorAll('.wj-cells .wj-row').length;
            let info = null;
            try { info = g ? { rows: g.rows.length, items: g.collectionView ? g.collectionView.items.length : null, viewRange: g.viewRange ? [g.viewRange.row, g.viewRange.row2] : null, clientH: g.clientSize ? g.clientSize.height : null, rowH: g.rows.defaultSize } : null; } catch (e) { info = String(e); }
            return { root: (h.closest('[data-id^="dataSetRoot_"]') || { getAttribute: () => '' }).getAttribute('data-id'), size: [Math.round(r.width), Math.round(r.height)], drawn, info };
        })
    };
});
