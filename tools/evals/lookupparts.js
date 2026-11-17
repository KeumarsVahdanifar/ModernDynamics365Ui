// Every element of the open lookup (data-id contains the field name), deduplicated by data-id, plus the tree of the results flyout.
module.exports = (page) => page.evaluate((name) => {
    const seen = new Map();
    document.querySelectorAll('[data-id*="' + name + '"]').forEach((e) => { const d = e.getAttribute('data-id'); if (seen.has(d)) return; const r = e.getBoundingClientRect(); seen.set(d, e.tagName.toLowerCase() + '{' + (e.getAttribute('role') || '') + '} ' + d.replace(name + '.fieldControl-', '') + ' r=' + [r.left, r.top, r.width, r.height].map(Math.round)); });
    const root = Array.from(document.querySelectorAll('[data-id*="' + name + '"]')).find((e) => /_tab$|resultsContainer|flyout|_list$/i.test(e.getAttribute('data-id')) && e.getBoundingClientRect().height > 20);
    let anc = root; const chain = []; for (let i = 0; anc && i < 8; i++, anc = anc.parentElement) chain.push(anc.tagName + ' ' + (anc.getAttribute('data-id') || anc.id || anc.className || '').toString().slice(0, 80));
    const tree = []; const walk = (n, d) => { if (!n || d > 8 || tree.length > 60) return; for (const c of n.children) { tree.push('  '.repeat(d) + c.tagName.toLowerCase() + '{' + (c.getAttribute('role') || '') + '} ' + (c.getAttribute('data-id') || '').replace(name + '.fieldControl-', '').slice(0, 90) + (c.children.length ? '' : ' «' + c.textContent.trim().slice(0, 25) + '»')); walk(c, d + 1); } };
    const top = root && root.closest('[data-id*="__flyoutRootNode"]') || (root && root.parentElement && root.parentElement.parentElement);
    walk(top, 0);
    return { parts: Array.from(seen.values()), rootChain: chain, tree };
}, process.env.LOOKUP_NAME || 'op_representative');
