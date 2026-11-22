# Changelog

Every release has a GitHub release with its files:

- `ModernUI_<version>_managed.zip`: the solution to import (recommended);
- `ModernUI_<version>.zip`: the unmanaged solution;
- `ModernUI-<version>.zip`: the full package (README, both solutions, server-file install, console preview).

`dist/` in the repository always holds the latest release only.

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
