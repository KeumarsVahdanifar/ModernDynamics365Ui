// What the page got from modern.config.js: the script tag, the file as served (status, size, start), window.ModernUIConfig.brand, and the runtime's brand.
module.exports = (page) => page.evaluate(async () => {
    const tag = Array.from(document.scripts).map((s) => s.src).filter((s) => /modern\.config\.js/.test(s));
    let served = null;
    if (tag[0]) { try { const r = await fetch(tag[0], { cache: 'no-store' }); const t = await r.text(); served = { status: r.status, length: t.length, brandLines: t.split(/\r?\n/).filter((l) => /brand|logo|name:/i.test(l)).slice(0, 12) }; } catch (e) { served = String(e); } }
    const cfg = window.ModernUIConfig || null;
    const rt = window.ModernUI && (window.ModernUI.config || (window.ModernUI.diag && JSON.parse(window.ModernUI.diag())));
    return { tag, served, windowConfigBrand: cfg && cfg.brand, runtimeKeys: rt ? Object.keys(rt).slice(0, 20) : null, runtimeBrand: rt && rt.brand, htmlLogo: document.documentElement.getAttribute('data-m-logo'), logoVar: getComputedStyle(document.documentElement).getPropertyValue('--m-brand-logo').slice(0, 80), nameVar: getComputedStyle(document.documentElement).getPropertyValue('--m-brand-name') };
});
