# Uniform UX on every platform

One scrollbar everywhere you scroll. What each platform honestly allows:

| Platform | Browser bars | System windows |
|---|---|---|
| **Linux (GTK)** | Extension (Chrome/Brave/Edge) | Full pink theme, 56px + arrows — `system/install.sh` |
| **Windows** | Extension (Chrome/Brave/Edge) | Finger-sized classic bars (size is a real Windows setting; color is not themeable) — `system/windows/Set-DeviantScrollbars.ps1` |
| **macOS** | Extension (Chrome/Brave/Edge) | Always-visible bars (Apple does not allow recoloring) — `system/macos/install.sh` |
| **KDE Plasma** | Extension | Wide bars via System Settings → Appearance |
| **Firefox** | Port planned (same code, AMO listing) | Same as your OS above |
| **Android / iOS** | No extension support in mobile browsers | OS-controlled; nothing to install |

The extension is the uniform layer: same pink, same size, same settings,
same RTL-aware direction on every web page on every desktop OS. The system
installers close the gap for native windows as far as each OS permits —
and say so plainly where the OS says no.
