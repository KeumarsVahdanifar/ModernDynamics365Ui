/*!
 * Orchid Modern UI for Dynamics 365 Unified Interface (9.1 on-premises, client 1.4.9331)
 * ------------------------------------------------------------------------------------
 * Loaded by ONE line in uclient/main.htm. Everything else lives in this folder:
 *   modern.js   - CONFIG (edit me) + runtime
 *   modern.css  - design tokens + component styles
 *   fonts/      - Inter (Latin) + Vazirmatn (Persian), SIL Open Font License
 *
 * Safety: the runtime only switches on for the orgs listed in CONFIG.enabledOrgs, in browsers that
 * support modern CSS colour functions, and never when the user turned it off. Any error inside it is
 * caught, so the worst case is the ordinary Dynamics look - never a broken CRM.
 *   ?modernui=off  in the URL  -> classic look for this browser tab (?modernui=on brings it back)
 *   Appearance panel -> "Classic look" -> classic look in this browser until switched back on
 * Icons: adapted from Feather Icons (MIT).
 */
(function () {
    'use strict';

    /* =============================================================================================
     * 1. CONFIG - the only part you normally edit
     * ============================================================================================= */
    var CONFIG = {
        version: '1.1.0',

        // Org unique names that get the new UI (the server hosts several). ['*'] = every org.
        enabledOrgs: ['Development'],

        brand: {
            name: 'Orchid',           // shown in the top bar instead of "Dynamics 365"
            initial: 'O',             // letter in the logo tile (ignored when logoUrl is set)
            logoUrl: '',              // optional square image, e.g. '/uclient/modern/logo.svg'
            pageTitleSuffix: ''       // e.g. ' · Orchid' appended to the browser tab title
        },

        theme: {
            mode: 'system',           // default for new users: 'light' | 'dark' | 'system'
            accent: 'orchid',         // default accent preset (see ACCENTS below) ...
            accentHue: null,          // ... or an exact OKLCH hue 0-360 (overrides the preset)
            density: 'comfortable',   // 'comfortable' | 'compact'
            chrome: 'surface',        // top bar: 'surface' (light/dark neutral) | 'brand' (accent-tinted)
            motion: 'full',           // 'full' | 'reduced'
            darkWebResources: 'keep', // custom HTML web resources (iframes) in dark mode: 'keep' | 'invert'
            font: 'vazirmatn',        // 'vazirmatn' (Persian + Latin) | 'inter' | 'system' (Segoe UI)
            layout: 'inset',          // 'inset' = page floats in the chrome | 'flat'
            // The org theme's own brand colours (Settings > Themes) that should follow the accent too:
            // the process (BPF) colour and anything within 6 degrees of its hue.
            aliasColors: ['#E83D0F']
        },

        // Per-app overrides, keyed by app id, unique name or display name.
        apps: {
            'op_NurseManagement': { accent: 'rose' },
            '50e684e0-6b18-a733-aa59-18650736bfe1': { accent: 'rose' },
            'Customer Service Hub': { accent: 'ocean' }
        },

        // Microsoft pages that live in same-origin iframes and get the same theme (CSS selectors).
        themeFrames: ['#AppLandingPage'],

        // UI language of the Modern UI chrome: 'auto' (follows the CRM UI direction), 'en' or 'fa'.
        language: 'auto',

        features: {
            commandPalette: true,     // Ctrl+K / Ctrl+Shift+P
            topBarSearch: true,       // the "Search or jump to" pill in the top bar
            appearancePanel: true,    // theme / accent / density panel
            recordSearch: true,       // palette searches records of the entity you are on (Web API)
            recentRecords: true,      // palette remembers the last records you opened (this browser)
            slashToSearch: true,      // "/" focuses the grid search box
            pageTransitions: true,
            splash: true              // branded loading screen
        },

        // Extensions: your own CSS/JS per app / page / entity. Example (remove the leading //):
        // { name: 'nurse-form-accent', when: { app: 'op_NurseManagement', etn: 'op_nurse' },
        //   css: '.m-on [data-id="header_title"]{letter-spacing:0}',
        //   onEnter: function (ctx, M) {}, onLeave: function (ctx, M) {} }
        extensions: []
    };

    // Accent presets: OKLCH hue + chroma. One number rebrands the whole UI.
    var ACCENTS = {
        orchid: { h: 300, c: 0.17, en: 'Orchid', fa: 'ارکیده' },
        indigo: { h: 268, c: 0.17, en: 'Indigo', fa: 'نیلی' },
        ocean: { h: 245, c: 0.15, en: 'Ocean', fa: 'اقیانوسی' },
        teal: { h: 192, c: 0.11, en: 'Teal', fa: 'فیروزه‌ای' },
        emerald: { h: 158, c: 0.13, en: 'Emerald', fa: 'زمردی' },
        amber: { h: 62, c: 0.15, en: 'Amber', fa: 'کهربایی' },
        rose: { h: 8, c: 0.17, en: 'Rose', fa: 'گلبهی' },
        graphite: { h: 260, c: 0.025, en: 'Graphite', fa: 'گرافیتی' }
    };

    /* =============================================================================================
     * 2. Boot guard
     * ============================================================================================= */
    var W = window, D = document, HTML = D.documentElement;
    var PREVIEW = W.__MODERN_UI_PREVIEW__ || null;              // set by the console preview build
    if (W.ModernUI && (W.ModernUI.active || !PREVIEW)) return;  // loaded twice
    var P = W.__preload || {};

    var store = {
        get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem('modernui.' + k); } catch (e) { return null; } },
        set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem('modernui.' + k, v); } catch (e) { } },
        del: function (k, s) { try { (s ? sessionStorage : localStorage).removeItem('modernui.' + k); } catch (e) { } }
    };
    var qs = location.search || '';
    if (/[?&]modernui=(0|off|false)\b/i.test(qs)) store.set('off', '1', true);
    if (/[?&]modernui=(1|on|true)\b/i.test(qs)) { store.del('off', true); store.del('off'); }

    function supported() {
        try { return !!(W.CSS && CSS.supports('color', 'oklch(0.5 0.1 200)') && CSS.supports('selector(:is(a))') && W.MutationObserver && W.WeakSet); } catch (e) { return false; }
    }
    function orgEnabled() {
        var list = CONFIG.enabledOrgs || [];
        if (list.indexOf('*') >= 0) return true;
        var org = String(P.org || '').toLowerCase();
        for (var i = 0; i < list.length; i++) if (String(list[i]).toLowerCase() === org) return true;
        return false;
    }
    var reason = !supported() ? 'browser' : PREVIEW ? '' : !orgEnabled() ? 'org' : (store.get('off', true) || store.get('off')) ? 'user' : '';
    W.ModernUI = { version: CONFIG.version, active: !reason, reason: reason, enable: function () { store.del('off'); store.del('off', true); location.reload(); } };
    if (reason) return;

    var BASE = (function () {
        var s = D.currentScript && D.currentScript.src;
        return s ? s.replace(/[^/]*(\?.*)?$/, '') : '/uclient/modern/';
    })();

    /* =============================================================================================
     * 3. Strings
     * ============================================================================================= */
    var RTL = !!P.isRTL;
    var LANG = CONFIG.language === 'auto' ? (RTL ? 'fa' : 'en') : CONFIG.language;
    var STR = {
        en: {
            search: 'Search or jump to…', recent: 'Recent', navigate: 'Navigate', records: 'Records', actions: 'Actions', appearance: 'Appearance',
            noResults: 'No results', searchAll: 'Search all records for “{q}”', newRecord: 'New {e}', refresh: 'Refresh page',
            advFind: 'Advanced find', settings: 'Personal settings', home: 'Go to home', back: 'Go back', toggleNav: 'Show / hide site map',
            light: 'Light', dark: 'Dark', system: 'System', theme: 'Theme', accent: 'Accent colour', appDefault: 'App default',
            density: 'Density', comfortable: 'Comfortable', compact: 'Compact', motion: 'Motion', full: 'Full', reduced: 'Reduced',
            classic: 'Use the classic look', classicHint: 'Switch back any time with ?modernui=on in the address bar.',
            hints: '↑↓ move · ↵ open · Esc close', switchTheme: 'Switch to {t} theme', setDensity: 'Density: {d}', setAccent: 'Accent: {a}',
            openRecord: 'Open', searching: 'Searching…', focusSearch: 'Search this view', shortcuts: 'Shortcuts',
            font: 'Font', system2: 'System', layout: 'Layout', floating: 'Floating', flat: 'Flat'
        },
        fa: {
            search: 'جستجو یا رفتن به…', recent: 'اخیر', navigate: 'پیمایش', records: 'رکوردها', actions: 'اقدامات', appearance: 'ظاهر',
            noResults: 'نتیجه‌ای پیدا نشد', searchAll: 'جستجوی «{q}» در همهٔ رکوردها', newRecord: '{e} جدید', refresh: 'تازه‌سازی صفحه',
            advFind: 'جستجوی پیشرفته', settings: 'تنظیمات شخصی', home: 'صفحهٔ اصلی', back: 'بازگشت', toggleNav: 'نمایش / پنهان‌کردن منو',
            light: 'روشن', dark: 'تیره', system: 'سیستم', theme: 'پوسته', accent: 'رنگ اصلی', appDefault: 'پیش‌فرض برنامه',
            density: 'تراکم', comfortable: 'راحت', compact: 'فشرده', motion: 'حرکت', full: 'کامل', reduced: 'کاهش‌یافته',
            classic: 'استفاده از ظاهر کلاسیک', classicHint: 'با ‎?modernui=on‎ در نشانی می‌توانید دوباره برگردید.',
            hints: '↑↓ جابه‌جایی · ↵ باز کردن · Esc بستن', switchTheme: 'رفتن به پوستهٔ {t}', setDensity: 'تراکم: {d}', setAccent: 'رنگ اصلی: {a}',
            openRecord: 'باز کردن', searching: 'در حال جستجو…', focusSearch: 'جستجو در این نما', shortcuts: 'میان‌برها',
            font: 'قلم', system2: 'سیستم', layout: 'چیدمان', floating: 'شناور', flat: 'ساده'
        }
    };
    function t(k, vars) {
        var s = (STR[LANG] || STR.en)[k] || STR.en[k] || k;
        if (vars) for (var v in vars) s = s.replace('{' + v + '}', vars[v]);
        return s;
    }

    /* =============================================================================================
     * 4. Styles + fonts (our own sheets are marked data-m-skip so the remapper leaves them alone)
     * ============================================================================================= */
    function addLink(href) {
        var l = D.createElement('link');
        l.rel = 'stylesheet'; l.href = href; l.setAttribute('data-m-skip', '');
        (D.head || HTML).appendChild(l);
        return l;
    }
    function fontUrl(f) { return (PREVIEW && PREVIEW.fonts && PREVIEW.fonts[f]) || BASE + 'fonts/' + f; }
    if (PREVIEW && PREVIEW.css) {
        var ps = D.createElement('style');
        ps.setAttribute('data-m-skip', ''); ps.id = 'm-preview-css'; ps.textContent = PREVIEW.css;
        (D.head || HTML).appendChild(ps);
    } else {
        addLink(BASE + 'modern.css?v=' + encodeURIComponent(CONFIG.version));
        ['vazirmatn-latin.woff2', 'vazirmatn-arabic.woff2'].forEach(function (f) {
            var l = D.createElement('link'); l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = 'anonymous';
            l.href = fontUrl(f); (D.head || HTML).appendChild(l);
        });
    }

    /* =============================================================================================
     * 5. Theme engine - attributes + custom properties on <html>
     * ============================================================================================= */
    var ctx = { org: P.org || '', appId: '', appName: '', page: '', etn: '', id: '', theme: 'light' };
    var mqDark = W.matchMedia ? W.matchMedia('(prefers-color-scheme: dark)') : null;
    var mqMotion = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;

    function appOverride() {
        var a = CONFIG.apps || {}, keys = [ctx.appId, ctx.appUnique, ctx.appName];
        for (var i = 0; i < keys.length; i++) if (keys[i]) for (var k in a) if (k.toLowerCase() === String(keys[i]).toLowerCase()) return a[k];
        return {};
    }
    function pref(name) { return store.get(name) || appOverride()[name] || CONFIG.theme[name === 'theme' ? 'mode' : name]; }

    function applyTheme() {
        var mode = pref('theme');
        var dark = mode === 'dark' || (mode === 'system' && mqDark && mqDark.matches);
        ctx.theme = dark ? 'dark' : 'light';
        HTML.classList.add('m-on');
        HTML.setAttribute('data-m-theme', ctx.theme);
        HTML.setAttribute('data-m-mode', mode);
        HTML.setAttribute('data-m-density', pref('density') || 'comfortable');
        HTML.setAttribute('data-m-chrome', pref('chrome') || 'surface');
        HTML.setAttribute('data-m-motion', (pref('motion') === 'reduced' || (mqMotion && mqMotion.matches)) ? 'reduced' : 'full');
        HTML.setAttribute('data-m-lang', LANG);
        HTML.setAttribute('data-m-wr', CONFIG.theme.darkWebResources || 'keep');
        HTML.setAttribute('data-m-font', pref('font') || 'vazirmatn');
        HTML.setAttribute('data-m-layout', pref('layout') || 'inset');
        var userAccent = store.get('accent');
        var ov = appOverride();
        var acc = ACCENTS[userAccent] || ACCENTS[ov.accent] || ACCENTS[CONFIG.theme.accent] || ACCENTS.orchid;
        var hue = (!userAccent && ov.accentHue != null) ? ov.accentHue : (!userAccent && !ov.accent && CONFIG.theme.accentHue != null) ? CONFIG.theme.accentHue : acc.h;
        HTML.style.setProperty('--m-h', String(hue));
        HTML.style.setProperty('--m-c', String(acc.c));
        HTML.style.setProperty('--m-brand-name', JSON.stringify(CONFIG.brand.name || 'Dynamics 365'));
        HTML.style.setProperty('--m-brand-initial', JSON.stringify(CONFIG.brand.initial || (CONFIG.brand.name || 'D').charAt(0)));
        if (CONFIG.brand.logoUrl) { HTML.style.setProperty('--m-brand-logo', 'url("' + CONFIG.brand.logoUrl + '")'); HTML.setAttribute('data-m-logo', ''); }
        var meta = D.querySelector('meta[name="theme-color"]');
        if (!meta && D.head) { meta = D.createElement('meta'); meta.name = 'theme-color'; D.head.appendChild(meta); }
        if (meta) meta.content = dark ? '#16171d' : '#ffffff';
        emit('theme', ctx);
        if (typeof syncFrames === 'function') syncFrames();
    }
    if (mqDark && mqDark.addEventListener) mqDark.addEventListener('change', function () { if (pref('theme') === 'system') applyTheme(); });

    /* =============================================================================================
     * 6. Stylesheet remapper - re-themes Dynamics' own CSS (Fela, Fabric, Wijmo, controls, Styles.css)
     *    Every colour declaration is classified (property + lightness + hue) and replaced by a token.
     *    Dynamics blues -> accent tokens, greys -> surface/text/border tokens, "Segoe UI" -> our font.
     *    The tokens change with the theme, so light/dark/accent switch instantly with no re-scan.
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
    var seen = new WeakSet();
    var ALIAS_HUES = (CONFIG.theme.aliasColors || []).map(function (c) { var v = parseColor(c); return v ? hsl(v)[0] : null; }).filter(function (h) { return h != null; });
    function hsl(v) {
        var r = v[0], g = v[1], b = v[2], max = Math.max(r, g, b), min = Math.min(r, g, b), C = (max - min) / 255, h = 0;
        if (C > 0) { if (max === r) h = 60 * (((g - b) / (max - min)) % 6); else if (max === g) h = 60 * ((b - r) / (max - min) + 2); else h = 60 * ((r - g) / (max - min) + 4); if (h < 0) h += 360; }
        return [h, C, (max + min) / 510];
    }
    var tokenCache = {};

    function parseColor(v) {
        v = v.trim().toLowerCase();
        var m = RGB_RE.exec(v);
        if (m) { var a = m[4] == null ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4])); return [+m[1], +m[2], +m[3], a]; }
        if (NAMED[v]) return NAMED[v].concat(1);
        if (v.charAt(0) === '#' && (v.length === 4 || v.length === 7)) {
            var h = v.length === 4 ? v.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : v;
            return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16), 1];
        }
        return null;
    }

    function token(kind, rgba) {
        var r = rgba[0], g = rgba[1], b = rgba[2], a = rgba[3];
        if (a === 0) return null;
        var max = Math.max(r, g, b), min = Math.min(r, g, b), L = (max + min) / 510, C = (max - min) / 255;
        var S = C === 0 ? 0 : C / (1 - Math.abs(2 * L - 1));
        var hue = 0;
        if (C > 0) {
            if (max === r) hue = 60 * (((g - b) / (max - min)) % 6);
            else if (max === g) hue = 60 * ((b - r) / (max - min) + 2);
            else hue = 60 * ((r - g) / (max - min) + 4);
            if (hue < 0) hue += 360;
        }
        var neutral = S < 0.2 || C < 0.03;
        if (neutral) {
            if (a < 1) {
                if (L > 0.5) return 'rgb(var(--m-paper) / ' + a + ')';
                return a < 0.3 ? 'rgb(var(--m-ink) / ' + a + ')' : null;   // stronger black = scrims/shadows: keep
            }
            if (kind === 'bg') return L >= 0.985 ? 'surface' : L >= 0.95 ? 'surface-2' : L >= 0.9 ? 'surface-3' : L >= 0.8 ? 'surface-4' : L >= 0.55 ? 'fill' : L >= 0.25 ? 'fill-strong' : 'inverse';
            if (kind === 'fg') return L <= 0.3 ? 'text' : L <= 0.5 ? 'text-2' : L <= 0.75 ? 'text-3' : L < 0.93 ? 'text-disabled' : 'on-color';
            if (kind === 'bd') return L >= 0.985 ? 'surface' : L >= 0.95 ? 'surface-2' : L >= 0.88 ? 'divider' : L >= 0.75 ? 'border' : L >= 0.5 ? 'border-strong' : 'border-contrast';
            if (kind === 'ol') return 'focus';
            return null;
        }
        var aliased = S > 0.5 && ALIAS_HUES.some(function (ah) { var d = Math.abs(hue - ah); return Math.min(d, 360 - d) <= 6; });
        if (aliased || (hue >= 188 && hue <= 240)) {          // the Dynamics blues + org theme colours -> brand accent
            if (a < 1) return 'color-mix(in oklch, var(--m-accent) ' + Math.round(a * 100) + '%, transparent)';
            if (kind === 'bg') return L < 0.22 ? 'chrome' : L < 0.62 ? 'accent' : L < 0.8 ? 'accent-muted' : L < 0.9 ? 'accent-soft-2' : 'accent-soft';
            if (kind === 'fg') return L < 0.22 ? 'accent-strong' : L < 0.72 ? 'link' : 'accent-muted';
            if (kind === 'bd') return L < 0.72 ? 'accent' : 'accent-soft-2';
            if (kind === 'ol') return 'focus';
        }
        if ((hue < 14 || hue > 346) && S > 0.45 && L > 0.25 && L < 0.62 && a === 1) {   // error reds
            if (kind === 'fg' || kind === 'bd') return 'danger';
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

    var ICON_FONT = /mdl2|symbol|icon|crmmdl|d365shell|fabric|codicon/i;
    function processStyle(st) {
        for (var p in COLOR_PROPS) {
            var v = st.getPropertyValue(p);
            if (!v) continue;
            var nv = mapValue(COLOR_PROPS[p], v);
            if (nv) st.setProperty(p, nv, st.getPropertyPriority(p));
        }
        var bs = st.getPropertyValue('box-shadow');
        if (bs && /rgb\(255, 255, 255\)/.test(bs)) st.setProperty('box-shadow', bs.replace(/rgb\(255, 255, 255\)/g, 'var(--m-surface)'), st.getPropertyPriority('box-shadow'));
        var ff = st.getPropertyValue('font-family');
        if (ff && /segoe/i.test(ff) && !ICON_FONT.test(ff)) {
            var w = /semibold/i.test(ff) ? '600' : /semilight/i.test(ff) ? '350' : /light/i.test(ff) ? '300' : /bold|black/i.test(ff) ? '700' : '';
            var pr = st.getPropertyPriority('font-family');
            st.setProperty('font-family', 'var(--m-font)', pr);
            if (w && (!st.getPropertyValue('font-weight') || /^(400|normal)$/.test(st.getPropertyValue('font-weight')))) st.setProperty('font-weight', w, pr);
        }
    }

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

    function skipSheet(ss) {
        var n = ss && ss.ownerNode;
        return !n || (n.hasAttribute && n.hasAttribute('data-m-skip'));
    }
    function processSheet(ss) {
        if (!ss || skipSheet(ss)) return;
        var rules; try { rules = ss.cssRules; } catch (e) { return; }     // cross-origin
        processRules(rules);
    }
    var sheetCount = -1;
    function scanAll() {
        var list = D.styleSheets;
        if (list.length === sheetCount && arguments[0] !== true) return;
        sheetCount = list.length;
        for (var i = 0; i < list.length; i++) processSheet(list[i]);
    }

    // New rules from CSS-in-JS libraries go through insertRule: remap them before they ever paint.
    (function patchInsertRule() {
        var proto = W.CSSStyleSheet && CSSStyleSheet.prototype;
        if (!proto || proto.__mPatched) return;
        var orig = proto.insertRule;
        proto.insertRule = function (rule, index) {
            var i = orig.apply(this, arguments);
            try { if (!skipSheet(this)) processRules([this.cssRules[i]]); } catch (e) { }
            return i;
        };
        proto.__mPatched = true;
    })();

    // New <style>/<link> elements and text written into <style> elements.
    function watchNode(n) {
        if (!n || n.nodeType !== 1) return;
        if (n.tagName === 'STYLE') { processSheet(n.sheet); }
        else if (n.tagName === 'LINK' && /stylesheet/i.test(n.rel) && !n.hasAttribute('data-m-skip')) {
            if (n.sheet) processSheet(n.sheet);
            n.addEventListener('load', function () { processSheet(n.sheet); });
        }
    }
    var styleObserver = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
            var m = muts[i], tg = m.target;
            if (m.type === 'characterData') { if (tg.parentNode && tg.parentNode.tagName === 'STYLE') processSheet(tg.parentNode.sheet); continue; }
            if (tg.tagName === 'STYLE') { processSheet(tg.sheet); continue; }
            for (var j = 0; j < m.addedNodes.length; j++) watchNode(m.addedNodes[j]);
        }
    });
    styleObserver.observe(D.head || HTML, { childList: true, subtree: true, characterData: true });
    scanAll(true);
    setInterval(scanAll, 1500);                                   // stragglers (styles inside <body>)

    // Inline colours in style="" attributes that matter in dark mode are handled in modern.css.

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
        return {
            appId: (p.appid || ctx.appId || '').toLowerCase(),
            page: (p.pagetype || '').toLowerCase(),
            etn: (p.etn || '').toLowerCase(),
            id: (p.id || '').replace(/[{}]/g, '').toLowerCase()
        };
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
            runExtensions(prev);
            emit('page', ctx);
            if (ctx.page === 'entityrecord' && ctx.id) rememberRecord();
        }
    }
    ['pushState', 'replaceState'].forEach(function (fn) {
        var orig = history[fn];
        history[fn] = function () { var r = orig.apply(this, arguments); setTimeout(checkLocation, 0); return r; };
    });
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
        var test = function (rule, vals) {
            if (rule == null) return true;
            var arr = [].concat(rule).map(function (s) { return String(s).toLowerCase(); });
            for (var i = 0; i < vals.length; i++) if (vals[i] && arr.indexOf(String(vals[i]).toLowerCase()) >= 0) return true;
            return false;
        };
        return test(w.app, [ctx.appId, ctx.appUnique, ctx.appName]) && test(w.page, [ctx.page]) && test(w.etn, [ctx.etn]) && (!w.test || w.test(ctx));
    }
    function register(ext) {
        if (!ext) return;
        if (ext.css) {
            ext._style = D.createElement('style');
            ext._style.setAttribute('data-m-skip', '');
            ext._style.setAttribute('data-m-ext', ext.name || '');
            ext._style.textContent = ext.css;
            ext._style.disabled = true;
            (D.head || HTML).appendChild(ext._style);
            ext._style.disabled = true;
        }
        extensions.push(ext);
        if (ready) runExtensions({});
    }
    function runExtensions() {
        extensions.forEach(function (ext) {
            var on_ = matches(ext.when);
            if (ext._style) ext._style.disabled = !on_;
            try {
                if (on_ && ext.onEnter) ext.onEnter(ctx, W.ModernUI);
                if (!on_ && ext._was && ext.onLeave) ext.onLeave(ctx, W.ModernUI);
            } catch (e) { warn(e); }
            ext._was = on_;
        });
    }

    /* =============================================================================================
     * 9. Small DOM helpers + icons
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
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        sparkle: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
        globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z"/>',
        motion: '<path d="M4 12c2-4 4-4 6 0s4 4 6 0 3-3.5 4-2"/>'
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
        var i = s.indexOf(' ' + q); if (i >= 0) return 65;
        i = s.indexOf(q); if (i >= 0) return 50 - Math.min(i, 20);
        if (q.length < 2) return 0;
        var pos = 0, gaps = 0;                               // subsequence ("acnt" -> "accounts")
        for (var k = 0; k < q.length; k++) { var f = s.indexOf(q[k], pos); if (f < 0) return 0; gaps += k ? f - pos : 0; pos = f + 1; }
        return gaps > q.length * 3 ? 0 : Math.max(1, 25 - gaps);
    }
    function isTyping(e) {
        var a = e.target || D.activeElement;
        return a && (a.isContentEditable || /^(input|textarea|select)$/i.test(a.tagName));
    }

    /* =============================================================================================
     * 10. Recent records (this browser only)
     * ============================================================================================= */
    var RKEY = 'recent.' + String(P.org || '').toLowerCase() + '.' + String(P.userId || '');
    function recents() { try { return JSON.parse(store.get(RKEY) || '[]'); } catch (e) { return []; } }
    function rememberRecord() {
        if (!CONFIG.features.recentRecords) return;
        var want = { etn: ctx.etn, id: ctx.id, app: ctx.appId };
        var tries = 0;
        (function poll() {
            if (ctx.id !== want.id) return;
            var h = D.querySelector('[data-id="header_title"]');
            var title = h && (h.getAttribute('title') || h.textContent || '').trim();
            if (!title && tries++ < 20) return setTimeout(poll, 500);
            if (!title || /^(new|جدید)/i.test(title) && !want.id) return;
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
    function newRecord(etn) {
        var x = xrm();
        if (x && x.Navigation && x.Navigation.openForm) x.Navigation.openForm({ entityName: etn });
    }
    function searchAll(q) {
        location.href = location.pathname + '?appid=' + encodeURIComponent(ctx.appId) + '&pagetype=search&searchText=' + encodeURIComponent(q) + '&searchType=0';
    }
    function sitemapEntries() {
        var out = [];
        D.querySelectorAll('li[data-id^="sitemap-entity-"]').forEach(function (li) {
            var id = li.getAttribute('data-id');
            if (/Recent_|Pinned_/i.test(id)) return;
            var label = li.getAttribute('aria-label') || li.getAttribute('title') || li.textContent.trim();
            var grp = li.parentElement && li.parentElement.closest('[role="treeitem"]');
            var gh = grp && grp.querySelector('[data-id^="sitemap-sitemapAreaGroup-"]');
            var img = li.querySelector('img');
            out.push({ label: label, group: gh ? gh.textContent.trim() : '', el: li, img: img ? img.src : '', selected: li.getAttribute('aria-selected') === 'true' });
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

    /* =============================================================================================
     * 12. Command palette (Ctrl+K)
     * ============================================================================================= */
    var pal = null;
    function buildPalette() {
        var input = el('input', { class: 'm-pal-input', type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('search'), placeholder: t('search') });
        var list = el('div', { class: 'm-pal-list', role: 'listbox', id: 'm-pal-list' });
        var panel = el('div', { class: 'm-pal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('search') }, [
            el('div', { class: 'm-pal-head' }, [el('span', { class: 'm-pal-lead', html: icon('search') }), input, el('kbd', { class: 'm-kbd', text: 'Esc' })]),
            list,
            el('div', { class: 'm-pal-foot' }, [el('span', { text: t('hints') }), el('span', { class: 'm-pal-brand', html: icon('sparkle') + '<span>' + (CONFIG.brand.name || '') + ' · Modern UI</span>' })])
        ]);
        var scrim = el('div', { class: 'm-scrim m-pal-scrim', onmousedown: function (e) { if (e.target === scrim) closePalette(); } }, [panel]);
        scrim.setAttribute('dir', RTL ? 'rtl' : 'ltr');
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
            var a = [];
            var dark = ctx.theme === 'dark';
            a.push({ title: t('switchTheme', { t: t(dark ? 'light' : 'dark') }), icon: dark ? 'sun' : 'moon', run: function () { setTheme(dark ? 'light' : 'dark'); }, kw: 'theme dark light پوسته تیره روشن' });
            if (ctx.etn) a.push({ title: t('newRecord', { e: ctx.etnLabel || ctx.etn }), icon: 'plus', run: function () { newRecord(ctx.etn); }, kw: 'new create جدید ایجاد' });
            a.push({ title: t('refresh'), icon: 'refresh', run: function () { if (!clickEl('[data-id$="RefreshModernButton"] button, [data-id$="RefreshModernButton"]')) location.reload(); }, kw: 'refresh reload تازه' });
            a.push({ title: t('home'), icon: 'home', run: function () { clickEl('li[data-id^="sitemap-entity-Home"]'); }, kw: 'home dashboard خانه' });
            a.push({ title: t('back'), icon: 'back', run: function () { history.back(); }, kw: 'back بازگشت' });
            a.push({ title: t('toggleNav'), icon: 'sidebar', run: function () { clickEl('[data-id="navbutton"]'); }, kw: 'sitemap menu nav منو' });
            if (D.querySelector('[data-id="advancedFindLauncher"]')) a.push({ title: t('advFind'), icon: 'filter', run: function () { clickEl('[data-id="advancedFindLauncher"] button, [data-id="advancedFindLauncher"]'); }, kw: 'advanced find filter پیشرفته' });
            a.push({ title: t('settings'), icon: 'gear', run: function () { clickEl('[data-id="personalSettingsLauncher"] button, [data-id="personalSettingsLauncher"]'); }, kw: 'settings options تنظیمات' });
            a.push({ title: t('setDensity', { d: t(HTML.getAttribute('data-m-density') === 'compact' ? 'comfortable' : 'compact') }), icon: 'rows', run: function () { setDensity(HTML.getAttribute('data-m-density') === 'compact' ? 'comfortable' : 'compact'); }, kw: 'density compact comfortable تراکم' });
            Object.keys(ACCENTS).forEach(function (k) { a.push({ title: t('setAccent', { a: ACCENTS[k][LANG] || ACCENTS[k].en }), icon: 'drop', swatch: k, run: function () { setAccent(k); }, kw: 'accent colour color رنگ ' + k, hideEmpty: true }); });
            a.push({ title: t('appearance') + '…', icon: 'sliders', run: function () { openAppearance(); }, kw: 'appearance theme ظاهر' });
            a.push({ title: t('classic'), icon: 'power', run: function () { setClassic(); }, kw: 'classic old کلاسیک', hideEmpty: true });
            (W.ModernUI._commands || []).forEach(function (c) { a.push(c); });
            return a;
        }

        function render() {
            var q = norm(input.value);
            var groups = [];
            var seq = ++state.seq;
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
            if (act.length) groups.push({ title: t('actions'), items: act.slice(0, q ? 8 : 9) });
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
                    var safe = raw.replace(/'/g, "''");
                    var q = '?$select=' + md.name + '&$filter=contains(' + md.name + ",'" + encodeURIComponent(safe) + "')&$top=7";
                    return x.WebApi.retrieveMultipleRecords(etn, q).then(function (res) {
                        if (seq !== state.seq) return;
                        var items = (res.entities || []).map(function (r) {
                            return { title: r[md.name] || '—', sub: md.label, icon: 'file', run: function () { openRecord(etn, r[md.idAttr]); } };
                        });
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
     * 13. Appearance panel
     * ============================================================================================= */
    var app = null;
    function buildAppearance() {
        function seg(name, options, current, onPick) {
            var wrap = el('div', { class: 'm-seg', role: 'radiogroup', 'aria-label': t(name) });
            options.forEach(function (o) {
                var b = el('button', { type: 'button', role: 'radio', class: 'm-seg-btn', 'aria-checked': String(o.v === current()), html: (o.icon ? icon(o.icon) : '') + '<span>' + o.label + '</span>' });
                b.addEventListener('click', function () { onPick(o.v); refresh(); });
                b._v = o.v; wrap.appendChild(b);
            });
            wrap._refresh = function () { Array.prototype.forEach.call(wrap.children, function (b) { b.setAttribute('aria-checked', String(b._v === current())); }); };
            return wrap;
        }
        var segTheme = seg('theme', [{ v: 'light', label: t('light'), icon: 'sun' }, { v: 'dark', label: t('dark'), icon: 'moon' }, { v: 'system', label: t('system'), icon: 'monitor' }], function () { return pref('theme'); }, setTheme);
        var segDensity = seg('density', [{ v: 'comfortable', label: t('comfortable'), icon: 'rows' }, { v: 'compact', label: t('compact'), icon: 'list' }], function () { return pref('density'); }, setDensity);
        var segFont = seg('font', [{ v: 'vazirmatn', label: 'Vazirmatn' }, { v: 'inter', label: 'Inter' }, { v: 'system', label: t('system2') }], function () { return pref('font'); }, function (v) { store.set('font', v); applyTheme(); });
        var segLayout = seg('layout', [{ v: 'inset', label: t('floating'), icon: 'sidebar' }, { v: 'flat', label: t('flat'), icon: 'rows' }], function () { return pref('layout'); }, function (v) { store.set('layout', v); applyTheme(); setTimeout(layoutTools, 50); });
        var segMotion = seg('motion', [{ v: 'full', label: t('full'), icon: 'motion' }, { v: 'reduced', label: t('reduced'), icon: 'power' }], function () { return pref('motion'); }, function (v) { store.set('motion', v); applyTheme(); });
        var sw = el('div', { class: 'm-swatches', role: 'radiogroup', 'aria-label': t('accent') });
        var auto = el('button', { type: 'button', class: 'm-swatch m-swatch-auto', title: t('appDefault'), 'aria-label': t('appDefault'), html: icon('sparkle') });
        auto.addEventListener('click', function () { store.del('accent'); applyTheme(); refresh(); });
        sw.appendChild(auto);
        Object.keys(ACCENTS).forEach(function (k) {
            var a = ACCENTS[k];
            var b = el('button', { type: 'button', class: 'm-swatch', title: a[LANG] || a.en, 'aria-label': a[LANG] || a.en, style: '--sw-h:' + a.h + ';--sw-c:' + a.c });
            b._k = k; b.addEventListener('click', function () { setAccent(k); refresh(); });
            sw.appendChild(b);
        });
        function refresh() {
            segTheme._refresh(); segDensity._refresh(); segMotion._refresh(); segFont._refresh(); segLayout._refresh();
            var cur = store.get('accent');
            Array.prototype.forEach.call(sw.children, function (b) { b.setAttribute('aria-pressed', String(b._k ? b._k === cur : !cur)); });
        }
        var classic = el('button', { type: 'button', class: 'm-link-btn', html: icon('power') + '<span>' + t('classic') + '</span>' });
        classic.addEventListener('click', setClassic);
        var panel = el('div', { class: 'm-pop m-appearance', role: 'dialog', 'aria-label': t('appearance') }, [
            el('div', { class: 'm-pop-title', html: icon('sliders') + '<span>' + t('appearance') + '</span>' }),
            el('div', { class: 'm-field-label', text: t('theme') }), segTheme,
            el('div', { class: 'm-field-label', text: t('accent') }), sw,
            el('div', { class: 'm-field-label', text: t('density') }), segDensity,
            el('div', { class: 'm-field-label', text: t('layout') }), segLayout,
            el('div', { class: 'm-field-label', text: t('font') }), segFont,
            el('div', { class: 'm-field-label', text: t('motion') }), segMotion,
            el('div', { class: 'm-pop-foot' }, [classic, el('span', { class: 'm-ver', text: 'v' + CONFIG.version })])
        ]);
        panel.setAttribute('dir', RTL ? 'rtl' : 'ltr');
        D.body.appendChild(panel);
        refresh();
        return { panel: panel, refresh: refresh };
    }
    function openAppearance(anchor) {
        if (!CONFIG.features.appearancePanel || !D.body) return;
        closePalette();
        if (!app) app = buildAppearance();
        app.refresh();
        var r = (anchor || D.getElementById('m-appearance-btn') || D.body).getBoundingClientRect();
        var w = 320;
        var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
        app.panel.style.top = Math.round(r.bottom + 8) + 'px';
        app.panel.style.left = Math.round(left) + 'px';
        app.panel.classList.add('is-open');
    }
    function closeAppearance() { if (app) app.panel.classList.remove('is-open'); }
    D.addEventListener('mousedown', function (e) {
        if (app && app.panel.classList.contains('is-open') && !app.panel.contains(e.target) && !(e.target.closest && e.target.closest('#m-appearance-btn'))) closeAppearance();
    }, true);

    /* =============================================================================================
     * 14. Public setters
     * ============================================================================================= */
    function setTheme(m) { store.set('theme', m); applyTheme(); if (app) app.refresh(); }
    function setDensity(d) { store.set('density', d); applyTheme(); }
    function setAccent(k) { if (ACCENTS[k]) store.set('accent', k); else store.del('accent'); applyTheme(); }
    function setClassic() { if (!PREVIEW) store.set('off', '1'); location.reload(); }   // preview: a reload is enough
    function tokens() {
        var cs = getComputedStyle(HTML), out = {};
        ['canvas', 'surface', 'surface-2', 'surface-3', 'divider', 'border', 'text', 'text-2', 'text-3', 'accent', 'accent-soft', 'accent-strong', 'link', 'danger', 'success', 'warning', 'radius', 'radius-lg', 'shadow-sm', 'shadow-md', 'font'].forEach(function (k) { out[k] = cs.getPropertyValue('--m-' + k).trim(); });
        out.theme = ctx.theme;
        return out;
    }
    // Lets a same-origin HTML web resource look like the app with one line:
    //   if (parent.ModernUI && parent.ModernUI.adoptInto) parent.ModernUI.adoptInto(document);
    function adoptInto(doc) {
        try {
            var tk = tokens(), css = ':root{color-scheme:' + (ctx.theme === 'dark' ? 'dark' : 'light') + ';';
            for (var k in tk) if (k !== 'theme') css += '--m-' + k + ':' + tk[k] + ';';
            css += '}@font-face{font-family:Inter;src:url(' + fontUrl('inter-latin.woff2') + ') format("woff2");font-weight:300 700;unicode-range:U+0000-00FF,U+2000-206F}' +
                '@font-face{font-family:Vazirmatn;src:url(' + fontUrl('vazirmatn-arabic.woff2') + ') format("woff2");font-weight:300 700;unicode-range:U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC}' +
                'html,body{background:var(--m-canvas);color:var(--m-text);font-family:var(--m-font)}a{color:var(--m-link)}';
            var s = doc.getElementById('m-adopted') || doc.createElement('style');
            s.id = 'm-adopted'; s.textContent = css; (doc.head || doc.documentElement).appendChild(s);
            doc.documentElement.setAttribute('data-m-theme', ctx.theme);
            on('theme', function () { adoptInto(doc); });
        } catch (e) { warn(e); }
    }

    /* =============================================================================================
     * 15. Shell decorations (top bar tools) - live outside React's tree, so re-renders never drop them
     * ============================================================================================= */
    var ready = false;
    function mountTools() {
        if (D.getElementById('m-tools')) return;
        var tools = el('div', { id: 'm-tools', class: 'm-tools' });
        tools.setAttribute('dir', RTL ? 'rtl' : 'ltr');
        if (CONFIG.features.topBarSearch && CONFIG.features.commandPalette) {
            var isMac = /Mac/i.test(navigator.platform || '');
            var pill = el('button', { type: 'button', class: 'm-search-pill', 'aria-label': t('search'), html: icon('search') + '<span class="m-sp-text">' + t('search') + '</span><kbd class="m-kbd">' + (isMac ? '⌘' : 'Ctrl') + ' K</kbd>' });
            pill.addEventListener('click', openPalette);
            tools.appendChild(pill);
        }
        var tbtn = el('button', { type: 'button', class: 'm-icon-btn m-theme-btn', title: t('theme'), 'aria-label': t('theme'), html: icon('sun', 'm-when-dark') + icon('moon', 'm-when-light') });
        tbtn.addEventListener('click', function () { setTheme(ctx.theme === 'dark' ? 'light' : 'dark'); });
        tools.appendChild(tbtn);
        if (CONFIG.features.appearancePanel) {
            var abtn = el('button', { type: 'button', id: 'm-appearance-btn', class: 'm-icon-btn', title: t('appearance'), 'aria-label': t('appearance'), html: icon('sliders') });
            abtn.addEventListener('click', function (e) { if (app && app.panel.classList.contains('is-open')) closeAppearance(); else openAppearance(abtn); });
            tools.appendChild(abtn);
        }
        D.body.appendChild(tools);
    }

    // Centre the tools in the real gap between the brand group and the top-bar icons; shrink as needed.
    function layoutTools() {
        var tools = D.getElementById('m-tools'), tb = D.querySelector('[data-id="topBar"]');
        if (!tools || !tb) return;
        var brand = tb.querySelector('[data-id="appBreadCrumb"]') || tb.querySelector('[data-id="dynamics-button"]');
        var icons = tb.querySelector('ul[data-id="CommandBar"]');
        var br = brand && brand.getBoundingClientRect(), ir = icons && icons.getBoundingClientRect();
        var rtl = getComputedStyle(tb).direction === 'rtl';
        var start = rtl ? (ir && ir.width ? ir.right : 0) : (br ? br.right : 0);
        var end = rtl ? (br ? br.left : innerWidth) : (ir && ir.width ? ir.left : innerWidth);
        var gap = end - start - 32, btns = (tools.querySelectorAll('.m-icon-btn').length) * 40;
        var size = gap >= 360 + btns ? 'l' : gap >= 220 + btns ? 's' : gap >= 40 + btns ? 'xs' : 'none';
        tools.setAttribute('data-size', size);
        tools.style.setProperty('--m-pill-w', (size === 'l' ? Math.min(440, gap - btns - 40) : size === 's' ? Math.min(300, gap - btns - 16) : 34) + 'px');
        tools.style.left = Math.round((start + end) / 2) + 'px';
    }

    // Same-origin Microsoft pages in iframes (e.g. the apps page) get our stylesheet, attributes and remapper.
    var frameCss = null;
    function syncFrame(f) {
        var d; try { d = f.contentDocument; } catch (e) { return; }
        if (!d || !d.documentElement || !d.head || !d.body) return;
        var h = d.documentElement;
        ['data-m-theme', 'data-m-density', 'data-m-font', 'data-m-motion', 'data-m-lang', 'data-m-chrome'].forEach(function (a) { h.setAttribute(a, HTML.getAttribute(a) || ''); });
        h.classList.add('m-on', 'm-ready', 'm-frame');
        h.style.setProperty('--m-h', HTML.style.getPropertyValue('--m-h'));
        h.style.setProperty('--m-c', HTML.style.getPropertyValue('--m-c'));
        if (!d.getElementById('m-frame-css')) {
            var s;
            if (PREVIEW && PREVIEW.css) { s = d.createElement('style'); s.textContent = PREVIEW.css; }
            else { s = d.createElement('link'); s.rel = 'stylesheet'; s.href = BASE + 'modern.css?v=' + encodeURIComponent(CONFIG.version); }
            s.id = 'm-frame-css'; s.setAttribute('data-m-skip', ''); d.head.appendChild(s);
        }
        Array.prototype.forEach.call(d.styleSheets, processSheet);
        var win = f.contentWindow;
        if (win && win.CSSStyleSheet && !win.CSSStyleSheet.prototype.__mPatched) {
            var orig = win.CSSStyleSheet.prototype.insertRule;
            win.CSSStyleSheet.prototype.insertRule = function () { var i = orig.apply(this, arguments); try { if (!skipSheet(this)) processRules([this.cssRules[i]]); } catch (e) { } return i; };
            win.CSSStyleSheet.prototype.__mPatched = true;
            new MutationObserver(function () { Array.prototype.forEach.call(d.styleSheets, processSheet); }).observe(d.head, { childList: true, subtree: true, characterData: true });
        }
    }
    function syncFrames() {
        if (!ready) return;
        (CONFIG.themeFrames || []).forEach(function (sel) {
            D.querySelectorAll(sel).forEach(function (f) {
                if (f.tagName !== 'IFRAME') return;
                if (!f.__mHooked) { f.__mHooked = true; f.addEventListener('load', function () { syncFrame(f); }); }
                syncFrame(f);
            });
        });
    }

    function onShellReady() {
        if (ready) return;
        ready = true;
        HTML.classList.add('m-ready');
        readAppProps();
        mountTools();
        layoutTools();
        W.addEventListener('resize', layoutTools);
        if (W.ResizeObserver) { var ro = new ResizeObserver(layoutTools); var tbEl = D.querySelector('[data-id="topBar"]'); if (tbEl) ro.observe(tbEl); }
        setInterval(function () { layoutTools(); syncFrames(); }, 1200);
        checkLocation();
        runExtensions({});
        emit('ready', ctx);
        if (CONFIG.brand.pageTitleSuffix) {
            var titleEl = D.querySelector('title');
            if (titleEl) new MutationObserver(function () { if (D.title.indexOf(CONFIG.brand.pageTitleSuffix) < 0) D.title = D.title + CONFIG.brand.pageTitleSuffix; }).observe(titleEl, { childList: true });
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
     * 16. Keyboard
     * ============================================================================================= */
    D.addEventListener('keydown', function (e) {
        var k = (e.key || '').toLowerCase();
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'k' || (e.shiftKey && k === 'p'))) {
            if (!CONFIG.features.commandPalette) return;
            e.preventDefault(); e.stopPropagation();
            if (pal && pal.scrim.classList.contains('is-open')) closePalette(); else openPalette();
            return;
        }
        if (k === 'escape') { closeAppearance(); }
        if (CONFIG.features.slashToSearch && k === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e)) {
            var qf = D.querySelector('input[data-id^="quickFind_text"]');
            if (qf) { e.preventDefault(); qf.focus(); qf.select(); }
        }
    }, true);

    /* =============================================================================================
     * 17. Public API
     * ============================================================================================= */
    W.ModernUI = {
        version: CONFIG.version, active: true, preview: !!PREVIEW, config: CONFIG, accents: ACCENTS,
        context: function () { return JSON.parse(JSON.stringify(ctx)); },
        on: on, off: off,
        register: register,
        addCommand: function (cmd) { (W.ModernUI._commands = W.ModernUI._commands || []).push(cmd); },
        _commands: [],
        setTheme: setTheme, setAccent: setAccent, setDensity: setDensity,
        openPalette: openPalette, openAppearance: openAppearance,
        tokens: tokens, adoptInto: adoptInto,
        disable: setClassic, enable: function () { store.del('off'); store.del('off', true); location.reload(); },
        rescan: function () { scanAll(true); syncFrames(); }
    };

    applyTheme();
    (CONFIG.extensions || []).forEach(register);
})();
