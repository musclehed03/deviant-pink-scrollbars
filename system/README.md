# Deviant Pink Scrollbars™ — system windows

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

## Windows, macOS, KDE, Firefox

See [PLATFORMS.md](PLATFORMS.md) — one uniform layer everywhere each OS
honestly allows: Windows gets finger-sized classic bars via
`windows/Set-DeviantScrollbars.ps1` (size is a real setting, color is not
themeable), macOS gets always-visible bars via `macos/install.sh`, KDE via
System Settings, and the extension carries the pink bars across every
browser on every desktop OS.

By Sonja Kelley · Dollhouse Deviants — https://dollhousedeviants.com
