/*
 * Probe: sign in to a UCI org, save the HTML the server serves for main.aspx, and dump how the
 * live DOM is styled (stylesheets, Fela rules, data-id hooks, roles) for a few page types.
 *   node probe.js --app <appid> --out <dir> [--pages "rel1|rel2"]
 * Env: DVXRM_URL, DVXRM_USER, DVXRM_PASS
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PW_PATH || 'playwright');

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const base = process.env.DVXRM_URL.replace(/\/+$/, '');
const app = arg('app');
const out = arg('out', path.join(__dirname, 'probe-out'));
fs.mkdirSync(out, { recursive: true });

async function signIn(page) {
    const p = page.locator('#passwordInput, input[type="password"]').first();
    try { await p.waitFor({ state: 'visible', timeout: 15000 }); } catch (e) { return; }
    const u = page.locator('#userNameInput, input[name="UserName"]').first();
    if (await u.isVisible().catch(() => false)) await u.fill(process.env.DVXRM_USER);
    await p.fill(process.env.DVXRM_PASS);
    const s = page.locator('#submitButton, input[type="submit"]').first();
    if (await s.isVisible().catch(() => false)) await s.click(); else await p.press('Enter');
}

function summarize() {
    const res = { sheets: [], counts: {}, dataIds: {}, ids: {}, roles: {}, classSample: [] };
    for (const ss of Array.from(document.styleSheets)) {
        let n = -1; try { n = ss.cssRules.length; } catch (e) { }
        const o = ss.ownerNode;
        res.sheets.push({ href: ss.href, node: o && (o.tagName + (o.id ? '#' + o.id : '') + (o.getAttribute('data-fela-type') ? '[fela ' + o.getAttribute('data-fela-type') + ']' : '')), rules: n });
    }
    const all = document.querySelectorAll('*');
    res.counts.elements = all.length;
    let styled = 0; const cls = {};
    all.forEach((el) => {
        if (el.hasAttribute('style')) styled++;
        const d = el.getAttribute('data-id'); if (d) res.dataIds[d] = (res.dataIds[d] || 0) + 1;
        if (el.id) res.ids[el.id] = (res.ids[el.id] || 0) + 1;
        const r = el.getAttribute('role'); if (r) res.roles[r] = (res.roles[r] || 0) + 1;
        if (typeof el.className === 'string') el.className.split(/\s+/).forEach((c) => { if (c) cls[c] = (cls[c] || 0) + 1; });
    });
    res.counts.withStyleAttr = styled;
    res.counts.distinctClasses = Object.keys(cls).length;
    res.classSample = Object.entries(cls).sort((a, b) => b[1] - a[1]).slice(0, 150);
    res.htmlAttrs = { dir: document.documentElement.dir, lang: document.documentElement.lang, bodyClass: document.body.className, bodyDir: document.body.dir };
    return res;
}

(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    const ctx = await browser.newContext({ httpCredentials: { username: process.env.DVXRM_USER, password: process.env.DVXRM_PASS }, viewport: { width: 1600, height: 1000 }, ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    let docSaved = false;
    page.on('response', async (r) => {
        if (!docSaved && r.request().resourceType() === 'document' && /main\.aspx/i.test(r.url()) && r.status() === 200) {
            const t = await r.text().catch(() => '');
            if (t.includes('shell-container')) { fs.writeFileSync(path.join(out, 'served-main.html'), t); docSaved = true; fs.writeFileSync(path.join(out, 'served-main.headers.json'), JSON.stringify(r.headers(), null, 1)); }
        }
    });
    const pages = (arg('pages', '') || '').split('|').filter(Boolean);
    const first = base + '/main.aspx?appid=' + app;
    await page.goto(first, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await signIn(page);
    await page.waitForTimeout(14000);
    const report = [];
    const take = async (name) => {
        await page.screenshot({ path: path.join(out, name + '.png') });
        const s = await page.evaluate(summarize);
        s.url = page.url(); s.name = name;
        fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(s, null, 1));
        fs.writeFileSync(path.join(out, name + '.dom.html'), await page.content());
        report.push({ name, url: s.url, elements: s.counts.elements, styleAttr: s.counts.withStyleAttr, sheets: s.sheets.length });
    };
    await take('00-home');
    let i = 1;
    for (const rel of pages) {
        if (rel.startsWith('click:')) {
            await page.locator(rel.slice(6)).first().click({ timeout: 15000 }).catch((e) => report.push({ clickError: String(e).slice(0, 200) }));
        } else {
            await page.goto(base + '/main.aspx?appid=' + app + '&' + rel, { waitUntil: 'domcontentloaded', timeout: 90000 });
        }
        await page.waitForTimeout(9000);
        await take(String(i++).padStart(2, '0') + '-' + rel.replace(/[^a-z0-9]+/gi, '_').slice(0, 40));
    }
    console.log(JSON.stringify({ docSaved, report }, null, 1));
    await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
