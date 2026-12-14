#!/bin/sh
# Remove Deviant Pink system scrollbars; your own gtk.css stays.
set -eu
for ver in gtk-3.0 gtk-4.0; do
  cfg="$HOME/.config/$ver"
  rm -f "$cfg/deviant-pink-scrollbars.css"
  if [ -f "$cfg/gtk.css" ]; then
    grep -v "deviant-pink-scrollbars.css" "$cfg/gtk.css" > "$cfg/gtk.css.tmp" || true
    mv "$cfg/gtk.css.tmp" "$cfg/gtk.css"
  fi
  echo "removed: $cfg (overlay-scrolling setting left as-is; backups kept)"
done
