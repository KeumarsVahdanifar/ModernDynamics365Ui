# Changelog

Every release has a GitHub release with its files:

- `ModernUI_<version>_managed.zip`: the solution to import (recommended);
- `ModernUI_<version>.zip`: the unmanaged solution;
- `ModernUI-<version>.zip`: the full package (README, both solutions, server-file install, console preview).

`dist/` in the repository always holds the latest release only.

## 1.7.0

- **Section focus mode.** Use the expand button in a form section header (or above an unlabelled section) to fill the main content panel. The top bar and site map remain accessible; click the restore button or press Escape to return. Native controls stay in their original DOM, including unsaved field values and embedded web resources. Focus mode tracks available space as the browser or site map changes size, and closes when moving to another record or page. Set `features.sectionFocus: false` to disable it.

## 1.6.5

- **Related menu scrolling.** Long lists of related records can scroll within the native flyout height instead of being clipped.
- **Area switcher.** Single-line area labels no longer show unintended individual scrollbars; the menu itself remains scrollable.

## 1.6.4

- **No picture: the placeholder takes the accent.** On a record of a table with entity images enabled, when no image is set the form-header placeholder (the initials avatar) now uses the Modern UI accent as its background and the matching on-accent text colour, instead of the table's own colour. It follows the accent everywhere - theme switch, accent swatch or a picked `#rrggbb`.

## 1.6.3

- **The organisation theme's logo is hidden.** A navigation bar logo set in the org theme (Settings > Customizations > Themes) drew, faded, between the Modern UI tile and the name. Everything inside the home button is now hidden; the tile (`brand.logoUrl` or the initial) and `brand.name` replace it, on every page and on the apps page.
- Test tools: applogo probe (every image in the top bar, where it sits, whether it shows).

## 1.6.2

- **Open this page in another interface** (command palette, Ctrl+K):
  - *Open this page in the classic interface*: the same record, list or dashboard in the legacy web client, in a new tab (the same deep link without the app, plus `forceClassic=1`; checked on a record, a list view and the dashboards).
  - *Open this page in the standard Unified Interface*: the same page in a new tab without Modern UI, for that tab only. The address stays unchanged; the tab gets its "off" mark before the page loads.
  - Each can be turned off: `features.openInClassic`, `features.openInStandard`. A command that is off is not shown.
- **Fixed: `?modernui=off` / `?modernui=on` gave an error page.** CRM's parameter filter rejects unknown `?parameters` on main.aspx. The switch now goes after `#`: `#modernui=off` (that tab) and `#modernui=on`. README, settings comments and the install script message are updated.
- The palette shows up to 11 actions before you type (was 9).
- Test tools: palitems, popups (opens the new tabs and inspects them), classicpage probes.

## 1.6.1

- **Dark mode contrast.**
  - Sections now stand clearly apart from the page behind them: page 0.155 → cards 0.225 (OKLCH lightness), with a faint top edge.
  - Card borders and dividers are lighter (0.295), and so are borders (0.36).
  - Secondary and muted text are brighter (0.85 / 0.72).
- **Apps page without the delay.** The apps page (`#AppLandingPage`) is themed the moment its document exists, not after it has fully loaded and the next periodic check (about 1 s instead of 2.4–2.8 s). It stays hidden until its theme stylesheet has loaded, at most 1.5 s, so the stock look never flashes.
- **Business process flow box:** no thin line at the edge. The gradient now also covers the box's transparent border instead of repeating under it.
- **Timeline "Get started" picture** (`#svg_getStartedWall`): its white square follows the surface (no white block in dark mode), and its plus follows the accent.
- **Area switcher** lines up with the bottom of the floating page. Its strip grows by the page gap, and the site map above still scrolls to its last item (checked on a 26-item area).
- Test tools: layers, bpfbox, timeline / findtimeline, appsrec (apps page timing and frames) and areasw probes.

## 1.6.0

