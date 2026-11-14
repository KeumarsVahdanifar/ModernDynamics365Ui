// Collects every colour used by the page's stylesheets (per property, with sample selectors),
// how Fela writes its sheets, and computed styles of the main shell regions.
module.exports = async (page) => page.evaluate(() => {
    const colorProps = ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'fill', 'stroke', 'box-shadow', 'background-image'];
    const usage = {};
    const sheets = [];
    const add = (prop, val, sel) => {
        if (!val || /^(inherit|initial|unset|transparent|currentcolor|none)$/i.test(val)) return;
        const k = prop + ' | ' + val;
        const u = usage[k] || (usage[k] = { n: 0, sel: [] });
        u.n++; if (u.sel.length < 4) u.sel.push(sel.slice(0, 90));
    };
    const walk = (rules, media) => {
        for (const r of Array.from(rules)) {
            if (r.cssRules && !r.style) { walk(r.cssRules, (r.conditionText || r.media && r.media.mediaText || '')); continue; }
            if (!r.style) continue;
            for (const p of colorProps) { const v = r.style.getPropertyValue(p); if (v) add(p, v.trim(), (media ? '@' + media + ' ' : '') + r.selectorText); }
        }
    };
    for (const ss of Array.from(document.styleSheets)) {
        let rules; try { rules = ss.cssRules; } catch (e) { sheets.push({ href: ss.href, blocked: true }); continue; }
        const o = ss.ownerNode;
        sheets.push({ href: ss.href, id: o && o.id, textLen: o && o.tagName === 'STYLE' ? o.textContent.length : null, rules: rules.length, media: ss.media && ss.media.mediaText, attrs: o ? Array.from(o.attributes).map((a) => a.name + '=' + a.value.slice(0, 40)).join(' ') : '' });
        walk(rules, '');
    }
    const top = Object.entries(usage).sort((a, b) => b[1].n - a[1].n).slice(0, 400).map(([k, v]) => k + '  x' + v.n + '   ' + v.sel.join(' || '));

    const probe = (label, el) => {
        if (!el) return label + ': (none)';
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return label + ': ' + el.tagName + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' bg=' + cs.backgroundColor + ' fg=' + cs.color + ' font=' + cs.fontFamily.slice(0, 40) + ' ' + cs.fontSize + '/' + cs.fontWeight + ' border=' + cs.borderBottom + ' radius=' + cs.borderRadius + ' shadow=' + cs.boxShadow.slice(0, 60) + ' pad=' + cs.padding;
    };
    const q = (s) => document.querySelector(s);
    const comp = [
        probe('topBar', q('[data-id="topBar"]')),
        probe('appBreadCrumb', q('[data-id="appBreadCrumb"]')),
        probe('navbar-container', q('[data-id="navbar-container"]')),
        probe('siteMapPanelBodyDiv', q('#siteMapPanelBodyDiv')),
        probe('sitemap selected', q('[data-id^="sitemap-entity-"][aria-selected="true"], [data-id^="sitemap-entity-"][aria-current]')),
        probe('sitemap item', q('[data-id^="sitemap-entity-"]')),
        probe('sitemap group', q('[data-id^="sitemap-sitemapAreaGroup-"]')),
        probe('areaSwitcher', q('[data-id="sitemap-areaSwitcher-expand-btn"]')),
        probe('page CommandBar', document.querySelectorAll('[data-id="CommandBar"]')[document.querySelectorAll('[data-id="CommandBar"]').length - 1]),
        probe('form-header', q('[data-id="form-header"]')),
        probe('header_title', q('[data-id="header_title"]')),
        probe('tablist', q('[role="tablist"]')),
        probe('tab selected', q('[role="tab"][aria-selected="true"]')),
        probe('section', q('section[data-id]')),
        probe('section header', q('[data-id^="form-sectionHeader-"]')),
        probe('field container', q('[data-id$="-FieldSectionItemContainer"]')),
        probe('text input', q('input[data-id$=".fieldControl-text-box-text"]')),
        probe('select', q('select[data-id$="option-set-select"]')),
        probe('grid', q('[data-id="grid-container"], [role="grid"]')),
        probe('grid header cell', q('[role="columnheader"]')),
        probe('grid row', q('[role="row"][data-id], [role="grid"] [role="row"]:nth-child(2)')),
        probe('footer', q('[data-id="statusBarContainer"], footer')),
        probe('main', q('[role="main"]')),
        probe('body', document.body)
    ];
    const felaSheets = Array.from(document.querySelectorAll('style')).map((s) => (s.id || '-') + ' len=' + s.textContent.length + ' rules=' + (s.sheet ? s.sheet.cssRules.length : 'x') + ' ' + Array.from(s.attributes).map((a) => a.name).join(','));
    const xrm = typeof Xrm !== 'undefined' ? Object.keys(Xrm).join(',') : 'no Xrm';
    return { sheets, felaSheets, comp, xrm, top };
});
