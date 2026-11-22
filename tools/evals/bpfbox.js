// The BPF header box: its subtree with each element's box, background, border, shadow, overflow.
module.exports = (page) => page.evaluate(() => {
    const box = document.querySelector('[data-id="MscrmControls.Containers.ProcessBreadCrumb-processHeaderDataContainer"]');
    if (!box) return 'no box';
    const br = box.getBoundingClientRect(), out = [];
    const walk = (e, d) => {
        const c = getComputedStyle(e), r = e.getBoundingClientRect();
        out.push('  '.repeat(d) + e.tagName.toLowerCase() + (e.getAttribute('data-id') ? '[' + e.getAttribute('data-id').replace('MscrmControls.Containers.ProcessBreadCrumb-', '') + ']' : '') +
            ' @' + [r.left - br.left, r.top - br.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(',') +
            ' bg=' + (c.backgroundImage !== 'none' ? c.backgroundImage.slice(0, 70) : c.backgroundColor) + ' bd=' + c.borderTopWidth + '/' + c.borderBottomWidth + ' ' + c.borderTopColor +
            ' rad=' + c.borderRadius + ' ov=' + c.overflow + ' sh=' + c.boxShadow.slice(0, 60) + ' out=' + c.outlineStyle);
        if (d < 4) for (const k of e.children) walk(k, d + 1);
    };
    walk(box.parentElement, 0);
    return out;
});