- **Font picker.** Appearance → Font is a list:
  - Vazirmatn and Inter (built in);
  - Segoe UI and the fonts found on this computer (common Windows fonts, and Persian fonts such as Tahoma, IRANSans, B Nazanin);
  - *More fonts on this computer…*, which lists every installed font (Chrome and Edge ask permission once).

  A sample line shows the choice. Persian text falls back to Vazirmatn when the chosen font has no Persian letters. Admins can also set `theme.font` to any installed font's name.
- **The font applies to every text.**
  - Every text font in the client's CSS follows the choice, not only Segoe UI.
  - So do form fields, inline `font-family` styles, and same-origin embedded pages: HTML web resources and classic pages, only their fonts (`features.fontEverywhere`, on by default).
  - Icon fonts and monospace (code) fonts keep theirs.
  - Checked on a form, a list and an HTML web resource: every visible text uses the chosen font.
- **Layout is no longer a user choice.** The page is always floating; `theme.layout` stays an admin setting. An earlier user choice of Flat is ignored.
- Motion keeps Full / Reduced / System.
- Test tools: fontcheck probe (the font of every visible text, frames included).

## 1.5.2

- **Animations off without telling you.** When the computer asks for less motion, Modern UI turned every animation off, even with Motion set to Full. Browsers report this when Windows has Settings > Accessibility > Visual effects > Animation effects off (common on Remote Desktop and virtual machines). The theme switch was then instant.
  - Motion now has **Full**, **Reduced** and **System**. System, the default, follows the computer, and the panel says so when the computer is what turns animations off. Full keeps animations whatever the computer asks.
  - A change of the computer's setting applies at once.
- `ModernUI.diag()` reports the motion choice, the computer's setting and whether animations run.
- Test tools: `-ReducedMotion`.

## 1.5.1

- **Picked colours are exact.** A `#rrggbb` accent (the colour picker, `theme.accent`, `apps.<app>.accent`, `setAccent()`) is now used as-is in light and dark. Before, only its hue and colourfulness were kept, so dark colours came out lighter.
  - Hover and tint shades are mixed from the colour itself.
  - Text on it, and the letter tiles, are white or near-black, whichever reads better.
  - Links and the focus ring use the colour unless text in it would be unreadable on that theme. Then they use the nearest readable shade of the same colour.
  - Embedded themed pages (the classic lookup dialog, the apps page) get the same colours.
  - The preset swatches are unchanged.
- `ModernUI.diag()` now also lists:
  - the last theme switches: reveal, fade or instant, start and finish times, why one was skipped;
  - the data this browser keeps;
  - how many of the client's colour rules follow the theme;
  - the rendered accent.
- `ModernUI.reset()`: forgets this browser's Modern UI choices and remembered data (theme, accent, recent records, org colours, logo colour) and reloads. It shows whether a problem comes from stored data, without a new browser profile.
- Test tools: theme-switch screencast recorder (vtrec), fingerprint, accent-exact and diag probes.

## 1.5.0

- **Any accent colour.** The accent row in Appearance ends with a colour picker. The theme follows live while the picker is open. The colour's hue and colourfulness drive every accent token, and the theme keeps the lightness for readable text. `theme.accent`, `apps.<app>.accent` and `setAccent()` take `#rrggbb` too.
- **Turn it back on from the site map.** While a user has the classic look on (or has not opted in under `rollout: 'opt-in'`), *Use the new look* sits at the bottom of the site map. It works with both installs, and becomes an icon when the site map is collapsed.
- **Logo colour.** The logo tile takes the logo's own background colour, read from the image's corners (`brand.logoBackground: 'auto'`, a CSS colour, or `'none'`). This applies to the tile on the loading screen and in the top bar, and to the loading screen's tint and progress bar. The colour is remembered, so the next loading screen has it at once. A relative `logoUrl` (`'logo.svg'`) now means a file in the Modern UI folder.
- **Theme and accent switches are reliable.**
  - A switch made while the previous one is still animating finishes that one first. Before, the first one's cleanup cut the second one's animation off.
  - The new look is captured with CSS transitions off, so the reveal shows final colours, not colours half-way through a transition.
  - Keyboard presses reveal from the button.
  - The "app default" accent animates like the others.
