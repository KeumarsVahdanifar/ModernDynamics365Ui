/*
 * Shared pieces of the Modern UI test tools: sign-in, the main.htm injection route (= what a deployment
 * serves), Persian-user emulation, a save blocker, and the in-page checks.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require(process.env.PW_PATH || 'playwright');

/**
 * Phone / tablet emulation: real mobile user agent, touch, device pixel ratio and viewport, so the client
 * renders its own phone or tablet layout (as on a real device), not just a narrow desktop window.
 *   phone (Pixel 7), phone-landscape, iphone (iPhone 13), iphone-se, tablet (Galaxy Tab S4), tablet-landscape,
 *   ipad (iPad gen 7), or any Playwright device name. Returns {} for none / desktop.
 */
const DEVICE_ALIASES = { phone: 'Pixel 7', 'phone-landscape': 'Pixel 7 landscape', iphone: 'iPhone 13', 'iphone-se': 'iPhone SE', tablet: 'Galaxy Tab S4', 'tablet-landscape': 'Galaxy Tab S4 landscape', ipad: 'iPad (gen 7)' };
function deviceOptions(name) {
    if (!name || name === 'desktop') return {};
    const d = devices[DEVICE_ALIASES[name] || name];
    if (!d) throw new Error('unknown device ' + name + ' (use ' + Object.keys(DEVICE_ALIASES).join(', ') + ' or a Playwright device name)');
    const o = Object.assign({}, d);
    delete o.defaultBrowserType;
    return o;
}

