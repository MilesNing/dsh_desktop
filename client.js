/**
 * Glass veil — browser half.
 *
 * Five layers:
 *
 *   - a fixed wallpaper painted by `body::before`/`body::after` at `z-index: -1`,
 *     so it sits under the whole application without touching the shell's DOM;
 *     one plate per scheme, so a scheme change can dissolve between them;
 *   - a token layer through `ctx.theme.overrideTokens` whose surface values are
 *     `rgb(var(--gv-<region>-rgb) / calc(1 - var(--gv-<region>-veil) / 100))`,
 *     so one `--gv-*-veil` write on `body` retunes a whole region live;
 *   - one stylesheet adding the frost (`backdrop-filter`) to the columns and
 *     floating surfaces the tokens alone cannot blur;
 *   - two footer tools: a wallpaper brightness slider and a per-region panel
 *     transparency panel, plus the scheme switch;
 *   - a short color-fade window around every scheme change, so the panels and
 *     labels follow the wallpaper instead of snapping.
 *
 * The light and dark wallpapers and the per-region glass colors follow the
 * color scheme through the host's `body[data-ds-dark-theme]` attribute.
 *
 * Motion budget: switch 210ms/260ms, wallpaper 420ms, UI colors 300ms, all
 * skipped under `prefers-reduced-motion`. Asset URLs carry a `?v=` suffix
 * because the host serves package assets as immutable.
 */
