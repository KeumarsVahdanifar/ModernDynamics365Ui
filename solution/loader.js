/*!
 * Modern UI for Dynamics 365 - solution loader (web resource mui_/modernui/loader.js)
 * The "Appearance" button on the application ribbon (Unified Interface top bar) uses this library:
 *   - its enable rule  mui_ModernUI_boot  runs whenever the top bar is drawn, i.e. on every page load,
 *     and loads modern.config.js + modern.js into the main window. Ribbon code runs in a same-origin
 *     helper frame, so the runtime is added to window.top.
 *   - its action       mui_ModernUI_open  opens the theme designer, or turns Modern UI back on when the
 *     user had chosen the classic look.
 * The button is only visible while Modern UI is off for this user (classic look / opt-in rollout);
 * when Modern UI runs it has its own Appearance button. The rule always returns true and never throws.
 */
var mui_ModernUI_base = (function () {
    try {
        var s = document.currentScript && document.currentScript.src;
        if (!s) {
            var tags = document.getElementsByTagName('script');
            for (var i = tags.length - 1; i >= 0 && !s; i--) if (/mui_\/modernui\/loader\.js/i.test(tags[i].src || '')) s = tags[i].src;
        }
        return s ? s.replace(/[^/]*(\?.*)?$/, '') : '';
    } catch (e) { return ''; }
})();

function mui_ModernUI_top() {
    try { return window.top && window.top.document ? window.top : window; } catch (e) { return window; }
}

function mui_ModernUI_button(w, show) {
    try {
        var d = w.document, id = 'mui-appearance-button-style', st = d.getElementById(id);
        if (show) { if (st) st.parentNode.removeChild(st); return; }
        if (st) return;
        st = d.createElement('style'); st.id = id; st.setAttribute('data-m-skip', '');
        st.textContent = 'li:has(> button[data-id="mui.ModernUI.Appearance.Button"]){display:none!important}';
        (d.head || d.documentElement).appendChild(st);
    } catch (e) { }
}

function mui_ModernUI_settle(w) {
    var r = w.ModernUI && w.ModernUI.reason;
    mui_ModernUI_button(w, r === 'user' || r === 'opt-in');   // the user can switch it on: show the button
}

function mui_ModernUI_boot() {
    try {
        var w = mui_ModernUI_top();
        if (w.ModernUI && (w.ModernUI.active || w.ModernUI.reason)) { mui_ModernUI_settle(w); return true; }
        if (w.__muiLoading) return true;
        var base = w.__MUI_BASE || mui_ModernUI_base;
        if (!base) return true;
        w.__muiLoading = true;
        mui_ModernUI_button(w, false);
        w.ModernUIHost = { mode: 'solution', base: base, cssUrl: base + 'modern.css', inlineFonts: true };
        var d = w.document, head = d.head || d.documentElement;
        var cfg = d.createElement('script');
        cfg.src = base + 'modern.config.js';
        cfg.onload = cfg.onerror = function () {
            var rt = d.createElement('script');
            rt.src = base + 'modern.js';
            rt.onload = function () { mui_ModernUI_settle(w); };
            rt.onerror = function () { w.__muiLoading = false; mui_ModernUI_button(w, true); };
            head.appendChild(rt);
        };
        head.appendChild(cfg);
    } catch (e) { /* never break the command bar */ }
    return true;
}

function mui_ModernUI_open() {
    try {
        var w = mui_ModernUI_top(), m = w.ModernUI;
        if (m && m.active && m.openAppearance) m.openAppearance();
        else if (m && m.enable) m.enable();             // classic look / opt-in: switch it on (reloads)
        else mui_ModernUI_boot();
    } catch (e) { }
}
