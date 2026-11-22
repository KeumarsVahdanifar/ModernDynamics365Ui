// Background / border of the main layers (dark-mode contrast check).
module.exports = (page) => page.evaluate(() => {
    const toHex = (c) => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return d[3] ? '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('') : 'transparent'; };
    const L = (sel) => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e); return toHex(c.backgroundColor) + ' bd ' + toHex(c.borderTopColor) + ' ' + c.borderTopWidth + ' sh ' + (c.boxShadow || '').slice(0, 50); };
    return {
        body: L('body'), main: L('#mainContent'), form: L('[data-id="editFormRoot"]'), header: L('[data-id="form-header"]'),
        tabpanel: L('[role="tabpanel"]'), section: L('section[data-id]'), sectionInner: L('section[data-id] > div'),
        field: L('[data-id$="-FieldSectionItemContainer"]'), input: L('input[data-id$=".fieldControl-text-box-text"]'),
        grid: L('.wj-flexgrid'), gridHeader: L('.wj-cell.wj-header'), commandbar: L('#mainContent ul[data-id="CommandBar"]'), bpf: L('[data-id="MscrmControls.Containers.ProcessBreadCrumb-processBreadCrumbContainer"], [id^="MscrmControls.Containers.ProcessBreadCrumb"]'),
        tokens: ['chrome', 'canvas', 'panel', 'surface', 'surface-2', 'surface-3', 'divider', 'border', 'panel-border', 'text', 'text-2', 'text-3'].map((k) => k + '=' + getComputedStyle(document.documentElement).getPropertyValue('--m-' + k).trim()).join('  ')
    };
});
