// What the client believes about language/direction, and where it might have cached it.
module.exports = async (page) => page.evaluate(async () => {
    const gc = window.Xrm && Xrm.Utility.getGlobalContext();
    const us = gc && gc.userSettings;
    const dbs = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : 'n/a';
    return {
        preloadIsRTL: window.__preload && window.__preload.isRTL,
        languageId: us && us.languageId, isRTL: us && us.isRTL, bodyDir: document.body.dir, htmlDir: document.documentElement.dir,
        indexedDB: dbs, lsKeys: Object.keys(localStorage).filter((k) => /meta|user|lang|cache/i.test(k)).slice(0, 15),
        swControlled: !!(navigator.serviceWorker && navigator.serviceWorker.controller)
    };
});