const MODERN_DIR = path.resolve(__dirname, '..', 'uclient', 'modern');
const MIME = { '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

async function signIn(page) {
    const p = page.locator('#passwordInput, input[type="password"]').first();
    if (!await p.isVisible().catch(() => false)) return;
    const u = page.locator('#userNameInput, input[name="UserName"]').first();
    if (await u.isVisible().catch(() => false)) await u.fill(process.env.DVXRM_USER);
    await p.fill(process.env.DVXRM_PASS);
    const s = page.locator('#submitButton, input[type="submit"]').first();
    if (await s.isVisible().catch(() => false)) await s.click(); else await p.press('Enter');
}

/**
 * opts: { base, app, off, solution, theme, rtl, width, height, device, headed, modernDir, wrDir }
 *   solution: install like the solution does (no main.htm line; web resources + ribbon enable rule)
 * Returns { browser, ctx, page, log }. Routes are installed after sign-in (ADFS must run untouched).
 */
async function open(opts) {
    const base = opts.base.replace(/\/+$/, '');
    const modernDir = opts.modernDir || MODERN_DIR;
    const injectLine = fs.readFileSync(path.join(modernDir, 'INJECT.txt'), 'utf8').trim();
    const browser = await chromium.launch({ channel: opts.channel || 'chrome', headless: !opts.headed });
    const dev = deviceOptions(opts.device);
    const ctx = await browser.newContext({
        ...dev,
        httpCredentials: { username: process.env.DVXRM_USER, password: process.env.DVXRM_PASS },
        viewport: opts.device && !opts.width ? dev.viewport : { width: opts.width || 1600, height: opts.height || 1000 },
        ignoreHTTPSErrors: true,
        serviceWorkers: opts.rtl ? 'block' : 'allow',
        colorScheme: opts.theme === 'dark' ? 'dark' : 'light'
    });
    const log = { pageErrors: [], modernErrors: [], failed: [] };
    ctx.on('weberror', (e) => {
        const s = String((e.error() && e.error().stack) || e.error());
        log.pageErrors.push(s.slice(0, 400));
        if (/modern\.js|ModernUI|__MODERN/.test(s)) log.modernErrors.push(s.slice(0, 400));
    });
    ctx.on('console', (m) => { if (m.type() === 'warning' && /\[ModernUI\]/.test(m.text())) log.modernErrors.push(m.text().slice(0, 300)); });
    ctx.on('requestfailed', (r) => { if (/uclient\/modern|mui_\/modernui/i.test(r.url())) log.failed.push(r.url()); });

    const page = await ctx.newPage();
    // leave a dirty form when navigating (beforeunload); never confirm anything else
    page.on('dialog', (d) => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => { }));
    await page.goto(base + '/main.aspx' + (opts.app ? '?appid=' + opts.app : '?forceUCI=1'), { waitUntil: 'domcontentloaded', timeout: 90000 });
    for (let t = 0; t < 40; t++) {
        if (/\/main\.aspx/i.test(page.url()) && await page.locator('#shell-container > *').count().catch(() => 0)) break;
        if (/adfs|login/i.test(page.url())) await signIn(page);
        await page.waitForTimeout(1500);
    }

    if (!opts.off || opts.rtl || opts.theme) await ctx.route(/\/main\.aspx(\?|$)/i, async (route) => {
        if (route.request().resourceType() !== 'document') return route.continue();
        let res;
        try { res = await route.fetch({ maxRedirects: 0 }); } catch (e) { return route.continue().catch(() => { }); }   // server hiccup: let the browser retry normally
        if (res.status() !== 200) return route.fulfill({ response: res });
        let body; try { body = await res.text(); } catch (e) { return route.continue().catch(() => { }); }
        if (body.includes('shell-container')) {
            if (opts.rtl) body = body.replace('"isRTL":false', '"isRTL":true');
            const anchor = '<!-- css -->';
            const pre = opts.theme ? '<script>try{localStorage.setItem("modernui.theme","' + opts.theme + '")}catch(e){}</script>\n\t' : '';
            const line = (opts.off || opts.solution) ? '' : injectLine + '\n\t';
            body = body.includes(anchor) ? body.replace(anchor, pre + line + anchor) : body.replace('</head>', pre + line + '</head>');
        }
        const headers = Object.assign({}, res.headers());
        delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    // The client only mirrors for [1037,1025] (Hebrew, Arabic); add Persian in the test browser only.
    if (opts.rtl) await ctx.route(/\/uclient\/scripts\/(es5\/)?app\.js/i, async (route) => {
        let res; try { res = await route.fetch(); } catch (e) { return route.continue().catch(() => { }); }
        const body = (await res.text()).replace('_rtlLangList=[1037,1025]', '_rtlLangList=[1037,1025,1065]');
        const headers = Object.assign({}, res.headers()); delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    if (opts.rtl) await ctx.route(/GetClientMetadata.*UserContext/i, async (route) => {
        let res;
        try { res = await route.fetch(); } catch (e) { return route.continue().catch(() => { }); }
        let body = await res.text();
        try {
            const j = JSON.parse(body);
            if (typeof j.Metadata === 'string' && j.Metadata.indexOf('"UserSettings"') >= 0) {
                const m = JSON.parse(j.Metadata);
                (m.UserContext || []).forEach((uc) => { if (uc.UserSettings) uc.UserSettings.LanguageId = 1065; });
                j.Metadata = JSON.stringify(m);
                body = JSON.stringify(j);
            }
        } catch (e) { /* leave it */ }
        const headers = Object.assign({}, res.headers());
        delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    await ctx.route(/\/uclient\/modern\//i, async (route) => {
        const u = new URL(route.request().url());
        const rel = decodeURIComponent(u.pathname.replace(/^.*\/uclient\/modern\//i, ''));
        const f = path.join(modernDir, rel);
        if (!f.startsWith(modernDir) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
        await route.fulfill({ status: 200, headers: { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }, body: fs.readFileSync(f) });
    });
    if (opts.solution) await solutionInstall(ctx, opts.wrDir);
    return { browser, ctx, page, log, base };
}

const WR_DIR = path.resolve(__dirname, '..', 'dist', 'webresources', 'mui_', 'modernui');
/**
 * Behaves like the installed solution: serves the built web resources (node tools/build-solution.js) at
 * <org>/{token}/webresources/mui_/modernui/*, and - because the org does not have the button - does what
 * the button's enable rule does: loads loader.js into the top bar's ribbon frame and calls mui_ModernUI_boot.
 */
async function solutionInstall(ctx, wrDir) {
    wrDir = wrDir || WR_DIR;
    if (!fs.existsSync(path.join(wrDir, 'loader.js'))) throw new Error('run node tools/build-solution.js first (' + wrDir + ')');
    await ctx.route(/\/webresources\/mui_\/modernui\//i, async (route) => {
        const rel = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^.*\/webresources\/mui_\/modernui\//i, ''));
        const f = path.join(wrDir, rel);
        if (!f.startsWith(wrDir) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
        await route.fulfill({ status: 200, headers: { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }, body: fs.readFileSync(f) });
    });
    await ctx.addInitScript(() => {
        if (window !== window.top || !/\/main\.aspx/i.test(location.pathname)) return;
        const wr = location.pathname.replace(/\/main\.aspx.*$/i, '') + '/%7b000000000000000000%7d/webresources/mui_/modernui/';
        const iv = setInterval(() => {
            const f = document.getElementById('ClientApiFrame_crm_header_global');
            const d = f && f.contentDocument;
            if (!d || !d.head || !f.contentWindow) return;
            clearInterval(iv);
            const s = d.createElement('script');
            s.src = wr + 'loader.js';
            s.onload = () => { window.__muiRuleResult = f.contentWindow.mui_ModernUI_boot(); };
            d.head.appendChild(s);
        }, 250);
    });
}

/** Blocks every save (incl. autosave) on the form that is open now. */
async function blockSave(page) {
    return page.evaluate(() => {
        const x = window.Xrm;
        try {
            if (x && x.Page && x.Page.data && x.Page.data.entity && !window.__mNoSave) {
                x.Page.data.entity.addOnSave((c) => { try { c.getEventArgs().preventDefault(); } catch (e) { } });
                window.__mNoSave = location.href;
                return true;
            }
        } catch (e) { }
        return false;
    }).catch(() => false);
}

/* ---------- in-page checks (run with page.evaluate) ---------- */

function layoutCheck() {
    const res = { truncated: [], clippedV: [], overlapTools: [] };
    const tools = document.getElementById('m-tools');
    const tr = tools ? Array.from(tools.children).filter((c) => c.offsetWidth).map((c) => c.getBoundingClientRect()) : [];
    const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const label = (el) => (el.getAttribute('data-id') || el.id || el.tagName.toLowerCase()).slice(0, 50);
    for (const el of document.querySelectorAll('body *')) {
        if (el.closest('.m-pal, .m-pop, #m-tools')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const txt = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
        if (txt) {
            if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(cs.overflowX + cs.overflow)) res.truncated.push(label(el) + ' «' + txt.slice(0, 40) + '»');
            if (el.scrollHeight > el.clientHeight + 3 && /hidden|clip/.test(cs.overflowY + cs.overflow) && el.clientHeight > 0) res.clippedV.push(label(el) + ' «' + txt.slice(0, 40) + '» ' + el.scrollHeight + '>' + el.clientHeight);
        }
        if (tr.length && el.closest('[data-id="topBar"]') && (txt || el.tagName === 'BUTTON' || el.tagName === 'IMG') && tr.some((t) => hit(t, r))) res.overlapTools.push(label(el) + ' «' + txt.slice(0, 30) + '»');
    }
    return { counts: { truncated: res.truncated.length, clippedV: res.clippedV.length, overlapTools: res.overlapTools.length }, truncated: res.truncated.slice(0, 40), clippedV: res.clippedV.slice(0, 30), overlapTools: res.overlapTools.slice(0, 10) };
}

function darkLeaks() {
    const lum = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c); if (!m) return null; const a = m[4] == null ? 1 : +m[4]; if (a < 0.5) return null; return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255; };
    const sig = (el) => {
        let s = el.tagName.toLowerCase();
        const d = el.getAttribute('data-id'); if (d) s += '[data-id=' + d.replace(/[0-9a-f-]{20,}/g, '…').slice(0, 50) + ']';
        else if (el.id) s += '#' + el.id.replace(/[0-9a-f-]{20,}/g, '…').slice(0, 40);
        const r = el.getAttribute('role'); if (r) s += '[role=' + r + ']';
        if (typeof el.className === 'string' && el.className.trim()) s += '.' + el.className.trim().split(/\s+/).filter((c) => c.length > 2).slice(0, 3).join('.');
        return s;
    };
    const out = {};
    const add = (k, el, extra) => { const key = k + ' ' + sig(el) + ' ' + extra; out[key] = (out[key] || 0) + 1; };
    for (const el of document.querySelectorAll('body *')) {
        if (el.closest('.m-pal, .m-pop, #m-tools') || el.tagName === 'IFRAME' || el.tagName === 'IMG') continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const inl = el.getAttribute('style') || '';
        const bl = lum(cs.backgroundColor);
        if (bl != null && bl > 0.6) add('BG', el, cs.backgroundColor + (/background/.test(inl) ? ' INLINE' : ''));
        for (const side of ['Top', 'Bottom', 'Left', 'Right']) {
            if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') { const l = lum(cs['border' + side + 'Color']); if (l != null && l > 0.6) add('BD', el, cs['border' + side + 'Color'] + (/border/.test(inl) ? ' INLINE' : '')); }
        }
        const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
        if (hasText) { const tl = lum(cs.color); const fl = lum(cs.webkitTextFillColor); if ((tl != null && tl < 0.3) || (fl != null && fl < 0.3)) add('FG', el, cs.color + (/color/.test(inl) ? ' INLINE' : '')); }
    }
    return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => v + '  ' + k);
}

function pageInfo() {
    const q = new URLSearchParams(location.search);
    return {
        url: location.href, page: q.get('pagetype') || '', etn: q.get('etn') || '',
        modern: !!(window.ModernUI && window.ModernUI.active), title: document.title,
        rows: document.querySelectorAll('.wj-row[role="row"][aria-rowindex]').length || document.querySelectorAll('li[data-id^="entity_control-ListItem_"]').length,   // grid rows, or cards (narrow screens)
        header: (document.querySelector('[data-id="header_title"]') || {}).textContent || ''
    };
}

module.exports = { deviceOptions, solutionInstall, open, blockSave, layoutCheck, darkLeaks, pageInfo, signIn };
