# dsh-skin-glass-veil

A skin for the DeepSeek Harness web UI: a full-screen wallpaper under the whole
interface, frost on the sidebars, the composer card and the floating surfaces, a
theme switch and two slider tools in the sidebar footer.

- Client half only (`client.js`): theme-token overrides, one stylesheet, and one
  slot registration into `sidebar.footer.action`.
- Wallpapers in `assets/`: the light scheme uses `wallpaper-light.webp`, the dark
  scheme uses `wallpaper-dark.webp`.
- **Theme switch** (its own strip at the top of the footer): `toggle-dark.png`
  while the dark scheme is on, `toggle-light.png` in the light scheme. One click
  writes the opposite preference through `ctx.theme.setTheme('light' | 'dark')`,
  so it also persists in Settings > Appearance and swaps the wallpaper.
  `scripts/key_toggle.py` locates the inner knob, crops each render to a band of
  a fixed knob-to-height ratio and trims the margin, so both knobs project at the
  same size at the same CSS height. The light render reads as the larger switch
  because its pill is fatter around the same knob.
- **Brightness** slider: 30–150 %, default 100 %, writes
  `--skin-veil-brightness` on `body`, stored under
  `dsh-skin-glass-veil:brightness`.
- **Panel transparency**: a button that expands one slider per region, 0 %
  (opaque) to 100 % (fully transparent):

  | Region | Surface it paints | CSS variable | Default |
  |---|---|---|---|
  | Main area | `--dsw-alias-bg-base` | `--gv-ground-veil` | 43 % |
  | Left sidebar | `--dsw-specific-sidebar-fill` | `--gv-sidebar-veil` | 58 % |
  | Right sidebar | the `.rightbarCol` pane; `--dsw-alias-bg-base` is rebound to transparent inside it | `--gv-layer-veil` | 40 % |
  | Composer | `--dsw-specific-input-major` | `--gv-input-veil` | 41 % |
  | Menus | `--dsw-menu-surface-fill`, `--dsw-specific-menu` | `--gv-menu-veil` | 32 % |

  The surface tokens are
  `rgb(var(--gv-<region>-rgb) / calc(1 - var(--gv-<region>-veil) / 100))`, so the
  palette half stays per-theme and only the alpha moves. Values persist under
  `dsh-skin-glass-veil:veil:v2`. **Reset** restores every default.
  `--dsw-alias-bg-layer-1` is deliberately *not* slider-driven: it is the host's
  shared secondary-surface token and paints unrelated rows and popovers.
- **Frost follows the fill**: each region's `backdrop-filter` is
  `blur(26px * remaining) saturate(100% + 50% * remaining)`, resolving to `none`
  at 100 %. A fixed frost would leave a fully blurred pane at 99 % and make the
  last step look like a jump.
- **The window shell is not the sidebar**: on Windows the host paints `.frame`
  and its caption row from `--dsw-specific-sidebar-fill`. The skin keeps the
  shell transparent and gives the caption the main-area glass, so the left
  sidebar slider never moves the window chrome, and a fully transparent sidebar
  reaches the raw wallpaper instead of a filled plate.
- Frost targets the host's CSS-module local names (`_sidebarCol`,
  `_rightbarCol`, `_composerSeat`, `_card`).

Install the bundle, keep the `skin-glass-veil` row enabled, and switch Appearance
in Settings to see the other wallpaper.
