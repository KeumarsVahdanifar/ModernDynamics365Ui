// Fetch the UserContext client metadata and show where the UI language lives.
module.exports = async (page) => page.evaluate(async () => {
    const org = window.__preload.org;
    const app = new URLSearchParams(location.search).get('appid');
    const q = encodeURIComponent(JSON.stringify({ MetadataType: null, MetadataSubtype: null, EntityLogicalName: null, MetadataId: null, MetadataNames: [], GetDefault: false, DependencyDepth: 'UserContext', ChangedAfter: null, Exclude: [], AppId: app }));
    const r = await fetch('/' + org + '/api/data/v9.0/GetClientMetadata(ClientMetadataQuery=@ClientMetadataQuery)?@ClientMetadataQuery=' + q, { credentials: 'include' });
    const j = await r.json();
    const meta = typeof j.Metadata === 'string' ? JSON.parse(j.Metadata) : j.Metadata;
    const hits = [];
    const walk = (o, p, d) => { if (!o || typeof o !== 'object' || d > 6) return; for (const k of Object.keys(o)) { const v = o[k]; if (/lang|lcid|rtl|culture/i.test(k)) hits.push(p + '.' + k + ' = ' + JSON.stringify(v).slice(0, 80)); walk(v, p + '.' + k, d + 1); } };
    walk(meta.UserContext, '$.UserContext', 0); hits.push('UC keys: ' + Object.keys(meta.UserContext || {}).join(',')); const us = (meta.UserContext || {}).UserSettings || (meta.UserContext || {}).userSettings; if (us) hits.push('US: ' + JSON.stringify(us).slice(0, 900));
    return { topKeys: Object.keys(j), metaType: typeof j.Metadata, metaKeys: meta ? Object.keys(meta).slice(0, 40) : null, hits: hits.slice(0, 40), sample: JSON.stringify(j).slice(0, 300) };
});
