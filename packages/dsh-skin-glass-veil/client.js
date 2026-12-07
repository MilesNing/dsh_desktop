/**
 * Glass veil — browser half.
 *
 * Four layers:
 *
 *   - a fixed wallpaper painted by `body::before` at `z-index: -1`, so it sits
 *     under the whole application without touching the shell's DOM;
 *   - a token layer through `ctx.theme.overrideTokens` whose surface values are
 *     `rgb(var(--gv-<region>-rgb) / calc(1 - var(--gv-<region>-veil) / 100))`,
 *     so one `--gv-*-veil` write on `body` retunes a whole region live;
 *   - one stylesheet adding the frost (`backdrop-filter`) to the columns and
 *     floating surfaces the tokens alone cannot blur;
 *   - two footer tools: a wallpaper brightness slider and a per-region panel
 *     transparency panel.
 *
 * The light and dark wallpapers and the per-region glass colors follow the
 * color scheme through the host's `body[data-ds-dark-theme]` attribute.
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

    /** Wallpapers and the theme switch are package assets under `/plugins/<id>/assets/`. */
    const ASSETS = {
      light: `plugins/${PACKAGE_ID}/assets/wallpaper-light.webp`,
      dark: `plugins/${PACKAGE_ID}/assets/wallpaper-dark.webp`,
      toggleLight: `plugins/${PACKAGE_ID}/assets/toggle-light.png`,
      toggleDark: `plugins/${PACKAGE_ID}/assets/toggle-dark.png`,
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
/* A fixed plate under the whole application. The top and bottom of the plate
   carry a stronger wash so the header row and the composer keep their contrast
   where the artwork is brightest; the middle stays almost clean so the picture
   still reads. The brightness slider multiplies the whole plate. */
body::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  filter: brightness(var(--skin-veil-brightness, 1));
  background-image:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.58) 0,
      rgba(255, 255, 255, 0.08) 24%,
      rgba(255, 255, 255, 0.08) 76%,
      rgba(255, 255, 255, 0.58) 100%
    ),
    url("${ASSETS.light}");
  background-size: 100% 100%, cover;
  background-position: center, center;
  background-repeat: no-repeat, no-repeat;
}

body[data-ds-dark-theme]::before {
  background-image:
    linear-gradient(
      180deg,
      rgba(0, 0, 0, 0.52) 0,
      rgba(0, 0, 0, 0.10) 24%,
      rgba(0, 0, 0, 0.10) 76%,
      rgba(0, 0, 0, 0.52) 100%
    ),
    url("${ASSETS.dark}");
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

.gv-theme-switch img {
  display: block;
  height: 30px;
  width: auto;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.28));
  transition: transform 140ms var(--ds-ease-in-out, ease);
}

@media (hover: hover) {
  .gv-theme-switch:hover img {
    transform: scale(1.05);
  }
}

.gv-theme-switch:active img {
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
     * The rendered switch: the dark artwork while the dark scheme is on, the red
     * one in the light scheme. One click writes the opposite preference through
     * the theme service, which also persists it in Settings > Appearance.
     */
    function ThemeSwitch(props) {
      const dark = useDarkMode();
      const label = props === undefined || props === null ? undefined : props.label;

      const flip = () => {
        const theme = runtime.theme;
        if (theme === null || theme === undefined || typeof theme.setTheme !== 'function') return;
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
        h('img', {
          src: dark ? ASSETS.toggleDark : ASSETS.toggleLight,
          alt: '',
          draggable: false,
        }),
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
