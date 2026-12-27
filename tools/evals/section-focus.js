// Read-only live CRM probe for section focus: bounds, native shell hit testing, and restore controls.
module.exports = page => page.evaluate(() => {
    const main = document.getElementById('mainContent'), section = document.querySelector('section.m-section-expanded');
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(v => Math.round(v)); };
    const a = rect(main), b = rect(section);
    const hits = el => { if (!el) return null; const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); };
    return { version: window.ModernUI && ModernUI.version, buttons: document.querySelectorAll('.m-section-toggle').length,
        expanded: section && section.getAttribute('data-id'), main: a, section: b, fitsMain: !!(a && b && a.every((v,i) => Math.abs(v-b[i]) <= 2)),
        topBarReachable: hits(document.querySelector('[data-id="topBar"]')), sitemapReachable: hits(document.getElementById('areaSwitcherId')),
        restoreButton: !!(section && section.querySelector('.m-section-toggle[aria-pressed="true"]')), obscured: document.querySelectorAll('.m-section-obscured').length };
});
