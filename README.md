# dsh-skin-glass-veil

![The DSH interface floating as frosted glass panels over a full-screen wallpaper](docs/preview.svg)

A skin for the DeepSeek Harness (DSH) desktop and web UI: a full-screen wallpaper
under the whole interface, frost on the sidebars, the composer card and the
floating surfaces, a theme switch, and two slider tools in the sidebar footer.

The repository is the plugin package: DSH reads `package.json`,
`cordis.patch.yml` and `client.js` straight from the checkout, there is no build
step and nothing to install with npm first.

## Install

On a machine that already runs DSH, open the sidebar's **Plugins** page, press
**Add plugin**, and paste one of the specs below. The same string works with
`dsh plugin add <spec>` (add `--profile <name>` when the profile is not the
default one).

- **From GitHub, pinned to a commit**

  ```
  github:MilesNing/dsh_desktop#<full 40-character commit>
  ```

  The commit must be the full SHA: pnpm resolves it, and the plugin page only
  offers one-click updates for specs pinned that way. A branch or tag installs
  too, but changing versions then means removing and re-installing. Git and
  access to `github.com` are required; pnpm clones the commit and copies the
  package out of it, so a later version is a new spec with the new SHA.

- **From a clone, as a live link**

  ```
  link:C:\path\to\dsh_desktop
  ```

  The profile records the link, so edits in the clone show up after a window
  reload and `git pull` is the update path. This is also the offline form: no
  Git remote is contacted once the directory is there.

The bundle registers one row, `skin-glass-veil`, and enables itself on install.
Reload the window (`Ctrl+R`) and switch Appearance in Settings to see the other
wallpaper. Removing the bundle restores the stock look completely.

It targets the DSH client API shipped with desktop `0.2.2-rc.5` (theme-token
overrides, the `sidebar.footer.action` slot, `theme/change`). A much older or
newer host may need small adjustments.

## What it does

- Client half only (`client.js`): theme-token overrides, one stylesheet, and one
  slot registration into `sidebar.footer.action`.
- Wallpapers in `assets/`: the light scheme uses `wallpaper-light.webp`, the dark
  scheme uses `wallpaper-dark.webp`.
- **Theme switch** (its own strip at the top of the footer): one click writes the
  opposite preference through `ctx.theme.setTheme('light' | 'dark')`, so it also
  persists in Settings > Appearance and swaps the wallpaper. The switch is a real
  slider: `toggle-<scheme>-track.png` is a knob-free pill and
  `toggle-<scheme>-knob.png` is the knob assembly (disc, groove and rim), so the
  knob travels from the dark render's left end (28.79 % of the canvas) to the
  light render's right end (76.14 %, a 33.48 px ride at the footer's 30 px
  height) over 260 ms with a slight overshoot, while the two tracks dissolve over
  160 ms. Everything is driven by the host's `body[data-ds-dark-theme]` marker, so
  a change from the settings row animates the same way. The sprite split is why
  the renders are padded first — see `scripts/key_toggle.py`: it locates the inner
  knob, crops each render to a band of a fixed knob-to-height ratio, pads both onto
  one 264×112 canvas with the knob in the exact centre, then cuts the knob out and
  clones the pill's own texture over the socket it leaves behind. The aligned
  renders (`toggle-light.png`, `toggle-dark.png`) stay in `assets/` as the source
  for that script.
- **Scheme transition**: the wallpaper is two stacked plates (`body::before` for
  the light render, `body::after` for the dark one) and the dark plate dissolves
  in over 420 ms; the plate is `visibility: hidden` in the light scheme, so it
  never takes part in compositing or in what the glass panes blur through;
  for 320 ms around the change the application root gets a 300 ms color
  transition, so panels and labels follow the wallpaper instead of snapping. The
  color window is an attribute on `<html>` (never left on), so hover and drag
  transitions are untouched the rest of the time, and it stops at `#root`: the
  Desktop shell paints a hidden body-level probe with
  `--dsw-specific-sidebar-fill`, reads it on the next mutation and hands the
  colour to Electron's `titleBarOverlay`, so a fade on that probe would give the
  native window buttons the previous scheme's fill until the following change.
  All of it collapses to 1 ms under `prefers-reduced-motion: reduce`.
- **Asset caching**: the host serves `/plugins/<id>/assets/*` with
  `cache-control: immutable` and the URL path as its ETag. An asset whose bytes
  change at an unchanged URL is never fetched again, so an edited asset has to
  move to a new path (or carry a new `?v=` — the router resolves on the path and
  ignores the query).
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

## Layout

```
package.json         the bundle manifest (name, files, dsh.bundle/client config)
cordis.patch.yml     the bundle patch that registers the skin-glass-veil row
index.js             host half: empty apply(), so the row has a module
client.js            the whole skin: tokens, stylesheet, footer tools
assets/              wallpapers and the switch sprites
locale/              en / zh dictionaries
icon.svg             bundle icon
docs/                preview.svg plus the short and long detail pages
scripts/key_toggle.py  rebuilds the switch sprites from the two renders
```

`scripts/` is development-only and is not part of the published `files`, so the
installed package stays at what the runtime needs.

## Rebuilding the switch sprites

`python scripts/key_toggle.py` re-derives `toggle-*-track.png` and
`toggle-*-knob.png` from the two aligned renders in place. Pass `--rebuild` to
first copy the source artwork out of the original attachment renders. The script
is idempotent: it measures the artwork's alpha bounding box, so running it on
already-padded files changes nothing.
