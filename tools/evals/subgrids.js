// Subgrids on the visible tab: rows drawn vs. rows the grid says it has, host size, paging text, empty message.
module.exports = (page) => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const tab = Array.from(document.querySelectorAll('[role="tabpanel"]')).find(vis);
    const roots = Array.from((tab || document).querySelectorAll('[data-id^="dataSetRoot_"]')).filter(vis);
    return {
        tab: tab && (tab.getAttribute('aria-label') || tab.getAttribute('data-id') || tab.id),
        modern: !!(window.ModernUI && window.ModernUI.active),
        grids: roots.map((g) => {
            const r = g.getBoundingClientRect();
            const fg = g.querySelector('.wj-flexgrid');
            const body = fg && fg.querySelector('.wj-cells');
            const rowEls = Array.from(g.querySelectorAll('.wj-cells .wj-row'));
            const rows = rowEls.length, filled = rowEls.filter((x) => x.textContent.trim()).length;
            const fgEl = fg; const scroll = fgEl ? [fgEl.scrollHeight, fgEl.clientHeight] : null;
            const cards = g.querySelectorAll('li[data-id^="entity_control-ListItem_"]').length;
            const fr = fg && fg.getBoundingClientRect();
            return {
                id: (g.getAttribute('data-id') || '').slice(0, 60),
                label: ((g.closest('section') || {}).getAttribute ? (g.closest('section').getAttribute('aria-label') || '') : '').slice(0, 40),
                host: [r.top, r.height].map(Math.round), flex: fr ? [fr.top, fr.height].map(Math.round) : null,
                cellsH: body ? Math.round(body.getBoundingClientRect().height) : null,
                rows, filled, scroll, cards,
                paging: (g.querySelector('[data-id="pagingText"]') || {}).textContent || '',
                empty: (g.querySelector('[data-id*="noData"], [data-id*="emptyGrid"], .wj-state-empty') || {}).textContent || '',
                text: g.innerText.replace(/\s+/g, ' ').slice(0, 160)
            };
        })
    };
});
