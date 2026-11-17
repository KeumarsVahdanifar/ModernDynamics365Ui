// "Look up more records": the entry in the dropdown, the modal, the classic page inside (filter, rows, theme), the field value.
module.exports = (page) => page.evaluate((name) => {
    const out = { entry: !!document.querySelector('.m-lk-more'), modal: !!document.querySelector('.m-lk-scrim') };
    const f = document.querySelector('.m-lk-frame');
    if (f) {
        try {
            const w = f.contentWindow, d = f.contentDocument, g = w.$find && w.$find('crmGrid');
            out.url = w.location.pathname + w.location.search.slice(0, 260);
            out.html = d.documentElement.className;
            out.customFilter = g ? String(g.GetParameter('customFilter') || '') : null;
            out.rows = Array.from(d.querySelectorAll('#gridBodyTable tr')).filter((r) => r.offsetHeight).length;
            out.firstRows = Array.from(d.querySelectorAll('#gridBodyTable tr')).slice(0, 4).map((r) => r.textContent.trim().replace(/\s+/g, ' ').slice(0, 60));
            out.search = (d.getElementById('crmGrid_findCriteria') || {}).value;
            out.lookFor = (d.getElementById('selObjectsList') || {}).value;
            const b = d.getElementById('butBegin'); if (b) { const cs = w.getComputedStyle(b); out.addBtn = cs.backgroundColor + ' / ' + cs.color + ' r=' + cs.borderRadius; }
            out.bodyBg = w.getComputedStyle(d.body).backgroundColor;
        } catch (e) { out.frameErr = String(e).slice(0, 200); }
    }
    try { const a = Xrm.Page.getAttribute(name); const v = a && a.getValue(); out.value = v ? v.map((x) => x.name + ' ' + x.entityType + ' ' + x.id) : v; out.dirty = a && a.getIsDirty(); } catch (e) { out.valueErr = String(e); }
    return out;
}, process.env.LOOKUP_NAME || 'op_nursingcenter');
