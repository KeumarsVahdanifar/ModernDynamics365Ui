// Why is brand.pageTitleSuffix not applied? Inspect the <title> elements and how the client changes the title.
module.exports = async (page) => page.evaluate(async () => {
    const titles = Array.from(document.querySelectorAll('title')).map((t) => (t.parentElement ? t.parentElement.tagName : '?') + ':' + JSON.stringify(t.textContent.slice(0, 40)));
    const headTitle = document.head && document.head.querySelector('title');
    const first = document.querySelector('title');
    const before = document.title;
    document.title = 'probe - Dynamics 365';
    await new Promise((r) => setTimeout(r, 300));
    const afterSet = document.title;
    return { titles, firstIsHead: first === headTitle, before, afterSet };
});
