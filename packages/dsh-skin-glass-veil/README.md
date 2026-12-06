# dsh-skin-glass-veil

A skin for the DeepSeek Harness web UI: a full-screen wallpaper under the whole
interface, frost on the sidebars, the composer card and the floating surfaces,
and a wallpaper brightness slider in the sidebar footer.

- Client half only (`client.js`): theme-token overrides, one stylesheet, and one
  slot registration into `sidebar.footer.action`.
- Wallpapers in `assets/`: the light scheme uses `wallpaper-light.webp`, the dark
  scheme uses `wallpaper-dark.webp`.
- The slider writes `--skin-veil-brightness` on `body` (30–150%, default 100) and
  remembers it in `localStorage` under `dsh-skin-glass-veil:brightness`.
- Frost targets the host's CSS-module local names (`_sidebarCol`,
  `_rightbarCol`, `_composerSeat`, `_card`).

Install the bundle, keep the `skin-glass-veil` row enabled, and switch Appearance
in Settings to see the other wallpaper.
