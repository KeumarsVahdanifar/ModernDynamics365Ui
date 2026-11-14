// Width of typical UI strings in candidate fonts (Inter / Segoe UI / Vazirmatn), after our fonts load.
module.exports = async (page) => page.evaluate(async () => {
    await document.fonts.ready;
    const fonts = ['Inter', 'Segoe UI', 'Vazirmatn', 'Segoe UI Variable Text', 'Tahoma'];
    const samples = ['Product Order Tracking', 'Validate Medical System', 'Causality Assessment', 'Excel Templates', 'نام خانوادگی انگلیسی', 'درخواست مدارک پرستار', 'شماره نظام پزشکی'];
    const c = document.createElement('canvas').getContext('2d');
    const out = {};
    for (const f of fonts) {
        out[f] = {};
        for (const w of [400, 600]) {
            c.font = w + ' 14px "' + f + '"';
            out[f][w] = samples.map((s) => Math.round(c.measureText(s).width));
        }
        out[f].loaded = document.fonts.check('14px "' + f + '"');
    }
    out.samples = samples;
    return out;
});
