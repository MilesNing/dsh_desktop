/**
 * Glass veil — browser half.
 *
 * Three layers, one React row:
 *
 *   - a fixed wallpaper painted by `body::before` at `z-index: -1`, so it sits
 *     under the whole application without touching the shell's DOM;
 *   - a token layer through `ctx.theme.overrideTokens` that turns the opaque
 *     surfaces into translucent glass, plus one stylesheet that adds the frost
 *     (`backdrop-filter`) to the columns and floating surfaces the tokens alone
 *     cannot blur;
 *   - a brightness slider in the sidebar's `sidebar.footer.action` seat, which
 *     writes `--skin-veil-brightness` on `body` and remembers the value in
 *     `localStorage`.
 *
 * The light and dark wallpapers follow the color scheme through the host's
 * `body[data-ds-dark-theme]` attribute, which ui-theme toggles.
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

    /** Wallpapers are package assets served from `/plugins/<id>/assets/`. */
    const ASSETS = {
      light: `plugins/${PACKAGE_ID}/assets/wallpaper-light.webp`,
      dark: `plugins/${PACKAGE_ID}/assets/wallpaper-dark.webp`,
    };

    /** Brightness control bounds, in percent. */
    const BRIGHTNESS_MIN = 30;
    const BRIGHTNESS_MAX = 150;
    const BRIGHTNESS_DEFAULT = 100;
    const BRIGHTNESS_KEY = 'dsh-skin-glass-veil:brightness';

    const clampBrightness = (value) =>
      Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, Math.round(value)));

    /**
     * Translucent surfaces. Every value keeps alpha below 1 so the wallpaper
     * reads through, and the frost on the structural columns comes from the
     * stylesheet below.
     */
    const TOKENS = {
      // Ground: the frame, the conversation column and the bottom row. The
      // scrim is stronger than a pure "see-through" glass: the transcript sits
      // directly on it, and secondary labels need a floor to read against.
      '--dsw-alias-bg-base': p('rgba(252, 251, 252, 0.56)', 'rgba(6, 8, 14, 0.54)'),
      '--dsw-alias-bg-layer-1': p('rgba(255, 255, 255, 0.46)', 'rgba(14, 17, 24, 0.48)'),
      '--dsw-alias-bg-layer-2': p('rgba(255, 255, 255, 0.58)', 'rgba(20, 24, 33, 0.58)'),
      '--dsw-alias-bg-layer-3': p('rgba(255, 255, 255, 0.68)', 'rgba(26, 30, 40, 0.68)'),
      '--dsw-alias-bg-overlay': p('rgba(255, 255, 255, 0.70)', 'rgba(12, 15, 22, 0.74)'),
      '--dsw-alias-bg-skeleton': p('rgba(30, 40, 60, 0.07)', 'rgba(255, 255, 255, 0.08)'),

      // Sidebar, composer card and popover material.
      '--dsw-specific-sidebar-fill': p('rgba(255, 255, 255, 0.22)', 'rgba(10, 13, 20, 0.32)'),
      '--dsw-specific-input-major': p('rgba(255, 255, 255, 0.44)', 'rgba(16, 20, 28, 0.52)'),
      '--dsw-menu-surface-fill': p('rgba(255, 255, 255, 0.58)', 'rgba(18, 22, 31, 0.60)'),
      '--dsw-specific-menu': p('rgba(255, 255, 255, 0.58)', 'rgba(18, 22, 31, 0.60)'),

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

/* ------------------------------------------------------------------- frost */
/* The structural columns own the frosted pane; the tokens above only make the
   fills translucent, they cannot blur what is behind them. Selectors match the
   CSS-module local names, which survive the build's hashed prefixes. */
body[data-skin-glass-veil] [class*="_sidebarCol"],
body[data-skin-glass-veil] [class*="_rightbarCol"] > *,
body[data-skin-glass-veil] [class*="_drawerMask"] {
  backdrop-filter: ${FROST};
  -webkit-backdrop-filter: ${FROST};
}

/* Composer card and the floating composer seats. */
body[data-skin-glass-veil] [class*="_composerSeat"] [class*="_card"],
body[data-skin-glass-veil] [class*="_composerHero"] [class*="_card"] {
  backdrop-filter: ${FROST};
  -webkit-backdrop-filter: ${FROST};
}

/* Dialogs and popovers that paint the overlay material. */
body[data-skin-glass-veil] [class*="_dialog"],
body[data-skin-glass-veil] [class*="_modal"] {
  backdrop-filter: ${FROST};
  -webkit-backdrop-filter: ${FROST};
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

/* No text halo: over the scrim it only made glyphs look fuzzy. Contrast comes
   from the ground token above. */

/* ------------------------------------------------------- brightness slider */
.gv-slider-row {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 4px;
  color: var(--dsw-alias-label-secondary);
  -webkit-user-select: none;
  user-select: none;
}

.gv-slider-sun {
  flex: none;
  width: 15px;
  height: 15px;
  opacity: 0.85;
}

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

.gv-slider:focus-visible {
  outline: none;
}

.gv-slider:focus-visible::-webkit-slider-thumb {
  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
}

.gv-slider-value {
  flex: none;
  min-width: 34px;
  font-family: var(--ds-font-family-code);
  font-size: 11px;
  line-height: 16px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}

@media (prefers-reduced-transparency: reduce) {
  body[data-skin-glass-veil] [class*="_sidebarCol"],
  body[data-skin-glass-veil] [class*="_rightbarCol"] > *,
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
          className: 'gv-slider-sun',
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

    /**
     * Sidebar footer row: sun glyph, range input, percentage. The value lives on
     * `body` as `--skin-veil-brightness`, so the stylesheet owns the effect and
     * disposal only has to remove the declaration. The rail (56px) has no room
     * for the track, so the row renders expanded only.
     */
    function BrightnessRow(props) {
      const wide = props === undefined || props === null || props.wide !== false;
      const t = props === undefined || props === null ? undefined : props.t;
      const [value, setValue] = React.useState(readBrightness);

      React.useEffect(() => {
        const body = document.body;
        body.style.setProperty('--skin-veil-brightness', String(value / 100));
        try {
          window.localStorage.setItem(BRIGHTNESS_KEY, String(value));
        } catch {
          /* private mode: the value still applies for this session */
        }
        return () => {
          body.style.removeProperty('--skin-veil-brightness');
        };
      }, [value]);

      if (!wide) return null;

      const label = typeof t === 'function' ? t('brightness.label') : 'Wallpaper brightness';

      return h(
        'div',
        { className: 'gv-slider-row' },
        h(SunGlyph, null),
        h('input', {
          className: 'gv-slider',
          type: 'range',
          min: BRIGHTNESS_MIN,
          max: BRIGHTNESS_MAX,
          step: 1,
          value,
          'aria-label': label,
          title: label,
          onChange: (event) => setValue(clampBrightness(Number(event.target.value))),
        }),
        h('span', { className: 'gv-slider-value' }, `${value}%`),
      );
    }

    const zh = {
      'brightness.label': '壁纸亮度',
    };

    const en = {
      'brightness.label': 'Wallpaper brightness',
    };

    /** Append the skin stylesheet and mark the body; returns its disposer. */
    function installStyle() {
      if (typeof document === 'undefined') return () => {};

      const styleElement = document.createElement('style');
      styleElement.setAttribute('data-dsh-skin', PACKAGE_ID);
      styleElement.textContent = CSS;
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
              id: 'glass-veil-brightness',
              order: 10,
              locale: NS,
            },
            BrightnessRow,
          ),
        );
      },
    };
  },
});
