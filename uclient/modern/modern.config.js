/*!
 * Modern UI for Dynamics 365 - configuration
 * -----------------------------------------
 * This is the only file you normally edit. Every value is optional: anything you delete falls back
 * to the default shown here. It works the same for both ways of installing:
 *   - server file:  uclient/modern/modern.config.js  (next to modern.js)
 *   - solution:     web resource  mui_/modernui/modern.config.js  (edit it in CRM, then publish)
 */
window.ModernUIConfig = {

    /* ------------------------------------------------------------------ who gets it */
    enabled: true,                    // master switch
    enabledOrgs: ['*'],               // org unique names; '*' = every org on the server
    disabledOrgs: [],
    enabledApps: ['*'],               // app unique names, ids or display names; '*' = every app
    disabledApps: [],
    rollout: 'everyone',              // 'everyone' | 'opt-in' (users turn it on themselves: #modernui=on
                                      //  or the Appearance button) - good for a pilot on a shared org

    /* ------------------------------------------------------------------ brand */
    brand: {
        name: 'Dynamics 365',         // text in the top bar and on the loading screen
        initial: '',                  // letter in the logo tile; '' = first letter of name
        logoUrl: '',                  // optional square image (svg/png) instead of the letter tile; a plain file name = a file in this folder
        logoBackground: 'auto',       // tile behind the logo: 'auto' = the logo's own corner colour, a CSS colour, or 'none'
        pageTitleSuffix: ''           // e.g. ' · Contoso' appended to the browser tab title
    },

    /* ------------------------------------------------------------------ look (defaults for new users) */
    theme: {
        mode: 'system',               // 'light' | 'dark' | 'system'
        accent: 'indigo',             // a key of `accents` below, or any '#rrggbb' colour (used exactly) ...
        accentHue: null,              // ... or an exact OKLCH hue 0-360 (overrides the preset)
        accentChroma: null,           // colourfulness 0.02 (grey) - 0.2 (vivid); null = the preset's
        density: 'comfortable',       // 'comfortable' | 'compact'
        layout: 'inset',              // 'inset' = the page floats in the chrome | 'flat' (set here only: users cannot change it)
        chrome: 'surface',            // top bar + sidebar: 'surface' (neutral) | 'brand' (accent-tinted)
        font: 'vazirmatn',            // 'vazirmatn' (Latin + Persian/Arabic) | 'inter' | 'system' (Segoe UI) | any installed font's name, e.g. 'Tahoma'
        radius: 1,                    // corner scale: 0 = square, 1 = default, 1.5 = extra round
        motion: 'full',               // 'full' = animate unless the computer asks for less motion | 'reduced'; users pick Full / Reduced / System
        themeTransition: 'reveal',    // switching light/dark: 'reveal' (circle from the button) | 'fade' | 'none'
        forceDark: 'off',             // dark mode for embedded pages (HTML web resources, iframes) that
                                      //  have no dark style of their own: 'off' | 'on' (smart invert)
        aliasColors: [],              // extra colours (hex) that should follow the accent, e.g. a custom
        autoAliasOrgTheme: true       //  BPF colour; true = also read the org's default Theme record
    },

    /* ------------------------------------------------------------------ accent presets (add your own) */
    accents: {
        indigo:   { h: 268, c: 0.17, en: 'Indigo',   fa: 'نیلی' },
        violet:   { h: 300, c: 0.17, en: 'Violet',   fa: 'بنفش' },
        blue:     { h: 245, c: 0.15, en: 'Blue',     fa: 'آبی' },
        teal:     { h: 192, c: 0.11, en: 'Teal',     fa: 'فیروزه‌ای' },
        emerald:  { h: 158, c: 0.13, en: 'Emerald',  fa: 'زمردی' },
        amber:    { h: 62,  c: 0.15, en: 'Amber',    fa: 'کهربایی' },
        rose:     { h: 8,   c: 0.17, en: 'Rose',     fa: 'گلبهی' },
        graphite: { h: 260, c: 0.025, en: 'Graphite', fa: 'گرافیتی' }
    },

    /* ------------------------------------------------------------------ per-app overrides
     * Keyed by app unique name, app id or display name. Any `theme` key can be set, plus `disabled`.
     *   'MyCustomerApp': { accent: 'teal' },
     *   'Field Service':  { accentHue: 30, density: 'compact' },
     *   'LegacyApp':      { disabled: true }                                                      */
    apps: {},

    /* ------------------------------------------------------------------ what users may change */
    userCanChange: {
        theme: true, accent: true, density: true, font: true, motion: true,
        forceDark: true,
        language: true,               // the CRM UI language (lists the languages enabled on the org)
        classic: true                 // "Use the classic look" switch
    },

    /* ------------------------------------------------------------------ texts of the Modern UI itself */
    language: 'auto',                 // 'auto' (follows the CRM UI language) | 'en' | 'fa'
    strings: {},                      // override any label: { en: { search: 'Find…' }, fa: { … } }

    /* ------------------------------------------------------------------ features */
    features: {
        commandPalette: true,         // Ctrl+K / Ctrl+Shift+P
        topBarSearch: true,           // the "Search or jump to" pill in the top bar
        themeToggle: true,            // sun / moon button in the top bar
        appearancePanel: true,        // the theme designer
        recordSearch: true,           // the palette searches records of the table you are on (Web API)
        recentRecords: true,          // the palette remembers the records you opened (this browser)
        slashToSearch: true,          // "/" focuses the grid search box
        pageTransitions: true,        // soft fade when a page opens
        lookupMore: true,             // "Look up more records" under every lookup's results: the classic lookup dialog, themed
        splash: true,                 // branded loading screen (server-file install only)
        fontEverywhere: true,         // the chosen font also in same-origin embedded pages (HTML web resources, classic pages)
        openInClassic: true,          // "Open this page in the classic interface" in the command palette (new tab, legacy web client)
        sectionFocus: true,           // expand or restore a form section inside the main content area
        openInStandard: true          // "Open this page in the standard Unified Interface" in the command palette (new tab without Modern UI)
    },

    /* ------------------------------------------------------------------ Microsoft pages in iframes that get the theme */
    themeFrames: ['#AppLandingPage'],

    /* ------------------------------------------------------------------ extensions
     * Your own CSS / JS for an app, page type or table:
     *   { name: 'accounts-banner', when: { app: 'MyApp', page: 'entityrecord', etn: 'account' },
     *     css: '.m-on [data-id="form-header"] { … }',
     *     onEnter: function (ctx, M) { }, onLeave: function (ctx, M) { } }                       */
    extensions: []
};
