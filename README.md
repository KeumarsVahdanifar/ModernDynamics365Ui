# Modern UI for Dynamics 365 Unified Interface

A modern look for every model-driven app on Dynamics 365 CE 9.1 on-premises. It covers the apps you have today and any you build later. You keep customising in CRM as usual (tables, forms, views, site maps, apps); users open the same apps and get the new design on top.

Built and tested on Unified Interface `1.4.9331-v91onpremise` (CRM 9.1.34.5). Nothing in it is specific to one organisation: brand, colours, which orgs and apps get it, and what users may change all live in one settings file.

**Downloads:** the [Releases](../../releases) page has every version:
- `ModernUI_<version>_managed.zip` is the solution to import;
- `ModernUI_<version>.zip` is the unmanaged solution;
- `ModernUI-<version>.zip` is the full package.

`dist/` holds the latest release. What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## Two ways to install

| | **Solution (recommended)** | Server file |
|---|---|---|
| What you install | `dist/ModernUI_<version>_managed.zip`, imported like any solution | `uclient/modern/` folder + one line in `uclient/main.htm` on every CRM web server |
| Server access | none | admin on each front-end server |
| Scope | the organisation you import it into | every org on the server (narrow it with `enabledOrgs`) |
| CRM updates | survive | a cumulative update can replace `main.htm`: re-run the installer |
| Remove | delete the solution | `deploy/Uninstall-ModernUi.ps1` or delete the line |
| First paint | the stock look shows for a moment while the app starts, then switches | modern from the first frame, with a loading screen |
| Supported? | uses supported parts only (web resources, an application-ribbon button) | edits a Microsoft file |

Both use the same three files: `modern.config.js` (settings), `modern.js` (runtime) and `modern.css` (styles).

**Release package:** `node tools/build-release.js` writes `dist/ModernUI-<version>.zip` with this README, `solution/` (the two solution zips), `server-file/` (`uclient/modern` + `deploy/` scripts) and `preview/` (console preview). That zip is what you send to another organisation; it holds nothing organisation-specific.

### How the solution works

The solution adds an **Appearance** button to the Unified Interface top bar (application ribbon, `Mscrm.GlobalTab.New`, hidden in the classic web client). The top bar is drawn on every page, and drawing it evaluates the button's enable rule. That rule, `mui_ModernUI_boot` in `mui_/modernui/loader.js`, loads the settings and the runtime into the main window. Once Modern UI runs it hides this button (it has its own Appearance button). The button stays visible only for users who switched to the classic look, so they can turn Modern UI back on.

Contents (publisher `ModernUI`, prefix `mui`):

| Web resource | |
|---|---|
| `mui_/modernui/loader.js` | the button's enable rule and action |
| `mui_/modernui/modern.config.js` | **settings** - edit this one |
| `mui_/modernui/modern.js` | runtime |
| `mui_/modernui/modern.css` | styles, with the fonts inlined (a web resource cannot be a `.woff2`) |
| `mui_/modernui/icon.svg` | the button icon |

### Install the solution

1. **Settings → Solutions → Import** → `dist/ModernUI_<version>_managed.zip` (for example `ModernUI_1_4_0_0_managed.zip`).
2. Wait a minute or two, then refresh the app with Ctrl+F5. If the new look doesn't appear, run **Publish All Customizations** once.

Verified on CRM 9.1.34.5: the managed import succeeds and the top-bar button is added next to the organisation's existing ones. It loads Modern UI on every page, shows only for users who chose the classic look, and turns it back on when clicked. Check it yourself with `.\tools\Preview-ModernUi.ps1 -AppId <id> -Off -Steps "@tools\tours\installed.txt"` (`-Off` = nothing injected, only what the org serves).

- **Base language.** An import only works when the solution's language matches the organisation's base language. The zips in `dist/` are built for English (1033). For another base language run `node tools/build-solution.js --lang <LCID>`.
- **Change the settings** in CRM: open the web resource `mui_/modernui/modern.config.js` (Settings → Customizations → Customize the System → Web Resources), edit, save, publish. Your edit sits on top of the managed solution, so later upgrades keep it. Or keep one settings file per brand and build with `node tools/build-solution.js --config brands/contoso.config.js`.
- **Upgrade:** import the newer managed zip (raise `--version` when you build one yourself).
- **Remove:** delete the solution. The button and the web resources go with it and every user gets the stock look back.
- **Why managed:** a managed solution's top-bar button is merged with the organisation's own ribbon customisations. `ModernUI_<version>.zip` (unmanaged) is the editable source: importing an unmanaged application ribbon **replaces** the org's existing unmanaged top-bar customisations, so only import it into an org that has none.