window.__ModuleLoader__.load({
  id: 'dsh-skin-glass-veil',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PACKAGE_ID = 'dsh-skin-glass-veil';
    const NS = 'glass-veil';

    /** One alias override: both palettes are mandatory. */
    const p = (light, dark) => ({ light, dark });

    /**
     * Wallpapers and the theme switch are package assets under
     * `/plugins/<id>/assets/`, which the host serves with
     * `cache-control: immutable`: a URL that never changes is never fetched
     * again, so any edit to an existing asset also needs a new path (or a `?v=`
     * bump — the router resolves on the path alone). The switch ships as a
     * knob-free track per scheme plus the knob itself, so it can slide.
     */
    const ASSETS = {
      light: `plugins/${PACKAGE_ID}/assets/wallpaper-light.webp`,
      dark: `plugins/${PACKAGE_ID}/assets/wallpaper-dark.webp`,
      trackLight: `plugins/${PACKAGE_ID}/assets/toggle-light-track.png`,
      trackDark: `plugins/${PACKAGE_ID}/assets/toggle-dark-track.png`,
      knobLight: `plugins/${PACKAGE_ID}/assets/toggle-light-knob.png`,
      knobDark: `plugins/${PACKAGE_ID}/assets/toggle-dark-knob.png`,
    };

    /** The dark-scheme marker ui-layout toggles on `body`. */
    const DARK_ATTRIBUTE = 'data-ds-dark-theme';

    /** Filled by `apply`, so the footer can flip the host preference. */
    const runtime = { theme: null };

    /** Brightness control bounds, in percent. */
    const BRIGHTNESS_MIN = 30;
    const BRIGHTNESS_MAX = 150;
    const BRIGHTNESS_DEFAULT = 100;
    const BRIGHTNESS_KEY = 'dsh-skin-glass-veil:brightness';

    /**
     * How long the color-fade window stays open around a scheme change. It
     * outlives the 300ms color transition so the attribute is never pulled out
     * mid-flight, and is short enough that hover affordances come back at once.
     */
    const THEME_FADE_MS = 320;

    /** Pending close of the color-fade window; 0 while it is closed. */
    let fadeTimer = 0;

    /**
     * One adjustable surface. `key` names the CSS variables
     * `--gv-<key>-rgb` (palette) and `--gv-<key>-veil` (transparency percent);
     * `fallback` is the transparency used until the user moves the slider.
     */
    const REGIONS = [
      { key: 'ground', label: 'region.ground', fallback: 43 },
      { key: 'sidebar', label: 'region.sidebar', fallback: 58 },
      { key: 'layer', label: 'region.layer', fallback: 40 },
      { key: 'input', label: 'region.input', fallback: 41 },
      { key: 'menu', label: 'region.menu', fallback: 32 },
    ];

    /* v2: the shell layer came out of the stack, so the old numbers (calibrated
       against a doubled fill) no longer mean the same thing. A new key resets
       once instead of silently keeping a stale look. */
    const VEIL_KEY = 'dsh-skin-glass-veil:veil:v2';

    const clampBrightness = (value) =>
      Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, Math.round(value)));

    const clampVeil = (value) => Math.min(100, Math.max(0, Math.round(value)));

    /** A surface color that reads its palette from CSS and its alpha from a slider. */
    const glass = (key) => `rgb(var(--gv-${key}-rgb) / calc(1 - var(--gv-${key}-veil, 44) / 100))`;

    /**
     * Surface tokens. The five adjustable regions point at their CSS variables;
     * the rest keep the fixed glass values. Private styling (borders, hovers,
     * code blocks) stays static so the sliders only touch readable surfaces.
     */
    const TOKENS = {
      '--dsw-alias-bg-base': p(glass('ground'), glass('ground')),
      '--dsw-specific-sidebar-fill': p(glass('sidebar'), glass('sidebar')),
      '--dsw-specific-input-major': p(glass('input'), glass('input')),
      '--dsw-menu-surface-fill': p(glass('menu'), glass('menu')),
      '--dsw-specific-menu': p(glass('menu'), glass('menu')),

      /* Layer 1 is the host's shared "secondary surface" token: nav rows, cards
         and popovers read it, not just the right sidebar. It stays a fixed
         glass value; the right sidebar paints its own column instead. */
      '--dsw-alias-bg-layer-1': p('rgba(255, 255, 255, 0.58)', 'rgba(20, 24, 33, 0.58)'),

      '--dsw-alias-bg-layer-2': p('rgba(255, 255, 255, 0.58)', 'rgba(20, 24, 33, 0.58)'),
      '--dsw-alias-bg-layer-3': p('rgba(255, 255, 255, 0.68)', 'rgba(26, 30, 40, 0.68)'),
      '--dsw-alias-bg-overlay': p('rgba(255, 255, 255, 0.70)', 'rgba(12, 15, 22, 0.74)'),
      '--dsw-alias-bg-skeleton': p('rgba(30, 40, 60, 0.07)', 'rgba(255, 255, 255, 0.08)'),

      // Cards.
      '--dsw-alias-card-fill': p('rgba(255, 255, 255, 0.42)', 'rgba(20, 24, 33, 0.46)'),
      '--dsw-alias-card-fill-hover': p('rgba(255, 255, 255, 0.56)', 'rgba(26, 30, 40, 0.58)'),
      '--dsw-alias-card-tile-fill': p('rgba(255, 255, 255, 0.30)', 'rgba(255, 255, 255, 0.06)'),

      // Hairlines: light glass reads through a bright edge, dark through a dark one.
      '--dsw-alias-border-l1': p('rgba(255, 255, 255, 0.50)', 'rgba(255, 255, 255, 0.08)'),
      '--dsw-alias-border-l2': p('rgba(255, 255, 255, 0.62)', 'rgba(255, 255, 255, 0.13)'),
      '--dsw-alias-border-l3': p('rgba(255, 255, 255, 0.72)', 'rgba(255, 255, 255, 0.18)'),
      '--dsw-alias-border-l4': p('rgba(255, 255, 255, 0.82)', 'rgba(255, 255, 255, 0.24)'),

      // Controls and hover washes.
      '--dsw-alias-button-elevated-fill': p('rgba(255, 255, 255, 0.46)', 'rgba(255, 255, 255, 0.09)'),
      '--dsw-alias-button-floating-fill': p('rgba(255, 255, 255, 0.52)', 'rgba(255, 255, 255, 0.10)'),
      '--dsw-alias-button-floating-hover': p('rgba(255, 255, 255, 0.70)', 'rgba(255, 255, 255, 0.16)'),
      '--dsw-alias-button-ghost-active-fill': p('rgba(255, 255, 255, 0.58)', 'rgba(255, 255, 255, 0.14)'),
      '--dsw-alias-button-ghost-active-hover': p('rgba(255, 255, 255, 0.72)', 'rgba(255, 255, 255, 0.20)'),
      '--dsw-alias-interactive-bg-hover': p('rgba(255, 255, 255, 0.36)', 'rgba(255, 255, 255, 0.09)'),
      '--dsw-alias-interactive-bg-hover-solid': p('rgba(255, 255, 255, 0.52)', 'rgba(255, 255, 255, 0.13)'),
      '--dsw-alias-interactive-bg-active': p('rgba(255, 255, 255, 0.60)', 'rgba(255, 255, 255, 0.16)'),

      // Code surfaces.
      '--dsw-alias-markdown-code-block': p('rgba(255, 255, 255, 0.50)', 'rgba(10, 13, 20, 0.55)'),
      '--dsw-alias-markdown-code-block-banner': p('rgba(255, 255, 255, 0.40)', 'rgba(14, 18, 26, 0.62)'),
      '--dsw-alias-markdown-inline-code': p('rgba(255, 255, 255, 0.42)', 'rgba(255, 255, 255, 0.10)'),
    };

    const FROST = 'blur(26px) saturate(150%)';

    /**
     * Frost for one region at a given transparency. The blur and the saturation
     * scale with the fill that is still there, so 99% and 100% look the same:
     * a binary switch left a full 26px frost on a 1%-opaque pane, which read as
     * a whole-pane jump from "hazy" to "clear" between two adjacent steps.
     */
    const frostFor = (veil) => {
      const keep = 1 - veil / 100;
      if (keep <= 0) return 'none';
      return `blur(${(26 * keep).toFixed(1)}px) saturate(${Math.round(100 + 50 * keep)}%)`;
    };

    /** Per-palette glass colors; the slider owns the alpha half. */
    const PALETTE_CSS = `
body {
  --gv-ground-rgb: 252 251 252;
  --gv-sidebar-rgb: 255 255 255;
  --gv-layer-rgb: 255 255 255;
  --gv-input-rgb: 255 255 255;
  --gv-menu-rgb: 255 255 255;
  --gv-ground-veil: 43;
  --gv-sidebar-veil: 58;
  --gv-layer-veil: 40;
  --gv-input-veil: 41;
  --gv-menu-veil: 32;
}

body[data-ds-dark-theme] {
  --gv-ground-rgb: 6 8 14;
  --gv-sidebar-rgb: 10 13 20;
  --gv-layer-rgb: 14 17 24;
  --gv-input-rgb: 16 20 28;
  --gv-menu-rgb: 18 22 31;
}
`;

    const CSS = `
/* ---------------------------------------------------------------- wallpaper */
/* Two fixed plates under the whole application, one per scheme, sharing one
   geometry. The top and bottom of each carry a stronger wash so the header row
   and the composer keep their contrast where the artwork is brightest; the
   middle stays almost clean so the picture still reads. The brightness slider
   multiplies both plates.

   They are separate layers because a scheme change has to dissolve: swapping
   the one background-image is not animatable, while the dark plate's opacity
   is. Both sit at the same negative z-index, so the dark plate (later in tree
   order) covers the light one once it reaches full opacity. */
body::before,
body::after {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  filter: brightness(var(--skin-veil-brightness, 1));
  background-size: 100% 100%, cover;
  background-position: center, center;
  background-repeat: no-repeat, no-repeat;
}

body::before {
  background-image:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.58) 0,
      rgba(255, 255, 255, 0.08) 24%,
      rgba(255, 255, 255, 0.08) 76%,
      rgba(255, 255, 255, 0.58) 100%
    ),
    url("${ASSETS.light}");
}

body::after {
  background-image:
    linear-gradient(
      180deg,
      rgba(0, 0, 0, 0.52) 0,
      rgba(0, 0, 0, 0.10) 24%,
      rgba(0, 0, 0, 0.10) 76%,
      rgba(0, 0, 0, 0.52) 100%
    ),
    url("${ASSETS.dark}");
  opacity: 0;
  /* Never painted in the light scheme: an opacity-0 layer still takes part in
     compositing, and the glass panes blur through whatever is beneath them. The
     delayed visibility transition keeps the plate alive for the dissolve and
     then takes it out of the picture entirely. */
  visibility: hidden;
  transition:
    opacity var(--gv-theme-fade, 420ms) cubic-bezier(0.32, 0.72, 0, 1),
    visibility 0s linear var(--gv-theme-fade, 420ms);
}

body[data-ds-dark-theme]::after {
  opacity: 1;
  visibility: visible;
  transition:
    opacity var(--gv-theme-fade, 420ms) cubic-bezier(0.32, 0.72, 0, 1),
    visibility 0s linear 0s;
}

/* Keep the document itself out of the way so the wallpaper is the ground. */
html,
body {
  background: transparent !important;
}

/* ------------------------------------------------------------------- shell */
/* The window shell is not the left sidebar, even though the host paints both
   from --dsw-specific-sidebar-fill under a Windows caption. Left transparent,
   the shell lets a fully transparent sidebar reach the raw wallpaper instead of
   stopping on a filled plate; its caption row takes the main-area glass, so only
   the main-area slider moves the window chrome. Specificity (0,2,1) beats the
   host's [data-windows-titlebar] .frame rule (0,2,0); the caption rule is (0,3,2). */
body[data-skin-glass-veil] [class*="_frame"] {
  background: transparent;
}

html[data-windows-titlebar] body[data-skin-glass-veil] [class*="_frame"]::before {
  background: rgb(var(--gv-ground-rgb) / calc(1 - var(--gv-ground-veil, 44) / 100));
}

/* ------------------------------------------------------------------- frost */
/* The structural columns own the frosted pane; the tokens only make the fills
   translucent, they cannot blur what is behind them. Selectors match the
   CSS-module local names, which survive the build's hashed prefixes. Each rule
   reads its region's frost variable, so a region dragged to 100% transparency
   drops its blur with its fill and shows the wallpaper sharp. */
body[data-skin-glass-veil] [class*="_sidebarCol"] {
  backdrop-filter: var(--gv-sidebar-frost, ${FROST});
  -webkit-backdrop-filter: var(--gv-sidebar-frost, ${FROST});
}

/* Right sidebar: a pane of its own. Its content paints the main-area ground
   token (the files body and the terminal screen both use it), so the column
   rebinds that token to transparent and owns the fill. The main-area slider
   then stops at the column edge, and the right-sidebar slider moves only this
   pane. The frost lives here rather than on the child panel: same rectangle,
   one blur instead of two. */
body[data-skin-glass-veil] [class*="_rightbarCol"] {
  background: rgb(var(--gv-layer-rgb) / calc(1 - var(--gv-layer-veil, 40) / 100));
  --dsw-alias-bg-base: transparent;
  backdrop-filter: var(--gv-layer-frost, ${FROST});
  -webkit-backdrop-filter: var(--gv-layer-frost, ${FROST});
}

body[data-skin-glass-veil] [class*="_drawerMask"] {
  backdrop-filter: var(--gv-layer-frost, ${FROST});
  -webkit-backdrop-filter: var(--gv-layer-frost, ${FROST});
}

/* Composer card and the floating composer seats. */
body[data-skin-glass-veil] [class*="_composerSeat"] [class*="_card"],
body[data-skin-glass-veil] [class*="_composerHero"] [class*="_card"] {
  backdrop-filter: var(--gv-input-frost, ${FROST});
  -webkit-backdrop-filter: var(--gv-input-frost, ${FROST});
}

/* Dialogs and popovers that paint the overlay material. */
body[data-skin-glass-veil] [class*="_dialog"],
body[data-skin-glass-veil] [class*="_modal"] {
  backdrop-filter: var(--gv-menu-frost, ${FROST});
  -webkit-backdrop-filter: var(--gv-menu-frost, ${FROST});
}

/* Edges: a bright inner line on light glass, a dim one on dark glass. */
body[data-skin-glass-veil]:not([data-ds-dark-theme]) [class*="_sidebarCol"] {
  border-right: 1px solid rgba(255, 255, 255, 0.55);
  box-shadow: inset -1px 0 0 rgba(30, 40, 60, 0.06);
}

body[data-skin-glass-veil][data-ds-dark-theme] [class*="_sidebarCol"] {
  border-right: 1px solid rgba(255, 255, 255, 0.10);
  box-shadow: inset -1px 0 0 rgba(0, 0, 0, 0.30);
}

/* ------------------------------------------------------------ sidebar tools */
.gv-foot {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  padding: 4px 8px 6px;
  box-sizing: border-box;
  gap: 2px;
}

/* The footer is two separate toolbar items: the scheme switch on its own strip,
   then the slider tools below a hairline. */
.gv-foot {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  padding: 4px 8px 6px;
  box-sizing: border-box;
  gap: 2px;
}

.gv-theme-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px 0 8px;
  margin-bottom: 4px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}

.gv-tools {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  gap: 2px;
}

.gv-theme-switch {
  display: flex;
  align-items: center;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

/* The stage holds the two knob-free tracks on one 264x112 canvas (the light one
   in flow sets the box, the dark one is laid over it) plus the knob, which
   travels between the two positions the artwork draws: 28.79% for the dark
   render's left knob, 76.14% for the light render's right one. Both tracks are
   the same size, so the button keeps one width. */
.gv-theme-switch .gv-stage {
  position: relative;
  display: block;
  height: 30px;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.28));
  transition: transform 140ms var(--ds-ease-in-out, ease);
}

.gv-theme-switch .gv-track {
  display: block;
  height: 30px;
  width: auto;
  transition: opacity 160ms cubic-bezier(0.4, 0, 0.2, 1);
}

.gv-theme-switch .gv-track-dark {
  position: absolute;
  top: 0;
  left: 0;
  opacity: 0;
}

body[data-ds-dark-theme] .gv-track-dark {
  opacity: 1;
}

/* The two canvases are the same size but their pills are not: the dark pill is
   slimmer, so whatever the light render draws outside it (its red splatter)
   would stay visible around the dark one. The light track has to leave with the
   light scheme — the dark track on top only covers its own pill. */
body[data-ds-dark-theme] .gv-track-light {
  opacity: 0;
}

/* The knob is the whole assembly (disc, groove and rim), 50px of the 112px
   canvas -> 13.39px tall at the footer's 30px stage. It rests at the dark
   render's left position and rides to the light render's right one, with a
   little overshoot so it settles like a physical switch. */
.gv-theme-switch .gv-knob {
  position: absolute;
  top: 50%;
  left: 28.79%;
  width: 13.39px;
  height: 13.39px;
  margin: -6.7px 0 0 -6.7px;
  transform: translateX(33.48px);
  transition: transform 260ms cubic-bezier(0.34, 1.18, 0.64, 1);
}

body[data-ds-dark-theme] .gv-knob {
  transform: translateX(0);
}

.gv-theme-switch .gv-knob img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  transition: opacity 140ms linear;
}

.gv-theme-switch .gv-knob-dark {
  opacity: 0;
}

body[data-ds-dark-theme] .gv-knob-light {
  opacity: 0;
}

body[data-ds-dark-theme] .gv-knob-dark {
  opacity: 1;
}

@media (hover: hover) {
  .gv-theme-switch:hover .gv-stage {
    transform: scale(1.05);
  }
}

.gv-theme-switch:active .gv-stage {
  transform: scale(0.97);
}

.gv-theme-switch:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.gv-row {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 26px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  -webkit-user-select: none;
  user-select: none;
}

.gv-row-sun,
.gv-row-layers,
.gv-row-chevron {
  flex: none;
  width: 14px;
  height: 14px;
  opacity: 0.85;
}

.gv-row-chevron {
  width: 12px;
  height: 12px;
  margin-left: auto;
  opacity: 0.6;
  transition: transform 140ms var(--ds-ease-in-out, ease);
}

.gv-tool-button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 28px;
  padding: 0 6px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 12px;
  line-height: 18px;
  text-align: start;
  cursor: pointer;
}

@media (hover: hover) {
  .gv-tool-button:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.gv-tool-button[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
}

.gv-tool-button[aria-expanded='true'] .gv-row-chevron {
  transform: rotate(180deg);
}

.gv-tool-button:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
}

/* The panel rides above the button inside the footer, so the sidebar's own
   clipping never cuts it: the footer grows, the navigation viewport shrinks. */
.gv-panel {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 6px 8px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
}

.gv-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 2px 4px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.gv-reset {
  padding: 1px 6px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 11px;
  line-height: 15px;
  cursor: pointer;
}

@media (hover: hover) {
  .gv-reset:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

/* Region rows: name, track, percent. */
.gv-region {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 26px;
  min-width: 0;
}

.gv-region-name {
  flex: none;
  width: 62px;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gv-region-value {
  flex: none;
  width: 32px;
  color: var(--dsw-alias-label-tertiary);
  font-family: var(--ds-font-family-code);
  font-size: 10px;
  line-height: 14px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* ---------------------------------------------------------- range controls */
.gv-slider {
  -webkit-appearance: none;
  appearance: none;
  flex: 1;
  min-width: 0;
  height: 16px;
  margin: 0;
  background: transparent;
  cursor: pointer;
}

.gv-slider::-webkit-slider-runnable-track {
  height: 4px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-interactive-bg-hover);
}

.gv-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  box-sizing: border-box;
  width: 12px;
  height: 12px;
  margin-top: -4.5px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: 50%;
  corner-shape: round;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
}

.gv-slider::-moz-range-track {
  height: 4px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
}

.gv-slider::-moz-range-thumb {
  box-sizing: border-box;
  width: 12px;
  height: 12px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
}

.gv-slider:focus-visible::-webkit-slider-thumb {
  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
}

.gv-brightness-value {
  flex: none;
  width: 34px;
  color: var(--dsw-alias-label-tertiary);
  font-family: var(--ds-font-family-code);
  font-size: 11px;
  line-height: 16px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-transparency: reduce) {
  body[data-skin-glass-veil] [class*="_sidebarCol"],
  body[data-skin-glass-veil] [class*="_rightbarCol"],
  body[data-skin-glass-veil] [class*="_composerSeat"] [class*="_card"],
  body[data-skin-glass-veil] [class*="_composerHero"] [class*="_card"] {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}

/* ------------------------------------------------------- scheme transition */
/* For a third of a second around a scheme change the application fades its own
   colors, so panels and labels follow the wallpaper instead of snapping. The
   window is opened by the client (an attribute on the html element) and always
   closed again: outside it the host keeps its hover, drag and layout transitions.

   The window stops at #root on purpose. The Desktop shell appends a hidden probe
   span straight to body, paints it with --dsw-specific-sidebar-fill and forwards
   the colour it reads to Electron's titleBarOverlay. That read happens in the
   mutation callback, before a transition has advanced, so a body-wide fade would
   hand the native caption strip the previous scheme's fill and leave it there
   until the next change. Everything the fade must reach is inside the app root. */
html[data-gv-theme-fade] #root *,
html[data-gv-theme-fade] #root *::before,
html[data-gv-theme-fade] #root *::after {
  transition:
    color 300ms cubic-bezier(0.4, 0, 0.2, 1),
    background-color 300ms cubic-bezier(0.4, 0, 0.2, 1),
    border-color 300ms cubic-bezier(0.4, 0, 0.2, 1),
    outline-color 300ms cubic-bezier(0.4, 0, 0.2, 1),
    fill 300ms cubic-bezier(0.4, 0, 0.2, 1),
    stroke 300ms cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 300ms cubic-bezier(0.4, 0, 0.2, 1),
    text-decoration-color 300ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Reduced motion: same states, no travel. Later in the sheet, so it wins on an
   equal selector without !important. */
@media (prefers-reduced-motion: reduce) {
  body::after,
  .gv-theme-switch .gv-knob,
  .gv-theme-switch .gv-knob img,
  .gv-theme-switch .gv-track {
    transition-duration: 1ms;
    transition-delay: 0s;
  }

  html[data-gv-theme-fade] #root * {
    transition-duration: 1ms;
  }
}
`;

    /** Sun glyph for the brightness row; paints with currentColor. */
    function SunGlyph() {
      return h(
        'svg',
        {
          className: 'gv-row-sun',
          viewBox: '0 0 16 16',
          'aria-hidden': true,
          focusable: false,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        },
        h('circle', { cx: 8, cy: 8, r: 3.1 }),
        h('path', { d: 'M8 1.4v1.6M8 13v1.6M1.4 8h1.6M13 8h1.6M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M12.7 3.3l-1.1 1.1M4.4 11.6l-1.1 1.1' }),
      );
    }

    /** Stacked-panes glyph for the transparency tool. */
    function LayersGlyph() {
      return h(
        'svg',
        {
          className: 'gv-row-layers',
          viewBox: '0 0 16 16',
          'aria-hidden': true,
          focusable: false,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinejoin: 'round',
        },
        h('rect', { x: 2.2, y: 2.2, width: 11.6, height: 7.2, rx: 1.8 }),
        h('path', { d: 'M3.4 11.4h9.2M4.6 13.6h6.8' }),
      );
    }

    /** Chevron that flips when the panel opens. */
    function ChevronGlyph() {
      return h(
        'svg',
        {
          className: 'gv-row-chevron',
          viewBox: '0 0 12 12',
          'aria-hidden': true,
          focusable: false,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('path', { d: 'M3 7.5L6 4.5l3 3' }),
      );
    }

    /** Reads the remembered brightness; a broken store falls back to the default. */
    function readBrightness() {
      try {
        const raw = window.localStorage.getItem(BRIGHTNESS_KEY);
        const value = raw === null ? Number.NaN : Number(raw);
        return Number.isFinite(value) ? clampBrightness(value) : BRIGHTNESS_DEFAULT;
      } catch {
        return BRIGHTNESS_DEFAULT;
      }
    }

    /** Reads the remembered per-region transparency; unknown keys use the fallback. */
    function readVeils() {
      const initial = {};
      for (const region of REGIONS) initial[region.key] = region.fallback;
      try {
        const raw = window.localStorage.getItem(VEIL_KEY);
        if (raw === null) return initial;
        const stored = JSON.parse(raw);
        if (typeof stored !== 'object' || stored === null) return initial;
        for (const region of REGIONS) {
          const value = stored[region.key];
          if (typeof value === 'number' && Number.isFinite(value)) {
            initial[region.key] = clampVeil(value);
          }
        }
      } catch {
        /* unreadable store: defaults */
      }
      return initial;
    }

    /** Applies one CSS variable per region on `body`; returns its disposer. */
    function useVeilVariables(veils) {
      React.useEffect(() => {
        const style = document.body.style;
        for (const region of REGIONS) {
          const value = veils[region.key];
          style.setProperty(`--gv-${region.key}-veil`, String(value));
          // The frost follows the remaining fill; at 100% it resolves to none.
          style.setProperty(`--gv-${region.key}-frost`, frostFor(value));
        }
        return () => {
          for (const region of REGIONS) {
            style.removeProperty(`--gv-${region.key}-veil`);
            style.removeProperty(`--gv-${region.key}-frost`);
          }
        };
      }, [veils]);
    }

    /** True while the dark scheme is on, kept in sync with the host's marker. */
    function useDarkMode() {
      const [dark, setDark] = React.useState(() =>
        typeof document === 'undefined' ? false : document.body.hasAttribute(DARK_ATTRIBUTE),
      );

      React.useEffect(() => {
        if (typeof MutationObserver === 'undefined') return () => {};
        const observer = new MutationObserver(() => {
          setDark(document.body.hasAttribute(DARK_ATTRIBUTE));
        });
        observer.observe(document.body, { attributes: true, attributeFilter: [DARK_ATTRIBUTE] });
        return () => observer.disconnect();
      }, []);

      return dark;
    }

    /**
     * The rendered switch: a knob-free track per scheme plus one knob, so the
     * knob slides from the dark render's left end to the light render's right
     * end instead of the two artworks dissolving into each other. Everything is
     * driven by the host's `body[data-ds-dark-theme]` marker, so a change made in
     * Settings > Appearance animates exactly like this button.
     */
    function ThemeSwitch(props) {
      const dark = useDarkMode();
      const label = props === undefined || props === null ? undefined : props.label;

      const flip = () => {
        const theme = runtime.theme;
        if (theme === null || theme === undefined || typeof theme.setTheme !== 'function') return;
        // Open the color window first: the transition has to be in the
        // before-change style for the flip to fade rather than snap.
        startThemeFade();
        theme.setTheme(dark ? 'light' : 'dark');
      };

      return h(
        'button',
        {
          className: 'gv-theme-switch',
          type: 'button',
          role: 'switch',
          'aria-checked': dark,
          'aria-label': label,
          title: label,
          onClick: flip,
        },
        h(
          'span',
          { className: 'gv-stage' },
          h('img', {
            className: 'gv-track gv-track-light',
            src: ASSETS.trackLight,
            alt: '',
            draggable: false,
          }),
          h('img', {
            className: 'gv-track gv-track-dark',
            src: ASSETS.trackDark,
            alt: '',
            draggable: false,
          }),
          h(
            'span',
            { className: 'gv-knob' },
            h('img', {
              className: 'gv-knob-light',
              src: ASSETS.knobLight,
              alt: '',
              draggable: false,
            }),
            h('img', {
              className: 'gv-knob-dark',
              src: ASSETS.knobDark,
              alt: '',
              draggable: false,
            }),
          ),
        ),
      );
    }

    /**
     * Sidebar footer: the theme switch, the wallpaper brightness row and the
     * panel-transparency tool. The rail (56px) has no room for the tracks, so
     * the whole block renders expanded only.
     */
    function SkinFooter(props) {
      const wide = props === undefined || props === null || props.wide !== false;
      const t = props === undefined || props === null ? undefined : props.t;

      const [brightness, setBrightness] = React.useState(readBrightness);
      const [veils, setVeils] = React.useState(readVeils);
      const [open, setOpen] = React.useState(false);

      const label = (key, fallback) => {
        if (typeof t !== 'function') return fallback;
        const text = t(key);
        return typeof text === 'string' && text !== '' && text !== key ? text : fallback;
      };

      React.useEffect(() => {
        document.body.style.setProperty('--skin-veil-brightness', String(brightness / 100));
        try {
          window.localStorage.setItem(BRIGHTNESS_KEY, String(brightness));
        } catch {
          /* private mode: the value still applies for this session */
        }
        return () => {
          document.body.style.removeProperty('--skin-veil-brightness');
        };
      }, [brightness]);

      useVeilVariables(veils);

      React.useEffect(() => {
        try {
          window.localStorage.setItem(VEIL_KEY, JSON.stringify(veils));
        } catch {
          /* private mode: the value still applies for this session */
        }
      }, [veils]);

      if (!wide) return null;

      const setRegion = (key, value) => {
        setVeils((current) => ({ ...current, [key]: clampVeil(value) }));
      };

      const reset = () => {
        const next = {};
        for (const region of REGIONS) next[region.key] = region.fallback;
        setVeils(next);
        setBrightness(BRIGHTNESS_DEFAULT);
      };

      return h(
        'div',
        { className: 'gv-foot' },
        h(
          'div',
          { className: 'gv-theme-bar' },
          h(ThemeSwitch, { label: label('theme.switch', '切换深色 / 浅色模式') }),
        ),

        h(
          'div',
          { className: 'gv-tools' },
          h(
          'div',
          { className: 'gv-row' },
          h(SunGlyph, null),
          h('input', {
            className: 'gv-slider',
            type: 'range',
            min: BRIGHTNESS_MIN,
            max: BRIGHTNESS_MAX,
            step: 1,
            value: brightness,
            'aria-label': label('brightness.label', 'Wallpaper brightness'),
            title: label('brightness.label', 'Wallpaper brightness'),
            onChange: (event) => setBrightness(clampBrightness(Number(event.target.value))),
          }),
          h('span', { className: 'gv-brightness-value' }, `${brightness}%`),
        ),

        open
          ? h(
              'div',
              { className: 'gv-panel', id: 'gv-veil-panel' },
              h(
                'div',
                { className: 'gv-panel-head' },
                h('span', null, label('veil.title', '面板透明度')),
                h(
                  'button',
                  { className: 'gv-reset', type: 'button', onClick: reset },
                  label('veil.reset', '重置'),
                ),
              ),
              ...REGIONS.map((region) =>
                h(
                  'div',
                  { className: 'gv-region', key: region.key },
                  h('span', { className: 'gv-region-name' }, label(region.label, region.key)),
                  h('input', {
                    className: 'gv-slider',
                    type: 'range',
                    min: 0,
                    max: 100,
                    step: 1,
                    value: veils[region.key],
                    'aria-label': label(region.label, region.key),
                    onChange: (event) => setRegion(region.key, Number(event.target.value)),
                  }),
                  h('span', { className: 'gv-region-value' }, `${veils[region.key]}%`),
                ),
              ),
            )
          : null,

        h(
          'button',
          {
            className: 'gv-tool-button',
            type: 'button',
            'aria-expanded': open,
            'aria-controls': 'gv-veil-panel',
            onClick: () => setOpen((current) => !current),
          },
          h(LayersGlyph, null),
          h('span', null, label('veil.title', '面板透明度')),
          h(ChevronGlyph, null),
        ),
        ),
      );
    }

    const zh = {
      'brightness.label': '壁纸亮度',
      'veil.title': '面板透明度',
      'veil.reset': '重置',
      'region.ground': '主区域',
      'region.sidebar': '左侧栏',
      'region.layer': '右侧栏',
      'region.input': '输入卡片',
      'region.menu': '浮层菜单',
      'theme.dark': '深色模式',
      'theme.light': '浅色模式',
      'theme.switch': '切换深色 / 浅色模式',
    };

    const en = {
      'brightness.label': 'Wallpaper brightness',
      'veil.title': 'Panel transparency',
      'veil.reset': 'Reset',
      'region.ground': 'Main area',
      'region.sidebar': 'Left sidebar',
      'region.layer': 'Right sidebar',
      'region.input': 'Composer',
      'region.menu': 'Menus',
      'theme.dark': 'Dark mode',
      'theme.light': 'Light mode',
      'theme.switch': 'Switch between dark and light mode',
    };

    /**
     * Opens the color-fade window: while `html[data-gv-theme-fade]` is on, the
     * stylesheet gives every element a 300ms color transition, so the glass fills
     * and the labels move with the wallpaper instead of snapping. The marker is
     * re-armed rather than stacked, so a burst of clicks cannot leave it behind.
     */
    function startThemeFade() {
      if (typeof document === 'undefined') return;
      document.documentElement.setAttribute('data-gv-theme-fade', '');
      if (fadeTimer !== 0) clearTimeout(fadeTimer);
      fadeTimer = setTimeout(finishThemeFade, THEME_FADE_MS);
    }

    /** Closes the window now; safe to call when it was never opened. */
    function finishThemeFade() {
      if (fadeTimer !== 0) {
        clearTimeout(fadeTimer);
        fadeTimer = 0;
      }
      if (typeof document === 'undefined') return;
      document.documentElement.removeAttribute('data-gv-theme-fade');
    }

    /** Append the skin stylesheet and mark the body; returns its disposer. */
    function installStyle() {
      if (typeof document === 'undefined') return () => {};

      const styleElement = document.createElement('style');
      styleElement.setAttribute('data-dsh-skin', PACKAGE_ID);
      styleElement.textContent = PALETTE_CSS + CSS;
      document.head.appendChild(styleElement);

      const root = document.body;
      const previous = root.getAttribute('data-skin-glass-veil');
      root.setAttribute('data-skin-glass-veil', '');

      return () => {
        finishThemeFade();
        styleElement.remove();
        if (previous === null) root.removeAttribute('data-skin-glass-veil');
        else root.setAttribute('data-skin-glass-veil', previous);
      };
    }

    return {
      inject: ['theme', 'slots', 'locale'],
      apply(ctx) {
        runtime.theme = ctx.theme === undefined ? null : ctx.theme;

        if (ctx.theme !== undefined && typeof ctx.theme.overrideTokens === 'function') {
          ctx.effect(() => ctx.theme.overrideTokens(PACKAGE_ID, TOKENS), 'glass-veil: translucent palette');
        }

        if (ctx.locale !== undefined && typeof ctx.locale.register === 'function') {
          ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'glass-veil: dictionaries');
        }

        ctx.effect(installStyle, 'glass-veil: wallpaper and frost stylesheet');

        // Any scheme change gets the same fade, not just the footer switch: the
        // settings row and the host's own chrome write through `setTheme` too.
        ctx.on('theme/change', startThemeFade);

        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register(
            {
              name: 'sidebar.footer.action',
              id: 'glass-veil-controls',
              order: 10,
              locale: NS,
            },
            SkinFooter,
          ),
        );
      },
    };
  },
});
