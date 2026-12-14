#!/bin/sh
# Deviant Pink Scrollbars — system windows installer (Linux GTK 3/4)
# Safe: backs up anything it touches, never overwrites your own gtk.css.
set -eu
DIR="$(cd "$(dirname "$0")" && pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"

for ver in gtk-3.0 gtk-4.0; do
  cfg="$HOME/.config/$ver"
  mkdir -p "$cfg"
  cp "$DIR/deviant-pink-scrollbars.css" "$cfg/deviant-pink-scrollbars.css"
  touch "$cfg/gtk.css"
  if ! grep -q "deviant-pink-scrollbars.css" "$cfg/gtk.css"; then
    cp "$cfg/gtk.css" "$cfg/gtk.css.bak-$STAMP"
    printf '@import url("deviant-pink-scrollbars.css");\n' >> "$cfg/gtk.css"
  fi
  # Always-visible bars: overlay scrolling hides them.
  if [ -f "$cfg/settings.ini" ]; then
    cp "$cfg/settings.ini" "$cfg/settings.ini.bak-$STAMP"
  fi
  if grep -q "gtk-overlay-scrolling" "$cfg/settings.ini" 2>/dev/null; then
    sed -i 's/^gtk-overlay-scrolling=.*/gtk-overlay-scrolling=false/' "$cfg/settings.ini"
  elif [ -f "$cfg/settings.ini" ] && grep -q "^\[Settings\]" "$cfg/settings.ini"; then
    sed -i '/^\[Settings\]/a gtk-overlay-scrolling=false' "$cfg/settings.ini"
  else
    printf '[Settings]\ngtk-overlay-scrolling=false\n' >> "$cfg/settings.ini"
  fi
  echo "installed: $cfg"
done

# Xfce: the settings daemon needs its own switch.
if command -v xfconf-query >/dev/null 2>&1; then
  xfconf-query -c xsettings -p /Gtk/OverlayScrolling -n -t bool -s false 2>/dev/null || true
  echo "xfce: overlay scrolling off"
fi
# GNOME / Cinnamon.
if command -v gsettings >/dev/null 2>&1; then
  gsettings set org.gnome.desktop.interface overlay-scrolling false 2>/dev/null || true
  echo "gnome/cinnamon: overlay scrolling off"
fi

echo "Done. Restart apps (or log out/in) to see the big pink bars everywhere."
echo "Undo: ./uninstall.sh"
