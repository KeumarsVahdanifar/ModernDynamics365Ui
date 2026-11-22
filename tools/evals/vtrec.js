// Records one theme switch: screencast frames (VTREC_DIR) + the view transition's lifecycle and long tasks.
// Set VTREC_DIR (and optionally VTREC_TAG) in the environment before the run.
const fs = require('fs');
const path = require('path');
let n = 0;
module.exports = async (page) => {
    const dir = path.join(process.env.VTREC_DIR || path.join(process.cwd(), 'vtrec'), (process.env.VTREC_TAG || 'rec') + '-' + (++n));
    fs.mkdirSync(dir, { recursive: true });
    await page.evaluate(() => {
        window.__vtlog = [];
        const L = { push: (x) => window.__vtlog.push(x) };
        if (!window.__vtWrapped && document.startViewTransition) {
            const orig = document.startViewTransition.bind(document);
            document.startViewTransition = function (cb) {
                const s = performance.now(), ms = () => Math.round(performance.now() - s);
                L.push(['start', document.documentElement.className]);
                const vt = orig(cb);
                vt.updateCallbackDone.then(() => L.push(['updated', ms()]), (e) => L.push(['updateErr', ms(), String(e)]));
                vt.ready.then(() => L.push(['ready', ms()]), (e) => L.push(['readyErr', ms(), String(e)]));
                vt.finished.then(() => L.push(['finished', ms(), document.documentElement.className]), (e) => L.push(['finErr', ms(), String(e)]));
                return vt;
            };
            window.__vtWrapped = true;
        }
        window.__vtlt = [];
        try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__vtlt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask' }); } catch (e) { }
    });
    const before = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-m-theme'), motion: document.documentElement.getAttribute('data-m-motion'), ls: Object.keys(localStorage).filter((k) => /^modernui\./.test(k)).reduce((o, k) => { o[k] = String(localStorage.getItem(k)).slice(0, 60); return o; }, {}), version: window.ModernUI && window.ModernUI.version }));
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', (f) => { frames.push(f); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => { }); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 55, maxWidth: 960, maxHeight: 600, everyNthFrame: 1 });
    await page.waitForTimeout(250);
    const t0 = Date.now() / 1000;
    await page.click('.m-theme-btn');
    await page.waitForTimeout(1300);
    await cdp.send('Page.stopScreencast').catch(() => { });
    frames.forEach((f) => {
        const ms = Math.round((f.metadata.timestamp - t0) * 1000);
        fs.writeFileSync(path.join(dir, (ms < 0 ? 'm' + (-ms) : String(ms).padStart(5, '0')) + '.jpg'), Buffer.from(f.data, 'base64'));
    });
    const after = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-m-theme'), log: window.__vtlog, longtasks: window.__vtlt }));
    return { dir, frames: frames.length, before, after };
};
