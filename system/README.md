# Deviant Pink Scrollbars — system windows

The browser extension covers web pages. This covers your **system windows**
(file manager, text editor, settings, every GTK app) so the whole desktop
feels the same: 56px finger-sized pink bars with big arrow buttons, always
visible, vertical and horizontal.

## Install (Linux, GTK 3/4 — Mint, Ubuntu, Debian, Fedora, Arch…)

```sh
git clone https://github.com/musclehed03/deviant-pink-scrollbars
cd deviant-pink-scrollbars/system
./install.sh
```

Then restart your apps (or log out and back in). The installer:

- copies `deviant-pink-scrollbars.css` into `~/.config/gtk-3.0/` and
  `~/.config/gtk-4.0/` and `@import`s it from your `gtk.css`
  (your own CSS is backed up, never overwritten),
- turns **overlay scrolling off** (`gtk-overlay-scrolling=false`, plus the
  Xfce/GNOME/Cinnamon switches) — overlay mode hides the bar until you
  hover, which is exactly what we're fixing.

Undo any time with `./uninstall.sh`.

## Make it yours

Edit the copied CSS: `#d6336c` is the thumb, `#FF1E89` the hover,
`56px` the bar width. Bring your own hex, same as the extension.

## Other desktops

- **KDE Plasma**: scrollbar size lives in System Settings → Appearance;
  set a wide scrollbar there and use the extension for browsers.
- **Windows / macOS**: neither lets apps restyle system scrollbars
  globally. The browser extension still gives you the uniform bars on
  every web page, which is where most scrolling happens.

By Sonja Kelley · Dollhouse Deviants — https://dollhousedeviants.com
