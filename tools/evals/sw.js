// Is a service worker registered for this origin (could it serve a stale main.htm after deployment)?
module.exports = async (page) => page.evaluate(async () => {
    const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
    return { controller: !!(navigator.serviceWorker && navigator.serviceWorker.controller), regs: regs.map((r) => ({ scope: r.scope, active: r.active && r.active.scriptURL })), modern: window.ModernUI ? { active: window.ModernUI.active, preview: window.ModernUI.preview, reason: window.ModernUI.reason } : null };
});
