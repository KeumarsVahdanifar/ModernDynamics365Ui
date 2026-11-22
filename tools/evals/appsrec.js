// Opens the apps page and records when its iframe appears, gets its document, is themed (m-on), and loads; plus frames.
// Frames go to VTREC_DIR/apps-<n>.
const fs = require('fs');
const path = require('path');
let n = 0;
module.exports = async (page) => {
    const dir = path.join(process.env.VTREC_DIR || path.join(process.cwd(), 'vtrec'), 'apps-' + (++n));
    fs.mkdirSync(dir, { recursive: true });
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', (f) => { frames.push(f); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => { }); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 50, maxWidth: 800, maxHeight: 500, everyNthFrame: 1 });
    const t0 = Date.now();
    const url = page.url().replace(/main\.aspx.*$/, 'main.aspx?forceUCI=1&pagetype=apps');
    await page.goto(url, { waitUntil: 'commit', timeout: 90000 });
    const marks = {};
    for (let i = 0; i < 120; i++) {
        const s = await page.evaluate(() => {
            const f = document.getElementById('AppLandingPage'); let d = null; try { d = f && f.contentDocument; } catch (e) { }
            return {
                frame: !!f, url: d ? d.URL.slice(-40) : '', ready: d ? d.readyState : '', body: !!(d && d.body && d.body.children.length),
                themed: !!(d && d.documentElement && d.documentElement.classList.contains('m-on')), css: !!(d && d.getElementById('m-frame-css')),
                tiles: d ? d.querySelectorAll('[id^="AppDetailsSec"], .appDetailsSec, [class*="app-tile"], [class*="appTile"], li').length : 0,
                shell: !!document.querySelector('[data-id="topBar"]'), mready: document.documentElement.classList.contains('m-ready')
            };
        }).catch(() => null);
        const ms = Date.now() - t0;
        if (s) for (const k of ['frame', 'body', 'themed', 'css', 'shell', 'mready']) if (s[k] && !marks[k]) marks[k] = ms;
        if (s && s.ready === 'complete' && s.url.indexOf('blank') < 0 && !marks.complete) marks.complete = ms;
        if (s && s.tiles && !marks.tiles) marks.tiles = ms;
        if (marks.themed && marks.complete && ms - Math.max(marks.themed, marks.complete) > 1500) break;
        await page.waitForTimeout(50);
    }
    await page.waitForTimeout(500);
    await cdp.send('Page.stopScreencast').catch(() => { });
    const t0s = t0 / 1000;
    frames.forEach((f) => { const ms = Math.round((f.metadata.timestamp - t0s) * 1000); fs.writeFileSync(path.join(dir, String(Math.max(0, ms)).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64')); });
    return { dir, frames: frames.length, marksMs: marks };
};
