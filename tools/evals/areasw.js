// Area switcher vs. the floating page: bottoms, and whether the site map still scrolls to its last item.
module.exports = (page) => page.evaluate(() => {
    const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.bottom, r.height].map((v) => Math.round(v * 10) / 10); };
    const sw = document.getElementById('areaSwitcherId'), main = document.getElementById('mainContent'), body = document.getElementById('siteMapPanelBodyDiv');
    const res = { area: sw && sw.innerText.trim(), mainContent: R(main), switcher: R(sw), switcherParent: R(sw && sw.parentElement), siteMapBody: R(body), nav: R(document.querySelector('[data-id="navbar-container"]')), window: innerHeight };
    if (body) {
        res.scroll = [body.scrollHeight, body.clientHeight];
        body.scrollTop = body.scrollHeight;
        const items = body.querySelectorAll('li[data-id^="sitemap-entity-"]'), last = items[items.length - 1];
        res.items = items.length; res.lastItem = last && last.innerText.trim().slice(0, 30); res.lastItemRect = R(last);
        res.lastVisible = !!(last && last.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1);
        body.scrollTop = 0;
    }
    return res;
});
