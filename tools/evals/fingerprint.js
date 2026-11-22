// State fingerprint: html attributes/classes/inline vars, remapped rule count, stored keys, sample computed colours.
module.exports = (page) => page.evaluate(() => {
    const H = document.documentElement;
    let rules = 0, mapped = 0, trans = 0;
    for (const ss of document.styleSheets) { let rs; try { rs = ss.cssRules; } catch (e) { continue; } const walk = (list) => { for (const r of list) { if (r.cssRules && r.cssRules.length) walk(r.cssRules); if (r.type === 1 && r.style) { rules++; if (r.cssText.indexOf('var(--m-') >= 0) mapped++; if (r.style.transition || r.style.transitionDuration) trans++; } } }; walk(rs); }
    const col = (sel, pseudo) => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e, pseudo || null); return [c.backgroundColor, c.color, c.transitionDuration.slice(0, 30)].join(' | '); };
    return {
        cls: H.className, attrs: Array.from(H.attributes).filter((a) => /^data-m-/.test(a.name)).map((a) => a.name + '=' + a.value).join(' '),
        vars: H.getAttribute('style'), sheets: document.styleSheets.length, rules, mapped, rulesWithTransition: trans,
        keys: Object.keys(localStorage).filter((k) => /^modernui\./.test(k)).sort().join(','),
        colours: { body: col('body'), topbar: col('[data-id="topBar"]'), nav: col('[data-id="navbar-container"]'), main: col('#mainContent'), cmdbar: col('[data-id="CommandBar"]'), gridcell: col('.wj-cell[role="gridcell"]'), header: col('.wj-cell.wj-header'), link: col('.wj-cell a'), sitemapSel: col('li[data-id^="sitemap-entity-"][aria-selected="true"]') }
    };
});