- **Grids drawn in full.** A Wijmo grid (subgrid or list) that holds more rows than it has drawn, because its box grew after it rendered, is redrawn with the same data and nothing fetched again. Each redraw is logged to the console (`[ModernUI] grid … redrawn`).
- `ModernUI.diag()`: a JSON report (version, browser, window, settings, each grid's rows, drawn range and height, redraws) for problem reports. Run `copy(ModernUI.diag())` in the console.
- Test tools:
  - `-Channel msedge`.
  - `-BrowserProfile <dir>`: a profile kept between runs (warm caches).
  - `-ModernDir <dir>`.
  - wjgrid, sitemapdom and v15 probes.

## 1.4.4

- Server-file install: browsers could keep running an older modern.js after an update. Every release zip gave the files the same date, IIS builds its ETag from the file date, so a browser re-checking its cached copy was told it was still current. Now:
  - the main.htm line asks for modern.js?v=<version> and modern.config.js?v=<version> (kept in step by the release build), so each release is fetched once;
  - zip entries carry the build time;
  - Install-ModernUi.ps1 stamps the copied files with the current time.
- Test tools: throttle, dropone (a list that grows on its next refresh), --usersettings, --dpr, subgrid and IntersectionObserver probes.

## 1.4.3

- Classic lookup dialog: the search button sits inside the search box, at its end.

## 1.4.2

- Classic lookup dialog: the footer buttons sit off the bottom edge, and the search button next to the search box is a full-size icon.

## 1.4.1

- "Look up more records" sits a little higher in the dropdown (no longer against its bottom edge) with a larger search icon.

## 1.4.0

- **Look up more records.** Every lookup's dropdown ends with *Look up more records*. It opens the classic lookup dialog in a themed modal (light, dark, phones): Look for, Look in, Search, Show Only My Records, the view's columns, paging, New, Add, Cancel, Remove Value.
  - The dialog gets the field's tables, default view and typed text, and single or multiple selection.
  - It also gets the form's PreSearch custom filters, passed the way the classic lookup passes them.
  - Add fills the field and fires its OnChange, Remove Value clears it, Cancel leaves it unchanged.
  - New uses the table's quick create form, and the saved record fills the field.
  - New setting `features.lookupMore`, and new API `ModernUI.openLookup(control)`.
- Fixed: the error dialog's OK button was white text on a white button in light mode.
- Fixed: the quick create Cancel button was square (its id has a number suffix).

## 1.3.0

- Phones and tablets with nothing left out:
  - search, theme and Appearance stay on the top bar next to the client's icons, and the app name shortens with an ellipsis;
  - one search button on narrow top bars;
  - full-screen search, Appearance as a bottom sheet;
  - touch sizes, no sticky hover, iOS field zoom avoided, safe areas.
- All widths:
  - top-bar buttons centred;
  - no box around the form back button;
  - one-surface dashboard header;
  - the Appearance popover stays on screen.
- Test tools: device emulation (`-Device phone|tablet|…`), touch steps, phone suite runs.

## 1.2.1

- Dark mode: form notifications readable (amber / green / pink tints follow the theme).
- The record set navigator no longer scrolls the page up.
- The page title suffix is applied on load, with a separator.

## 1.2.0

- Solution install: a managed solution whose top-bar button enable rule loads the runtime. The server-file install stays available.
- Settings in a separate file (`modern.config.js`).
- Appearance:
  - language switch;
  - "dark embedded pages";
  - theme reveal animation;
  - generic branding (logo, name, title suffix).
- Fixes: area switcher, section gap, command bars, app pill, save icon, long site-map labels.

## 1.1.0

- Integrated chrome and a floating page panel, pill tabs, header chips, Vazirmatn with Segoe UI metrics, the apps page, accent-coloured business process flow, all-apps UI test suite.

## 1.0.0

- First version: one line in `main.htm`, the console preview, deploy scripts and tools.