### Install the server file

```powershell
.\deploy\Install-ModernUi.ps1 -Server crm-app-01 -DryRun                  # read-only check
.\deploy\Install-ModernUi.ps1 -Server crm-app-01,crm-app-02 -RecycleAppPool # backup -> copy modern\ -> add/upgrade the line
.\deploy\Uninstall-ModernUi.ps1 -Server crm-app-01 -RecycleAppPool         # backup -> remove the line (-RemoveFiles deletes modern\)
```

- Pass `-Credential` (or `-CredentialFile` with an `Export-Clixml`'d credential) when your own Windows account is not an admin on the server.
- Backups go to `C:\ModernUiBackup\<timestamp>` on each server, outside the web root.
- The line is inserted in place, so the script works after a CRM update changed `main.htm`. An older Modern UI line is upgraded. A `modern.config.js` already on the server is kept (it holds your settings) unless you pass `-OverwriteConfig`.
- Recycling CRMAppPool briefly interrupts every org on that server. Do it only if a normal refresh doesn't show the change.
- **Manual install:** copy `uclient\modern` to `CRMWeb\uclient\modern`. In `CRMWeb\uclient\main.htm`, add the line from `uclient\modern\INJECT.txt` just before `<!-- css -->`. Keep the file's UTF-8 BOM.

**Per user, either install:**
- `#modernui=off` at the end of the address gives the stock look in that tab; `#modernui=on` brings Modern UI back. Use `#`, not `?`: CRM's parameter filter answers an unknown `?modernui=` on main.aspx with an error page.
- Appearance → **Use the classic look** turns it off in that browser. While it is off, a **Use the new look** button at the bottom of the site map turns it back on (both installs).

## See it without installing anything

**Browser console.** Open any app page (`main.aspx?appid=…`), press F12, go to **Console**, paste the whole of `preview/ModernUI-console-preview.js` and press Enter. Chrome and Edge may first ask you to type `allow pasting`. Reloading the page brings the stock look back. Rebuild the file after editing with `node tools/build-console-preview.js`.

**Preview harness** (a real browser that behaves like an installed copy, see [Testing](#testing-read-only)):

```powershell
$env:MODERNUI_ORG_URL = 'https://<server>/<org>'
.\tools\Preview-ModernUi.ps1 -AppId <app id> -Headed -KeepOpen               # as the server-file install
.\tools\Preview-ModernUi.ps1 -AppId <app id> -Solution -Headed -KeepOpen     # as the solution install
```

## What users get

- **A different layout, not a reskin.**
  - The top bar and the sidebar are one continuous "chrome"; every page floats in a rounded panel inside it.
  - The selected site-map item is a raised pill with an accent marker.
  - Tabs are pills, header fields are chips, the business process flow is a stepper in the accent colour.
  - Form section focus mode: the expand button fills the main content panel while keeping the site map and top bar usable; restore with the same button or Escape. Disable with `features.sectionFocus: false`.
  - The app selector is a rounded pill; the area switcher is a card.
  - `layout: 'flat'` in the settings gives an edge-to-edge page instead (an admin choice; users cannot change it).
- **Typography.** Vazirmatn (Latin + Persian/Arabic) by default, with its metrics matched to Segoe UI so the client's own layout keeps its line boxes.
  - The **font picker** offers Vazirmatn and Inter (built in), Segoe UI, and the fonts found on the computer: common Windows fonts and Persian fonts such as Tahoma, Calibri, IRANSans, B Nazanin. *More fonts on this computer…* lists every installed font (Chrome and Edge ask permission once). Persian text falls back to Vazirmatn when the chosen font has no Persian letters.
  - The font applies to every text: the client's CSS (every text font, not only Segoe UI), form fields, inline styles, and same-origin embedded pages such as HTML web resources and classic pages (`features.fontEverywhere`). Icon fonts and code fonts keep theirs.
- **Design system.** OKLCH tokens drive canvas, surfaces, text, borders, accent, semantic colours, radius, elevation and motion. One hue number rebrands everything.
- **Light, dark and system themes.** Dynamics' own CSS (Fela, Fabric, the Wijmo grid, controls, `Styles.css`) is re-pointed to the tokens at runtime, so dark mode covers the whole app. Switching theme plays a circular reveal from the toggle (or a fade, or nothing: `themeTransition`).
- **Dark embedded pages.** Optional dark mode for HTML web resources and other pages in iframes that have no dark style of their own (smart invert that keeps images and videos as they are). Users switch it in Appearance; admins set the default with `forceDark`.
- **Accent per user and per app.** Eight presets (add your own), a colour picker for any colour, and `apps` gives each app its own colour. A picked colour is used exactly, in light and dark: buttons, selected items, the process bar, the letter tiles. Hover and tint shades are mixed from it. Text on it is white or near-black, whichever reads better. Links and the focus ring use it too, unless text in that colour would be unreadable on that theme's background (navy text on dark, yellow text on white); then they use the nearest lighter or darker shade of the same colour.
- **Appearance panel (theme designer).** Theme, accent, density, font, motion (Full, Reduced, or System: the computer's "reduce motion" setting, which Remote Desktop and Windows with Animation effects off turn on), dark embedded pages and the **CRM language**: it lists the languages enabled on the organisation and changes the user's UI language (then reloads). Each item can be locked with `userCanChange`.
- **Command palette (Ctrl+K / Ctrl+Shift+P).** Recent records, every site-map entry of the app, live record search in the current table (Web API), actions (new, refresh, home, back, advanced find, settings, theme, density, accent, dark embedded pages).
  - *Open this page in the classic interface* opens the same record, list or dashboard in the legacy web client in a new tab: the same deep link without the app, plus `forceClassic=1`.
  - *Open this page in the standard Unified Interface* opens it in a new tab without Modern UI, for that tab only; the address is unchanged.
  - Turn either off with `features.openInClassic` / `features.openInStandard`.
- **Look up more records.** Every lookup's dropdown ends with *Look up more records*. It opens the classic lookup dialog (Look for, Look in, Search, Show Only My Records, the view's columns, paging, New, Add, Cancel, Remove Value) in a modal, restyled with the theme, dark mode included.
  - The dialog gets the field's tables, its default view, the text typed so far, and single or multiple selection (activity party fields).
  - It also gets the form's own custom filters. Form scripts add these in the field's PreSearch event, and they apply in the dialog as they do in the dropdown.
  - Add fills the field and fires its OnChange, Remove Value clears it, Cancel leaves it as it was.
  - New opens the table's quick create form and fills the field with the saved record. Tables without quick create open a new window, as classic did.
  - Turn it off with `features.lookupMore: false`. Scripts can open it too: `ModernUI.openLookup('<control name>')`.
- **Other.** `/` focuses the grid search box, page-enter motion (honours *reduce motion*), comfortable and compact density, thin scrollbars, self-hosted fonts (no outside CDN), English and Persian texts, right-to-left aware.
- **Phones and tablets, nothing left out.** Tested with real device emulation (mobile browser, touch, pixel ratio) on phones from 320 px wide, landscape phones, tablets in both orientations, light and dark, left-to-right and right-to-left. This client build keeps its desktop layout and narrows it (form factor 1); Modern UI follows it:
  - **Top bar:** search, theme and Appearance stay on screen next to the client's own icons, in room reserved inside the top bar. The client lays its own items out around them; a long app name shortens with an ellipsis. On a narrow top bar there is one search button: the palette also opens the client's search page (*Search records*, and *Search all records for …* while typing). Phones show the logo without the brand name. Under 400 px the theme switch moves into Appearance, which has it.
  - **Search** (the palette) fills the screen and stays above the on-screen keyboard. It has a close button, since phones have no Esc key.
  - **Appearance** is a bottom sheet with a backdrop. Tapping the backdrop or the close button closes it, and the tap never reaches the page underneath.
  - **Touch:** 40 px or larger targets in the top bar and command bars, press feedback instead of hover states that would stick after a tap, no keyboard hints, no tap flash. The full-screen search and the sheet keep clear of the notch and the home bar (safe areas).
  - **iPhone / iPad Safari:** fields get 16 px text on screens up to 767 px, because Safari zooms into smaller text when a field is focused. The tests run Chrome's engine with phone emulation; this Safari-only rule has not been checked on a real iPhone.
  - Command bars re-measure after every size, font or density change, so buttons never pile up.

## Settings (`modern.config.js`)

Every value is optional; the file documents each one. The main groups:

```js
window.ModernUIConfig = {
  enabled: true, enabledOrgs: ['*'], disabledOrgs: [], enabledApps: ['*'], disabledApps: [],
  rollout: 'everyone',                 // or 'opt-in': users turn it on themselves (pilot on a shared org)
  brand: { name: 'Dynamics 365', initial: '', logoUrl: '', logoBackground: 'auto', pageTitleSuffix: '' },
  theme: { mode: 'system', accent: 'indigo', accentHue: null, accentChroma: null, density: 'comfortable',
           layout: 'inset', chrome: 'surface', font: 'vazirmatn', radius: 1, motion: 'full',
           themeTransition: 'reveal', forceDark: 'off', aliasColors: [], autoAliasOrgTheme: true },
  accents: { indigo: { h: 268, c: 0.17, en: 'Indigo', fa: 'نیلی' }, /* … */ },
  apps: { 'MyApp': { accent: 'teal' }, 'LegacyApp': { disabled: true } },
  userCanChange: { theme: true, accent: true, density: true, font: true, motion: true,
                   forceDark: true, language: true, classic: true },
  language: 'auto', strings: { en: { search: 'Find…' } },
  features: { commandPalette: true, topBarSearch: true, themeToggle: true, appearancePanel: true,
              recordSearch: true, recentRecords: true, slashToSearch: true, pageTransitions: true, splash: true },
  themeFrames: ['#AppLandingPage'],
  extensions: []
};
```

- **The org theme's colours** (Settings → Themes): with `autoAliasOrgTheme` the runtime reads the default Theme record, and colours near its hues follow the accent. Add more in `aliasColors`.
- **Branded top bar:** `chrome: 'brand'` gives an accent-tinted chrome instead of the neutral one.
- **Logo:** `brand.logoUrl` is a square SVG/PNG; a plain file name (`'logo.svg'`) means a file next to modern.js. With `logoBackground: 'auto'` the logo tile, the loading screen's tint and its progress bar take the colour of the logo's corners (a logo with its own background looks seamless); set a CSS colour, or `'none'` for the plain surface. The logo an organisation theme sets for the navigation bar (Settings > Customizations > Themes) is not shown: the tile and `brand.name` take its place.
- **Per-page CSS hooks:** `<html>` carries `data-m-page` (dashboard, entitylist, entityrecord …), `data-m-etn`, `data-m-theme`, `data-m-density`, `data-m-layout`, `data-m-host` (`solution` / `server` / `preview`).
- **Extensions** (your own CSS/JS per app, page or table):

```js
extensions: [{
  name: 'account-banner',
  when: { app: 'MyApp', page: 'entityrecord', etn: 'account' },
  css: '.m-on [data-id="form-header"] { background: var(--m-accent-soft) !important; }',
  onEnter: function (ctx, M) { /* ctx = { appId, page, etn, id, theme }; Xrm is available */ },
  onLeave: function (ctx, M) { }
}]
```

- **Runtime API:** `ModernUI.setTheme('dark')`, `setAccent('teal')` or `setAccent('#0f7b6c')`, `setDensity('compact')`, `setPref('forceDark', 'on')`, `openPalette()`, `openAppearance()`, `openLookup('<control>')`, `register({...})`, `addCommand({ title, icon, run })`, `on('page' | 'theme' | 'ready', fn)`, `tokens()`, `relayout()`, `enable()` / `disable()`, `diag()` (a report to send when something looks wrong: `copy(ModernUI.diag())` in the browser console), `reset()` (forgets this browser's Modern UI choices and remembered data, then reloads).
- **Your HTML web resources** keep their own styles. To make one match the app, add:
  `if (parent.ModernUI && parent.ModernUI.adoptInto) parent.ModernUI.adoptInto(document);`
  It gives the page the tokens (`var(--m-accent)` …), the fonts and the current theme, and follows theme switches.

## Folder layout

```
uclient/modern/          the product: modern.config.js, modern.js, modern.css, fonts/, INJECT.txt
uclient/main.htm         the server's main.htm + the one line (server-file install)
solution/                loader.js + icon.svg (solution-only parts)
dist/                    built solutions + web resources (node tools/build-solution.js)
preview/                 paste-into-console preview (node tools/build-console-preview.js)
deploy/                  server-file install / uninstall scripts
tools/                   test harness, all-apps suite, tours, probes
original/                untouched copy of the server's uclient folder, for comparison - never edit
```

## How it works (for maintainers)

1. The runtime starts from `main.htm` (server file) or from the top-bar enable rule (solution). It exits and leaves Dynamics untouched when the org or app isn't enabled, the browser lacks OKLCH / `:has()` support (older than Chrome/Edge 111), or the user turned it off. Errors inside are caught.
2. **Stylesheet remapper.** It walks every same-origin stylesheet and patches `CSSStyleSheet.insertRule` (Fela and Fabric add rules through it), and watches new `<style>`/`<link>` elements. Each colour declaration is classified by property, lightness and hue and replaced with a token: Dynamics blues → accent, greys → surface/text/border, the navy header → chrome, error reds → danger. Every text font (icon and monospace fonts excepted) becomes `var(--m-font)`. High-contrast rules are skipped.
3. `modern.css` shapes components through stable hooks only (`data-id`, `id`, ARIA roles), never Fela's generated class names. It never changes widths inside command bars (the client measures them to decide what goes into the overflow menu), and after anything that changes sizes the runtime asks the client to re-measure.
4. The palette, the appearance panel and the top-bar tools live outside React's tree, so re-renders never remove them. They hide while a modal dialog is open.

## Known limits

- Legacy classic dialogs, report viewers and other cross-origin iframes are not restyled (dark embedded pages can still darken them).
- Choices (theme, accent, density, recent records) are stored per browser, not per user across devices. The language choice is a CRM user setting and follows the user.
- Right-to-left: this client build only mirrors the layout for Hebrew and Arabic users. The RTL design was tested by emulating a mirrored Persian session.
- The solution install shows the stock look for a moment on a full page load, until the top bar is drawn.

## Testing (read-only)

```powershell
$env:MODERNUI_ORG_URL = 'https://<server>/<org>'
.\tools\Test-ModernUi.ps1                                            # every app: stock + modern light + modern dark -> report.html
.\tools\Test-ModernUi.ps1 -Runs solution-light,solution-dark         # the same through the solution loader
.\tools\Test-ModernUi.ps1 -Runs modern-light-rtl                     # mirrored (right-to-left) session
.\tools\Test-ModernUi.ps1 -Runs solution-light-phone,solution-dark-tablet   # device emulation; also -iphone, -iphone-se, -phone-landscape, -tablet-landscape, -ipad
.\tools\Preview-ModernUi.ps1 -AppId <id> -Solution -Device phone -Steps "@tools\tours\phone.txt"   # top bar, palette, Appearance sheet, site map, list, record by touch
.\tools\Preview-ModernUi.ps1 -AppId <id> -Steps "@tools\tours\interactions.txt"   # menus, dialogs, pickers, BPF, quick create, apps page, sizes
.\tools\Preview-ModernUi.ps1 -AppId <id> -Solution -Steps "@tools\tours\solution.txt"
```

- The all-apps suite reads the org's app list and opens, per app, the home page, the first site-map entries and the first records of the first lists. Every page is screenshotted and checked against the stock run: Modern UI errors, truncated or clipped text, top-bar overlaps, and in dark mode anything still painting light colours. `report.html` shows stock and modern side by side.
- **Nothing is written.** Every opened record gets a save blocker (autosave included), dialogs are cancelled, only a browser's "leave page?" prompt is accepted.
- `-Solution` / `solution-*` runs behave like the installed solution: they serve `dist/webresources` and run `loader.js` in the top bar's ribbon frame, as the button's enable rule does. Build first with `node tools/build-solution.js`.
- `-Device` / `--device` emulates the real device (mobile user agent, touch, pixel ratio, viewport), not just a narrow window. Tours can `tap:`, `taptext:`, `tapxy:` and `swipe:`. On narrow screens the suite opens the site map from the menu button and opens records from the list cards.
- The tours contain record ids from a test org; replace them with records of yours.
- The tools sign in with a cached credential (`~/.dataverse/ifd.cred`, an `Export-Clixml`'d PSCredential) and need Playwright (`-PlaywrightPath`).

## Licences

Modern UI is MIT licensed — see [LICENSE](LICENSE).

Fonts: Vazirmatn and Inter, SIL Open Font License (`uclient/modern/fonts/OFL-*.txt`). Icons adapted from Feather Icons (MIT).
