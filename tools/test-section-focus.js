// Offline test of the complete runtime, using UCI-shaped DOM and native inputs/iframe.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PW_PATH || 'playwright');
const modern = path.resolve(__dirname, '../uclient/modern');
const css = fs.readFileSync(path.join(modern, 'modern.css'), 'utf8');
const runtime = fs.readFileSync(path.join(modern, 'modern.js'), 'utf8');
(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('https://fixture.invalid/**', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head></head><body></body></html>' }));
        await page.goto('https://fixture.invalid/Development/main.aspx?pagetype=entityrecord&etn=contact&id=1');
        await page.setContent(`<style>body{margin:0} #shell-container{height:100vh;display:flex;flex-direction:column} [data-id="topBar"]{height:48px;flex:none} #layout{display:flex;flex:1;min-height:0} [data-id="navbar-container"]{width:220px;flex:none} #mainContent{flex:1;min-width:0} #form{overflow:auto;height:100%;transform:translateZ(0)} [role="tabpanel"]{display:flex;gap:12px;min-height:1100px;align-items:flex-start} section{width:45%;box-sizing:border-box;padding:8px} legend{width:100%;height:28px} input{display:block} .long{height:900px}</style><div id="shell-container"><header data-id="topBar"><button id="shell-button">Topbar</button></header><div id="layout"><aside data-id="navbar-container"><button id="nav">Toggle sidebar</button></aside><main id="mainContent"><div id="form"><button id="save">Save</button><div role="tabpanel"><section id="section-a" data-id="a" aria-label="Details"><div><legend><h2 data-id="form-sectionHeader-a">Details</h2></legend><input id="field" value="initial"><iframe id="frame" srcdoc="<p>web resource</p>"></iframe><div class="long"></div><button id="last">Last</button></div></section><section id="section-b" data-id="b"><div><input id="other"></div></section></div></div></main></div></div>`);
        await page.evaluate(css => { window.__MODERN_UI_PREVIEW__ = { css }; window.ModernUIConfig = { theme: { mode: 'light', motion: 'reduced' }, features: { appearancePanel: false, topBarSearch: false, themeToggle: false, lookupMore: false, splash: false } }; }, css);
        await page.addScriptTag({ content: runtime });
        await page.locator('#section-a .m-section-toggle').waitFor();
        assert.equal(await page.locator('.m-section-toggle').count(), 2);
        await page.locator('#field').fill('unsaved value');
        await page.evaluate(() => { window.originalSection = document.getElementById('section-a'); window.originalFrame = document.getElementById('frame').contentWindow; });
        async function bounds() {
            const result = await page.evaluate(() => {
                const rect = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
                const hit = id => { const r = document.getElementById(id).getBoundingClientRect(); return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2).id; };
                return { main: rect('mainContent'), section: rect('section-a'), same: document.getElementById('section-a') === window.originalSection && document.getElementById('frame').contentWindow === window.originalFrame, inert: document.getElementById('section-b').inert, shell: hit('shell-button'), nav: hit('nav') };
            });
            // Right/bottom edges can differ a fractional pixel due to CSS rounding.
            result.section.forEach((v, i) => assert.ok(Math.abs(v - result.main[i]) < 2, JSON.stringify(result)));
            assert.ok(result.same && result.inert);
            assert.equal(result.shell, 'shell-button');
            assert.equal(result.nav, 'nav');
        }
        await page.locator('#section-a .m-section-toggle').click();
        await bounds();
        await page.locator('#nav').click();
        await page.evaluate(() => { document.querySelector('[data-id="navbar-container"]').style.width = '80px'; });
        await page.waitForTimeout(150);
        await bounds();
        await page.setViewportSize({ width: 960, height: 650 });
        await page.waitForTimeout(150);
        await bounds();
        await page.locator('#section-a').evaluate(e => e.scrollTop = e.scrollHeight);
        assert.ok(await page.locator('#section-a').evaluate(e => e.scrollTop > 0));
        await page.locator('#section-a .m-section-toggle').click();
        assert.equal(await page.locator('.m-section-expanded').count(), 0);
        assert.equal(await page.locator('#field').inputValue(), 'unsaved value');
        assert.equal(await page.locator('#section-b').evaluate(e => e.inert), false);
        await page.evaluate(() => { document.documentElement.dir = 'rtl'; ModernUI.setTheme('dark'); });
        await page.locator('#section-b .m-section-toggle').click();
        assert.equal(await page.locator('#section-b.m-section-expanded').count(), 1);
        assert.equal(await page.locator('#section-b').evaluate(e => getComputedStyle(e).position), 'fixed');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.m-section-expanded').count(), 0);
        await page.locator('#section-a .m-section-toggle').click();
        await bounds();
        await page.evaluate(() => history.pushState({}, '', '?pagetype=entityrecord&etn=contact&id=2'));
        await page.waitForTimeout(150);
        assert.equal(await page.locator('.m-section-expanded').count(), 0);
        await page.locator('#section-a .m-section-toggle').click();
        await page.evaluate(() => { document.getElementById('section-a').remove(); });
        await page.waitForTimeout(150);
        assert.equal(await page.locator('#section-b').evaluate(e => e.inert), false);
        assert.equal(await page.locator('.m-section-focus-main').count(), 0);
        assert.deepEqual(errors, []);
        console.log('PASS: section focus bounds, sidebar/resize, restore, scroll, native input/iframe identity, headerless section, Escape, removed-section cleanup.');
    } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
