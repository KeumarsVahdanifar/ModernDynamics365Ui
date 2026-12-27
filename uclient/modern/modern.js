/*!
 * Modern UI for Dynamics 365 Unified Interface (CRM 9.1 on-premises, UCI client 1.4.x) - runtime 1.7.0
 * --------------------------------------------------------------------------------------------------
 * Settings live in modern.config.js (window.ModernUIConfig). This file has no settings of its own.
 * Two ways to install, same files:
 *   - solution (recommended): web resources + one Appearance button on the application ribbon whose
 *     enable rule loads this runtime into the main window (no server files changed)
 *   - server file: one line in uclient/main.htm (loads earliest: splash, no flash of the stock look)
 *
 * Safety: switches on only where the config allows it, in browsers with modern CSS colour support, and
 * never when the user turned it off. Errors inside are caught; the worst case is the ordinary look.
 *   #modernui=off / #modernui=on at the end of the address (this tab), or the "classic look" switch in Appearance.
 * Icons adapted from Feather Icons (MIT). Fonts: Vazirmatn, Inter (SIL Open Font License).
 */
(function () {
    'use strict';
    var W = window, D = document, HTML = D.documentElement;
    var VERSION = '1.7.0';
    var PREVIEW = W.__MODERN_UI_PREVIEW__ || null;              // console preview build
    var HOST = W.ModernUIHost || {};                             // set by the solution loader
    if (W.ModernUI && (W.ModernUI.active || !(PREVIEW || HOST.mode))) return;

    /* =============================================================================================
     * 1. Configuration: defaults merged with window.ModernUIConfig (modern.config.js)
     * ============================================================================================= */
    var DEFAULTS = {
        enabled: true, enabledOrgs: ['*'], disabledOrgs: [], enabledApps: ['*'], disabledApps: [], rollout: 'everyone',
        brand: { name: 'Dynamics 365', initial: '', logoUrl: '', pageTitleSuffix: '' },
        theme: {
            mode: 'system', accent: 'indigo', accentHue: null, accentChroma: null, density: 'comfortable', layout: 'inset',
            chrome: 'surface', font: 'vazirmatn', radius: 1, motion: 'full', themeTransition: 'reveal', forceDark: 'off',
            aliasColors: [], autoAliasOrgTheme: true
        },
        accents: {
            indigo: { h: 268, c: 0.17, en: 'Indigo', fa: 'نیلی' },
            violet: { h: 300, c: 0.17, en: 'Violet', fa: 'بنفش' },
            blue: { h: 245, c: 0.15, en: 'Blue', fa: 'آبی' },
            teal: { h: 192, c: 0.11, en: 'Teal', fa: 'فیروزه‌ای' },
            emerald: { h: 158, c: 0.13, en: 'Emerald', fa: 'زمردی' },
            amber: { h: 62, c: 0.15, en: 'Amber', fa: 'کهربایی' },
            rose: { h: 8, c: 0.17, en: 'Rose', fa: 'گلبهی' },
            graphite: { h: 260, c: 0.025, en: 'Graphite', fa: 'گرافیتی' }
        },
        apps: {},
        userCanChange: { theme: true, accent: true, density: true, font: true, motion: true, forceDark: true, language: true, classic: true },
        language: 'auto', strings: {},
        features: { commandPalette: true, topBarSearch: true, themeToggle: true, appearancePanel: true, recordSearch: true, recentRecords: true, slashToSearch: true, pageTransitions: true, splash: true, lookupMore: true, fontEverywhere: true, openInClassic: true, openInStandard: true, sectionFocus: true },
        themeFrames: ['#AppLandingPage'],
        extensions: []
    };
    function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
    function merge(base, over) {
        var out = {};
        Object.keys(base).forEach(function (k) { out[k] = base[k]; });
        if (isObj(over)) Object.keys(over).forEach(function (k) {
            out[k] = (isObj(base[k]) && isObj(over[k]) && k !== 'accents' && k !== 'apps' && k !== 'strings') ? merge(base[k], over[k]) : over[k];
        });
        return out;
    }
    var CONFIG = merge(DEFAULTS, W.ModernUIConfig || {});
    var ACCENTS = isObj(CONFIG.accents) && Object.keys(CONFIG.accents).length ? CONFIG.accents : DEFAULTS.accents;
    CONFIG.version = VERSION;

    /* =============================================================================================
     * 2. Boot guard
     * ============================================================================================= */
    var P = W.__preload || {};
    var store = {
        get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem('modernui.' + k); } catch (e) { return null; } },
        set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem('modernui.' + k, v); } catch (e) { } },
        del: function (k, s) { try { (s ? sessionStorage : localStorage).removeItem('modernui.' + k); } catch (e) { } }
    };
    var qs = location.search || '';
    // #modernui=off / #modernui=on after the address: this tab only / back on. (After '#': CRM's parameter filter
    // rejects unknown ?parameters on main.aspx with an error page, so a ?modernui= only works where the server allows it.)
    var sw = qs + (location.hash || '');
    if (/[?&#]modernui=(0|off|false)\b/i.test(sw)) store.set('off', '1', true);
    if (/[?&#]modernui=(1|on|true)\b/i.test(sw)) { store.del('off', true); store.del('off'); store.set('optin', '1'); }
    if (/^#modernui=\w+$/i.test(location.hash || '')) try { history.replaceState(history.state, '', location.href.replace(/#.*$/, '')); } catch (e) { }

    function supported() {
        try { return !!(W.CSS && CSS.supports('color', 'oklch(0.5 0.1 200)') && CSS.supports('selector(:has(a))') && W.MutationObserver && W.WeakSet); } catch (e) { return false; }
    }
    function listHas(list, values) {
        list = [].concat(list || []);
        if (list.indexOf('*') >= 0) return true;
        var low = list.map(function (s) { return String(s).toLowerCase(); });
        return values.some(function (v) { return v && low.indexOf(String(v).toLowerCase()) >= 0; });
    }
    var bootAppId = ((/[?&]appid=([^&#]+)/i.exec(qs) || [])[1] || '').toLowerCase();
    var appNames = {};
    try { appNames = JSON.parse(store.get('appnames') || '{}'); } catch (e) { }
    function appKeys(id) { var n = appNames[id] || {}; return [id, n.u, n.d]; }
    function appAllowed(keys) {
        if (!keys[0]) return true;
        if (listHas(CONFIG.disabledApps, keys)) return false;
        if (!listHas(CONFIG.enabledApps, keys)) return false;
        var ov = appOverride(keys);
        return !ov.disabled;
    }
    function appOverride(keys) {
        var a = CONFIG.apps || {};
        for (var i = 0; i < keys.length; i++) if (keys[i]) for (var k in a) if (k.toLowerCase() === String(keys[i]).toLowerCase()) return a[k] || {};
        return {};
    }
    var reason = !supported() ? 'browser'
        : (PREVIEW ? '' : !CONFIG.enabled ? 'disabled'
            : (!listHas(CONFIG.enabledOrgs, [P.org]) || (CONFIG.disabledOrgs || []).length && listHas(CONFIG.disabledOrgs, [P.org])) ? 'org'
            : !appAllowed(appKeys(bootAppId)) ? 'app'
            : (store.get('off', true) || store.get('off')) ? 'user'
            : (CONFIG.rollout === 'opt-in' && !store.get('optin')) ? 'opt-in' : '');
    W.ModernUI = {
        version: VERSION, active: !reason, reason: reason, host: HOST.mode || (PREVIEW ? 'preview' : 'server'),
        enable: function () { store.del('off'); store.del('off', true); store.set('optin', '1'); location.reload(); }
    };
    // Turned off by the user (or not opted in yet): a button at the bottom of the site map turns it back on.
    // Self-contained on purpose: nothing below this point runs while the classic look is on.
    if ((reason === 'user' || reason === 'opt-in') && !PREVIEW && (CONFIG.userCanChange || {}).classic !== false) (function () {
        var css = '#m-on-switch{display:flex;align-items:center;gap:10px;flex:none;box-sizing:border-box;width:calc(100% - 16px);margin:6px 8px;padding:8px 10px;' +
            'border:1px solid rgb(0 0 0 / .12);border-radius:8px;background:#fff;color:#323130;font:600 13px/1.2 "Segoe UI",Tahoma,sans-serif;cursor:pointer;text-align:start;box-shadow:0 1px 2px rgb(0 0 0 / .06)}' +
            '#m-on-switch:hover{background:#f5f4fb;border-color:#8b88c9}#m-on-switch:focus-visible{outline:2px solid #5b57c2;outline-offset:2px}' +
            '#m-on-switch svg{flex:none;width:18px;height:18px;color:#5b57c2}#m-on-switch span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
            '#m-on-switch.is-narrow{justify-content:center;padding:8px 0}#m-on-switch.is-narrow span{display:none}';
        function persian() { var id = 0; try { id = W.Xrm.Utility.getGlobalContext().userSettings.languageId; } catch (e) { } return (id || +store.get('lcid')) === 1065; }
        (function tick() {
            var nav = D.querySelector('[data-id="navbar-container"]'), b = D.getElementById('m-on-switch');
            if (nav && (!b || b.parentNode !== nav)) {
                if (!D.getElementById('m-on-switch-css')) { var s = D.createElement('style'); s.id = 'm-on-switch-css'; s.textContent = css; (D.head || HTML).appendChild(s); }
                if (!b) {
                    var label = persian() ? 'استفاده از ظاهر جدید' : 'Use the new look';
                    b = D.createElement('button'); b.type = 'button'; b.id = 'm-on-switch'; b.title = label; b.setAttribute('aria-label', label);
                    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg><span></span>';
                    b.querySelector('span').textContent = label;
                    b.addEventListener('click', function () { W.ModernUI.enable(); });
                }
                var body = D.getElementById('siteMapPanelBodyDiv');   // right after the site map list: above the area switcher
                nav.insertBefore(b, body && body.parentNode === nav ? body.nextSibling : null);
            }
            if (b && nav) b.classList.toggle('is-narrow', nav.getBoundingClientRect().width < 120);
            setTimeout(tick, 1000);
        })();
    })();
    if (reason) return;

    var BASE = HOST.base || (function () {
        var s = D.currentScript && D.currentScript.src;
        return s ? s.replace(/[^/]*(\?.*)?$/, '') : '/uclient/modern/';
    })();

    /* =============================================================================================
     * 3. Strings (Modern UI's own texts; the CRM's texts are untouched)
     * ============================================================================================= */
    var STR = {
        en: {
            search: 'Search or jump to…', recent: 'Recent', navigate: 'Navigate', records: 'Records', actions: 'Actions', appearance: 'Appearance',
            noResults: 'No results', searchAll: 'Search all records for “{q}”', newRecord: 'New {e}', refresh: 'Refresh page',
            advFind: 'Advanced find', settings: 'Personal settings', home: 'Go to home', back: 'Go back', toggleNav: 'Show / hide site map',
            light: 'Light', dark: 'Dark', system: 'System', theme: 'Theme', accent: 'Accent colour', appDefault: 'Default',
            density: 'Density', comfortable: 'Comfortable', compact: 'Compact', motion: 'Motion', full: 'Full', reduced: 'Reduced',
            classic: 'Use the classic look', hints: '↑↓ move · ↵ open · Esc close', switchTheme: 'Switch to {t} theme',
            setDensity: 'Density: {d}', setAccent: 'Accent: {a}', font: 'Font', layout: 'Layout', floating: 'Floating', flat: 'Flat',
            embedded: 'Dark embedded pages', embeddedHint: 'Web resources and other embedded pages', off: 'Off', on: 'On',
            language: 'Language', languageHint: 'Changes your CRM language and reloads the app.', reloading: 'Saving…',
            langFailed: 'The language could not be changed.', toggleForceDark: 'Dark embedded pages: {s}', systemFont: 'System',
            close: 'Close', searchRecords: 'Search records', lookupMore: 'Look up more records', customAccent: 'Custom colour', openClassic: 'Open this page in the classic interface', openStandard: 'Open this page in the standard Unified Interface', fontsBuiltIn: 'Built in', fontsComputer: 'On this computer', moreFonts: 'More fonts on this computer…',
            expandSection: 'Expand section', restoreSection: 'Restore section',
            fontSample: 'Aa Bb Cc 0123 · نمونهٔ متن فارسی ۱۲۳',
            motionHint: 'Your computer asks for less motion (Windows: Settings > Accessibility > Visual effects > Animation effects), so animations are off. Choose Full to keep them.'
        },
        fa: {
            expandSection: 'بزرگ کردن بخش', restoreSection: 'بازگرداندن بخش',
            search: 'جستجو یا رفتن به…', recent: 'اخیر', navigate: 'پیمایش', records: 'رکوردها', actions: 'اقدامات', appearance: 'ظاهر',
            noResults: 'نتیجه‌ای پیدا نشد', searchAll: 'جستجوی «{q}» در همهٔ رکوردها', newRecord: '{e} جدید', refresh: 'تازه‌سازی صفحه',
            advFind: 'جستجوی پیشرفته', settings: 'تنظیمات شخصی', home: 'صفحهٔ اصلی', back: 'بازگشت', toggleNav: 'نمایش / پنهان‌کردن منو',
            light: 'روشن', dark: 'تیره', system: 'سیستم', theme: 'پوسته', accent: 'رنگ اصلی', appDefault: 'پیش‌فرض',
            density: 'تراکم', comfortable: 'راحت', compact: 'فشرده', motion: 'حرکت', full: 'کامل', reduced: 'کاهش‌یافته',
            classic: 'استفاده از ظاهر کلاسیک', hints: '↑↓ جابه‌جایی · ↵ باز کردن · Esc بستن', switchTheme: 'رفتن به پوستهٔ {t}',
            setDensity: 'تراکم: {d}', setAccent: 'رنگ اصلی: {a}', font: 'قلم', layout: 'چیدمان', floating: 'شناور', flat: 'ساده',
            embedded: 'صفحه‌های تعبیه‌شدهٔ تیره', embeddedHint: 'وب‌ریسورس‌ها و صفحه‌های داخل فرم', off: 'خاموش', on: 'روشن',
            language: 'زبان', languageHint: 'زبان CRM شما عوض می‌شود و برنامه دوباره بار می‌شود.', reloading: 'در حال ذخیره…',
            langFailed: 'زبان عوض نشد.', toggleForceDark: 'صفحه‌های تعبیه‌شدهٔ تیره: {s}', systemFont: 'سیستم',
            close: 'بستن', searchRecords: 'جستجوی رکوردها', lookupMore: 'جستجوی رکوردهای بیشتر', customAccent: 'رنگ دلخواه', openClassic: 'باز کردن این صفحه در رابط کلاسیک', openStandard: 'باز کردن این صفحه در رابط یکپارچهٔ استاندارد', fontsBuiltIn: 'داخلی', fontsComputer: 'روی این رایانه', moreFonts: 'قلم‌های بیشتر روی این رایانه…',
            fontSample: 'نمونهٔ متن فارسی ۱۲۳ · Aa Bb Cc 0123',
            motionHint: 'رایانهٔ شما حرکت کمتر خواسته است (ویندوز: Settings > Accessibility > Visual effects > Animation effects)، پس انیمیشن‌ها خاموش‌اند. برای داشتن آن‌ها «کامل» را انتخاب کنید.'
        }
    };
    function uiLangId() {
        try { var x = W.Xrm; var id = x && x.Utility && x.Utility.getGlobalContext().userSettings.languageId; if (id) { store.set('lcid', String(id)); return id; } } catch (e) { }
        return +store.get('lcid') || 0;
    }
    function lang() {
        if (CONFIG.language && CONFIG.language !== 'auto') return CONFIG.language;
        var id = uiLangId();
        return id === 1065 ? 'fa' : id ? 'en' : (P.isRTL ? 'fa' : 'en');
    }
    function uiDir() { return lang() === 'fa' ? 'rtl' : 'ltr'; }
    function t(k, vars) {
        var L = lang(), over = CONFIG.strings || {};
        var s = (over[L] && over[L][k]) || (STR[L] && STR[L][k]) || (over.en && over.en[k]) || STR.en[k] || k;
        if (vars) for (var v in vars) s = s.replace('{' + v + '}', vars[v]);
        return s;
    }

    /* =============================================================================================
     * 4. Styles + fonts (our own sheets carry data-m-skip so the remapper leaves them alone)
     * ============================================================================================= */
    function nudgeLayout() {           // the client measures command bars on resize: re-measure after we change sizes
        [60, 400, 1200].forEach(function (ms) { setTimeout(function () { try { W.dispatchEvent(new Event('resize')); } catch (e) { } }, ms); });
    }
    function fontUrl(f) { return BASE + 'fonts/' + f; }
    if (PREVIEW && PREVIEW.css) {
        var ps = D.createElement('style');
        ps.setAttribute('data-m-skip', ''); ps.id = 'm-css'; ps.textContent = PREVIEW.css;
        (D.head || HTML).appendChild(ps);
        nudgeLayout();
    } else {
        var link = D.createElement('link');
        link.rel = 'stylesheet'; link.id = 'm-css'; link.setAttribute('data-m-skip', '');
        link.href = HOST.cssUrl || (BASE + 'modern.css?v=' + encodeURIComponent(VERSION));
        link.addEventListener('load', nudgeLayout);
        (D.head || HTML).appendChild(link);
        if (!HOST.inlineFonts) ['vazirmatn-latin.woff2', 'vazirmatn-arabic.woff2'].forEach(function (f) {
            var l = D.createElement('link'); l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = 'anonymous';
            l.href = fontUrl(f); (D.head || HTML).appendChild(l);
        });
    }
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(nudgeLayout);

    /* =============================================================================================
     * 5. Theme engine - attributes + custom properties on <html>
     * ============================================================================================= */
    var ctx = { org: P.org || '', appId: bootAppId, appUnique: (appNames[bootAppId] || {}).u, appName: (appNames[bootAppId] || {}).d, page: '', etn: '', id: '', theme: 'light' };
    var mqDark = W.matchMedia ? W.matchMedia('(prefers-color-scheme: dark)') : null;
    var mqMotion = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;
    // phones: overlays become full-screen / bottom sheets, the top bar keeps every tool next to the client's icons
    var mqPhone = W.matchMedia ? W.matchMedia('(max-width: 599px)') : null;
    function phone() { return !!(mqPhone && mqPhone.matches); }
    // the on-screen keyboard shrinks only the visual viewport: full-screen overlays follow it
    if (W.visualViewport) {
        var vv = function () { HTML.style.setProperty('--m-vvh', Math.round(W.visualViewport.height) + 'px'); };
        vv(); W.visualViewport.addEventListener('resize', vv);
    }
    // what users can choose in Appearance (layout is the admin's: CONFIG.theme.layout, floating by default)
    var USERKEYS = { theme: 'theme', accent: 'accent', density: 'density', font: 'font', motion: 'motion', forceDark: 'forceDark' };
    var BUILTIN_FONTS = { vazirmatn: 'Vazirmatn', inter: 'Inter', system: 'Segoe UI' };
    function cleanFamily(f) { return String(f || '').replace(/["'\\;{}<>()]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80); }
    // Fonts offered from this computer when installed (common Windows fonts and Persian fonts), plus every installed
    // family once the user allows "More fonts on this computer" (Chrome / Edge local font access)
    var FONT_CANDIDATES = ['Tahoma', 'Arial', 'Calibri', 'Aptos', 'Segoe UI Variable Text', 'Bahnschrift', 'Candara', 'Corbel', 'Verdana', 'Trebuchet MS',
        'Georgia', 'Cambria', 'Times New Roman', 'Microsoft Sans Serif', 'IRANSans', 'IRANSansX', 'IRANYekan', 'IRANYekanX', 'Yekan Bakh', 'Shabnam', 'Sahel',
        'Samim', 'Parastoo', 'Estedad', 'Dana', 'Peyda', 'B Nazanin', 'B Yekan', 'B Mitra', 'B Lotus', 'B Koodak', 'B Titr', 'Noto Sans Arabic', 'Noto Naskh Arabic', 'Arial Unicode MS'];
    var localFamilies = null, detectedFonts = null;
    function fontInstalled(name) {
        var g = fontInstalled.g || (fontInstalled.g = D.createElement('canvas').getContext('2d'));
        var s = 'mmmmmmmmmmlli1WwQ@# سلام پرستار ۱۲۳';
        return ['monospace', 'serif', 'sans-serif'].some(function (b) {
            g.font = '64px ' + b; var w0 = g.measureText(s).width;
            g.font = '64px "' + name + '", ' + b; return Math.abs(g.measureText(s).width - w0) > 0.5;
        });
    }
    function computerFonts() {
        if (!detectedFonts) detectedFonts = FONT_CANDIDATES.filter(function (f) { try { return fontInstalled(f); } catch (e) { return false; } });
        var all = detectedFonts.concat(localFamilies || []), seen = {};
        return all.filter(function (f) { var k = f.toLowerCase(); if (seen[k] || k === 'segoe ui' || /^(vazirmatn|inter)$/.test(k) || ICON_FONT.test(f)) return false; seen[k] = 1; return true; })
            .sort(function (a, b) { return a.localeCompare(b); });
    }
    function curApp() { return appOverride([ctx.appId, ctx.appUnique, ctx.appName]); }
    function pref(name) {
        var can = CONFIG.userCanChange || {};
        var userVal = USERKEYS[name] && can[name] !== false ? store.get(name) : null;
        var ov = curApp();
        var cfgName = name === 'theme' ? 'mode' : name;
        return userVal || ov[cfgName] || ov[name] || CONFIG.theme[cfgName];
    }
    // Motion: the user's explicit Full / Reduced wins; otherwise (System) the computer's 'reduce motion' setting decides.
    // CONFIG.theme.motion 'reduced' makes Reduced the default; 'full' (or 'system') follows the computer.
    function motionChoice() {
        var u = (CONFIG.userCanChange || {}).motion !== false ? store.get('motion') : null;
        if (u === 'full' || u === 'reduced') return u;
        var ov = curApp();
        return (ov.motion || CONFIG.theme.motion) === 'reduced' ? 'reduced' : 'system';
    }
    function reducedMotion() { var m = motionChoice(); return m === 'reduced' || (m === 'system' && !!(mqMotion && mqMotion.matches)); }

    // Accents: a name from CONFIG.accents, or a #rrggbb colour turned into OKLCH hue + chroma (the lightness of each
    // token stays the theme's, so text on the accent stays readable in light and dark).
    function isHex(v) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v); }
    function hexToOklch(hex) {
        var n = parseInt(hex.slice(1), 16);
        var lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        var l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
        var m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
        var s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
        var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
        var h = Math.atan2(B, A) * 180 / Math.PI;
        return { l: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, c: Math.sqrt(A * A + B * B), h: h < 0 ? h + 360 : h };
    }
    function accentHC(v) {
        if (!v) return null;
        if (ACCENTS[v]) return { h: ACCENTS[v].h, c: ACCENTS[v].c };
        if (!isHex(v)) return null;
        var o = hexToOklch(v);
        return { h: Math.round(o.h * 10) / 10, c: Math.round(Math.min(o.c, 0.2) * 1000) / 1000 };
    }

    // OKLCH -> #rrggbb (clipped to sRGB), WCAG contrast, and the exact-accent variables
    function oklchHex(L, C, H) {
        var a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
        var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
        var rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
        return '#' + rgb.map(function (v) {
            v = Math.min(1, Math.max(0, v)); v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
            var x = Math.round(v * 255); return (x < 16 ? '0' : '') + x.toString(16);
        }).join('');
    }
    function luminance(hex) {
        var n = parseInt(hex.slice(1), 16);
        var c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
    function contrast(x, y) { var a = luminance(x), b = luminance(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    // the colour itself when text in it reads on bg (4.5:1), else the nearest lighter/darker shade of it that does
    function readableOn(hex, bg, dir) {
        if (contrast(hex, bg) >= 4.5) return hex;
        var o = hexToOklch(hex), out = hex;
        for (var L = o.l, i = 0; i < 50 && contrast(out, bg) < 4.5; i++) { L = Math.min(1, Math.max(0, L + dir * 0.02)); out = oklchHex(L, o.c, o.h); }
        return out;
    }
    var EXACT_VARS = ['--m-ax', '--m-ax-on', '--m-ax-link-l', '--m-ax-link-d', '--m-ax-shift-l', '--m-ax-shift-d'];
    function setExactAccent(hex) {
        if (!isHex(hex)) { EXACT_VARS.forEach(function (v) { HTML.style.removeProperty(v); }); HTML.removeAttribute('data-m-exact'); return; }
        hex = hex.toLowerCase();
        var L = hexToOklch(hex).l, light = '#ffffff', dark = '#1d1c24';   // the light and dark surfaces
        HTML.style.setProperty('--m-ax', hex);
        HTML.style.setProperty('--m-ax-on', contrast(hex, '#ffffff') >= contrast(hex, '#16151c') ? '#ffffff' : '#16151c');
        HTML.style.setProperty('--m-ax-link-l', readableOn(hex, light, -1));
        HTML.style.setProperty('--m-ax-link-d', readableOn(hex, dark, 1));
        HTML.style.setProperty('--m-ax-shift-l', L < 0.32 ? 'white' : 'black');   // hover: darker, or lighter for very dark colours
        HTML.style.setProperty('--m-ax-shift-d', L > 0.8 ? 'black' : 'white');
        HTML.setAttribute('data-m-exact', '');
    }
    function cssHex(c) {   // any CSS colour (oklch included) -> #rrggbb, for the colour picker's starting value
        try {
            var g = D.createElement('canvas').getContext('2d');
            g.fillStyle = '#000'; g.fillStyle = String(c || '').trim(); g.fillRect(0, 0, 1, 1);
            var d = g.getImageData(0, 0, 1, 1).data;
            return '#' + [d[0], d[1], d[2]].map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
        } catch (e) { return ''; }
    }
    // Brand logo: a relative logoUrl is relative to this folder (where logo files are kept), not to the page.
    function logoUrl() {
        var u = String(CONFIG.brand.logoUrl || '');
        if (!u || /^(data:|blob:|[a-z]+:\/\/|\/)/i.test(u)) return u;
        try { return new URL(u, new URL(BASE, location.href)).href; } catch (e) { return u; }
    }
    // The tile behind the logo takes the logo's own background colour (brand.logoBackground: 'auto' reads it from the
    // image corners, a CSS colour sets it, 'none' keeps the surface). Remembered, so the next loading screen has it at once.
    function setLogoBg(c) {
        if (c) { HTML.style.setProperty('--m-brand-bg', c); HTML.setAttribute('data-m-logo-bg', ''); }
        else { HTML.style.removeProperty('--m-brand-bg'); HTML.removeAttribute('data-m-logo-bg'); }
    }
    function logoBackground(url) {
        var opt = CONFIG.brand.logoBackground == null ? 'auto' : CONFIG.brand.logoBackground;
        if (!opt || opt === 'none') return setLogoBg(null);
        if (opt !== 'auto') return setLogoBg(String(opt));
        var hsh = 5381; for (var i = 0; i < url.length; i++) hsh = ((hsh * 33) ^ url.charCodeAt(i)) >>> 0;
        var key = 'logobg.' + hsh.toString(36), known = store.get(key);
        if (known != null) setLogoBg(known);
        if (logoBackground.url === url) return;
        logoBackground.url = url;
        var img = new Image();
        img.onload = function () {
            try {
                var cv = D.createElement('canvas'); cv.width = cv.height = 48;
                var g = cv.getContext('2d'); g.drawImage(img, 0, 0, 48, 48);
                var px = [[1, 1], [46, 1], [1, 46], [46, 46]].map(function (p) { return g.getImageData(p[0], p[1], 1, 1).data; }), a = px[0];
                var solid = px.every(function (d) { return d[3] > 230 && Math.abs(d[0] - a[0]) + Math.abs(d[1] - a[1]) + Math.abs(d[2] - a[2]) < 30; });
                var col = solid ? 'rgb(' + a[0] + ' ' + a[1] + ' ' + a[2] + ')' : '';
                store.set(key, col); setLogoBg(col);
            } catch (e) { /* a cross-origin image cannot be read: keep the surface */ }
        };
        img.src = url;
    }

    function applyTheme() {
        var mode = pref('theme');
        var dark = mode === 'dark' || (mode === 'system' && mqDark && mqDark.matches);
        ctx.theme = dark ? 'dark' : 'light';
        HTML.classList.add('m-on');
        HTML.setAttribute('data-m-theme', ctx.theme);
        HTML.setAttribute('data-m-mode', mode);
        HTML.setAttribute('data-m-density', pref('density') || 'comfortable');
        HTML.setAttribute('data-m-chrome', pref('chrome') || 'surface');
        HTML.setAttribute('data-m-motion', reducedMotion() ? 'reduced' : 'full');
        HTML.setAttribute('data-m-lang', lang());
        // font: 'vazirmatn' | 'inter' | 'system' (built in), or any installed font's family name (the font picker)
        var font = pref('font') || 'vazirmatn', builtIn = BUILTIN_FONTS.hasOwnProperty(font);
        HTML.setAttribute('data-m-font', builtIn ? font : 'custom');
        if (builtIn) HTML.style.removeProperty('--m-font');
        else HTML.style.setProperty('--m-font', '"' + cleanFamily(font) + '", "Vazirmatn", "Segoe UI", system-ui, sans-serif');
        HTML.setAttribute('data-m-layout', pref('layout') || 'inset');
        HTML.setAttribute('data-m-forcedark', pref('forceDark') === 'on' ? 'on' : 'off');
        HTML.setAttribute('data-m-host', W.ModernUI.host);
        var ov = curApp(), userAccent = (CONFIG.userCanChange || {}).accent !== false ? store.get('accent') : null;
        // an accent is a name from the list or any #rrggbb colour (the colour picker): its hue and chroma drive every token
        var userHC = accentHC(userAccent), ovHC = accentHC(ov.accent), cfgHC = accentHC(CONFIG.theme.accent) || accentHC(Object.keys(ACCENTS)[0]);
        var hue = userHC ? userHC.h : ov.accentHue != null ? ov.accentHue : ovHC ? ovHC.h : CONFIG.theme.accentHue != null ? CONFIG.theme.accentHue : cfgHC.h;
        var chroma = userHC ? userHC.c : ov.accentChroma != null ? ov.accentChroma : CONFIG.theme.accentChroma != null ? CONFIG.theme.accentChroma : (ovHC || cfgHC).c;
        HTML.style.setProperty('--m-h', String(hue));
        HTML.style.setProperty('--m-c', String(chroma));
        // a #rrggbb accent is used exactly (not only its hue): same precedence as above
        setExactAccent(userHC ? (isHex(userAccent) ? userAccent : null) : ov.accentHue != null ? null : ovHC ? (isHex(ov.accent) ? ov.accent : null)
            : CONFIG.theme.accentHue != null ? null : isHex(CONFIG.theme.accent) ? CONFIG.theme.accent : null);
        HTML.style.setProperty('--m-rs', String(CONFIG.theme.radius == null ? 1 : CONFIG.theme.radius));
        var name = CONFIG.brand.name || 'Dynamics 365';
        HTML.style.setProperty('--m-brand-name', JSON.stringify(name));
        HTML.style.setProperty('--m-brand-initial', JSON.stringify(CONFIG.brand.initial || name.charAt(0).toUpperCase()));
        var logo = logoUrl();
        if (logo) { HTML.style.setProperty('--m-brand-logo', 'url("' + logo + '")'); HTML.setAttribute('data-m-logo', ''); logoBackground(logo); }
        var meta = D.querySelector('meta[name="theme-color"]');
        if (!meta && D.head) { meta = D.createElement('meta'); meta.name = 'theme-color'; D.head.appendChild(meta); }
        if (meta) meta.content = dark ? '#16151c' : '#f1f0f6';
        emit('theme', ctx);
        syncFrames();
    }
    if (mqDark && mqDark.addEventListener) mqDark.addEventListener('change', function () { if (pref('theme') === 'system') themed(applyTheme); });
    if (mqMotion && mqMotion.addEventListener) mqMotion.addEventListener('change', function () { applyTheme(); if (app) app.refresh(); });

    // Switch with an animation: a circle grows from the button that was clicked (View Transitions API).
    var lastPointer = null;
    D.addEventListener('pointerdown', function (e) { lastPointer = { x: e.clientX, y: e.clientY }; }, true);
    // Reliability rules:
    //   - a new switch while one is still animating finishes the old one first; only the latest one cleans up
    //   - the new state is captured with CSS transitions off (otherwise the reveal shows colours half-way)
    //   - keyboard clicks (no pointer position) start from the button itself
    var vtCur = null, themingTimer = 0, switchLog = [];   // switchLog: the last switches, for ModernUI.diag()
    function themed(change, origin) {
        var run = function () { try { change(); } catch (e) { warn(e); } };
        var kind = CONFIG.theme.themeTransition || 'reveal', t0 = Date.now();
        var rec = { at: new Date().toISOString().slice(11, 23), kind: kind, motion: motionChoice(), osReducedMotion: !!(mqMotion && mqMotion.matches), overlapped: !!vtCur };
        switchLog.push(rec); if (switchLog.length > 10) switchLog.shift();
        if (kind === 'none' || reducedMotion() || D.visibilityState === 'hidden') { rec.mode = 'instant'; run(); return; }
        if (kind === 'reveal' && D.startViewTransition) {
            if (vtCur) try { vtCur.skipTransition(); } catch (e) { }
            var p = origin || lastPointer || { x: innerWidth - 60, y: 24 };
            p = { x: Math.min(Math.max(0, p.x), innerWidth), y: Math.min(Math.max(0, p.y), innerHeight) };
            var r = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y));
            HTML.style.setProperty('--m-vt-x', p.x + 'px'); HTML.style.setProperty('--m-vt-y', p.y + 'px'); HTML.style.setProperty('--m-vt-r', Math.ceil(r) + 'px');
            HTML.classList.add('m-vt');
            try {
                var vt = D.startViewTransition(function () { HTML.classList.add('m-vt-run'); run(); });
                vtCur = vt; rec.mode = 'reveal';
                vt.ready.then(function () { rec.readyMs = Date.now() - t0; }, function (e) { rec.skipped = String((e && e.message) || e).slice(0, 120); });
                var done = function () { rec.finishedMs = Date.now() - t0; if (vtCur !== vt) return; vtCur = null; HTML.classList.remove('m-vt', 'm-vt-run'); };
                vt.finished.then(done, done);
                return;
            } catch (e) { vtCur = null; HTML.classList.remove('m-vt', 'm-vt-run'); rec.error = String((e && e.message) || e).slice(0, 120); }
        }
        rec.mode = rec.mode || 'fade';
        HTML.classList.add('m-theming');
        run();
        clearTimeout(themingTimer);
        themingTimer = setTimeout(function () { HTML.classList.remove('m-theming'); }, 520);
    }
    function originOf(evt) {
        if (!evt) return null;
        if (evt.clientX || evt.clientY) return { x: evt.clientX, y: evt.clientY };
        var t = evt.currentTarget || evt.target, r = t && t.getBoundingClientRect && t.getBoundingClientRect();
        return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
    }

    /* =============================================================================================
     * 6. Stylesheet remapper - re-themes the client's own CSS (Fela, Fabric, Wijmo, controls, Styles.css)
     *    Every colour declaration is classified (property + lightness + hue) and replaced by a token:
     *    the client's blues and the org theme's colours -> accent, greys -> surface/text/border,
     *    "Segoe UI" -> our font. Tokens change with the theme, so switching needs no re-scan.
     * ============================================================================================= */
    var COLOR_PROPS = {
        'color': 'fg', 'background-color': 'bg', 'fill': 'fg', 'stroke': 'fg', 'caret-color': 'fg', '-webkit-text-fill-color': 'fg',
        'border-top-color': 'bd', 'border-right-color': 'bd', 'border-bottom-color': 'bd', 'border-left-color': 'bd',
        'outline-color': 'ol', 'column-rule-color': 'bd'
    };
    var NAMED = {
        white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], grey: [128, 128, 128], gray: [128, 128, 128],
        lightgray: [211, 211, 211], lightgrey: [211, 211, 211], silver: [192, 192, 192], darkgray: [169, 169, 169], darkgrey: [169, 169, 169],
        gainsboro: [220, 220, 220], whitesmoke: [245, 245, 245], dimgray: [105, 105, 105], dimgrey: [105, 105, 105], blue: [0, 0, 255], navy: [0, 0, 128], maroon: [128, 0, 0]
    };
    var RGB_RE = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i;
    var seen = new WeakSet(), tokenCache = {};
    function parseColor(v) {
        v = String(v).trim().toLowerCase();
        var m = RGB_RE.exec(v);
        if (m) { var a = m[4] == null ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4])); return [+m[1], +m[2], +m[3], a]; }
        if (NAMED[v]) return NAMED[v].concat(1);
        if (v.charAt(0) === '#' && (v.length === 4 || v.length === 7)) {
            var h = v.length === 4 ? v.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : v;
            return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16), 1];
        }
        return null;
    }
    function hueOf(v) {
        var r = v[0], g = v[1], b = v[2], max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0;
        if (max === min) return null;
        if (max === r) h = 60 * (((g - b) / (max - min)) % 6); else if (max === g) h = 60 * ((b - r) / (max - min) + 2); else h = 60 * ((r - g) / (max - min) + 4);
        return h < 0 ? h + 360 : h;
    }
    var ALIAS_HUES = [];
    function setAliases(colors) {
        var hs = [];
        (colors || []).forEach(function (c) { var v = parseColor(c); if (!v) return; var h = hueOf(v); var mx = Math.max(v[0], v[1], v[2]), mn = Math.min(v[0], v[1], v[2]); if (h != null && (mx - mn) / 255 > 0.15) hs.push(h); });
        ALIAS_HUES = hs;
    }
    var storedAliases = []; try { storedAliases = JSON.parse(store.get('alias.' + String(P.org || '').toLowerCase()) || '[]'); } catch (e) { }
    setAliases((CONFIG.theme.aliasColors || []).concat(storedAliases));

    function token(kind, rgba) {
        var r = rgba[0], g = rgba[1], b = rgba[2], a = rgba[3];
        if (a === 0) return null;
        var max = Math.max(r, g, b), min = Math.min(r, g, b), L = (max + min) / 510, C = (max - min) / 255;
        var S = C === 0 ? 0 : C / (1 - Math.abs(2 * L - 1));
        var hue = hueOf(rgba) || 0;
        if (S < 0.2 || C < 0.03) {                                    // greys
            if (a < 1) { if (L > 0.5) return 'rgb(var(--m-paper) / ' + a + ')'; return a < 0.3 ? 'rgb(var(--m-ink) / ' + a + ')' : null; }
            if (kind === 'bg') return L >= 0.985 ? 'surface' : L >= 0.95 ? 'surface-2' : L >= 0.9 ? 'surface-3' : L >= 0.8 ? 'surface-4' : L >= 0.55 ? 'fill' : L >= 0.25 ? 'fill-strong' : 'inverse';
            if (kind === 'fg') return L <= 0.3 ? 'text' : L <= 0.5 ? 'text-2' : L <= 0.75 ? 'text-3' : L < 0.93 ? 'text-disabled' : 'on-color';
            if (kind === 'bd') return L >= 0.985 ? 'surface' : L >= 0.95 ? 'surface-2' : L >= 0.88 ? 'divider' : L >= 0.75 ? 'border' : L >= 0.5 ? 'border-strong' : 'border-contrast';
            if (kind === 'ol') return 'focus';
            return null;
        }
        var aliased = S > 0.5 && ALIAS_HUES.some(function (ah) { var d = Math.abs(hue - ah); return Math.min(d, 360 - d) <= 6; });
        if (aliased || (hue >= 188 && hue <= 240)) {                 // the client's blues + org theme colours
            if (a < 1) return 'color-mix(in oklch, var(--m-accent) ' + Math.round(a * 100) + '%, transparent)';
            if (kind === 'bg') return L < 0.22 ? 'chrome' : L < 0.62 ? 'accent' : L < 0.8 ? 'accent-muted' : L < 0.9 ? 'accent-soft-2' : 'accent-soft';
            if (kind === 'fg') return L < 0.22 ? 'accent-strong' : L < 0.72 ? 'link' : 'accent-muted';
            if (kind === 'bd') return L < 0.72 ? 'accent' : 'accent-soft-2';
            if (kind === 'ol') return 'focus';
        }
        if ((hue < 14 || hue > 346) && S > 0.45 && L > 0.25 && L < 0.62 && a === 1 && (kind === 'fg' || kind === 'bd')) return 'danger';
        // semantic tints (message bars, form notifications, badges): pale amber / green / pink backgrounds and their text
        if (a === 1 && S > 0.35) {
            var warm = hue >= 30 && hue <= 70, green = hue >= 80 && hue <= 165, red = hue < 14 || hue > 340;
            if (kind === 'bg' && L >= 0.82) { if (warm) return 'warning-soft'; if (green) return 'success-soft'; if (red) return 'danger-soft'; }
            if ((kind === 'fg' || kind === 'bd') && L > 0.2 && L < 0.6) { if (warm) return 'warning'; if (green) return 'success'; }
        }
        return null;
    }
    function mapValue(kind, v) {
        if (!v || v.indexOf('var(') >= 0) return null;
        var key = kind + '|' + v;
        if (key in tokenCache) return tokenCache[key];
        var rgba = parseColor(v), tk = rgba ? token(kind, rgba) : null;
        var out = tk ? (tk.indexOf('(') >= 0 ? tk : 'var(--m-' + tk + ')') : null;
        tokenCache[key] = out;
        return out;
    }
    // Fonts: every text font becomes the chosen one (var(--m-font)); icon fonts and code (monospace) fonts keep theirs.
    var ICON_FONT = /mdl2|symbol|icon|crmmdl|d365shell|fabric|codicon|awesome|glyph|material|wingdings|webdings|marlett/i;
    var MONO_FONT = /mono|consolas|courier|cascadia|menlo/i;
    function fontDecl(st) {
        var ff = st.getPropertyValue('font-family');
        if (!ff || ff.indexOf('var(') >= 0 || ICON_FONT.test(ff) || MONO_FONT.test(ff) || /^\s*(inherit|initial|unset|revert|revert-layer)\s*$/i.test(ff)) return;
        var w = /semibold/i.test(ff) ? '600' : /semilight/i.test(ff) ? '350' : /light/i.test(ff) ? '300' : /bold|black/i.test(ff) ? '700' : '';
        var pr = st.getPropertyPriority('font-family');
        st.setProperty('font-family', 'var(--m-font)', pr);
        if (w && (!st.getPropertyValue('font-weight') || /^(400|normal)$/.test(st.getPropertyValue('font-weight')))) st.setProperty('font-weight', w, pr);
    }
    function processStyle(st) {
        for (var p in COLOR_PROPS) {
            var v = st.getPropertyValue(p);
            if (!v) continue;
            var nv = mapValue(COLOR_PROPS[p], v);
            if (nv) st.setProperty(p, nv, st.getPropertyPriority(p));
        }
        var bs = st.getPropertyValue('box-shadow');
        if (bs && /rgb\(255, 255, 255\)/.test(bs)) st.setProperty('box-shadow', bs.replace(/rgb\(255, 255, 255\)/g, 'var(--m-surface)'), st.getPropertyPriority('box-shadow'));
        fontDecl(st);
    }
    // embedded pages that are not themed (web resources, classic pages): only their fonts change
    var fontSeen = new WeakSet();
    function fontOnlyRules(list) {
        for (var i = 0; i < list.length; i++) {
            var r = list[i];
            if (fontSeen.has(r)) continue;
            fontSeen.add(r);
            try { if (r.type === 1 && r.style) fontDecl(r.style); if (r.cssRules && r.cssRules.length) fontOnlyRules(r.cssRules); } catch (e) { }
        }
    }
    function fontOnlySheet(ss) { if (!ss || skipSheet(ss)) return; var rs; try { rs = ss.cssRules; } catch (e) { return; } fontOnlyRules(rs); }
    function processRules(rules) {
        if (!rules) return;
        for (var i = 0; i < rules.length; i++) {
            var r = rules[i];
            if (seen.has(r)) continue;
            seen.add(r);
            try {
                if (r.style && r.type === 1) processStyle(r.style);
                else if (r.cssRules) {
                    var cond = (r.conditionText || (r.media && r.media.mediaText) || '').toLowerCase();
                    if (!/high-contrast|forced-colors|not all|print/.test(cond)) processRules(r.cssRules);
                }
            } catch (e) { /* one odd rule must not stop the rest */ }
        }
    }
    function skipSheet(ss) { var n = ss && ss.ownerNode; return !n || (n.hasAttribute && n.hasAttribute('data-m-skip')); }
    function processSheet(ss) { if (!ss || skipSheet(ss)) return; var rules; try { rules = ss.cssRules; } catch (e) { return; } processRules(rules); }
    var sheetCount = -1;
    function scanAll(force) {
        var list = D.styleSheets;
        if (list.length === sheetCount && force !== true) return;
        sheetCount = list.length;
        for (var i = 0; i < list.length; i++) processSheet(list[i]);
    }
    function rescanAll() { seen = new WeakSet(); tokenCache = {}; scanAll(true); syncFrames(true); }
    function patchInsertRule(win) {
        var proto = win.CSSStyleSheet && win.CSSStyleSheet.prototype;
        if (!proto || proto.__mPatched) return;
        var orig = proto.insertRule;
        proto.insertRule = function () { var i = orig.apply(this, arguments); try { if (!skipSheet(this)) processRules([this.cssRules[i]]); } catch (e) { } return i; };
        proto.__mPatched = true;
    }
    patchInsertRule(W);
    function watchStyles(doc) {
        new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var m = muts[i], tg = m.target;
                if (m.type === 'characterData') { if (tg.parentNode && tg.parentNode.tagName === 'STYLE') processSheet(tg.parentNode.sheet); continue; }
                if (tg.tagName === 'STYLE') { processSheet(tg.sheet); continue; }
                for (var j = 0; j < m.addedNodes.length; j++) {
                    var n = m.addedNodes[j];
                    if (!n || n.nodeType !== 1) continue;
                    if (n.tagName === 'STYLE') processSheet(n.sheet);
                    else if (n.tagName === 'LINK' && /stylesheet/i.test(n.rel) && !n.hasAttribute('data-m-skip')) { if (n.sheet) processSheet(n.sheet); n.addEventListener('load', function (ev) { processSheet(ev.target.sheet); }); }
                }
            }
        }).observe(doc.head || doc.documentElement, { childList: true, subtree: true, characterData: true });
    }
    watchStyles(D);
    scanAll(true);
    setInterval(scanAll, 1500);

    // The org's own Theme record (Settings > Themes): its colours follow the accent too (e.g. the BPF colour).
    function loadOrgTheme() {
        if (!CONFIG.theme.autoAliasOrgTheme || !P.org) return;
        var cols = ['navbarbackgroundcolor', 'navbarshelfcolor', 'headercolor', 'processcontrolcolor', 'globallinkcolor', 'selectedlinkeffect', 'hoverlinkeffect', 'accentcolor', 'maincolor', 'defaultentitycolor', 'defaultcustomentitycolor'];
        fetch('/' + P.org + '/api/data/v9.0/themes?$select=' + cols.join(',') + '&$filter=isdefaulttheme%20eq%20true', { credentials: 'include', headers: { Accept: 'application/json', 'OData-Version': '4.0' } })
            .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
                var th = j && j.value && j.value[0]; if (!th) return;
                var found = cols.map(function (c) { return th[c]; }).filter(function (v) { return v && /^#[0-9a-f]{6}$/i.test(v); });
                var key = 'alias.' + String(P.org).toLowerCase();
                var before = store.get(key) || '[]', after = JSON.stringify(found);
                store.set(key, after);
                if (before !== after) { setAliases((CONFIG.theme.aliasColors || []).concat(found)); rescanAll(); }
            }).catch(function () { });
    }

    /* =============================================================================================
     * 7. Events + page context
     * ============================================================================================= */
    var listeners = {};
    function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
    function off(evt, fn) { var l = listeners[evt] || []; var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }
    function emit(evt, data) { (listeners[evt] || []).slice().forEach(function (fn) { try { fn(data, W.ModernUI); } catch (e) { warn(e); } }); }
    function warn(e) { try { console.warn('[ModernUI]', e); } catch (x) { } }
    function readContext() {
        var p = {};
        (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
            if (!kv) return; var i = kv.indexOf('='); var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i)).toLowerCase();
            try { p[k] = decodeURIComponent((i < 0 ? '' : kv.slice(i + 1)).replace(/\+/g, ' ')); } catch (e) { p[k] = ''; }
        });
        return { appId: (p.appid || ctx.appId || '').toLowerCase(), page: (p.pagetype || '').toLowerCase(), etn: (p.etn || '').toLowerCase(), id: (p.id || '').replace(/[{}]/g, '').toLowerCase() };
    }
    var lastHref = '';
    function checkLocation() {
        if (location.href === lastHref) return;
        lastHref = location.href;
        var prev = { page: ctx.page, etn: ctx.etn, id: ctx.id, appId: ctx.appId };
        var c = readContext();
        var appChanged = c.appId !== ctx.appId;
        ctx.appId = c.appId; ctx.page = c.page; ctx.etn = c.etn; ctx.id = c.id;
        HTML.setAttribute('data-m-page', ctx.page || 'none');
        HTML.setAttribute('data-m-etn', ctx.etn || '');
        if (appChanged) { readAppProps(); applyTheme(); }
        if (prev.page !== ctx.page || prev.etn !== ctx.etn || prev.id !== ctx.id) {
            runExtensions(); emit('page', ctx);
            if (ctx.page === 'entityrecord' && ctx.id) rememberRecord();
        }
    }
    ['pushState', 'replaceState'].forEach(function (fn) { var orig = history[fn]; history[fn] = function () { var r = orig.apply(this, arguments); setTimeout(checkLocation, 0); return r; }; });
    W.addEventListener('popstate', function () { setTimeout(checkLocation, 0); });
    setInterval(checkLocation, 700);
    function xrm() { return W.Xrm && W.Xrm.Utility ? W.Xrm : null; }
    function readAppProps() {
        var x = xrm();
        try {
            var gc = x && x.Utility.getGlobalContext && x.Utility.getGlobalContext();
            if (gc && gc.getCurrentAppProperties) gc.getCurrentAppProperties().then(function (a) {
                if (!a) return;
                var changed = ctx.appUnique !== a.uniqueName || ctx.appName !== a.displayName;
                ctx.appUnique = a.uniqueName; ctx.appName = a.displayName;
                if (ctx.appId) { appNames[ctx.appId] = { u: a.uniqueName, d: a.displayName }; store.set('appnames', JSON.stringify(appNames)); }
                if (!appAllowed([ctx.appId, a.uniqueName, a.displayName]) && !store.get('appreload', true)) { store.set('appreload', '1', true); location.reload(); return; }
                if (changed) applyTheme();
            }, function () { });
        } catch (e) { }
        if (!ctx.appName) { var bc = D.querySelector('[data-id="appBreadCrumbText"]'); if (bc) ctx.appName = bc.textContent.trim(); }
    }

    /* =============================================================================================
     * 8. Extensions (CONFIG.extensions + ModernUI.register)
     * ============================================================================================= */
    var extensions = [];
    function matches(w) {
        if (!w) return true;
        var test = function (rule, vals) { return rule == null || listHas(rule, vals); };
        return test(w.app, [ctx.appId, ctx.appUnique, ctx.appName]) && test(w.page, [ctx.page]) && test(w.etn, [ctx.etn]) && (!w.test || w.test(ctx));
    }
    function register(ext) {
        if (!ext) return;
        if (ext.css) {
            ext._style = D.createElement('style');
            ext._style.setAttribute('data-m-skip', ''); ext._style.setAttribute('data-m-ext', ext.name || '');
            ext._style.textContent = ext.css;
            (D.head || HTML).appendChild(ext._style);
            ext._style.disabled = true;
        }
        extensions.push(ext);
        if (ready) runExtensions();
    }
    function runExtensions() {
        extensions.forEach(function (ext) {
            var hit = matches(ext.when);
            if (ext._style) ext._style.disabled = !hit;
            try { if (hit && ext.onEnter) ext.onEnter(ctx, W.ModernUI); if (!hit && ext._was && ext.onLeave) ext.onLeave(ctx, W.ModernUI); } catch (e) { warn(e); }
            ext._was = hit;
        });
    }

    /* =============================================================================================
     * 9. DOM helpers + icons
     * ============================================================================================= */
    function el(tag, attrs, kids) {
        var e = D.createElement(tag);
        if (attrs) for (var k in attrs) {
            if (k === 'class') e.className = attrs[k];
            else if (k === 'html') e.innerHTML = attrs[k];
            else if (k === 'text') e.textContent = attrs[k];
            else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
            else e.setAttribute(k, attrs[k]);
        }
        (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); });
        return e;
    }
    var IC = {
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>',
        monitor: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4"/>',
        sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
        enter: '<path d="M9 10l-5 5 5 5"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6l2.5 2.3"/><path d="M20.5 3.5v4.8h-4.8"/>',
        home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/>',
        clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
        filter: '<path d="M3.5 5h17l-6.5 7.5v6l-4-2v-4z"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
        sidebar: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
        back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
        file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
        list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
        rows: '<path d="M4 5h16M4 9.7h16M4 14.3h16M4 19h16"/>',
        drop: '<path d="M12 3.2s6.2 6.6 6.2 11.2a6.2 6.2 0 0 1-12.4 0C5.8 9.8 12 3.2 12 3.2z"/>',
        power: '<path d="M12 3v8.5"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>',
        sparkle: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
        globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z"/>',
        motion: '<path d="M4 12c2-4 4-4 6 0s4 4 6 0 3-3.5 4-2"/>',
        contrast: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
        type: '<path d="M5 7V5h14v2M9 19h6M12 5v14"/>',
        panel: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M8 4v16"/><rect x="11" y="8" width="7" height="8" rx="1.5"/>',
        x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
        maximize: '<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5"/>',
        minimize: '<path d="M3 8h5V3M21 8h-5V3M16 21v-5h5M8 21v-5H3"/>',
        external: '<path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'
    };
    function icon(name, cls) {
        return '<svg class="m-ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[name] || IC.sparkle) + '</svg>';
    }
    function norm(s) {
        return String(s || '').toLowerCase()
            .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه')
            .replace(/[ً-ٰٟ‌‍‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
    }
    function score(text, q) {
        if (!q) return 1;
        var s = norm(text);
        if (!s) return 0;
        if (s === q) return 100;
        if (s.indexOf(q) === 0) return 80;
        if (s.indexOf(' ' + q) >= 0) return 65;
        var i = s.indexOf(q); if (i >= 0) return 50 - Math.min(i, 20);
        if (q.length < 2) return 0;
        var pos = 0, gaps = 0;
        for (var k = 0; k < q.length; k++) { var f = s.indexOf(q[k], pos); if (f < 0) return 0; gaps += k ? f - pos : 0; pos = f + 1; }
        return gaps > q.length * 3 ? 0 : Math.max(1, 25 - gaps);
    }
    function isTyping(e) { var a = e.target || D.activeElement; return a && (a.isContentEditable || /^(input|textarea|select)$/i.test(a.tagName)); }

    /* =============================================================================================
     * 10. Recent records (this browser only)
     * ============================================================================================= */
    var RKEY = 'recent.' + String(P.org || '').toLowerCase() + '.' + String(P.userId || '');
    function recents() { try { return JSON.parse(store.get(RKEY) || '[]'); } catch (e) { return []; } }
    function rememberRecord() {
        if (!CONFIG.features.recentRecords) return;
        var want = { etn: ctx.etn, id: ctx.id, app: ctx.appId }, tries = 0;
        (function poll() {
            if (ctx.id !== want.id) return;
            var h = D.querySelector('[data-id="header_title"]');
            var title = h && (h.getAttribute('title') || h.textContent || '').trim();
            if (!title && tries++ < 20) return setTimeout(poll, 500);
            if (!title) return;
            var en = D.querySelector('[data-id="entity_name_span"]');
            var list = recents().filter(function (r) { return r.id !== want.id; });
            list.unshift({ etn: want.etn, id: want.id, app: want.app, title: title, entity: en ? en.textContent.trim() : want.etn, t: Date.now() });
            store.set(RKEY, JSON.stringify(list.slice(0, 25)));
        })();
    }

    /* =============================================================================================
     * 11. Navigation helpers
     * ============================================================================================= */
    function clickEl(sel) { var e = typeof sel === 'string' ? D.querySelector(sel) : sel; if (e) { e.click(); return true; } return false; }
    function openRecord(etn, id) {
        var x = xrm();
        if (x && x.Navigation && x.Navigation.openForm) { x.Navigation.openForm({ entityName: etn, entityId: id }); return; }
        location.href = location.pathname + '?appid=' + encodeURIComponent(ctx.appId) + '&pagetype=entityrecord&etn=' + encodeURIComponent(etn) + '&id=' + encodeURIComponent(id);
    }
    function newRecord(etn) { var x = xrm(); if (x && x.Navigation && x.Navigation.openForm) x.Navigation.openForm({ entityName: etn }); }
    function searchAll(q) { location.href = location.pathname + '?appid=' + encodeURIComponent(ctx.appId) + '&pagetype=search&searchText=' + encodeURIComponent(q) + '&searchType=0'; }
    function sitemapEntries() {
        var out = [];
        D.querySelectorAll('li[data-id^="sitemap-entity-"]').forEach(function (li) {
            var id = li.getAttribute('data-id');
            if (/Recent_|Pinned_/i.test(id)) return;
            var label = li.getAttribute('aria-label') || li.getAttribute('title') || li.textContent.trim();
            var grp = li.parentElement && li.parentElement.closest('[role="treeitem"]');
            var gh = grp && grp.querySelector('[data-id^="sitemap-sitemapAreaGroup-"]');
            var img = li.querySelector('img');
            out.push({ label: label, group: gh ? gh.textContent.trim() : '', el: li, img: img ? img.src : '' });
        });
        return out;
    }
    var mdCache = {};
    function entityMeta(etn) {
        var x = xrm();
        if (!x || !x.Utility.getEntityMetadata) return Promise.reject();
        if (!mdCache[etn]) mdCache[etn] = x.Utility.getEntityMetadata(etn, []).then(function (m) {
            var lbl = function (v) { return !v ? '' : typeof v === 'string' ? v : (v.UserLocalizedLabel && v.UserLocalizedLabel.Label) || (v.LocalizedLabels && v.LocalizedLabels[0] && v.LocalizedLabels[0].Label) || ''; };
            return { name: m.PrimaryNameAttribute, idAttr: m.PrimaryIdAttribute, label: lbl(m.DisplayName) || etn, plural: lbl(m.DisplayCollectionName) || lbl(m.DisplayName) || etn };
        });
        return mdCache[etn];
    }
    function accentName(k) { var a = ACCENTS[k] || {}; return a[lang()] || a.en || k; }

    /* =============================================================================================
     * 12. Command palette (Ctrl+K)
     * ============================================================================================= */
    var pal = null;
    function buildPalette() {
        var input = el('input', { class: 'm-pal-input', type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('search'), placeholder: t('search') });
        var list = el('div', { class: 'm-pal-list', role: 'listbox', id: 'm-pal-list' });
        var closeBtn = el('button', { type: 'button', class: 'm-icon-btn m-pal-close', title: t('close'), 'aria-label': t('close'), html: icon('x') });
        closeBtn.addEventListener('click', function () { closePalette(); });
        var panel = el('div', { class: 'm-pal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('search') }, [
            el('div', { class: 'm-pal-head' }, [el('span', { class: 'm-pal-lead', html: icon('search') }), input, el('kbd', { class: 'm-kbd', text: 'Esc' }), closeBtn]),
            list,
            el('div', { class: 'm-pal-foot' }, [el('span', { class: 'm-pal-hints', text: t('hints') }), el('span', { class: 'm-pal-brand', html: icon('sparkle') + '<span></span>' })])
        ]);
        panel.querySelector('.m-pal-brand span').textContent = (CONFIG.brand.name || '') + ' · Modern UI';
        // outside: a mouse closes on press; a finger closes on the tap itself, so the tap never reaches the page underneath
        var downOutside = false;
        var scrim = el('div', { class: 'm-scrim m-pal-scrim' }, [panel]);
        scrim.addEventListener('pointerdown', function (e) { downOutside = e.target === scrim; if (downOutside && e.pointerType === 'mouse') closePalette(); });
        scrim.addEventListener('click', function (e) { if (e.target === scrim && downOutside) closePalette(); });
        scrim.setAttribute('dir', uiDir());
        D.body.appendChild(scrim);
        var state = { items: [], active: 0, seq: 0 };
        input.addEventListener('input', function () { render(); });
        input.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!state.items.length) return;
                state.active = (state.active + (e.key === 'ArrowDown' ? 1 : -1) + state.items.length) % state.items.length;
                paintActive(true);
            } else if (e.key === 'Enter') { e.preventDefault(); run(state.items[state.active]); }
            else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
        });
        function actions() {
            var a = [], can = CONFIG.userCanChange || {}, dark = ctx.theme === 'dark';
            if (can.theme !== false) a.push({ title: t('switchTheme', { t: t(dark ? 'light' : 'dark') }), icon: dark ? 'sun' : 'moon', run: function () { setTheme(dark ? 'light' : 'dark'); }, kw: 'theme dark light پوسته تیره روشن' });
            if (ctx.etn) a.push({ title: t('newRecord', { e: ctx.etnLabel || ctx.etn }), icon: 'plus', run: function () { newRecord(ctx.etn); }, kw: 'new create جدید ایجاد' });
            // the same page in another interface, in a new tab (this tab stays as it is); each can be turned off in the settings
            if (CONFIG.features.openInClassic !== false && !PREVIEW) a.push({ title: t('openClassic'), icon: 'external', run: openInClassic, kw: 'classic web client legacy old open tab کلاسیک قدیمی' });
            if (CONFIG.features.openInStandard !== false && !PREVIEW) a.push({ title: t('openStandard'), icon: 'external', run: openInStandard, kw: 'standard original stock unified interface uci without modern open tab استاندارد یکپارچه اصلی' });
            // the client's own search page (on a narrow top bar its button gives way to this palette)
            a.push({ title: t('searchRecords'), icon: 'globe', run: function () { if (!clickEl('button[data-id="searchLauncher"]')) searchAll(''); }, kw: 'search find records جستجو رکورد', hideEmpty: HTML.getAttribute('data-m-tools') !== 'end' });
            a.push({ title: t('refresh'), icon: 'refresh', run: function () { if (!clickEl('[data-id$="RefreshModernButton"]')) location.reload(); }, kw: 'refresh reload تازه' });
            a.push({ title: t('home'), icon: 'home', run: function () { clickEl('li[data-id^="sitemap-entity-Home"]'); }, kw: 'home dashboard خانه' });
            a.push({ title: t('back'), icon: 'back', run: function () { history.back(); }, kw: 'back بازگشت' });
            a.push({ title: t('toggleNav'), icon: 'sidebar', run: function () { clickEl('[data-id="navbutton"]'); }, kw: 'sitemap menu nav منو' });
            if (D.querySelector('[data-id="advancedFindLauncher"]')) a.push({ title: t('advFind'), icon: 'filter', run: function () { clickEl('[data-id="advancedFindLauncher"]'); }, kw: 'advanced find filter پیشرفته' });
            a.push({ title: t('settings'), icon: 'gear', run: function () { clickEl('[data-id="personalSettingsLauncher"]'); }, kw: 'settings options تنظیمات' });
            if (can.density !== false) a.push({ title: t('setDensity', { d: t(HTML.getAttribute('data-m-density') === 'compact' ? 'comfortable' : 'compact') }), icon: 'rows', run: function () { setPref('density', HTML.getAttribute('data-m-density') === 'compact' ? 'comfortable' : 'compact'); }, kw: 'density compact comfortable تراکم' });
            if (can.forceDark !== false) a.push({ title: t('toggleForceDark', { s: t(pref('forceDark') === 'on' ? 'off' : 'on') }), icon: 'contrast', run: function () { setPref('forceDark', pref('forceDark') === 'on' ? 'off' : 'on'); }, kw: 'dark embedded web resource invert تیره', hideEmpty: true });
            if (can.accent !== false) Object.keys(ACCENTS).forEach(function (k) { a.push({ title: t('setAccent', { a: accentName(k) }), icon: 'drop', swatch: k, run: function () { setAccent(k); }, kw: 'accent colour color رنگ ' + k, hideEmpty: true }); });
            if (CONFIG.features.appearancePanel) a.push({ title: t('appearance') + '…', icon: 'sliders', run: function () { openAppearance(); }, kw: 'appearance theme language ظاهر زبان' });
            if (can.classic !== false) a.push({ title: t('classic'), icon: 'power', run: function () { setClassic(); }, kw: 'classic old کلاسیک', hideEmpty: true });
            (W.ModernUI._commands || []).forEach(function (c) { a.push(c); });
            return a;
        }
        function render() {
            var q = norm(input.value), groups = [], seq = ++state.seq;
            if (!q && CONFIG.features.recentRecords) {
                var rec = recents().filter(function (r) { return !r.app || r.app === ctx.appId; }).slice(0, 6);
                if (rec.length) groups.push({ title: t('recent'), items: rec.map(function (r) { return { title: r.title, sub: r.entity, icon: 'clock', run: function () { openRecord(r.etn, r.id); } }; }) });
            }
            var nav = sitemapEntries().map(function (s) { return { title: s.label, sub: s.group, img: s.img, icon: 'list', s: Math.max(score(s.label, q), q && norm(s.group).indexOf(q) >= 0 ? 30 : 0), run: function () { s.el.click(); } }; })
                .filter(function (i) { return i.s > 0; }).sort(function (a, b) { return b.s - a.s; });
            if (nav.length) groups.push({ title: t('navigate'), items: q ? nav.slice(0, 8) : nav.slice(0, 12) });
            var act = actions().filter(function (a) { return !q ? !a.hideEmpty : true; })
                .map(function (a) { a.s = Math.max(score(a.title, q), q && norm(a.kw || '').indexOf(q) >= 0 ? 40 : 0); return a; })
                .filter(function (a) { return a.s > 0; }).sort(function (a, b) { return q ? b.s - a.s : 0; });
            if (q && q.length >= 2) act.push({ title: t('searchAll', { q: input.value.trim() }), icon: 'globe', run: function () { searchAll(input.value.trim()); } });
            if (act.length) groups.push({ title: t('actions'), items: act.slice(0, q ? 8 : 11) });
            draw(groups);
            if (q.length >= 2 && ctx.etn && CONFIG.features.recordSearch) searchRecords(input.value.trim(), seq, groups);
        }
        var timer = null;
        function searchRecords(raw, seq, groups) {
            clearTimeout(timer);
            timer = setTimeout(function () {
                var x = xrm(); if (!x || !x.WebApi) return;
                var etn = ctx.etn;
                entityMeta(etn).then(function (md) {
                    if (!md.name) return;
                    var q = '?$select=' + md.name + '&$filter=contains(' + md.name + ",'" + encodeURIComponent(raw.replace(/'/g, "''")) + "')&$top=7";
                    return x.WebApi.retrieveMultipleRecords(etn, q).then(function (res) {
                        if (seq !== state.seq) return;
                        var items = (res.entities || []).map(function (r) { return { title: r[md.name] || '—', sub: md.label, icon: 'file', run: function () { openRecord(etn, r[md.idAttr]); } }; });
                        if (!items.length) return;
                        var g = groups.slice(); g.splice(0, 0, { title: t('records') + ' · ' + md.plural, items: items });
                        draw(g);
                    });
                }).catch(function () { });
            }, 220);
        }
        function draw(groups) {
            list.innerHTML = '';
            state.items = []; state.active = 0;
            groups.forEach(function (g) {
                list.appendChild(el('div', { class: 'm-pal-group', text: g.title }));
                g.items.forEach(function (it) {
                    var idx = state.items.length;
                    var lead = it.img ? '<img alt="" src="' + it.img + '">' : it.swatch ? '<i class="m-sw" style="--sw-h:' + ACCENTS[it.swatch].h + ';--sw-c:' + ACCENTS[it.swatch].c + '"></i>' : icon(it.icon);
                    var row = el('div', { class: 'm-pal-item', role: 'option', id: 'm-pal-i' + idx }, [
                        el('span', { class: 'm-pal-ico', html: lead }),
                        el('span', { class: 'm-pal-text' }, [el('span', { class: 'm-pal-title', text: it.title }), it.sub ? el('span', { class: 'm-pal-sub', text: it.sub }) : null]),
                        el('span', { class: 'm-pal-go', html: icon('enter') })
                    ]);
                    row.addEventListener('mousemove', function () { if (state.active !== idx) { state.active = idx; paintActive(false); } });
                    row.addEventListener('click', function () { run(it); });
                    list.appendChild(row);
                    state.items.push(it);
                });
            });
            if (!state.items.length) list.appendChild(el('div', { class: 'm-pal-empty', html: icon('search') + '<span>' + t('noResults') + '</span>' }));
            paintActive(false);
        }
        function paintActive(scroll) {
            var rows = list.querySelectorAll('.m-pal-item');
            rows.forEach(function (r, i) { r.classList.toggle('is-active', i === state.active); r.setAttribute('aria-selected', i === state.active ? 'true' : 'false'); });
            var a = rows[state.active];
            if (a) { input.setAttribute('aria-activedescendant', a.id); if (scroll) a.scrollIntoView({ block: 'nearest' }); }
        }
        function run(it) { if (!it) return; closePalette(); setTimeout(function () { try { it.run(); } catch (e) { warn(e); } }, 30); }
        return { scrim: scrim, input: input, render: render };
    }
    function openPalette() {
        if (!CONFIG.features.commandPalette || !D.body) return;
        closeAppearance();
        if (!pal) pal = buildPalette();
        if (ctx.etn) entityMeta(ctx.etn).then(function (m) { ctx.etnLabel = m.label; }, function () { });
        pal.lastFocus = D.activeElement;
        pal.input.value = '';
        pal.render();
        pal.scrim.classList.add('is-open');
        setTimeout(function () { pal.input.focus(); }, 10);
    }
    function closePalette() {
        if (!pal || !pal.scrim.classList.contains('is-open')) return;
        pal.scrim.classList.remove('is-open');
        try { if (pal.lastFocus && pal.lastFocus.focus) pal.lastFocus.focus(); } catch (e) { }
    }

    /* =============================================================================================
     * 13. Appearance panel (theme designer)
     * ============================================================================================= */
    var LCID = {
        1025: 'ar', 1026: 'bg', 1027: 'ca', 1028: 'zh-TW', 1029: 'cs', 1030: 'da', 1031: 'de', 1032: 'el', 1033: 'en', 1035: 'fi', 1036: 'fr', 1037: 'he', 1038: 'hu',
        1040: 'it', 1041: 'ja', 1042: 'ko', 1043: 'nl', 1044: 'nb', 1045: 'pl', 1046: 'pt-BR', 1048: 'ro', 1049: 'ru', 1050: 'hr', 1051: 'sk', 1053: 'sv', 1054: 'th',
        1055: 'tr', 1057: 'id', 1058: 'uk', 1060: 'sl', 1061: 'et', 1062: 'lv', 1063: 'lt', 1065: 'fa', 1066: 'vi', 1069: 'eu', 1081: 'hi', 1086: 'ms', 1087: 'kk',
        1110: 'gl', 2052: 'zh-CN', 2070: 'pt-PT', 2074: 'sr-Latn', 3076: 'zh-HK', 3082: 'es', 3098: 'sr-Cyrl'
    };
    function langName(lcid) {
        var code = LCID[lcid];
        if (!code) return String(lcid);
        try { var own = new Intl.DisplayNames([code], { type: 'language' }).of(code); return own.charAt(0).toUpperCase() + own.slice(1); } catch (e) { return code; }
    }
    var provisioned = null;
    function loadLanguages() {
        if (provisioned) return Promise.resolve(provisioned);
        return fetch('/' + P.org + '/api/data/v9.0/RetrieveProvisionedLanguages()', { credentials: 'include', headers: { Accept: 'application/json', 'OData-Version': '4.0' } })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { provisioned = (j && (j.RetrieveProvisionedLanguages || j.value)) || []; return provisioned; }, function () { provisioned = []; return provisioned; });
    }
    function setCrmLanguage(lcid, statusEl) {
        var x = xrm(), uid = '';
        try { uid = String(x.Utility.getGlobalContext().userSettings.userId || '').replace(/[{}]/g, ''); } catch (e) { }
        if (!uid) return;
        statusEl.textContent = t('reloading');
        fetch('/' + P.org + '/api/data/v9.0/usersettingscollection(' + uid + ')', {
            method: 'PATCH', credentials: 'include',
            headers: { 'Content-Type': 'application/json; charset=utf-8', Accept: 'application/json', 'OData-Version': '4.0', 'OData-MaxVersion': '4.0' },
            body: JSON.stringify({ uilanguageid: lcid, helplanguageid: lcid })
        }).then(function (r) {
            if (!r.ok) throw new Error(r.status);
            store.set('lcid', String(lcid));
            location.reload();
        }).catch(function () { statusEl.textContent = t('langFailed'); });
    }
    var app = null;
    function buildAppearance() {
        var can = CONFIG.userCanChange || {};
        function seg(name, options, current, onPick) {
            var wrap = el('div', { class: 'm-seg', role: 'radiogroup', 'aria-label': t(name) });
            options.forEach(function (o) {
                var b = el('button', { type: 'button', role: 'radio', class: 'm-seg-btn', 'aria-checked': String(o.v === current()), html: (o.icon ? icon(o.icon) : '') + '<span></span>' });
                b.querySelector('span').textContent = o.label;
                b.addEventListener('click', function (e) { onPick(o.v, e); refresh(); });
                b._v = o.v; wrap.appendChild(b);
            });
            wrap._refresh = function () { Array.prototype.forEach.call(wrap.children, function (b) { b.setAttribute('aria-checked', String(b._v === current())); }); };
            return wrap;
        }
        var parts = [el('div', { class: 'm-pop-title', html: icon('sliders') + '<span></span>' })];
        parts[0].querySelector('span').textContent = t('appearance');
        var popClose = el('button', { type: 'button', class: 'm-icon-btn m-pop-close', title: t('close'), 'aria-label': t('close'), html: icon('x') });
        popClose.addEventListener('click', function () { closeAppearance(); });
        parts[0].appendChild(popClose);
        var segs = [];
        function section(label, node, hint) {
            parts.push(el('div', { class: 'm-field-label', text: label }));
            parts.push(node);
            if (hint) parts.push(el('div', { class: 'm-field-hint', text: hint }));
            if (node._refresh) segs.push(node);
        }
        if (can.theme !== false) section(t('theme'), seg('theme', [{ v: 'light', label: t('light'), icon: 'sun' }, { v: 'dark', label: t('dark'), icon: 'moon' }, { v: 'system', label: t('system'), icon: 'monitor' }], function () { return pref('theme'); }, function (v, e) { setTheme(v, e); }));
        var sw = null;
        if (can.accent !== false) {
            sw = el('div', { class: 'm-swatches', role: 'radiogroup', 'aria-label': t('accent') });
            var auto = el('button', { type: 'button', class: 'm-swatch m-swatch-auto', title: t('appDefault'), 'aria-label': t('appDefault'), html: icon('sparkle') });
            auto.addEventListener('click', function (e) { setAccent(null, e); });
            sw.appendChild(auto);
            Object.keys(ACCENTS).forEach(function (k) {
                var a = ACCENTS[k];
                var b = el('button', { type: 'button', class: 'm-swatch', title: accentName(k), 'aria-label': accentName(k), style: '--sw-h:' + a.h + ';--sw-c:' + a.c });
                b._k = k; b.addEventListener('click', function (e) { setAccent(k, e); });
                sw.appendChild(b);
            });
            // any colour: the browser's colour picker; the theme follows live while it is open, the pick is kept when it closes
            var pick = el('input', { type: 'color', 'aria-label': t('customAccent'), title: t('customAccent') });
            var custom = el('label', { class: 'm-swatch m-swatch-custom', title: t('customAccent'), html: icon('drop') }, [pick]);
            custom._custom = true;
            var live = 0;
            pick.addEventListener('input', function () {
                var v = pick.value;
                if (live) cancelAnimationFrame(live);
                live = requestAnimationFrame(function () { live = 0; store.set('accent', v.toLowerCase()); applyTheme(); refresh(); });
            });
            pick.addEventListener('change', function () { store.set('accent', pick.value.toLowerCase()); applyTheme(); refresh(); });
            sw.appendChild(custom);
            section(t('accent'), sw);
        }
        if (can.density !== false) section(t('density'), seg('density', [{ v: 'comfortable', label: t('comfortable'), icon: 'rows' }, { v: 'compact', label: t('compact'), icon: 'list' }], function () { return pref('density'); }, function (v) { setPref('density', v); }));
        var fontSel = null, fontSample = null;
        if (can.font !== false) {
            fontSel = el('select', { class: 'm-select m-font-select', 'aria-label': t('font') });
            fontSample = el('div', { class: 'm-font-sample', text: t('fontSample') });
            fontSel.addEventListener('change', function () {
                var v = fontSel.value;
                if (v === '__more') { moreFonts(); return; }
                setPref('font', v);
            });
            section(t('font'), fontSel);
            parts.push(fontSample);
        }
        // every installed family (asks the browser once; Chrome / Edge show a permission prompt)
        function moreFonts() {
            W.queryLocalFonts().then(function (list) {
                var fams = {}; list.forEach(function (f) { if (f && f.family) fams[f.family] = 1; });
                localFamilies = Object.keys(fams);
                fillFonts();
            }, function () { fillFonts(); });
        }
        function fillFonts() {
            if (!fontSel) return;
            var cur = pref('font') || 'vazirmatn', html = [];
            function opt(v, label, fam) { return '<option value="' + v.replace(/"/g, '&quot;') + '" style="font-family:&quot;' + cleanFamily(fam) + '&quot;, sans-serif">' + label.replace(/</g, '&lt;') + '</option>'; }
            html.push('<optgroup label="' + t('fontsBuiltIn') + '">' + opt('vazirmatn', 'Vazirmatn', 'Vazirmatn') + opt('inter', 'Inter', 'Inter') + '</optgroup>');
            var mine = computerFonts();
            if (!BUILTIN_FONTS.hasOwnProperty(cur) && mine.indexOf(cur) < 0) mine.unshift(cur);   // a font chosen earlier stays listed
            html.push('<optgroup label="' + t('fontsComputer') + '">' + opt('system', 'Segoe UI', 'Segoe UI') + mine.map(function (f) { return opt(f, f, f); }).join('') + '</optgroup>');
            if (W.queryLocalFonts && !localFamilies) html.push('<option value="__more">' + t('moreFonts') + '</option>');
            fontSel.innerHTML = html.join('');
            fontSel.value = cur;
        }
        if (can.motion !== false) {
            var mseg = seg('motion', [{ v: 'full', label: t('full'), icon: 'motion' }, { v: 'reduced', label: t('reduced'), icon: 'power' }, { v: 'system', label: t('system'), icon: 'monitor' }], motionChoice,
                function (v) { if (v === 'system') { store.del('motion'); applyTheme(); if (app) app.refresh(); } else setPref('motion', v); });
            section(t('motion'), mseg, t('motionHint'));
            var mhint = parts[parts.length - 1], mref = mseg._refresh;   // the hint shows only while the computer is what turns animations off
            mseg._refresh = function () { mref(); mhint.hidden = !(mqMotion && mqMotion.matches) || motionChoice() !== 'system'; };
        }
        if (can.forceDark !== false) section(t('embedded'), seg('forceDark', [{ v: 'off', label: t('off'), icon: 'sun' }, { v: 'on', label: t('on'), icon: 'contrast' }], function () { return pref('forceDark') === 'on' ? 'on' : 'off'; }, function (v) { setPref('forceDark', v); }), t('embeddedHint'));
        var langSel = null, langStatus = null;
        if (can.language !== false) {
            langSel = el('select', { class: 'm-select', 'aria-label': t('language') });
            langStatus = el('div', { class: 'm-field-hint', text: t('languageHint') });
            parts.push(el('div', { class: 'm-field-label', html: icon('globe') + '<span></span>' }));
            parts[parts.length - 1].querySelector('span').textContent = t('language');
            parts.push(langSel); parts.push(langStatus);
            langSel.addEventListener('change', function () { var v = +langSel.value; if (v && v !== uiLangId()) setCrmLanguage(v, langStatus); });
        }
        var foot = el('div', { class: 'm-pop-foot' });
        if (can.classic !== false) {
            var classic = el('button', { type: 'button', class: 'm-link-btn', html: icon('power') + '<span></span>' });
            classic.querySelector('span').textContent = t('classic');
            classic.addEventListener('click', setClassic);
            foot.appendChild(classic);
        }
        foot.appendChild(el('span', { class: 'm-ver', text: 'v' + VERSION }));
        parts.push(foot);
        var panel = el('div', { class: 'm-pop m-appearance', role: 'dialog', 'aria-label': t('appearance') }, parts);
        panel.setAttribute('dir', uiDir());
        D.body.appendChild(panel);
        function refresh() {
            segs.forEach(function (s) { s._refresh(); });
            if (fontSel) {
                if (!fontSel.options.length) fillFonts();
                else if (D.activeElement !== fontSel) fontSel.value = pref('font') || 'vazirmatn';
                fontSample.style.fontFamily = getComputedStyle(HTML).getPropertyValue('--m-font');
            }
            if (sw) {
                var cur = store.get('accent'), hex = isHex(cur);
                Array.prototype.forEach.call(sw.children, function (b) { b.setAttribute('aria-pressed', String(b._custom ? hex : b._k ? b._k === cur : !cur)); });
                var cs = sw.querySelector('.m-swatch-custom'), ci = cs && cs.querySelector('input');
                if (cs) { if (hex) cs.style.setProperty('--sw', cur); else cs.style.removeProperty('--sw'); cs.classList.toggle('is-set', hex); }
                if (ci && D.activeElement !== ci) ci.value = hex ? cur : cssHex(getComputedStyle(HTML).getPropertyValue('--m-accent')) || '#5b57c2';
            }
            if (langSel && !langSel.options.length) loadLanguages().then(function (ls) {
                langSel.innerHTML = '';
                var cur = uiLangId();
                (ls.length ? ls : [cur]).forEach(function (l) { var o = el('option', { value: String(l), text: langName(l) }); if (l === cur) o.selected = true; langSel.appendChild(o); });
                langSel.disabled = ls.length < 2;
            });
        }
        refresh();
        // phones: the panel is a bottom sheet over a scrim; tapping the scrim closes it (the tap stays on the scrim)
        var sheetScrim = el('div', { class: 'm-sheet-scrim' });
        sheetScrim.addEventListener('click', function () { closeAppearance(); });
        D.body.insertBefore(sheetScrim, panel);
        return { panel: panel, refresh: refresh, scrim: sheetScrim };
    }
    function appOpen() { return !!(app && app.panel.classList.contains('is-open')); }
    function openAppearance(anchor) {
        if (!CONFIG.features.appearancePanel || !D.body) return;
        closePalette();
        if (!app) app = buildAppearance();
        app.refresh();
        var sheet = phone();
        app.panel.classList.toggle('is-sheet', sheet);
        app.scrim.classList.toggle('is-open', sheet);
        if (sheet) { app.panel.style.top = ''; app.panel.style.left = ''; }
        app.panel.classList.add('is-open');
        if (!sheet) {   // under its button, kept inside the window (measured: the panel is open now)
            var a = anchor || D.getElementById('m-appearance-btn');
            var r = a && a.getBoundingClientRect && a.offsetWidth ? a.getBoundingClientRect() : { left: innerWidth - 368, width: 0, bottom: 48 };
            var w = app.panel.offsetWidth || 360;
            app.panel.style.top = Math.round(r.bottom + 8) + 'px';
            app.panel.style.left = Math.round(Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8)) + 'px';
        }
    }
    function closeAppearance() { if (app) { app.panel.classList.remove('is-open'); app.scrim.classList.remove('is-open'); } }
    D.addEventListener('mousedown', function (e) {
        if (appOpen() && !app.panel.classList.contains('is-sheet') && !app.panel.contains(e.target) && !(e.target.closest && e.target.closest('#m-appearance-btn'))) closeAppearance();
    }, true);

    /* =============================================================================================
     * 14. Public setters
     * ============================================================================================= */
    function setTheme(m, evt) {
        store.set('theme', m);
        themed(function () { applyTheme(); if (app) app.refresh(); }, originOf(evt));
    }
    function setPref(k, v) { store.set(k, v); applyTheme(); if (k === 'layout' || k === 'density' || k === 'font') { nudgeLayout(); setTimeout(layoutTools, 80); } if (app) app.refresh(); }
    // k: a name from the accent list, a #rrggbb colour, or nothing (the app's default)
    function setAccent(k, evt) {
        if (ACCENTS[k] || isHex(k)) store.set('accent', isHex(k) ? k.toLowerCase() : k); else store.del('accent');
        themed(function () { applyTheme(); if (app) app.refresh(); }, originOf(evt));
    }
    function setClassic() { if (!PREVIEW) store.set('off', '1'); location.reload(); }
    // This page's address with some parameters dropped and others added (a record, list, dashboard… keeps its own parameters)
    function pageUrl(drop, add) {
        var kept = (location.search || '').slice(1).split('&').filter(function (kv) {
            if (!kv) return false;
            var k = ''; try { k = decodeURIComponent(kv.split('=')[0]).toLowerCase(); } catch (e) { }
            return drop.indexOf(k) < 0;
        });
        return location.pathname + '?' + kept.concat(add).join('&');
    }
    // the classic web client takes the same deep-link parameters (etn, pagetype, id, viewid…) without the app
    function openInClassic() { W.open(pageUrl(['appid', 'forceuci', 'forceclassic', 'modernui'], ['forceClassic=1']), '_blank'); }
    // The new tab gets Modern UI's "off for this tab" mark in its own session storage before the page loads (a blank
    // same-origin tab first, then the page): CRM rejects unknown address parameters, so the address stays as it is.
    function openInStandard() {
        var url = pageUrl(['modernui'], []), w = null;
        try { w = W.open('about:blank', '_blank'); } catch (e) { }
        if (!w) { W.open(url + '#modernui=off', '_blank'); return; }
        try { w.sessionStorage.setItem('modernui.off', '1'); w.location.replace(url); }
        catch (e) { w.location.replace(url + '#modernui=off'); }
    }
    function tokens() {
        var cs = getComputedStyle(HTML), out = {};
        ['chrome', 'panel', 'canvas', 'surface', 'surface-2', 'surface-3', 'divider', 'border', 'text', 'text-2', 'text-3', 'accent', 'accent-soft', 'accent-strong', 'link', 'danger', 'success', 'warning', 'radius', 'radius-lg', 'shadow-sm', 'shadow-md', 'font'].forEach(function (k) { out[k] = cs.getPropertyValue('--m-' + k).trim(); });
        out.theme = ctx.theme;
        return out;
    }
    // One line makes a same-origin HTML web resource match the app:
    //   if (parent.ModernUI && parent.ModernUI.adoptInto) parent.ModernUI.adoptInto(document);
    function adoptInto(doc) {
        try {
            var tk = tokens(), css = ':root{color-scheme:' + (ctx.theme === 'dark' ? 'dark' : 'light') + ';';
            for (var k in tk) if (k !== 'theme') css += '--m-' + k + ':' + tk[k] + ';';
            css += '}html,body{background:var(--m-canvas);color:var(--m-text);font-family:var(--m-font)}a{color:var(--m-link)}';
            var s = doc.getElementById('m-adopted') || doc.createElement('style');
            s.id = 'm-adopted'; s.textContent = css; (doc.head || doc.documentElement).appendChild(s);
            doc.documentElement.setAttribute('data-m-theme', ctx.theme);
            doc.documentElement.setAttribute('data-m-adopted', '');
            if (!doc.__mAdopted) { doc.__mAdopted = true; on('theme', function () { adoptInto(doc); }); }
        } catch (e) { warn(e); }
    }

    /* =============================================================================================
     * 15. Frames: Microsoft pages get the full theme; other embedded pages get "force dark" if asked
     * ============================================================================================= */
    var FORCE_DARK_CSS = 'html{filter:invert(.92) hue-rotate(180deg)!important;background:#fff!important}' +
        'img,video,picture,canvas,iframe,object,embed,[style*="background-image"],svg image{filter:invert(1) hue-rotate(180deg)!important}';
    function themeFrame(f) {
        var d; try { d = f.contentDocument; } catch (e) { return; }
        if (!d || !d.documentElement || !d.head || !d.body) return;
        var h = d.documentElement;
        ['data-m-theme', 'data-m-density', 'data-m-font', 'data-m-motion', 'data-m-lang', 'data-m-chrome'].forEach(function (a) { h.setAttribute(a, HTML.getAttribute(a) || ''); });
        h.classList.add('m-on', 'm-ready', 'm-frame');
        ['--m-h', '--m-c', '--m-rs', '--m-font'].concat(EXACT_VARS).forEach(function (v) { var x = HTML.style.getPropertyValue(v); if (x) h.style.setProperty(v, x); else h.style.removeProperty(v); });
        h.toggleAttribute('data-m-exact', HTML.hasAttribute('data-m-exact'));
        if (!d.getElementById('m-frame-css')) {
            var s;
            if (PREVIEW && PREVIEW.css) { s = d.createElement('style'); s.textContent = PREVIEW.css; }
            else { s = d.createElement('link'); s.rel = 'stylesheet'; s.href = HOST.cssUrl || (BASE + 'modern.css?v=' + encodeURIComponent(VERSION)); }
            s.id = 'm-frame-css'; s.setAttribute('data-m-skip', ''); d.head.appendChild(s);
        }
        Array.prototype.forEach.call(d.styleSheets, processSheet);
        if (f.contentWindow && !f.contentWindow.CSSStyleSheet.prototype.__mPatched) { patchInsertRule(f.contentWindow); watchStyles(d); }
    }
    function forceDarkFrame(f, onOff) {
        var d = null; try { d = f.contentDocument; } catch (e) { d = null; }
        if (d && d.documentElement) {
            if (d.documentElement.hasAttribute('data-m-adopted') || d.getElementById('m-frame-css')) return;   // already themed
            var s = d.getElementById('m-forcedark');
            if (onOff) { if (!s && d.head) { s = d.createElement('style'); s.id = 'm-forcedark'; s.textContent = FORCE_DARK_CSS; d.head.appendChild(s); } }
            else if (s) s.parentNode.removeChild(s);
            f.removeAttribute('data-m-fd');
        } else {
            if (onOff) f.setAttribute('data-m-fd', ''); else f.removeAttribute('data-m-fd');   // cross-origin: filter the frame itself
        }
    }
    var themedSel = null;
    function syncFrames(force) {
        if (!ready) return;
        var sels = (CONFIG.themeFrames || []).join(',');
        if (sels) D.querySelectorAll(sels).forEach(function (f) {
            if (f.tagName !== 'IFRAME') return;
            watchThemedFrame(f);
            themeFrame(f);
            if (force) try { Array.prototype.forEach.call(f.contentDocument.styleSheets, processSheet); } catch (e) { }
        });
        var fd = ctx.theme === 'dark' && pref('forceDark') === 'on';
        D.querySelectorAll('#mainContent iframe, [role="dialog"] iframe, [data-id*="__flyoutRootNode"] iframe').forEach(function (f) {
            if (sels && f.matches(sels)) return;
            if (!f.__mFdHooked) { f.__mFdHooked = true; f.addEventListener('load', function () { forceDarkFrame(f, ctx.theme === 'dark' && pref('forceDark') === 'on'); }); }
            forceDarkFrame(f, fd);
        });
        if (CONFIG.features.fontEverywhere !== false) D.querySelectorAll('iframe').forEach(function (f) {
            if (!f.__mFontHooked) { f.__mFontHooked = true; f.addEventListener('load', function () { f.__mFontSheets = -1; fontFrame(f); }); }
            fontFrame(f);
        });
    }
    // Themed frames (the apps page) get the theme as soon as their document exists, not after they finish loading.
    // The frame stays hidden until its theme stylesheet has loaded (at most 1.5 s), so the stock look never flashes.
    function watchThemedFrame(f) {
        if (f.__mWatch) return;
        f.__mWatch = true;
        var shown = false, t0 = Date.now();
        function reveal() { if (shown) return; shown = true; f.style.removeProperty('visibility'); }
        f.addEventListener('load', function () { themeFrame(f); reveal(); });
        var d0 = null; try { d0 = f.contentDocument; } catch (e) { return; }
        if (!(d0 && d0.documentElement && d0.documentElement.classList.contains('m-on'))) f.style.setProperty('visibility', 'hidden');
        (function tick() {
            var d = null; try { d = f.contentDocument; } catch (e) { reveal(); return; }
            if (d && d.body && !/^about:/i.test(d.URL)) {
                themeFrame(f);
                var css = d.getElementById('m-frame-css');
                if (css && (css.tagName === 'STYLE' || css.sheet)) reveal();
                else if (css && !css.__mWait) { css.__mWait = true; css.addEventListener('load', reveal); css.addEventListener('error', reveal); }
            }
            if (Date.now() - t0 > 1500) reveal();
            if (!shown || (Date.now() - t0 < 15000 && !(d && d.readyState === 'complete' && !/^about:/i.test(d.URL)))) requestAnimationFrame(tick);
        })();
    }
    if ((CONFIG.themeFrames || []).length && W.MutationObserver) (function () {
        var sel = CONFIG.themeFrames.join(','), queued = false;
        new MutationObserver(function () {
            if (queued) return;
            queued = true;
            requestAnimationFrame(function () { queued = false; D.querySelectorAll(sel).forEach(function (f) { if (f.tagName === 'IFRAME') watchThemedFrame(f); }); });
        }).observe(HTML, { childList: true, subtree: true });
    })();
    // The chosen font in same-origin embedded pages that are not themed (HTML web resources, classic pages, dialogs):
    // their font declarations follow it, nothing else of theirs changes. Icon and code fonts are kept.
    var INLINE_FONT_RULE = '[style*="font-family" i]:not([style*="mdl2" i]):not([style*="symbol" i]):not([style*="icon" i]):not([style*="awesome" i]):not([style*="glyph" i]):not([style*="mono" i]):not([style*="consolas" i]):not([style*="courier" i]):not([style*="wingdings" i]){font-family:var(--m-font)!important}';
    function fontFaces() {   // our @font-face rules with absolute font URLs (the frame's own address is elsewhere)
        if (fontFaces.css) return fontFaces.css;
        var link = D.getElementById('m-css'), sh = link && link.sheet, out = '';
        if (!sh) return '';
        try {
            Array.prototype.forEach.call(sh.cssRules, function (r) {
                if (r.type !== 5) return;
                out += r.cssText.replace(/url\("?([^")]+)"?\)/g, function (m, u) { try { return 'url("' + (/^data:/.test(u) ? u : new URL(u, sh.href || location.href).href) + '")'; } catch (e) { return m; } }) + '\n';
            });
        } catch (e) { return ''; }
        return (fontFaces.css = out);
    }
    function fontFrame(f) {
        var d; try { d = f.contentDocument; } catch (e) { return; }
        if (!d || !d.head || !d.documentElement || d.getElementById('m-frame-css') || d.documentElement.hasAttribute('data-m-adopted')) return;   // themed pages have it already
        var stack = getComputedStyle(HTML).getPropertyValue('--m-font').trim();
        var css = fontFaces() + ':root{--m-font:' + stack + '}body,input,textarea,select{font-family:var(--m-font)}' + INLINE_FONT_RULE;
        var s = d.getElementById('m-font-frame');
        if (!s) { s = d.createElement('style'); s.id = 'm-font-frame'; s.setAttribute('data-m-skip', ''); d.head.insertBefore(s, d.head.firstChild); }
        if (s.textContent !== css) s.textContent = css;
        if (d.styleSheets.length !== f.__mFontSheets) { f.__mFontSheets = d.styleSheets.length; Array.prototype.forEach.call(d.styleSheets, fontOnlySheet); }
    }

    /* =============================================================================================
     * 15b. Lookups: "Look up more records" - the classic lookup dialog (/_controls/lookup/lookupinfo.aspx:
     *      Look for, Look in, Search, the view's columns, paging, New, Add, Cancel, Remove Value) in a themed
     *      modal. It gets the field's tables, default view, typed text and the form's custom filters, and
     *      what the user picks is written to the field like a pick from the dropdown.
     * ============================================================================================= */
    var LK = { filters: {}, patched: false, modal: null };
    // Form scripts add custom filters from the lookup's PreSearch event; remember the latest burst per control.
    function patchLookupProto(name) {
        if (LK.patched || !CONFIG.features.lookupMore) return;
        var x = xrm(), c = null;
        try { c = x && x.Page && x.Page.getControl ? x.Page.getControl(name) : null; } catch (e) { return; }
        if (!c) return;
        var proto = Object.getPrototypeOf(c);
        LK.patched = true;
        if (!proto || proto.__mPatched || typeof proto.addCustomFilter !== 'function') return;
        var orig = proto.addCustomFilter;
        proto.addCustomFilter = function (filter, etn) {
            try {
                var n = this.getName(), now = Date.now(), r = LK.filters[n];
                if (!r || now - r.t > 1500) r = LK.filters[n] = { t: now, list: [] };
                r.t = now;
                if (!r.list.some(function (f) { return f.filter === filter && f.etn === (etn || ''); })) r.list.push({ filter: String(filter || ''), etn: etn || '' });
            } catch (e) { }
            return orig.apply(this, arguments);
        };
        proto.__mPatched = true;
    }
    function lookupInput(name) { return D.querySelector('input[data-id^="' + name + '.fieldControl-LookupResultsDropdown_"]'); }
    function lookupOnMainForm(name) {   // never the quick create panel or a dialog: Xrm.Page is the main form
        var i = lookupInput(name);
        return !!(i && i.closest('#mainContent') && !i.closest('[id^="quickCreate"], [role="dialog"]'));
    }
    // the dropdown is drawn in a flyout outside the field; its button row ends with ours
    function decorateLookupFlyouts() {
        if (!CONFIG.features.lookupMore) return;
        D.querySelectorAll('ul[data-id*=".fieldControl-LookupResultsDropdown_"][data-id$="_buttonPanelList"]').forEach(function (ul) {
            var host = ul.parentNode;
            if (!host || host.querySelector('.m-lk-more')) return;
            var name = ul.getAttribute('data-id').split('.fieldControl-')[0];
            if (!lookupOnMainForm(name)) return;
            patchLookupProto(name);   // only now: the form is loaded and the user is in a lookup (never touch Xrm.Page while a form starts)
            var b = el('button', { type: 'button', class: 'm-lk-more', html: icon('search') + '<span></span>' });
            b.querySelector('span').textContent = t('lookupMore');
            var stop = function (e) { e.preventDefault(); e.stopPropagation(); };   // keep the field focused (the flyout stays)
            b.addEventListener('pointerdown', stop); b.addEventListener('mousedown', stop);
            b.addEventListener('click', function (e) { stop(e); openLookupMore(name); });
            host.appendChild(b);
        });
    }
    function openLookupMore(name) {
        var x = xrm(), c = null;
        try { c = x.Page.getControl(name); } catch (e) { }
        if (!c || !c.getAttribute || !c.getEntityTypes) return;
        var attr = c.getAttribute(), types = c.getEntityTypes() || [];
        if (!attr || !types.length) return;
        var inp = lookupInput(name), search = inp ? inp.value.trim() : '';
        if (/^[\s\-–—]*$/.test(search)) search = '';   // an empty field shows '---' as its value
        var multi = false; try { multi = !!(attr.getIsPartyList && attr.getIsPartyList()); } catch (e) { }
        var view = ''; try { view = c.getDefaultView() || ''; } catch (e) { }
        // The form's PreSearch handlers only run when the field searches (not when it just lists recent records):
        // press the field's own search button once, so they add their filters now, then open the dialog.
        var rec = LK.filters[name], sb = D.querySelector('button[data-id^="' + name + '.fieldControl-LookupResultsDropdown_"][data-id$="_search"]');
        if (sb && !(rec && Date.now() - rec.t < 2500) && !openLookupMore.searching) {
            openLookupMore.searching = true;
            try { sb.click(); } catch (e) { }
            setTimeout(function () { openLookupMore.searching = false; openLookupMore2(); }, 400);
        } else openLookupMore2();
        function openLookupMore2() {
        rec = LK.filters[name];
        var filters = rec ? rec.list.slice() : [];
        if (inp) { try { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true })); } catch (e) { } }
        Promise.all(types.map(function (etn) { return x.Utility.getEntityMetadata(etn, []).then(function (m) { return m; }, function () { return null; }); })).then(function (mds) {
            var otcs = mds.map(function (m) { return m && m.ObjectTypeCode; }).filter(Boolean);
            if (!otcs.length) return;
            var q = 'LookupStyle=' + (multi ? 'multi' : 'single') + '&objecttypes=' + otcs.join(',') + '&DefaultType=' + otcs[0] +
                '&browse=false&ShowNewButton=1&ShowPropButton=0&AllowFilterOff=1&DisableQuickFind=0&DisableViewPicker=0';
            if (view) q += '&DefaultViewId=' + encodeURIComponent(view);
            if (search) q += '&search=' + encodeURIComponent(search);
            var cf = classicFilter({ filters: filters });
            if (cf) q += '&customFilter=' + encodeURIComponent(cf.filters) + '&customFilterTypes=' + encodeURIComponent(cf.types);
            showLookupModal({ name: name, url: '/' + P.org + '/_controls/lookup/lookupinfo.aspx?' + q, attr: attr, multi: multi, filters: filters, types: types, md: mds });
        });
        }
    }
    function showLookupModal(o) {
        closeLookupModal();
        var frame = el('iframe', { class: 'm-lk-frame', title: t('lookupMore'), src: o.url });
        var close = el('button', { type: 'button', class: 'm-icon-btn m-lk-close', title: t('close'), 'aria-label': t('close'), html: icon('x') });
        var panel = el('div', { class: 'm-lk', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('lookupMore') }, [frame, close]);
        var scrim = el('div', { class: 'm-scrim m-lk-scrim is-open' }, [panel]);
        var downOutside = false;
        scrim.addEventListener('pointerdown', function (e) { downOutside = e.target === scrim; });
        scrim.addEventListener('click', function (e) { if (e.target === scrim && downOutside) closeLookupModal(); });
        close.addEventListener('click', function () { closeLookupModal(); });
        scrim.setAttribute('dir', uiDir());
        D.body.appendChild(scrim);
        LK.modal = { scrim: scrim, frame: frame, o: o };
        frame.addEventListener('load', function () { wireClassicLookup(frame, o); });
    }
    function closeLookupModal() {
        if (!LK.modal) return;
        var m = LK.modal; LK.modal = null;
        try { m.scrim.parentNode.removeChild(m.scrim); } catch (e) { }
        var i = lookupInput(m.o.name); if (i) try { i.focus(); } catch (e) { }
    }
    function wireClassicLookup(f, o) {
        var w, d;
        try { w = f.contentWindow; d = f.contentDocument; } catch (e) { return; }
        if (!w || !d || !/lookupinfo\.aspx/i.test(w.location.pathname)) return;
        d.documentElement.classList.add('m-classic-lookup');
        themeFrame(f);
        // the page reports through closeWindow(); take the result here instead of letting it close a window
        w.executeDialogCloseCallback = function () { };
        w.executeDialogCancelCallback = function () { };
        w.closeWindow = function () { var v = w.returnValue; finishLookup(o, v); };
        w.createNew = function () { lookupCreateNew(w, o); };
        d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLookupModal(); } }, true);
        // Remove Value: available whenever the field has a value (the page cannot know it here)
        try { var rv = d.getElementById('btnRemoveValue'), cur = o.attr.getValue(); if (rv) rv.disabled = !(cur && cur.length); } catch (e) { }
        setTimeout(function () { try { var s = d.getElementById('crmGrid_findCriteria'); if (s) { s.focus(); s.select(); } } catch (e) { } }, 60);
    }
    // the classic grid takes one fetch <filter>: several filters for the same table are and-ed (as PreSearch adds them)
    // The classic lookup takes PreSearch filters as URL parameters: each <filter> URL-encoded and joined with '=',
    // and one table name per filter joined with ',' (what its own inline lookup sends).
    function classicFilter(o) {
        var list = o.filters.filter(function (f) { return f.filter; });
        if (!list.length) return null;
        return { filters: list.map(function (f) { return encodeURIComponent(f.filter); }).join('='), types: list.map(function (f) { return f.etn || ''; }).join(',') };
    }
    function lookupItemsOf(v) {
        var items = v && (v.items || (Array.isArray(v) ? v : null));
        return (items || []).map(function (i) {
            var id = String(i.id || '').replace(/[{}]/g, '').toLowerCase();
            return id ? { id: '{' + id.toUpperCase() + '}', name: String(i.name || i.displayName || '').trim(), entityType: i.typename || i.entityType || '' } : null;
        }).filter(Boolean);
    }
    function finishLookup(o, v) {
        LK.last = v;
        closeLookupModal();
        if (v == null) return;                                   // Cancel
        var picked = lookupItemsOf(v);
        try {
            if (!picked.length) o.attr.setValue(null);               // Remove Value
            else if (o.multi) {
                var cur = o.attr.getValue() || [];
                picked.forEach(function (p) { if (!cur.some(function (c) { return String(c.id).replace(/[{}]/g, '').toLowerCase() === p.id.replace(/[{}]/g, '').toLowerCase(); })) cur.push(p); });
                o.attr.setValue(cur);
            } else o.attr.setValue([picked[0]]);
            o.attr.fireOnChange();
        } catch (e) { warn(e); }
    }
    // "New": the Unified Interface quick create when the table has one (the new record fills the field), else a new window
    function lookupCreateNew(w, o) {
        var x = xrm(), etn = '';
        try { etn = w.$find('crmGrid').get_entityTypeName(); } catch (e) { }
        if (!etn) etn = o.types[0];
        var md = o.md.filter(function (m) { return m && m.LogicalName === etn; })[0];
        if (md && md.IsQuickCreateEnabled) {
            LK.modal.scrim.classList.add('is-away');
            x.Navigation.openForm({ entityName: etn, useQuickCreateForm: true }).then(function (r) {
                var refs = (r && r.savedEntityReference) || [];
                if (refs.length) finishLookup(o, { items: refs.map(function (s) { return { id: s.id, name: s.name, typename: s.entityType || etn }; }) });
                else if (LK.modal) LK.modal.scrim.classList.remove('is-away');
            }, function () { if (LK.modal) LK.modal.scrim.classList.remove('is-away'); });
        } else x.Navigation.openForm({ entityName: etn, openInNewWindow: true });
    }

    /* =============================================================================================
     * 15c. Grids: a Wijmo grid (lists, subgrids) draws only the rows that fit the height it measured when it last
     *      rendered. If its box grows afterwards without the grid noticing, the rows below stay undrawn until the
     *      grid's Refresh. Such a grid is redrawn here: the same data, nothing is fetched again.
     * ============================================================================================= */
    var gridLog = [];
    function gridState(h) {
        var wj = W.wijmo, g = null;
        try { g = wj && wj.Control && wj.Control.getControl(h); } catch (e) { }
        if (!g || !g.rows || !g.viewRange) return null;
        var root = h.querySelector('[wj-part="root"]') || h;
        var hdr = 0; try { hdr = g.columnHeaders.height || 0; } catch (e) { }
        var vr = g.viewRange, bottom = root.scrollTop + root.clientHeight - hdr, next = g.rows[vr.row2 + 1];
        return {
            g: g, rows: g.rows.length, items: g.collectionView && g.collectionView.items ? g.collectionView.items.length : null, view: [vr.row, vr.row2],
            height: root.clientHeight, header: hdr, drawn: h.querySelectorAll('[wj-part="cells"] > .wj-row').length,
            stale: g.rows.length > 0 && (vr.row < 0 || vr.row2 < 0 || !!(next && next.isVisible !== false && next.pos < bottom - 2))
        };
    }
    function checkGrids() {
        D.querySelectorAll('#mainContent .wj-flexgrid, [role="dialog"] .wj-flexgrid').forEach(function (h) {
            if (!h.offsetParent) return;                                   // on a hidden tab
            var s = gridState(h);
            if (!s || !s.stale) return;
            var now = Date.now(), tries = (h.__mHeal || []).filter(function (t) { return now - t < 10000; });
            if (tries.length >= 3) return;                                 // never loop on a grid that will not change
            h.__mHeal = tries.concat(now);
            try { s.g.refresh(true); } catch (e) { warn(e); return; }
            var id = (h.closest('[data-id^="dataSetRoot_"]') || h).getAttribute('data-id') || '';
            gridLog.push({ at: new Date().toISOString(), grid: id, drawnRows: s.view[1] + 1, rows: s.rows, height: s.height });
            if (gridLog.length > 20) gridLog.shift();
            try { console.info('[ModernUI] grid ' + id + ' redrawn: ' + (s.view[1] + 1) + ' of ' + s.rows + ' rows were drawn'); } catch (e) { }
        });
    }
    // ModernUI.diag(): what to send when something looks wrong - copy(ModernUI.diag()) in the browser console
    function diag() {
        var grids = [];
        D.querySelectorAll('.wj-flexgrid').forEach(function (h) {
            var s = gridState(h), root = h.closest('[data-id^="dataSetRoot_"]');
            var pg = root && root.querySelector('[data-id="pagingText"]');
            grids.push(s ? { grid: root ? root.getAttribute('data-id') : '', visible: !!h.offsetParent, rows: s.rows, items: s.items, view: s.view, drawn: s.drawn, height: s.height, header: s.header, stale: s.stale, paging: pg ? pg.textContent.trim() : '' } : { grid: root ? root.getAttribute('data-id') : '', control: false });
        });
        // how much of the client's CSS follows the theme: colour declarations that are tokens vs. still fixed colours
        var remap = { sheets: D.styleSheets.length, unreadable: 0, colours: 0, tokens: 0 };
        Array.prototype.forEach.call(D.styleSheets, function (ss) {
            var rs; try { rs = ss.cssRules; } catch (e) { remap.unreadable++; return; }
            if (skipSheet(ss)) return;
            (function walk(list) {
                for (var i = 0; i < list.length; i++) {
                    var r = list[i];   // style rules first: in current browsers they also have a (nesting) cssRules list
                    if (r.type === 1 && r.style) for (var p in COLOR_PROPS) { var v = r.style.getPropertyValue(p); if (!v) continue; remap.colours++; if (v.indexOf('var(') >= 0) remap.tokens++; }
                    if (r.cssRules && r.cssRules.length) walk(r.cssRules);
                }
            })(rs);
        });
        var stored = {};
        try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('modernui.') === 0 && !/^modernui\.recent\./.test(k)) stored[k.slice(9)] = String(localStorage.getItem(k)).slice(0, 160); }); } catch (e) { }
        return JSON.stringify({
            version: VERSION, host: W.ModernUI.host, browser: navigator.userAgent, url: location.pathname + location.search,
            window: [innerWidth, innerHeight, W.devicePixelRatio], stored: stored, remap: remap,
            theme: ctx.theme, motion: motionChoice(), osReducedMotion: !!(mqMotion && mqMotion.matches), animations: !reducedMotion(), viewTransitions: !!D.startViewTransition, htmlClass: HTML.className,
            accent: { h: HTML.style.getPropertyValue('--m-h'), c: HTML.style.getPropertyValue('--m-c'), exact: HTML.style.getPropertyValue('--m-ax') || null, rendered: getComputedStyle(HTML).getPropertyValue('--m-accent').trim() },
            themeSwitches: switchLog, grids: grids, redrawn: gridLog
        }, null, 1);
    }

    /* =============================================================================================
     * 16. Section focus and shell decorations
     * ============================================================================================= */
    // Section focus mode: keep the actual React/CRM section in its original DOM (no clone or portal).
    var sectionFocus = null, sectionScanQueued = false;
    var sectionSelector = '#mainContent [role="tabpanel"] section[data-id]';
    function sectionButtonLabel(section, expanded) {
        var name = section.getAttribute('aria-label') || '';
        return t(expanded ? 'restoreSection' : 'expandSection') + (name ? ': ' + name : '');
    }
    function sectionButtonState(section, button, expanded) {
        var label = sectionButtonLabel(section, expanded);
        if (button.getAttribute('aria-pressed') !== String(expanded)) {
            button.setAttribute('aria-pressed', String(expanded));
            button.innerHTML = icon(expanded ? 'minimize' : 'maximize');
        }
        if (button.title !== label) { button.title = label; button.setAttribute('aria-label', label); }
    }
    function sectionButton(section) {
        // Native UCI sections wrap their content in a div; labelled sections have a legend + h2.
        var header = Array.from(section.querySelectorAll('h2[data-id^="form-sectionHeader-"]')).find(function (h) { return h.closest('section') === section; });
        var host = header && header.parentElement;
        if (!host) {
            host = section.querySelector(':scope > .m-section-actionbar');
            if (!host) { host = el('div', { class: 'm-section-actionbar' }); section.insertBefore(host, section.firstChild); }
        } else {
            host.classList.add('m-section-heading');
            var old = section.querySelector(':scope > .m-section-actionbar');
            if (old) old.remove();
        }
        var button = host.querySelector(':scope > .m-section-toggle');
        if (!button) {
            button = el('button', { type: 'button', class: 'm-section-toggle' });
            if (section.id) button.setAttribute('aria-controls', section.id);
            button.addEventListener('click', function (e) {
                e.preventDefault(); e.stopPropagation();
                if (sectionFocus && sectionFocus.section === section) restoreSection(true);
                else expandSection(section, button);
            });
            host.appendChild(button);
        }
        sectionButtonState(section, button, !!sectionFocus && sectionFocus.section === section);
        return button;
    }
    function scanSections() {
        if (sectionFocus && (!sectionFocus.section.isConnected || !sectionFocus.main.contains(sectionFocus.section) || sectionFocus.section.parentElement !== sectionFocus.path[0] || !sectionFocus.section.getClientRects().length)) restoreSection(false);
        D.querySelectorAll(sectionSelector).forEach(function (section) {
            // Do not touch embedded/nested forms, header/footer sections, or sections not rendered yet.
            if (section.parentElement.closest('section[data-id]') || section.closest('[role="dialog"]') || !section.firstElementChild || !section.getClientRects().length) return;
            sectionButton(section);
        });
        if (sectionFocus) {
            sectionFocus.button = sectionButton(sectionFocus.section);
            obscureSectionSiblings(sectionFocus);
        }
    }
    function obscureSectionSiblings(state) {
        for (var node = state.section; node && node !== state.main; node = node.parentElement) {
            var parent = node.parentElement;
            if (!parent) break;
            Array.from(parent.children).forEach(function (sibling) {
                if (sibling === node || state.obscured.has(sibling)) return;
                state.obscured.set(sibling, sibling.inert);
                sibling.inert = true;
                sibling.classList.add('m-section-obscured');
            });
        }
    }
    function sectionGeometry(state) {
        var r = state.main.getBoundingClientRect();
        var top = Math.max(0, r.top), left = Math.max(0, r.left);
        var width = Math.min(innerWidth, r.right) - left, height = Math.min(innerHeight, r.bottom) - top;
        if (width <= 0 || height <= 0) { restoreSection(false); return; }
        var values = [top, left, width, height].map(function (v) { return Math.round(v * 100) / 100 + 'px'; });
        ['top', 'left', 'width', 'height'].forEach(function (name, i) {
            var prop = '--m-section-' + name;
            if (state.section.style.getPropertyValue(prop) !== values[i]) state.section.style.setProperty(prop, values[i]);
        });
    }
    function expandSection(section, button) {
        var main = section.closest('#mainContent');
        if (!main || !section.getClientRects().length) return;
        if (sectionFocus) restoreSection(false);
        var state = sectionFocus = { section: section, main: main, button: button, path: [], obscured: new Map(), scroll: [] };
        // Fixed positioning is relative to the viewport, not a UCI ancestor with a transform/containment.
        for (var p = section.parentElement; p && p !== D.body; p = p.parentElement) {
            state.path.push(p);
            state.scroll.push([p, p.scrollLeft, p.scrollTop]);
            p.classList.add('m-section-focus-path');
            if (p === main) break;
        }
        state.scroll.push([section, section.scrollLeft, section.scrollTop]);
        main.classList.add('m-section-focus-main');
        sectionGeometry(state);
        if (sectionFocus !== state) return;
        section.classList.add('m-section-expanded');
        obscureSectionSiblings(state);
        sectionButtonState(section, button, true);
        button.focus({ preventScroll: true });
        function resized() {
            if (sectionFocus !== state) return;
            if (!section.isConnected || !main.contains(section) || !section.getClientRects().length) { restoreSection(false); return; }
            sectionGeometry(state);
        }
        state.resize = resized;
        W.addEventListener('resize', resized);
        W.addEventListener('scroll', resized, true);
        if (W.ResizeObserver) { state.observer = new ResizeObserver(resized); state.observer.observe(main); }
        if (W.visualViewport) W.visualViewport.addEventListener('resize', resized);
        nudgeLayout();
    }
    function restoreSection(returnFocus) {
        var state = sectionFocus;
        if (!state) return;
        sectionFocus = null;
        if (state.resize) {
            W.removeEventListener('resize', state.resize);
            W.removeEventListener('scroll', state.resize, true);
            if (W.visualViewport) W.visualViewport.removeEventListener('resize', state.resize);
        }
        if (state.observer) state.observer.disconnect();
        state.section.classList.remove('m-section-expanded');
        ['top', 'left', 'width', 'height'].forEach(function (name) { state.section.style.removeProperty('--m-section-' + name); });
        state.main.classList.remove('m-section-focus-main');
        state.path.forEach(function (p) { p.classList.remove('m-section-focus-path'); });
        state.obscured.forEach(function (previous, node) { node.classList.remove('m-section-obscured'); node.inert = previous; });
        state.scroll.forEach(function (item) { item[0].scrollLeft = item[1]; item[0].scrollTop = item[2]; });
        if (state.button.isConnected) {
            sectionButtonState(state.section, state.button, false);
            if (returnFocus) state.button.focus({ preventScroll: true });
        }
        nudgeLayout();
    }
    function mountSectionFocus() {
        function queue() {
            if (sectionScanQueued) return;
            sectionScanQueued = true;
            requestAnimationFrame(function () { sectionScanQueued = false; scanSections(); });
        }
        new MutationObserver(queue).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden'] });
        // Page change and disabled/hidden sections must never leave the old main content inert.
        on('page', function () { restoreSection(false); queue(); });
        on('theme', queue);
        W.addEventListener('resize', queue);
        D.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape' || e.defaultPrevented || !sectionFocus || !sectionFocus.section.contains(e.target)) return;
            // Native lookup/combobox flyouts get first use of Escape.
            if (D.querySelector('[data-id*="__flyoutRootNode"] > div > div, [role="dialog"]')) return;
            restoreSection(true); e.preventDefault();
        });
        queue();
    }


    var ready = false;
    function mountTools() {
        if (D.getElementById('m-tools')) return;
        var tools = el('div', { id: 'm-tools', class: 'm-tools' });
        tools.setAttribute('dir', uiDir());
        if (CONFIG.features.topBarSearch && CONFIG.features.commandPalette) {
            var isMac = /Mac/i.test(navigator.platform || '');
            var pill = el('button', { type: 'button', class: 'm-search-pill', 'aria-label': t('search'), html: icon('search') + '<span class="m-sp-text"></span><kbd class="m-kbd">' + (isMac ? '⌘' : 'Ctrl') + ' K</kbd>' });
            pill.querySelector('.m-sp-text').textContent = t('search');
            pill.addEventListener('click', openPalette);
            tools.appendChild(pill);
        }
        if (CONFIG.features.themeToggle && (CONFIG.userCanChange || {}).theme !== false) {
            var tbtn = el('button', { type: 'button', class: 'm-icon-btn m-theme-btn', title: t('theme'), 'aria-label': t('theme'), html: icon('sun', 'm-when-dark') + icon('moon', 'm-when-light') });
            tbtn.addEventListener('click', function (e) { setTheme(ctx.theme === 'dark' ? 'light' : 'dark', e); });
            tools.appendChild(tbtn);
        }
        if (CONFIG.features.appearancePanel) {
            var abtn = el('button', { type: 'button', id: 'm-appearance-btn', class: 'm-icon-btn', title: t('appearance'), 'aria-label': t('appearance'), html: icon('sliders') });
            abtn.addEventListener('click', function () { if (appOpen()) closeAppearance(); else openAppearance(abtn); });
            tools.appendChild(abtn);
        }
        D.body.appendChild(tools);
    }
    // Wide top bar: the tools are centred in the gap between the brand group and the top-bar icons.
    // Narrow top bar (tablets, phones): they sit right before the client's icons, in space reserved inside the
    // top bar (--m-tools-w), so the client lays its own items out around them - every tool stays reachable.
    var toolsMode = null, toolsModeW = 0;
    function layoutTools() {
        var tools = D.getElementById('m-tools'), tb = D.querySelector('[data-id="topBar"]');
        if (!tools || !tb) return;
        HTML.toggleAttribute('data-m-phone', phone());
        HTML.toggleAttribute('data-m-palette', !!tools.querySelector('.m-search-pill'));
        var brand = tb.querySelector('[data-id="appBreadCrumb"]') || tb.querySelector('[data-id="dynamics-button"]');
        var icons = tb.querySelector('ul[data-id="CommandBar"]');
        var br = brand && brand.getBoundingClientRect(), ir = icons && icons.getBoundingClientRect();
        var rtl = getComputedStyle(tb).direction === 'rtl';
        var hasIcons = !!(ir && ir.width);
        var iconsEdge = hasIcons ? (rtl ? ir.right : ir.left) : (rtl ? 0 : innerWidth);
        var start = rtl ? iconsEdge : (br ? br.right : 0);
        var end = rtl ? (br ? br.left : innerWidth) : iconsEdge;
        var gap = end - start - 32, btns = tools.querySelectorAll('.m-icon-btn').length * 40;
        // the mode changes only when the width really changes (no flip-flop while the client re-lays out)
        var w = tb.getBoundingClientRect().width;
        if (toolsMode === null || Math.abs(w - toolsModeW) > 40 || (toolsMode === 'center' && gap < 40 + btns)) {
            toolsMode = (w < 900 || gap < 40 + btns) ? 'end' : 'center';
            toolsModeW = w;
        }
        HTML.setAttribute('data-m-tools', toolsMode);
        var themeBtn = tools.querySelector('.m-theme-btn');
        if (toolsMode === 'end') {
            tools.setAttribute('data-size', 'end');
            // very small phones: the theme switch moves into Appearance (which has it) when both exist
            if (themeBtn) themeBtn.hidden = innerWidth < 400 && !!tools.querySelector('#m-appearance-btn');
            var tw = Math.ceil(tools.getBoundingClientRect().width) + 6;
            if (HTML.style.getPropertyValue('--m-tools-w') !== tw + 'px') HTML.style.setProperty('--m-tools-w', tw + 'px');
            tools.style.removeProperty('--m-pill-w');
            tools.style.left = Math.round(rtl ? iconsEdge + tw / 2 : iconsEdge - tw / 2) + 'px';
            return;
        }
        if (themeBtn) themeBtn.hidden = false;
        HTML.style.removeProperty('--m-tools-w');
        var size = gap >= 360 + btns ? 'l' : gap >= 220 + btns ? 's' : gap >= 40 + btns ? 'xs' : 'none';
        tools.setAttribute('data-size', size);
        tools.style.setProperty('--m-pill-w', (size === 'l' ? Math.min(440, gap - btns - 40) : size === 's' ? Math.min(300, gap - btns - 16) : 34) + 'px');
        tools.style.left = Math.round((start + end) / 2) + 'px';
    }
    function onShellReady() {
        if (ready) return;
        ready = true;
        HTML.classList.add('m-ready');
        HTML.setAttribute('data-m-lang', lang());
        readAppProps();
        mountTools();
        layoutTools();
        W.addEventListener('resize', function () {
            layoutTools();
            if (appOpen() && app.panel.classList.contains('is-sheet') !== phone()) openAppearance();   // rotated / resized: sheet <-> popover
        });
        if (W.ResizeObserver) { var tbEl = D.querySelector('[data-id="topBar"]'); if (tbEl) new ResizeObserver(function () { layoutTools(); }).observe(tbEl); }
        setInterval(function () { layoutTools(); syncFrames(); }, 1200);
        setInterval(checkGrids, 700);
        if (CONFIG.features.sectionFocus) mountSectionFocus();
        if (CONFIG.features.lookupMore && W.MutationObserver) {   // lookup dropdowns open in flyouts added to <body>
            var lkQueued = false;
            new MutationObserver(function () { if (lkQueued) return; lkQueued = true; requestAnimationFrame(function () { lkQueued = false; decorateLookupFlyouts(); }); }).observe(D.body, { childList: true, subtree: true });
        }
        checkLocation();
        runExtensions();
        loadOrgTheme();
        nudgeLayout();
        emit('ready', ctx);
        if (CONFIG.brand.pageTitleSuffix) {
            // ' · ' is added unless the suffix starts with its own separator; applied now and after every title change
            var suffix = String(CONFIG.brand.pageTitleSuffix);
            if (!/^[\s\-–—·|:•,]/.test(suffix)) suffix = ' · ' + suffix;
            var fixTitle = function () { var cur = D.title || ''; if (cur && cur.slice(-suffix.length) !== suffix) D.title = cur + suffix; };
            fixTitle();
            var titleEl = D.querySelector('title');
            if (titleEl) new MutationObserver(fixTitle).observe(titleEl, { childList: true, characterData: true, subtree: true });
        }
    }
    var started = Date.now();
    (function waitShell() {
        var s = D.getElementById('shell-container');
        if (s && s.querySelector('[data-id="topBar"]')) return onShellReady();
        if (Date.now() - started > 30000) HTML.classList.add('m-ready');   // never keep the splash over an error
        setTimeout(waitShell, 150);
    })();

    /* =============================================================================================
     * 17. Keyboard
     * ============================================================================================= */
    D.addEventListener('keydown', function (e) {
        var k = (e.key || '').toLowerCase();
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'k' || (e.shiftKey && k === 'p'))) {
            if (!CONFIG.features.commandPalette) return;
            e.preventDefault(); e.stopPropagation();
            if (pal && pal.scrim.classList.contains('is-open')) closePalette(); else openPalette();
            return;
        }
        if (k === 'escape') { closeAppearance(); closeLookupModal(); }
        if (CONFIG.features.slashToSearch && k === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e)) {
            var qf = D.querySelector('input[data-id^="quickFind_text"]');
            if (qf) { e.preventDefault(); qf.focus(); qf.select(); }
        }
    }, true);

    /* =============================================================================================
     * 18. Public API
     * ============================================================================================= */
    W.ModernUI = {
        version: VERSION, active: true, host: W.ModernUI.host, preview: !!PREVIEW, config: CONFIG, accents: ACCENTS,
        context: function () { return JSON.parse(JSON.stringify(ctx)); },
        on: on, off: off, register: register,
        addCommand: function (cmd) { W.ModernUI._commands.push(cmd); }, _commands: [],
        setTheme: setTheme, setAccent: setAccent, setDensity: function (d) { setPref('density', d); }, setPref: setPref,
        openPalette: openPalette, openAppearance: openAppearance, diag: diag, openInClassic: openInClassic, openInStandard: openInStandard,
        // ModernUI.reset(): forget this browser's Modern UI choices and remembered data (theme, accent, recent records, org colours) and reload
        reset: function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('modernui.') === 0) localStorage.removeItem(k); }); Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('modernui.') === 0) sessionStorage.removeItem(k); }); } catch (e) { } location.reload(); },
        tokens: tokens, adoptInto: adoptInto,
        disable: setClassic, enable: function () { store.del('off'); store.del('off', true); store.set('optin', '1'); location.reload(); },
        rescan: rescanAll, relayout: function () { layoutTools(); nudgeLayout(); },
        openLookup: function (controlName) { openLookupMore(controlName); }, _lookup: LK
    };
    applyTheme();
    (CONFIG.extensions || []).forEach(register);
})();
