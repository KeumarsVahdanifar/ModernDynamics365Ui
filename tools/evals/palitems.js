// Palette action titles, the last window.open address (captured), and Modern UI's state on this page.
module.exports = (page) => page.evaluate(() => ({
    items: Array.from(document.querySelectorAll('.m-pal-item')).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).slice(0, 25),
    opened: window.__opened || null,
    modern: window.ModernUI ? { active: window.ModernUI.active, reason: window.ModernUI.reason, version: window.ModernUI.version } : null,
    classicShell: !!document.getElementById('contentIFrame0'), uci: !!document.getElementById('shell-container'), title: document.title.slice(0, 60)
}));
