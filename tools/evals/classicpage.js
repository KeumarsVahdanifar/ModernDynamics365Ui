// What the classic web client shows at this address: classic shell or not, the record / grid / dashboard it rendered.
module.exports = (page) => page.evaluate(() => {
    const frame = document.getElementById('contentIFrame0') || document.getElementById('contentIFrame1');
    let inner = null; try { inner = frame && frame.contentDocument; } catch (e) { }
    return {
        url: location.pathname + location.search.slice(0, 160), title: document.title.slice(0, 80),
        classicShell: !!document.getElementById('crmTopBar') || !!document.getElementById('navBar') || !!frame, uci: !!document.getElementById('shell-container'),
        frameUrl: inner ? inner.location.pathname + inner.location.search.slice(0, 120) : null,
        frameTitle: inner ? (inner.title || '').slice(0, 80) : null,
        recordName: inner ? ((inner.querySelector('#FormTitle h1, h1[title], .ms-crm-Form-Title-Data') || {}).textContent || '').trim().slice(0, 60) : null,
        gridRows: inner ? inner.querySelectorAll('.ms-crm-List-Row, tr.ms-crm-List-Row-Lite, tr[otype]').length : null
    };
});
