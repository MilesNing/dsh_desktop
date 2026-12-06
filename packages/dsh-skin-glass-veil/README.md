# dsh-skin-glass-veil

A skin for the DeepSeek Harness web UI: a full-screen wallpaper under the whole
interface, frost on the sidebars, the composer card and the floating surfaces,
and two controls in the sidebar footer.

- Client half only (`client.js`): theme-token overrides, one stylesheet, and one
  slot registration into `sidebar.footer.action`.
- Wallpapers in `assets/`: the light scheme uses `wallpaper-light.webp`, the dark
  scheme uses `wallpaper-dark.webp`.
- **Brightness** slider: 30–150 %, default 100 %, writes
  `--skin-veil-brightness` on `body`, stored under
  `dsh-skin-glass-veil:brightness`.
- **Panel transparency**: a button that expands one slider per region, 0 %
  (opaque) to 100 % (fully transparent):

  | Region | Token it drives | CSS variable | Default |
  |---|---|---|---|
  | Main area | `--dsw-alias-bg-base` | `--gv-ground-veil` | 44 % |
  | Left sidebar | `--dsw-specific-sidebar-fill` | `--gv-sidebar-veil` | 76 % |
  | Right sidebar | `--dsw-alias-bg-layer-1` | `--gv-layer-veil` | 52 % |
  | Composer | `--dsw-specific-input-major` | `--gv-input-veil` | 54 % |
  | Menus | `--dsw-menu-surface-fill`, `--dsw-specific-menu` | `--gv-menu-veil` | 42 % |

  The surface tokens are
  `rgb(var(--gv-<region>-rgb) / calc(1 - var(--gv-<region>-veil) / 100))`, so the
  palette half stays per-theme and only the alpha moves. Values persist under
  `dsh-skin-glass-veil:veil`. **Reset** restores every default.
- Frost targets the host's CSS-module local names (`_sidebarCol`,
  `_rightbarCol`, `_composerSeat`, `_card`).

Install the bundle, keep the `skin-glass-veil` row enabled, and switch Appearance
in Settings to see the other wallpaper.
