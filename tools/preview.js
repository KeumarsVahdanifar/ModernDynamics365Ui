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
 *        [--off]            original UI (no injection) for before/after shots
 *        [--theme dark]     preselect a theme (light|dark|system)
 *        [--rtl]            flip the preload isRTL flag (renders the shell right-to-left)
 *        [--width 1600 --height 1000] [--headed] [--keep-open]
 *
 * Steps (";"-separated):  goto:<query after appid>   click:<css selector>   wait:<ms>
 *                         shot:<name>   fullshot:<name>   eval:<file.js exporting (page)=>result>
 *                         key:<key combo>   type:<text>   hover:<selector>   paste:<file.js> (run like the DevTools console)
 * Env: DVXRM_URL, DVXRM_USER, DVXRM_PASS (the deploy\Preview-ModernUi.ps1 wrapper sets them).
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
const theme = arg('theme', '');
const rtl = flag('rtl');
const steps = (arg('steps', '') || '').split(';').map((s) => s.trim()).filter(Boolean);
fs.mkdirSync(out, { recursive: true });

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

(async () => {
    const browser = await chromium.launch({ channel: arg('channel', 'chrome'), headless: !flag('headed') });
    const ctx = await browser.newContext({
        httpCredentials: { username: process.env.DVXRM_USER, password: process.env.DVXRM_PASS },
        viewport: { width: +arg('width', 1600), height: +arg('height', 1000) },
        ignoreHTTPSErrors: true,
        colorScheme: theme === 'dark' ? 'dark' : 'light'
    });
    const log = { errors: [], failed: [], shots: [], evals: {} };
    ctx.on('weberror', (e) => log.errors.push(String(e.error()).slice(0, 300)));
    ctx.on('console', (m) => { if (m.type() === 'error' && /modern/i.test(m.text())) log.errors.push(m.text().slice(0, 300)); });

    const page = await ctx.newPage();
    // 1) Sign in with no routes installed (ADFS redirects must run untouched).
    await page.goto(base + '/main.aspx?appid=' + app, { waitUntil: 'domcontentloaded', timeout: 90000 });
    for (let t = 0; t < 40; t++) {
        if (/\/main\.aspx/i.test(page.url()) && await page.locator('#shell-container > *').count().catch(() => 0)) break;
        if (/adfs|login/i.test(page.url())) { await signIn(page); }
        await page.waitForTimeout(1500);
    }

    // 2) main.aspx document: add the injection line exactly where the patched main.htm has it.
    if (!off || rtl) await ctx.route(/\/main\.aspx(\?|$)/i, async (route) => {
        if (route.request().resourceType() !== 'document') return route.continue();
        const res = await route.fetch({ maxRedirects: 0 });
        if (res.status() !== 200) return route.fulfill({ response: res });
        let body = await res.text();
        if (body.includes('shell-container')) {
            if (rtl) body = body.replace('"isRTL":false', '"isRTL":true');
            if (!off) {
                const anchor = '<!-- css -->';
                body = body.includes(anchor) ? body.replace(anchor, injectLine + '\n\t' + anchor) : body.replace('</head>', injectLine + '\n</head>');
                if (theme) body = body.replace('</head>', '<script>try{localStorage.setItem("modernui.theme","' + theme + '")}catch(e){}</script></head>');
            }
        }
        const headers = Object.assign({}, res.headers());
        delete headers['content-encoding']; delete headers['content-length'];
        await route.fulfill({ status: res.status(), headers, body });
    });
    // /uclient/modern/* from the local working copy.
    await ctx.route(/\/uclient\/modern\//i, async (route) => {
        const u = new URL(route.request().url());
        const rel = decodeURIComponent(u.pathname.replace(/^.*\/uclient\/modern\//i, ''));
        const f = path.join(modernDir, rel);
        if (!f.startsWith(modernDir) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
        await route.fulfill({ status: 200, headers: { 'content-type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }, body: fs.readFileSync(f) });
    });
    ctx.on('requestfailed', (r) => { if (/uclient\/modern/i.test(r.url())) log.failed.push(r.url()); });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(+arg('settle', 12000));

    for (const st of steps) {
        const i = st.indexOf(':');
        const op = i < 0 ? st : st.slice(0, i);
        const val = i < 0 ? '' : st.slice(i + 1);
        try {
            if (op === 'goto') { await page.goto(base + '/main.aspx?appid=' + app + (val ? '&' + val : ''), { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(9000); }
            else if (op === 'click') { await page.locator(val).first().click({ timeout: 15000 }); await page.waitForTimeout(3500); }
            else if (op === 'hover') { await page.locator(val).first().hover({ timeout: 15000 }); await page.waitForTimeout(800); }
            else if (op === 'wait') { await page.waitForTimeout(+val); }
            else if (op === 'key') { await page.keyboard.press(val); await page.waitForTimeout(1200); }
            else if (op === 'type') { await page.keyboard.type(val, { delay: 40 }); await page.waitForTimeout(1200); }
            else if (op === 'shot' || op === 'fullshot') { const f = path.join(out, val + '.png'); await page.screenshot({ path: f, fullPage: op === 'fullshot' }); log.shots.push(f); }
            else if (op === 'paste') { await page.evaluate(fs.readFileSync(path.resolve(val), 'utf8')); await page.waitForTimeout(2500); }   // like pasting into the DevTools console
            else if (op === 'eval') { const fn = require(path.resolve(val)); log.evals[Object.keys(log.evals).length + "-" + path.basename(val) + "@" + page.url().replace(/^.*?pagetype=/, "")] = await fn(page); }
        } catch (e) { log.errors.push(op + ':' + val.slice(0, 80) + ' -> ' + String(e).split('\n')[0].slice(0, 250)); }
    }
    fs.writeFileSync(path.join(out, 'log.json'), JSON.stringify(log, null, 1));
    console.log(JSON.stringify({ shots: log.shots.length, errors: log.errors, failed: log.failed, evalKeys: Object.keys(log.evals) }, null, 1));
    if (!flag('keep-open')) await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
