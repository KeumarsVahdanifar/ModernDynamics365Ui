// Where do ribbon JavaScript libraries execute in UCI? Lists web-resource scripts in the main document and frames.
module.exports = async (page) => page.evaluate(() => {
    const scripts = Array.from(document.querySelectorAll('script[src]')).map((s) => s.src).filter((s) => /webresources/i.test(s));
    const frames = Array.from(document.querySelectorAll('iframe')).map((f) => { let n = 0, src = ''; try { const d = f.contentDocument; n = d ? Array.from(d.querySelectorAll('script[src]')).filter((s) => /webresources/i.test(s.src)).length : -1; src = f.id || f.name || f.src.slice(0, 60); } catch (e) { n = 'x'; } return src + ':' + n; });
    const topBtns = Array.from(document.querySelectorAll('[data-id="topBar"] ul[data-id="CommandBar"] > li')).map((li) => li.id + ' | ' + ((li.querySelector('button') || {}).getAttribute ? li.querySelector('button').getAttribute('data-id') : ''));
    return { mainDocWebResourceScripts: scripts.slice(0, 20), frames, topBtns };
});
