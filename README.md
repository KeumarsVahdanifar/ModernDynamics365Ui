# Orchid Modern UI for Dynamics 365 Unified Interface

This project gives every model-driven app on our Dynamics 365 9.1 on-premises server a modern look. That covers the apps that exist today and any you build later. You keep customising in CRM as usual: tables, forms, views, sitemaps and apps. Users open the same apps, and the new design is applied on top of them.

UCI build: `1.4.9331-v91onpremise` (CRM 9.1.34.5). The source was `crm-dev-app-srv: C:\Program Files\Dynamics 365\CRMWeb\uclient`.

## What changes on the server

| File | Change |
|---|---|
| `uclient/main.htm` | **one line added** (loads `/uclient/modern/modern.js`) |
| `uclient/modern/` | **new folder**: `modern.js`, `modern.css`, `fonts/` |

No other Dynamics file is touched. To go back to the stock look, delete that one line.

## Folder layout

```
original/              exact copy of the server's uclient folder (SHA-256 verified, see SHA256SUMS-server.txt) - never edit
uclient/               working copy = original + the one-line main.htm patch + modern/   (this is what gets deployed)
  modern/modern.js     CONFIG block at the top (the part you edit) + runtime
  modern/modern.css    design tokens + component styles
  modern/fonts/        Inter (Latin) + Vazirmatn (Persian), SIL Open Font License
preview/ModernUI-console-preview.js   paste-into-console preview (generated)
deploy/                Install-ModernUi.ps1 / Uninstall-ModernUi.ps1
tools/                 preview harness (Playwright), console-preview builder, probes
```

## See it without deploying anything

**Option 1: browser console (quickest).** Open any app page (`main.aspx?appid=…`), press F12 and go to **Console**. Paste the whole content of `preview/ModernUI-console-preview.js` and press Enter. Chrome and Edge may first ask you to type `allow pasting`. The page switches to the new UI immediately, and reloading the page brings back the stock look. Rebuild the file after editing CSS or JS with `node tools/build-console-preview.js`.

**Option 2: preview harness (what a real deployment would show).** This opens a real browser. It injects the same `main.htm` line on every page load and serves `uclient/modern` from this folder:

```powershell
.\tools\Preview-ModernUi.ps1 -AppId 50e684e0-6b18-a733-aa59-18650736bfe1 -Headed -KeepOpen     # click around yourself
.\tools\Preview-ModernUi.ps1 -AppId <id> -Theme dark -Steps "shot:home;goto:pagetype=entitylist&etn=contact;shot:grid"
```

## Install / roll back (your call; the scripts never run by themselves)

```powershell
.\deploy\Install-ModernUi.ps1 -DryRun            # read-only check of the server
.\deploy\Install-ModernUi.ps1 -RecycleAppPool    # backup -> copy modern\ -> add the line -> recycle CRMAppPool
.\deploy\Uninstall-ModernUi.ps1 -RecycleAppPool  # backup -> remove the line (add -RemoveFiles to delete modern\)
```

- Backups go to `C:\ModernUiBackup\<timestamp>` on the server, outside the web root.
- The line is inserted in place, so the scripts work even after a CRM update changes `main.htm`. The patch and unpatch logic was checked byte for byte against this copy.
- Recycling CRMAppPool restarts its 4 workers and briefly interrupts all three orgs. Do it only if a normal refresh doesn't show the change.

**Manual install:** copy `uclient\modern` to `CRMWeb\uclient\modern`. In `CRMWeb\uclient\main.htm`, add the line from `uclient\modern\INJECT.txt` just before `<!-- css -->`. Keep the file's UTF-8 BOM.

**Only Development switches on.** The server hosts Development, Staging and Test. `CONFIG.enabledOrgs` in `modern.js` is `['Development']`, so the other orgs keep the stock look even with the line installed.

**Per user:**
- `?modernui=off` in the URL gives the stock look in that tab; `?modernui=on` brings the Modern UI back.
- Appearance panel → **Use the classic look** turns it off in that browser.

**After every CRM cumulative update**, check that the line is still in `main.htm`, because updates replace that file. Re-running `Install-ModernUi.ps1` is safe.

## What users get

- **Design system.** OKLCH tokens drive everything: canvas, surfaces, text, borders, accent, semantic colours, radius, elevation and motion. Changing one hue number rebrands the whole UI.
- **Light, dark and system themes.** Dynamics' own CSS (Fela, Fabric, Wijmo grid, controls, `Styles.css`) is re-pointed to the tokens at runtime, so dark mode covers the whole app, not just the parts we styled. The automated leak check found no light leftovers on dashboards, forms, menus or grids.
- **Accent per user and per app.** There are 8 presets, plus `CONFIG.apps` to give each app its own colour, so users always know which app they're in.
- **Shell.**
  - A glassy top bar with the brand mark and an app-switcher pill.
  - A **Search or jump to… (Ctrl K)** pill, a theme toggle and an appearance panel.
  - A soft sidebar with a raised selection pill and an accent indicator.
  - A card-style area switcher.
- **Pages.**
  - Command bars with rounded buttons and a primary **New** / **Save** button.
  - Form headers with a large title and squircle avatar, underline tabs, and sections shown as cards on a tinted canvas.
  - Calm field rows, modern inputs with hover and focus rings, and rounded lookups, timelines, dialogs (blurred backdrop), flyouts and menus.
  - Grids with sticky-style headers, hover and selection tints, and accent links.
  - Dashboards with card tiles.
