// Compact DOM outlines of chosen regions: tag#id [data-id] role aria-* .classes + key computed styles.
const ROOTS = (process.env.OUTLINE_ROOTS || [
    '[data-id^="sitemap-entity-"][aria-current], [data-id^="sitemap-entity-"][aria-selected="true"]',
    '[data-id^="sitemap-sitemapAreaGroup-"]',
    '[data-id="sitemap-areaSwitcher-expand-btn"]',
    '[data-id="headerContainer"]',
    '[data-id="form-header"] [role="presentation"]:last-child',
    '[data-id="statusBarContainer"], footer, [data-id="form-footer"]',
    '[data-id="ViewSelector"], [id^="ViewSelector"], [data-id*="viewSelector"]',
    '[data-id="data-set-quickFind-container"]',
    '[data-id="jumpBarRoot_0"]',
    '[data-id="dataSetRoot_0"] > *:last-child',
    'section[data-id] [data-id*="dataSetRoot"], [data-id$="_Subgrid"], [data-id*="subgrid"]',
    '[data-id="notescontrol"], [id*="timeline"], [data-id*="timeline"], [data-id*="Timeline"]'
].join('||')).split('||');
module.exports = async (page) => page.evaluate((roots) => {
    const desc = (el) => {
        const a = [];
        a.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id.slice(0, 40) : ''));
        for (const n of ['data-id', 'role', 'aria-selected', 'aria-current', 'aria-expanded', 'aria-label', 'title', 'data-lp-id']) { const v = el.getAttribute(n); if (v) a.push(n.replace('aria-', 'a-') + '=' + v.slice(0, 50)); }
        if (typeof el.className === 'string' && el.className.trim()) a.push('.' + el.className.trim().split(/\s+/).slice(0, 6).join('.'));
        const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
        a.push('{' + Math.round(r.width) + 'x' + Math.round(r.height) + (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ' bg ' + cs.backgroundColor : '') + ' fg ' + cs.color + (cs.borderLeftWidth !== '0px' ? ' bl ' + cs.borderLeftWidth + ' ' + cs.borderLeftColor : '') + (cs.borderBottomWidth !== '0px' ? ' bb ' + cs.borderBottomWidth + ' ' + cs.borderBottomColor : '') + (cs.position !== 'static' ? ' pos ' + cs.position : '') + ' fs ' + cs.fontSize + '}');
        const t = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').slice(0, 40);
        if (t) a.push('"' + t + '"');
        return a.join(' ');
    };
    const lines = [];
    const walk = (el, d, max) => { if (d > max || lines.length > 4000) return; lines.push('  '.repeat(d) + desc(el)); for (const c of Array.from(el.children).slice(0, 14)) walk(c, d + 1, max); };
    for (const sel of roots) {
        let el = null; try { el = document.querySelector(sel); } catch (e) { }
        lines.push('##### ' + sel + (el ? '' : '  (none)'));
        if (el) walk(el, 0, 7);
    }
    return lines.join('\n');
}, ROOTS);
