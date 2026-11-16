// Phone / tablet layout probe: what the client decided (form factor, client type), the top bar row by row,
// our tools, the page panel, horizontal overflow, and tap targets under 32 px in the chrome.
module.exports = (page) => page.evaluate(() => {
    const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
    const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    let ff = null, client = null;
    try { const c = Xrm.Utility.getGlobalContext().client; ff = c.getFormFactor(); client = c.getClient(); } catch (e) { }
    const tb = document.querySelector('[data-id="topBar"]');
    const tbItems = tb ? Array.from(tb.querySelectorAll('button, a, [role="button"], h1, [data-id="appBreadCrumb"]')).filter(vis).map((e) => ({ id: (e.getAttribute('data-id') || e.id || e.tagName).slice(0, 48), r: R(e), label: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24) })) : [];
    const tools = document.getElementById('m-tools');
    const toolKids = tools ? Array.from(tools.children).map((c) => ({ cls: c.className.slice(0, 30), vis: vis(c), r: R(c) })) : [];
    const wide = Array.from(document.querySelectorAll('body *')).filter((e) => { if (!vis(e) || e.closest('.m-scrim,.m-pop')) return false; const r = e.getBoundingClientRect(); return r.right > innerWidth + 2 && r.left < innerWidth && getComputedStyle(e).position !== 'fixed' && r.width > 40; })
        .slice(0, 8).map((e) => (e.getAttribute('data-id') || e.id || e.tagName).slice(0, 40) + ' ' + JSON.stringify(R(e)));
    const small = tb ? Array.from(tb.querySelectorAll('button')).concat(tools ? Array.from(tools.querySelectorAll('button')) : []).filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 32 || r.height < 32; }).map((b) => (b.getAttribute('data-id') || b.className || b.id).slice(0, 40) + ' ' + JSON.stringify(R(b))) : [];
    const mc = document.getElementById('mainContent');
    return {
        vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio, ff, client, touch: matchMedia('(pointer: coarse)').matches, hoverNone: matchMedia('(hover: none)').matches,
        modern: !!(window.ModernUI && window.ModernUI.active), ver: window.ModernUI && window.ModernUI.version,
        htmlCls: document.documentElement.className, dataSize: tools && tools.getAttribute('data-size'), tools: R(tools), toolKids,
        topBar: R(tb), tbItems,
        navbutton: R(document.querySelector('[data-id="navbutton"]')), navbar: R(document.querySelector('[data-id="navbar-container"]')),
        sitemapOpen: !!document.querySelector('#siteMapPanelBodyDiv') && vis(document.querySelector('#siteMapPanelBodyDiv')),
        mainContent: R(mc), mainScroll: mc ? [mc.scrollWidth, mc.clientWidth, mc.scrollHeight, mc.clientHeight] : null,
        docScroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
        commandBar: Array.from(document.querySelectorAll('ul[data-id="CommandBar"]')).filter(vis).map((u) => ({ r: R(u), n: u.querySelectorAll(':scope > li').length, ids: Array.from(u.querySelectorAll(':scope > li > button')).filter(vis).map((b) => (b.getAttribute('aria-label') || b.getAttribute('data-id') || '').slice(0, 20)) })),
        overflowRight: wide, smallTargets: small
    };
});