- **Command palette (Ctrl+K or Ctrl+Shift+P).**
  - Recent records (remembered in this browser).
  - Every sitemap entry of the current app.
  - **Live record search** in the table you're on, through the Web API. It works with Persian; for example, «پرست» finds 7 contacts.
  - Actions: new record, refresh, home, back, advanced find, settings, theme, density and accent.
  - Fallback "search all records".
- **Other UX.**
  - `/` focuses the grid search box.
  - A branded splash screen while the app boots.
  - Page-enter motion, which honours *reduced motion*.
  - Comfortable and compact density.
  - Thin scrollbars.
  - Self-hosted Inter and Vazirmatn fonts, so no outside CDN is needed.
  - The Modern UI chrome speaks English or Persian and goes right-to-left for RTL users.

## Customising

Everything lives in `modern.js` → `CONFIG`, at the top of the file:

```js
enabledOrgs: ['Development'],                 // ['*'] = every org on the server
brand: { name: 'Orchid', initial: 'O', logoUrl: '' },
theme: { mode: 'system', accent: 'orchid', accentHue: null, density: 'comfortable', chrome: 'surface', darkWebResources: 'keep' },
apps:  { 'op_NurseManagement': { accent: 'rose' }, 'Customer Service Hub': { accent: 'ocean' } },
language: 'auto',
features: { commandPalette: true, recordSearch: true, recentRecords: true, ... },
extensions: [ ... ]
```

- **Brand colour:** set `theme.accentHue` to any OKLCH hue from 0 to 360, or pick a preset from `ACCENTS`.
- **Branded top bar:** `chrome: 'brand'` gives an accent-tinted header instead of the neutral one.
- **Tokens:** the `:root.m-on` block at the top of `modern.css` holds them all. Dark-mode values are in the `[data-m-theme="dark"]` block.
- **Per-page CSS hooks:** `<html>` carries `data-m-page` (dashboard, entitylist, entityrecord …), `data-m-etn`, `data-m-theme` and `data-m-density`. For example:
  `.m-on[data-m-etn="new_nurse"] h1[data-id="header_title"] { … }`
- **Extensions (your own UI per app, page or table):**

```js
extensions: [{
  name: 'nurse-banner',
  when: { app: 'op_NurseManagement', page: 'entityrecord', etn: 'new_nurse' },
  css: '.m-on [data-id="form-header"] { background: var(--m-accent-soft) !important; }',
  onEnter: function (ctx, M) { /* ctx = { appId, page, etn, id, theme } ; Xrm is available */ },
  onLeave: function (ctx, M) { }
}]
```

  At runtime you can also call `ModernUI.register({...})`, `ModernUI.addCommand({ title, icon, run })` (this adds an item to the palette), `ModernUI.on('page' | 'theme' | 'ready', fn)`, `ModernUI.setTheme('dark')`, `ModernUI.setAccent('teal')` and `ModernUI.tokens()`.
- **Your HTML web resources** run in iframes, so they keep their own styles. To make one match the app, add this one line:
  `if (parent.ModernUI && parent.ModernUI.adoptInto) parent.ModernUI.adoptInto(document);`
  It gives the page the tokens (`var(--m-accent)` and the rest), the fonts and the current theme. It is re-applied when the user switches theme.

## How it works (for maintainers)

1. `main.htm` loads `modern.js` in `<head>`, before the UCI scripts. If the org isn't enabled, the browser lacks OKLCH support (older than Chrome/Edge 111), or the user turned it off, the script exits and Dynamics is untouched. Any error inside it is caught.
2. **Stylesheet remapper.**
   - It walks every same-origin stylesheet and patches `CSSStyleSheet.insertRule`, through which Fela and Fabric add rules at runtime. It also watches new `<style>` and `<link>` elements.
   - Each colour declaration is classified by property, lightness and hue, then replaced with a token. Dynamics blues become accent tokens, greys become surface, text and border tokens, the old navy becomes chrome, and error reds become the danger token.
   - `Segoe UI` font families become `var(--m-font)`, with matching weights. Icon fonts are left alone.
   - High-contrast media rules are skipped.
3. `modern.css` shapes the components through stable hooks: `data-id`, `id` and ARIA roles. It never targets Fela's generated class names, because those change between builds. Grid row geometry is computed by Wijmo in JavaScript, so grids only get colours and type.
4. The palette, the appearance panel and the top-bar tools are appended to `<body>`, outside React's tree, so re-renders never remove them. They hide while a modal dialog is open.

## Known limits

- This is an unsupported customisation of server files. Microsoft updates replace `main.htm`, so re-run the installer after each one.
- The following are not restyled: custom HTML web resources (iframes; see `adoptInto`), legacy classic dialogs, report viewers and anything else rendered in an iframe. Charts are still broken on this server, as before.
- The full RTL shell was tested by emulation. The Modern UI chrome is RTL-aware and the CSS uses logical properties, but a real Persian-language user session should be checked by eye.
- The theme, accent, density and recent-records choices are stored in each browser's local storage. They are not shared between devices.

## Tools

| Command | What it does |
|---|---|
| `node tools/build-console-preview.js` | rebuilds `preview/ModernUI-console-preview.js` |
| `tools/Preview-ModernUi.ps1` | live preview on an org (`-Off` = stock UI, `-Theme dark`, `-Rtl`, `-Headed -KeepOpen`) |
| `tools/evals/darkleaks.js` | lists elements still painting light colours in dark mode (`eval:` step) |
| `tools/evals/outline.js`, `at.js`, `palette.js`, `stack.js` | DOM and style probes used while building |

The preview tools sign in with your cached credential (`~/.dataverse/ifd.cred`) and use the Playwright copy in `Dynamics365OnPremiseAI\uitest`.
