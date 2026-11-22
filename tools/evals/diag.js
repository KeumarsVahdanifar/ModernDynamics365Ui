// ModernUI.diag() as the user would copy it.
module.exports = (page) => page.evaluate(() => { const d = JSON.parse(window.ModernUI.diag()); return { version: d.version, motion: d.motion, osReducedMotion: d.osReducedMotion, animations: d.animations, stored: Object.keys(d.stored), remap: d.remap, accent: d.accent, themeSwitches: d.themeSwitches, grids: d.grids.length }; });
