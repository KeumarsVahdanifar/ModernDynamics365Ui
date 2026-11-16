/*
 * Integrated UI test over EVERY model-driven app of an org: home page, the first N site-map entries
 * (lists, dashboards, web resource pages) and the first record of the first M lists, each one
 * screenshotted and checked. Read-only: every opened record gets a save blocker (autosave too).
 *
 *   node uitest-apps.js --mode modern|solution|stock [--theme light|dark] [--rtl] --out <dir>
 *                       [--apps all|<id>,<id>] [--entries 6] [--records 3] [--width 1600 --height 1000]
 *                       [--device phone|iphone|tablet|...] (see lib.deviceOptions)
 * Writes <out>/results.json (+ PNGs). tools/uitest-report.js turns several runs into report.html.
 * Env: DVXRM_URL, DVXRM_USER, DVXRM_PASS (Test-ModernUi.ps1 sets them).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('./lib');

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (k) => argv.includes('--' + k);
const mode = arg('mode', 'modern');
const theme = arg('theme', 'light');
const rtl = flag('rtl');
const device = arg('device', '');
const out = path.resolve(arg('out', path.join(__dirname, 'uitest-out', mode + '-' + theme + (rtl ? '-rtl' : '') + (device ? '-' + device : ''))));
const maxEntries = +arg('entries', 6);
const maxRecords = +arg('records', 3);
fs.mkdirSync(out, { recursive: true });
// a dropped connection inside a route handler must not end the whole run
process.on('unhandledRejection', (e) => { try { fs.appendFileSync(path.join(out, 'network-errors.txt'), new Date().toISOString() + ' ' + String(e).split('\n')[0] + '\n'); } catch (x) { } });

const slug = (s) => String(s || '').replace(/[^\w؀-ۿ]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'x';

async function settle(page, ms) {
    const until = Date.now() + (ms || 20000);
    await page.waitForTimeout(1500);
    while (Date.now() < until) {
        const busy = await page.evaluate(() => {
            const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
            const spinners = Array.from(document.querySelectorAll('.indeterminateProgressRing, .indeterminateProgressBar, [data-id*="progressIndicator"], [data-id*="ProgressIndicator"]')).filter(vis).length;
            const content = document.querySelector('[data-id="editFormRoot"], .wj-flexgrid, #DashboardView, iframe[id^="WebResource_"], [data-id="grid-container"], [role="main"] iframe');
            return spinners > 0 || !content;
        }).catch(() => true);
        if (!busy) break;
        await page.waitForTimeout(700);
    }
    await page.waitForTimeout(1800);
}

(async () => {
    const base = process.env.DVXRM_URL;
    const first = (arg('apps', 'all') !== 'all') ? arg('apps').split(',')[0] : '';
    const s = await lib.open({ base, app: first, off: mode === 'stock', solution: mode === 'solution', theme, rtl, device, width: device ? +arg('width', 0) : +arg('width', 1600), height: +arg('height', 1000), headed: flag('headed') });
    const { page, log } = s;
    const results = { mode, theme, rtl, device, started: new Date().toISOString(), pages: [] };
    const save = () => fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));

    let apps = await page.evaluate(async () => {
        const r = await fetch('/' + window.__preload.org + '/api/data/v9.0/appmodules?$select=name,uniquename,appmoduleid&$orderby=name', { credentials: 'include', headers: { Accept: 'application/json' } });
        const j = await r.json();
        return (j.value || []).map((a) => ({ id: a.appmoduleid, name: a.name, unique: a.uniquename }));
    });
    if (arg('apps', 'all') !== 'all') { const want = arg('apps').split(','); apps = apps.filter((a) => want.includes(a.id) || want.includes(a.unique)); }
    results.apps = apps;

    const record = async (app, ai, key, kind) => {
        const errBefore = log.pageErrors.length, modBefore = log.modernErrors.length;
        const pi = await page.evaluate(lib.pageInfo).catch((e) => ({ error: String(e) }));
        const file = String(ai).padStart(2, '0') + '-' + slug(app.unique || app.name) + '-' + key + '.png';
        await page.screenshot({ path: path.join(out, file) }).catch(() => { });
        const check = await page.evaluate(lib.layoutCheck).catch((e) => ({ error: String(e) }));
        const leaks = theme === 'dark' && mode !== 'stock' ? await page.evaluate(lib.darkLeaks).catch(() => []) : [];
        const entry = { app: app.name, appId: app.id, key: String(ai).padStart(2, '0') + '-' + slug(app.unique || app.name) + '-' + key, kind, file, info: pi, check, leaks, pageErrors: log.pageErrors.slice(errBefore), modernErrors: log.modernErrors.slice(modBefore) };
        results.pages.push(entry);
        save();
        process.stdout.write('.');
        return entry;
    };

    for (let ai = 0; ai < apps.length; ai++) {
        const app = apps[ai];
        try {
            for (let attempt = 0; attempt < 3; attempt++) {   // the server sometimes drops connections for a while
                try { await page.goto(s.base.replace(/\/+$/, '') + '/main.aspx?appid=' + app.id, { waitUntil: 'domcontentloaded', timeout: 90000 }); break; }
                catch (e) { if (attempt === 2) throw e; await page.waitForTimeout(20000); }
            }
            await page.waitForSelector('[data-id="topBar"]', { timeout: 60000 }).catch(() => { });
            await settle(page, 25000);
            await record(app, ai, '00-home', 'home');

            const readEntries = () => page.evaluate(() => Array.from(document.querySelectorAll('li[data-id^="sitemap-entity-"]'))
                .map((li) => ({ id: li.getAttribute('data-id'), label: li.getAttribute('aria-label') || li.textContent.trim() }))
                .filter((e) => !/Home_|Recent_|Pinned_/i.test(e.id)));
            let entries = await readEntries();
            if (!entries.length) {   // narrow screens: the site map is only rendered while it is open (menu button)
                const nav = page.locator('[data-id="navbutton"]').first();
                await nav.click({ timeout: 8000 }).catch(() => { }); await page.waitForTimeout(1200);
                entries = await readEntries();
                await nav.click({ timeout: 8000 }).catch(() => { }); await page.waitForTimeout(800);
            }
            let opened = 0;
            for (let ei = 0; ei < Math.min(entries.length, maxEntries); ei++) {
                const e = entries[ei];
                try {
                    const li = page.locator('li[data-id="' + e.id + '"]').first();
                    // narrow screens: the site map opens over the page from the menu button
                    if (!await li.isVisible().catch(() => false)) { await page.locator('[data-id="navbutton"]').first().click({ timeout: 8000 }).catch(() => { }); await page.waitForTimeout(900); }
                    await li.click({ timeout: 10000 });
                    await settle(page);
                    const r = await record(app, ai, String(ei + 1).padStart(2, '0') + '-' + slug(e.label), 'entry');
                    if (r.info && r.info.page === 'entitylist' && r.info.rows > 1 && opened < maxRecords) {
                        const before = page.url();
                        const link = page.locator('[data-id="cell-0-2"] a').first();
                        const card = page.locator('li[data-id^="entity_control-ListItem_"] [data-id^="entity_control-ListItemContainer_"]').first();
                        if (await link.count()) await link.click({ timeout: 8000 }).catch(() => { });
                        else if (await page.locator('[data-id="cell-0-2"]').count()) await page.locator('[data-id="cell-0-2"]').first().dblclick({ timeout: 8000 }).catch(() => { });
                        else if (await card.count()) await card.click({ timeout: 8000 }).catch(() => { });   // narrow screens: cards
                        await page.waitForTimeout(1500);
                        if (page.url() !== before && /entityrecord/.test(page.url())) {
                            await page.waitForFunction(() => window.Xrm && window.Xrm.Page && window.Xrm.Page.data, null, { timeout: 15000 }).catch(() => { });
                            await lib.blockSave(page);
                            await settle(page);
                            await record(app, ai, String(ei + 1).padStart(2, '0') + '-' + slug(e.label) + '-form', 'form');
                            const vp = page.viewportSize() || { width: 1600, height: 1000 };
                            await page.mouse.move(Math.round(vp.width * 0.6), Math.round(vp.height * 0.6)); await page.mouse.wheel(0, 700); await page.waitForTimeout(1500);
                            await record(app, ai, String(ei + 1).padStart(2, '0') + '-' + slug(e.label) + '-form-scrolled', 'form-scrolled');
                            opened++;
                        }
                    }
                } catch (err) { results.pages.push({ app: app.name, key: 'entry-error', error: String(err).slice(0, 300) }); }
            }
        } catch (err) { results.pages.push({ app: app.name, key: 'app-error', error: String(err).slice(0, 300) }); }
        save();
    }
    results.finished = new Date().toISOString();
    results.failedModernRequests = log.failed;
    save();
    console.log('\n' + JSON.stringify({ out, pages: results.pages.length, modernErrors: results.pages.reduce((n, p) => n + ((p.modernErrors || []).length), 0) }));
    await s.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
