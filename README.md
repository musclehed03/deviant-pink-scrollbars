<p align="center"><a href="https://github.com/musclehed03"><img src="assets/card.png" alt="Deviant Pink Scrollbars — Sonja On Fire, Coder, Dev Girl, Dollhouse Deviants" width="720"></a></p>

<p align="center"><a href="https://github.com/musclehed03">github.com/musclehed03</a> · <a href="https://dollhousedeviants.com">dollhousedeviants.com</a></p>

## Where do I get it?

Easiest way: get it from your own browser's store. One tap and it installs itself — and it keeps itself up to date, too.

- <img src="assets/logos/googlechrome.svg" width="20" alt=""> **Google Chrome** — [Get it on the Chrome Web Store](https://chromewebstore.google.com/detail/deviant-pink-scrollbars/ikgmjjfoekgnbaeblokbibfggbpbinpa) — on Brave? Brave uses the Chrome Web Store too, same link.
- <img src="assets/logos/firefox.svg" width="20" alt=""> **Firefox** — [Get it on Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/deviant-pink-scrollbars/)
- <img src="assets/logos/microsoftedge.svg" width="20" alt=""> **Microsoft Edge** — [Get it on Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/deviant-pink-scrollbars/lpmjjdeeepnjpakemnkdndiflipjdmca)
- **Install it by hand** — [download the .zip from GitHub](https://github.com/musclehed03/deviant-pink-scrollbars/releases/download/v2.5/deviant-pink-scrollbars-v2.5.zip) — fair warning, that's the older 2.5 version. The stores above have the newest one.

It costs nothing and collects nothing. No account, no sign-up — just tap Get in your store and you're done.

# Deviant Pink Scrollbars™

A finger-sized scrollbar for Chromium browsers (Brave, Chrome, Edge), built for touchscreens where the native scrollbar is too thin to grab, drags too fast to read, flickers, or snaps the wrong way at the edges.

## What it does

- Hides the native scrollbar and draws a 50px pink track, thumb, and arrow buttons at the right edge of every web page.
- Dragging the thumb moves the page at **half the native speed**, so slow drags stay readable on long pages.
- Arrow buttons step the page up/down.
- Works on normal pages and on inner-panel scrollers (chat apps), including reversed (`column-reverse`) chat layouts.
- The strip stops short of the bottom of the screen so it never covers chat input buttons.
- A gutter is reserved on the scroller, so the strip never covers readable text — even in a resized/narrow window.
- A horizontal twin appears along the bottom only when content overflows sideways (resized/narrow windows), with the same gutter rule so it never covers text. **The horizontal bar exists because of Day** — Sonja's girlfriend, who was trying to scroll a movie cast list on the Toshiba and asked where the bottom scrollbar was. She doesn't speak "computer language" (her words), but she knows how to use a UI when the parts are there — and they weren't. You never know where your inspiration will lie. ❤️
- Swipe-to-scroll and pinch-zoom on the page itself are untouched.

## Settings (Sensory Suite)

Open the extension's options page (browser extensions page → Deviant Pink
Scrollbars → Details → Extension options) for Dollhouse Deviants™ Sensory
Suite controls: master/vertical/horizontal/arrows on-off (off restores the
native bar), width 24–64px, drag speed, typed color-blind palettes
(deuteranomaly, protanomaly, deuteranopia, protanopia, tritanomaly,
tritanopia, achromatopsia/monochromacy) plus grayscale, high contrast,
and a custom color picker / bring-your-own hex code,
fast tooltips with a global off switch, vertical bar right/left edge,
horizontal bar bottom/top edge, auto-hide when idle, arrow step size,
minimum thumb length, per-site pause list (native bars return there),
scroll direction Auto (right-to-left pages get a mirrored horizontal bar)
/ Normal / Opposite (natural scrolling), export/import settings, and
reset to defaults. Changes apply
to open pages immediately.

The options page also shows a local-only error log: if the scrollbar itself
errors, it's noted on your device (never sent anywhere, never recorded from
incognito) so you can copy it into a bug report.

Incognito: turn on "Allow in Incognito" in the extension's Details if you
want the bars there too — browsers leave that choice to you.

## Why

Built by Sonja Kelley (Dollhouse Deviants) on a Surface Pro 7 running Linux Mint + Brave Origin, where native scrollbar touch-drag flashed the whole page, jumped half a page at a slow drag, and snapped the wrong way when a finger slid off the glass. System-window scrollbars were fine; the browser's were not. This replaces the browser's.

## Install (manual)

1. Download/clone this repo.
2. Open `brave://extensions` (or `chrome://extensions`), enable Developer mode.
3. "Load unpacked" and select this folder.
4. Reload any already-open pages.

Note: browser-internal pages (`brave://settings`, `chrome://extensions`) cannot be styled by extensions and keep their thin native scrollbars.

## Privacy

No telemetry, no network requests, no data collection. The content script only draws the scrollbar and moves the page scroller.

## License

MIT

---
By **Sonja Kelley** · [Dollhouse Deviants](https://dollhousedeviants.com)

## Uniform UX: system windows too

Want the same big pink bars in your file manager and every system window,
not just the browser? The [`system/`](system/) folder has a one-command
Linux installer (GTK 3/4: Mint, Ubuntu, Debian, Fedora, Arch) with backup
and uninstall. Extension + system theme = one uniform scrollbar everywhere.
