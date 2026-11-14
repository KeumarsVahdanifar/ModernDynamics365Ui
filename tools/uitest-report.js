/*
 * Joins uitest-apps.js runs (sub-folders of <out>) into <out>/report.html and <out>/summary.json.
 * A page passes when, compared with the stock run of the same page:
 *   - no error came from the Modern UI and it was active,
 *   - truncated / vertically clipped text did not grow by more than TOL,
 *   - nothing in the top bar sits under the Modern UI tools,
 *   - in dark mode nothing still paints light backgrounds/borders or dark text.
 *   node uitest-report.js <out>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'uitest-out'));
const TOL = 2;
const runs = fs.readdirSync(out).filter((d) => fs.existsSync(path.join(out, d, 'results.json')));
const data = {};
runs.forEach((r) => { data[r] = JSON.parse(fs.readFileSync(path.join(out, r, 'results.json'), 'utf8')); });
const stockRun = runs.find((r) => r.startsWith('stock'));
const keys = [];
runs.forEach((r) => (data[r].pages || []).forEach((p) => { if (p.file && !keys.includes(p.key)) keys.push(p.key); }));
keys.sort();
const byKey = (r, k) => (data[r].pages || []).find((p) => p.key === k);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const summary = { runs, pages: keys.length, failures: [] };
const rows = keys.map((k) => {
    const stock = stockRun && byKey(stockRun, k);
    const cells = runs.map((r) => {
        const p = byKey(r, k);
        if (!p) return { r, missing: true };
        const c = (p.check && p.check.counts) || {};
        const problems = [];
        if (!r.startsWith('stock')) {
            if ((p.modernErrors || []).length) problems.push('modern error: ' + p.modernErrors[0].slice(0, 160));
            if (p.info && p.info.modern === false) problems.push('Modern UI not active');
            const sc = (stock && stock.check && stock.check.counts) || null;
            if (sc && c.truncated > sc.truncated + TOL) problems.push('truncated ' + sc.truncated + '→' + c.truncated);
            if (sc && c.clippedV > sc.clippedV + TOL) problems.push('clipped ' + sc.clippedV + '→' + c.clippedV);
            if (c.overlapTools) problems.push('top-bar overlap ' + c.overlapTools);
            if ((p.leaks || []).length) problems.push('dark leaks ' + p.leaks.length);
        }
        if (problems.length) summary.failures.push({ run: r, key: k, problems, truncatedNew: newOnly(p, stock, 'truncated'), clippedNew: newOnly(p, stock, 'clippedV'), leaks: (p.leaks || []).slice(0, 8), overlap: (p.check && p.check.overlapTools) || [] });
        return { r, p, c, problems };
    });
    return { k, cells };
});
function newOnly(p, stock, field) {
    const a = (p.check && p.check[field]) || [], b = (stock && stock.check && stock.check[field]) || [];
    const strip = (s) => s.replace(/ \d+>\d+$/, '');
    const bs = new Set(b.map(strip));
    return a.filter((x) => !bs.has(strip(x))).slice(0, 10);
}
summary.passed = keys.length * runs.filter((r) => !r.startsWith('stock')).length - summary.failures.length;
fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Modern UI - UI test report</title>
<style>
:root{--bg:#f6f5fb;--card:#fff;--text:#1d1b2e;--muted:#6b6880;--line:#e6e3f0;--ok:#16794a;--bad:#c2263b}
@media (prefers-color-scheme:dark){:root{--bg:#15141c;--card:#1e1d27;--text:#eceaf5;--muted:#9a97ad;--line:#2c2a38}}
body{margin:0;background:var(--bg);color:var(--text);font:14px/1.5 system-ui,Segoe UI,sans-serif}
header{padding:24px 28px}h1{margin:0 0 6px;font-size:22px}.muted{color:var(--muted)}
.row{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:0 20px 14px;padding:14px}
.row h3{margin:0 0 10px;font-size:14px;display:flex;gap:10px;align-items:center}
.grid{display:grid;grid-template-columns:repeat(${runs.length},1fr);gap:12px}
.cell img{width:100%;border-radius:8px;border:1px solid var(--line);display:block}
.tag{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--line)}.ok{color:var(--ok)}.bad{color:var(--bad)}
ul{margin:6px 0 0;padding-inline-start:18px;font-size:12px}
.filters{padding:0 28px 14px}label{margin-inline-end:14px}
</style></head><body>
<header><h1>Modern UI - integrated UI test</h1>
<div class="muted">${esc(runs.join(' · '))} · ${keys.length} pages · <b class="${summary.failures.length ? 'bad' : 'ok'}">${summary.failures.length} problems</b></div></header>
<div class="filters"><label><input type="checkbox" id="onlybad"> only pages with problems</label></div>
${rows.map((row) => `<section class="row" data-bad="${row.cells.some((c) => c.problems && c.problems.length) ? 1 : 0}">
<h3><span>${esc(row.k)}</span><span class="tag">${esc((row.cells.find((c) => c.p) || {}).p ? row.cells.find((c) => c.p).p.app : '')}</span></h3>
<div class="grid">${row.cells.map((c) => c.missing ? `<div class="cell muted">${esc(c.r)}: not captured</div>` : `<div class="cell">
<div><b>${esc(c.r)}</b> <span class="muted">trunc ${c.c.truncated ?? '-'} · clip ${c.c.clippedV ?? '-'}${c.p.leaks && c.p.leaks.length ? ' · leaks ' + c.p.leaks.length : ''}</span>
${c.problems.length ? `<span class="bad"> ✖</span><ul>${c.problems.map((x) => `<li class="bad">${esc(x)}</li>`).join('')}</ul>` : (c.r.startsWith('stock') ? '' : '<span class="ok"> ✔</span>')}</div>
<a href="${esc(c.r + '/' + c.p.file)}" target="_blank"><img loading="lazy" src="${esc(c.r + '/' + c.p.file)}"></a></div>`).join('')}</div></section>`).join('\n')}
<script>document.getElementById('onlybad').onchange=function(){document.querySelectorAll('.row').forEach(function(r){r.style.display=this.checked&&r.dataset.bad!=='1'?'none':''},this)}</script>
</body></html>`;
fs.writeFileSync(path.join(out, 'report.html'), html);
console.log(JSON.stringify({ report: path.join(out, 'report.html'), pages: keys.length, problems: summary.failures.length }));
