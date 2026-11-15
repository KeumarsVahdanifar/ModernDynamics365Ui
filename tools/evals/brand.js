// Brand check: logo / name / tab title as the runtime applied them.
module.exports = async (page) => page.evaluate(() => {
    const cfg = (window.ModernUI && window.ModernUI.config) || {};
    const html = document.documentElement, cs = getComputedStyle(html);
    const tile = document.querySelector('[data-id="dynamics-button"] > span');
    const before = tile ? getComputedStyle(tile, '::before') : null;
    const after = tile ? getComputedStyle(tile, '::after') : null;
    return {
        active: !!(window.ModernUI && window.ModernUI.active),
        brand: { name: cfg.brand && cfg.brand.name, logo: !!(cfg.brand && cfg.brand.logoUrl), suffix: cfg.brand && cfg.brand.pageTitleSuffix },
        hasLogoAttr: html.hasAttribute('data-m-logo'),
        tileBackground: before ? before.backgroundImage.slice(0, 40) + '…' : null,
        tileSize: before ? before.width + ' x ' + before.height : null,
        nameShown: after ? after.content : null,
        title: document.title
    };
});
