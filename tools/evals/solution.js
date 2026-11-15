// Solution install check: runtime came through the ribbon loader, styles + fonts from web resources.
module.exports = async (page) => page.evaluate(async () => {
    const M = window.ModernUI || {};
    const css = document.getElementById('m-css');
    const fonts = [];
    try { await document.fonts.ready; document.fonts.forEach((f) => { if (/Vazirmatn|Inter/i.test(f.family)) fonts.push(f.family + ':' + f.status); }); } catch (e) { }
    const btn = document.querySelector('[data-id="mui.ModernUI.Appearance.Button"]');
    const hideStyle = document.getElementById('mui-appearance-button-style');
    return {
        active: !!M.active, host: M.host, version: M.version, reason: M.reason || '',
        ruleReturned: window.__muiRuleResult,
        cssHref: css ? (css.href || '(inline)').replace(/^.*?\/webresources\//i, '…/webresources/') : null,
        cssLoaded: !!(css && css.sheet && css.sheet.cssRules.length),
        bodyFont: getComputedStyle(document.body).fontFamily.slice(0, 60),
        fonts: Array.from(new Set(fonts)).slice(0, 8),
        scripts: Array.from(document.querySelectorAll('script[src*="mui_/modernui"]')).map((s) => s.src.replace(/^.*\/modernui\//, '')),
        ribbonButtonInDom: !!btn, hideStyle: !!hideStyle,
        htmlAttrs: ['data-m-theme', 'data-m-host', 'data-m-layout'].map((a) => a + '=' + document.documentElement.getAttribute(a)).join(' ')
    };
});
