# Deviant Pink Scrollbars™ — Firefox port

Same code as Chrome/Brave/Edge (`scroll.js`, options page, settings,
RTL-aware direction, local error log). Firefox differences, handled here:

- `firefox/manifest.json` adds `host_permissions: ["<all_urls>"]`
  (Firefox MV3 makes host access opt-in; users grant it on install)
  and `browser_specific_settings.gecko` (AMO add-on ID, Firefox 140+).
- Native-bar hiding uses `scrollbar-width: none` (already in
  `scroll.css`); the WebKit rules simply don't apply in Firefox.
- Turning one bar off in Firefox restores the native bar for both axes
  (Firefox has one `scrollbar-width` switch, not per-axis); the pink bar
  still covers the axis you kept on.
- Incognito = Private Browsing: user selects "Run in Private Windows"
  in about:addons, same by-selection rule as Chrome. Errors are never
  recorded from private pages.
- i18n is shared too: `firefox/manifest.json` uses the same
  `default_locale` + `__MSG_` keys, `build.sh` copies `_locales/` into
  the package, and the options page reads `browser.i18n` in Firefox
  (falling back to `chrome.i18n`). Language follows the browser UI.

## Build

```sh
./firefox/build.sh   # -> dist/deviant-pink-scrollbars-firefox-<version>.xpi
```

## Test / submit

- Temporary install: `about:debugging#/runtime/this-firefox` → Load
  Temporary Add-on → pick the `.xpi` (or `dist/firefox/manifest.json`).
- Public: submit the `.xpi` to addons.mozilla.org (AMO) under
  Dollhouse Deviants; source is this repo (no build step, no minification).
