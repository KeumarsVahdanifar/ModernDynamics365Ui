// Installed-solution check on a real org (nothing injected): did the top-bar button's enable rule load Modern UI?
module.exports = async (page) => page.evaluate(() => {
    const M = window.ModernUI || {};
    const btn = document.querySelector('[data-id="mui.ModernUI.Appearance.Button"]');
    const li = btn && btn.closest('li');
    const frame = document.getElementById('ClientApiFrame_crm_header_global');
    let frameScripts = [];
    try { frameScripts = Array.from(frame.contentDocument.querySelectorAll('script[src]')).map((s) => s.src).filter((s) => /mui_\/modernui/i.test(s)).map((s) => s.replace(/^.*?\/webresources\//i, '…/webresources/')); } catch (e) { frameScripts = ['(frame not readable)']; }
    const css = document.getElementById('m-css');
    return {
        active: !!M.active, reason: M.reason || '', host: M.host, version: M.version,
        buttonInTopBar: !!btn, buttonVisible: !!(li && li.getBoundingClientRect().width > 0 && getComputedStyle(li).display !== 'none'),
        buttonLabel: btn ? (btn.getAttribute('aria-label') || btn.title || btn.textContent.trim()) : null,
        loaderInRibbonFrame: frameScripts,
        topScripts: Array.from(document.querySelectorAll('script[src*="mui_/modernui"]')).map((s) => s.src.replace(/^.*?\/webresources\//i, '…/webresources/')),
        cssHref: css ? (css.href || '').replace(/^.*?\/webresources\//i, '…/webresources/') : null,
        cssRules: css && css.sheet ? css.sheet.cssRules.length : 0,
        mainHtmLine: !!document.querySelector('script[src*="/uclient/modern/"]'),
        html: ['data-m-theme', 'data-m-host'].map((a) => a + '=' + document.documentElement.getAttribute(a)).join(' ')
    };
});
