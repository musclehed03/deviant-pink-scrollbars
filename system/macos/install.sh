#!/bin/sh
# Deviant Pink Scrollbars - macOS system windows
# macOS does not allow recoloring system scrollbars, but you can make them
# always visible instead of appearing only while scrolling.
set -eu
defaults write NSGlobalDomain AppleShowScrollBars -string "Always"
echo "Scroll bars set to Always show. Restart apps to see it."
echo "Undo: defaults delete NSGlobalDomain AppleShowScrollBars"
echo "For the pink finger-sized bars in your browser, install the extension."
