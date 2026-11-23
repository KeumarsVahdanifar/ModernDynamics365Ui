/*
 * Modern UI preview harness - see the new UI on a live org WITHOUT deploying anything.
 *
 * It signs in with a real browser, and for every UCI page load it:
 *   - takes the HTML the server sends for main.aspx and adds the same <script> line that the
 *     patched uclient/main.htm adds (so what you see == what a deployment would show),
 *   - serves /uclient/modern/* from the local working copy (../uclient/modern).
 * Nothing on the server is touched.
 *
 *   node preview.js --app <appid> --out <dir> --steps "goto:pagetype=entitylist&etn=contact;shot:grid"
 *        [--steps @tour.txt] one step per line, # comments
 *        [--off]            original UI (no injection) for before/after shots
 *        [--theme dark]     preselect a theme (light|dark|system)
 *        [--solution]       solution install instead of the main.htm line: serves dist/webresources and runs
 *                           loader.js in the top bar's ribbon frame like the button's enable rule does
 *        [--rtl]            emulate a Persian (1065) user: the client renders right-to-left
 *        [--usersettings PagingLimit=250]  merge into the user settings the client receives (test browser only)
 *        [--device phone|iphone|iphone-se|phone-landscape|tablet|tablet-landscape|ipad|<Playwright device>]
 *                           real phone/tablet emulation (mobile user agent, touch, pixel ratio, viewport)
 *        [--server-files]   leave /uclient/modern/* to the server (check what an install really serves; use with --off)
 *        [--reduced-motion]  the browser reports "reduce motion" (Windows: Animation effects off)
 *        [--profile <dir>]   keep the browser profile between runs (warm caches, like an everyday browser)
 *        [--width 1600 --height 1000] [--dpr 1.25] [--headed] [--keep-open] [--prefix name-]
 *
 * Steps:  goto:<query after appid>  goapp:<appid>|<query>  click:<css>  dblclick:<css>  clicktext:<text>
 *         tap:<css>  taptext:<text>  tapxy:<x>,<y> (touch)  throttle:<latency ms>,<kbit/s>  dropone:<url regex>  swipe:<x>,<y>,<dx>,<dy> (touch drag)
 *         hover:<css>  wait:<ms>  key:<combo>  type:<text>  wheel:<x>,<y>,<dy>  size:<w>x<h>
 *         theme:<light|dark>  nosave (blocks saving on the current form)  shot:<name>  fullshot:<name>
 *         check:<name> (layout check: truncated / clipped / overlapping elements)
 *         eval:<file.js exporting (page)=>result>  paste:<file.js> (run like the DevTools console)
 * Env: DVXRM_URL, DVXRM_USER, DVXRM_PASS (Preview-ModernUi.ps1 sets them).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PW_PATH || 'playwright');

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (k) => argv.includes('--' + k);

const base = (process.env.DVXRM_URL || '').replace(/\/+$/, '');
const app = arg('app', '');
const out = path.resolve(arg('out', path.join(__dirname, 'preview-out')));
const modernDir = path.resolve(arg('modern', path.join(__dirname, '..', 'uclient', 'modern')));
const off = flag('off');
const solution = flag('solution');
const wrDir = path.resolve(arg('wr', path.join(__dirname, '..', 'dist', 'webresources', 'mui_', 'modernui')));
const theme = arg('theme', '');
const rtl = flag('rtl');
const prefix = arg('prefix', '');
let stepsArg = arg('steps', '') || '';
const steps = stepsArg.startsWith('@')
    ? fs.readFileSync(stepsArg.slice(1), 'utf8').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#'))
    : stepsArg.split(';').map((s) => s.trim()).filter(Boolean);
fs.mkdirSync(out, { recursive: true });
process.on('unhandledRejection', (e) => console.error('network: ' + String(e).split(/\r?\n/)[0]));

// The exact line deploy adds to uclient/main.htm (kept in one place: ../uclient/modern/INJECT.txt).
const injectLine = fs.readFileSync(path.join(modernDir, 'INJECT.txt'), 'utf8').trim();
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

async function signIn(page) {
    const p = page.locator('#passwordInput, input[type="password"]').first();
    if (!await p.isVisible().catch(() => false)) return;
    const u = page.locator('#userNameInput, input[name="UserName"]').first();
    if (await u.isVisible().catch(() => false)) await u.fill(process.env.DVXRM_USER);
    await p.fill(process.env.DVXRM_PASS);
    const s = page.locator('#submitButton, input[type="submit"]').first();
    if (await s.isVisible().catch(() => false)) await s.click(); else await p.press('Enter');
}

// Layout check: what a human calls "visual bugs" that can be counted.
function layoutCheck() {
    const res = { truncated: [], clippedV: [], overlapTools: [], offscreen: [] };
    const tools = document.getElementById('m-tools');
    const tr = tools ? Array.from(tools.children).map((c) => c.getBoundingClientRect()) : [];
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

(async () => {
    // --profile <dir>: a browser profile kept between runs (warm caches, like a user's everyday browser)
    const profile = arg('profile', '');
    const device = arg('device', '');
    const dev = require('./lib').deviceOptions(device);
    const browser = profile ? null : await chromium.launch({ channel: arg('channel', 'chrome'), headless: !flag('headed') });
    const ctxOpts = {
        ...dev,
        httpCredentials: { username: process.env.DVXRM_USER, password: process.env.DVXRM_PASS },
        viewport: device && !arg('width', '') ? dev.viewport : { width: +arg('width', 1600), height: +arg('height', 1000) },
        ...(arg('dpr', '') ? { deviceScaleFactor: +arg('dpr') } : {}),   // display scaling, e.g. 1.25
        ignoreHTTPSErrors: true,
        serviceWorkers: rtl ? 'block' : 'allow',
        colorScheme: theme === 'dark' ? 'dark' : 'light',
        ...(flag('reduced-motion') ? { reducedMotion: 'reduce' } : {})   // the computer asks for less motion (Windows Animation effects off)
    };
    const ctx = profile
        ? await chromium.launchPersistentContext(path.resolve(profile), { channel: arg('channel', 'chrome'), headless: !flag('headed'), ...ctxOpts })
        : await browser.newContext(ctxOpts);
    const log = { errors: [], failed: [], shots: [], evals: {}, checks: {} };
    ctx.on('weberror', (e) => { const er = e.error(); let where = ''; try { where = e.page() ? ' @' + e.page().url().slice(0, 120) : ''; } catch (x) { } log.errors.push('page error: ' + String((er && er.stack) || er).slice(0, 500) + where); });
    ctx.on('console', (m) => { if (m.type() === 'error' && /modern/i.test(m.text())) log.errors.push(m.text().slice(0, 300)); });

    const page = await ctx.newPage();
    // leave a dirty form when navigating (beforeunload); never confirm anything else
    page.on('dialog', (d) => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => { }));
    // 1) Sign in with no routes installed (ADFS redirects must run untouched).
    await page.goto(base + '/main.aspx?appid=' + app, { waitUntil: 'domcontentloaded', timeout: 90000 });
    for (let t = 0; t < 40; t++) {
        if (/\/main\.aspx/i.test(page.url()) && await page.locator('#shell-container > *').count().catch(() => 0)) break;
        if (/adfs|login/i.test(page.url())) { await signIn(page); }
        await page.waitForTimeout(1500);
    }

    // 2) main.aspx document: add the injection line exactly where the patched main.htm has it.
    if (!off || rtl || theme) await ctx.route(/\/main\.aspx(\?|$)/i, async (route) => {
        if (route.request().resourceType() !== 'document') return route.continue();
        let res;
        try { res = await route.fetch({ maxRedirects: 0 }); } catch (e) { return route.continue().catch(() => { }); }   // server hiccup: let the browser retry normally
        if (res.status() !== 200) return route.fulfill({ response: res });
        let body = await res.text();
        if (body.includes('shell-container')) {
            if (rtl) body = body.replace('"isRTL":false', '"isRTL":true');
            const anchor = '<!-- css -->';
            const pre = theme ? '<script>try{localStorage.setItem("modernui.theme","' + theme + '")}catch(e){}</script>\n\t' : '';
            const line = (off || solution) ? '' : injectLine + '\n\t';
            body = body.includes(anchor) ? body.replace(anchor, pre + line + anchor) : body.replace('</head>', pre + line + '</head>');
        }
        const headers = Object.assign({}, res.headers());
        delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    // Persian user emulation: the client takes direction from UserSettings.LanguageId.
    // The client only mirrors for [1037,1025] (Hebrew, Arabic); add Persian in the test browser only.
    if (rtl) await ctx.route(/\/uclient\/scripts\/(es5\/)?app\.js/i, async (route) => {
        let res; try { res = await route.fetch(); } catch (e) { return route.continue().catch(() => { }); }
        const body = (await res.text()).replace('_rtlLangList=[1037,1025]', '_rtlLangList=[1037,1025,1065]');
        const headers = Object.assign({}, res.headers()); delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    if (rtl) await ctx.route(/GetClientMetadata.*UserContext/i, async (route) => {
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
    const usArg = arg('usersettings', '');   // JSON, or Name=value,Name2=value2
    const userSettings = !usArg ? null : usArg.trim().startsWith('{') ? JSON.parse(usArg) : Object.fromEntries(usArg.split(',').map((kv) => { const [k, v] = kv.split('='); return [k.trim(), isNaN(+v) ? v : +v]; }));
    if (userSettings) await ctx.route(/GetClientMetadata.*UserContext/i, async (route) => {
        let res; try { res = await route.fetch(); } catch (e) { return route.continue().catch(() => { }); }
        let body = await res.text();
        try {
            const j = JSON.parse(body);
            if (typeof j.Metadata === 'string' && j.Metadata.indexOf('"UserSettings"') >= 0) {
                const m = JSON.parse(j.Metadata);
                (m.UserContext || []).forEach((uc) => { if (uc.UserSettings) Object.assign(uc.UserSettings, userSettings); });
                j.Metadata = JSON.stringify(m); body = JSON.stringify(j);
            }
        } catch (e) { }
        const headers = Object.assign({}, res.headers()); delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    // /uclient/modern/* from the local working copy (--server-files: what the server has, to check an install).
    if (!flag('server-files')) await ctx.route(/\/uclient\/modern\//i, async (route) => {
        const u = new URL(route.request().url());
        const rel = decodeURIComponent(u.pathname.replace(/^.*\/uclient\/modern\//i, ''));
        const f = path.join(modernDir, rel);
        if (!f.startsWith(modernDir) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
        await route.fulfill({ status: 200, headers: { 'content-type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }, body: fs.readFileSync(f) });
    });
    if (solution) await require('./lib').solutionInstall(ctx, wrDir);
    ctx.on('requestfailed', (r) => { if (/uclient\/modern|mui_\/modernui/i.test(r.url())) log.failed.push(r.url()); });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(+arg('settle', 12000));

    for (const st of steps) {
        const i = st.indexOf(':');
        const op = i < 0 ? st : st.slice(0, i);
        const val = i < 0 ? '' : st.slice(i + 1);
        try {
            if (op === 'goto') { await page.goto(base + '/main.aspx?appid=' + app + (val ? '&' + val : ''), { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(9000); }
            else if (op === 'goapp') { const [a, q] = val.split('|'); await page.goto(base + '/main.aspx?appid=' + a + (q ? '&' + q : ''), { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(10000); }
            else if (op === 'gourl') { await page.goto(base + '/' + val, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(9000); }
            else if (op === 'click') { await page.locator(val).first().click({ timeout: 12000 }); await page.waitForTimeout(2500); }
            else if (op === 'dblclick') { await page.locator(val).first().dblclick({ timeout: 12000 }); await page.waitForTimeout(3000); }
            else if (op === 'throttle') {   // throttle:<latency ms>,<kbit/s>  (slow server / network)
                const [lat, kbps] = val.split(',').map(Number);
                const cdp = await page.context().newCDPSession(page);
                await cdp.send('Network.enable');
                await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: lat || 400, downloadThroughput: (kbps || 1500) * 128, uploadThroughput: (kbps || 1500) * 128 });
            }
            else if (op === 'dropone') {   // dropone:<url regex>  the next matching JSON response loses its last record (simulates a list that grows on its next refresh; test browser only)
                const re = new RegExp(val, 'i'); let armed = true;
                await page.route(re, async (route) => {
                    if (!armed || route.request().method() !== 'GET') return route.continue();
                    armed = false;
                    let res; try { res = await route.fetch(); } catch (e) { return route.continue().catch(() => { }); }
                    let body = await res.text();
                    try { const j = JSON.parse(body); if (Array.isArray(j.value) && j.value.length) { j.value.pop(); if (typeof j['@odata.count'] === 'number') j['@odata.count']--; body = JSON.stringify(j); log.evals['dropone-' + Object.keys(log.evals).length] = 'dropped one of ' + (j.value.length + 1) + ' from ' + route.request().url().slice(0, 120); } } catch (e) { }
                    const h = Object.assign({}, res.headers()); delete h['content-encoding']; delete h['content-length'];
                    await route.fulfill({ status: res.status(), headers: h, body });
                });
            }
            else if (op === 'tap') { await page.locator(val).first().tap({ timeout: 12000 }); await page.waitForTimeout(2500); }
            else if (op === 'tapxy') { const [x, y] = val.split(',').map(Number); await page.touchscreen.tap(x, y); await page.waitForTimeout(1500); }
            else if (op === 'taptext') { await page.getByText(val, { exact: true }).first().tap({ timeout: 12000 }); await page.waitForTimeout(2500); }
            else if (op === 'swipe') {
                const [x, y, dx, dy] = val.split(',').map(Number);
                const cdp = await page.context().newCDPSession(page);
                const pt = (px, py) => [{ x: px, y: py }];
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x, y) });
                for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x + dx * k / 8, y + dy * k / 8) }); await page.waitForTimeout(16); }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                await page.waitForTimeout(1200);
            }
            else if (op === 'clicktext') { await page.getByText(val, { exact: true }).first().click({ timeout: 12000 }); await page.waitForTimeout(2500); }
            else if (op === 'js') { await page.evaluate(val).catch((e) => log.errors.push('js: ' + String(e).split(/\r?\n/)[0].slice(0, 160))); await page.waitForTimeout(2200); }
            else if (op === 'waitfor') { await page.waitForSelector(val, { timeout: 25000 }).catch(() => { }); await page.waitForTimeout(1500); }
            else if (op === 'hover') { await page.locator(val).first().hover({ timeout: 12000 }); await page.waitForTimeout(800); }
            else if (op === 'wait') { await page.waitForTimeout(+val); }
            else if (op === 'key') { await page.keyboard.press(val); await page.waitForTimeout(1000); }
            else if (op === 'type') { await page.keyboard.type(val, { delay: 40 }); await page.waitForTimeout(1200); }
            else if (op === 'wheel') { const [x, y, dy] = val.split(',').map(Number); await page.mouse.move(x, y); await page.mouse.wheel(0, dy); await page.waitForTimeout(1200); }
            else if (op === 'size') { const [w, h] = val.split('x').map(Number); await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(2500); }
            else if (op === 'theme') { await page.evaluate((t) => window.ModernUI && window.ModernUI.setTheme && window.ModernUI.setTheme(t), val); await page.waitForTimeout(600); }
            else if (op === 'nosave') {
                await page.evaluate(() => {
                    const x = window.Xrm;
                    if (x && x.Page && x.Page.data && x.Page.data.entity) x.Page.data.entity.addOnSave((c) => { try { c.getEventArgs().preventDefault(); } catch (e) { } });
                });
            }
            else if (op === 'shot' || op === 'fullshot') { const f = path.join(out, prefix + val + '.png'); await page.screenshot({ path: f, fullPage: op === 'fullshot' }); log.shots.push(f); }
            else if (op === 'check') { log.checks[val] = await page.evaluate(layoutCheck); }
            else if (op === 'paste') { await page.evaluate(fs.readFileSync(path.resolve(val), 'utf8')); await page.waitForTimeout(2500); }   // like pasting into the DevTools console
            else if (op === 'eval') { const fn = require(path.resolve(val)); log.evals[Object.keys(log.evals).length + '-' + path.basename(val) + '@' + page.url().replace(/^.*?pagetype=/, '')] = await fn(page); }
        } catch (e) { log.errors.push(op + ':' + val.slice(0, 80) + ' -> ' + String(e).split('\n')[0].slice(0, 200)); }
    }
    fs.writeFileSync(path.join(out, prefix + 'log.json'), JSON.stringify(log, null, 1));
    console.log(JSON.stringify({ shots: log.shots.length, errors: log.errors, failed: log.failed, checks: Object.fromEntries(Object.entries(log.checks).map(([k, v]) => [k, v.counts])) }, null, 1));
    if (!flag('keep-open')) await (browser || ctx).close();
})().catch((e) => { console.error(e); process.exit(1); });
