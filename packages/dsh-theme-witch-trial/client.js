/**
 * Witch-trial theme — browser half.
 *
 * Paints the web client with the ink / stone-white / crimson palette sampled
 * from the reference UI art, and adds three original ornaments:
 *
 *   - `shell.overlay` (root list, click-through): corner scales-of-judgment
 *     marks, a thin inset frame, ink blots and a bottom ink-wash band.
 *   - `conversation.composer.dock`: a small magic-diamond seal below the
 *     composer.
 *
 * Everything here is visual only. Tokens are stacked through
 * `ctx.theme.overrideTokens`, which composes with the host light/dark scheme
 * and is removed on unload; the ornament stylesheet and both slot entries are
 * registered as effects, so disabling the bundle restores the stock look.
 */
window.__ModuleLoader__.load({
  id: 'dsh-theme-witch-trial',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PACKAGE_ID = 'dsh-theme-witch-trial';

    /** One alias override: both palettes are mandatory. */
    const p = (light, dark) => ({ light, dark });

    /**
     * Alias-token layer. Names come from the host's design-platform sheet; only
     * visible, non-static aliases are overridden so unlisted surfaces keep the
     * shipped palettes.
     */
    const TOKENS = {
      // Surfaces
      '--dsw-alias-bg-base': p('#efece7', '#0b0b0c'),
      '--dsw-alias-bg-layer-1': p('#f8f6f2', '#141313'),
      '--dsw-alias-bg-layer-2': p('#efeae3', '#1d1b1b'),
      '--dsw-alias-bg-layer-3': p('#e6e0d7', '#262323'),
      '--dsw-alias-bg-overlay': p('#f8f6f2', '#191717'),
      '--dsw-alias-bg-skeleton': p('rgba(28, 22, 18, 0.05)', 'rgba(255, 255, 255, 0.07)'),
      '--dsw-alias-bg-document-selection': p('rgba(163, 10, 31, 0.18)', 'rgba(205, 5, 35, 0.30)'),
      '--dsw-alias-bg-document-preview': p('#ece7df', '#0d0c0c'),
      '--dsw-alias-label-document-preview': p('#5f5854', '#b7b0ac'),
      '--dsw-alias-bg-module-platform': p('#f1ece4', '#1c1a1a'),
      '--dsw-alias-bg-multi-select': p('#f1ece4', '#262323'),

      // Borders
      '--dsw-alias-border-l1': p('rgba(28, 22, 18, 0.08)', 'rgba(255, 255, 255, 0.07)'),
      '--dsw-alias-border-l2': p('rgba(28, 22, 18, 0.14)', 'rgba(255, 255, 255, 0.13)'),
      '--dsw-alias-border-l2-darkmode-thin': p('rgba(28, 22, 18, 0.14)', 'rgba(255, 255, 255, 0.07)'),
      '--dsw-alias-border-l3': p('rgba(28, 22, 18, 0.18)', 'rgba(255, 255, 255, 0.17)'),
      '--dsw-alias-border-l4': p('rgba(28, 22, 18, 0.24)', 'rgba(255, 255, 255, 0.22)'),
      '--dsw-alias-border-selected': p('#a30a1f', '#cd0523'),

      // Brand and buttons
      '--dsw-alias-brand-primary': p('#a30a1f', '#cd0523'),
      '--dsw-alias-brand-primary-invert': p('#141212', '#f2eeea'),
      '--dsw-alias-brand-text': p('#141212', '#f5f2ee'),
      '--dsw-alias-button-primary-fill': p('#a30a1f', '#cd0523'),
      '--dsw-alias-button-primary-hover': p('#8c081b', '#e01d3a'),
      '--dsw-alias-button-primary-dimmed': p('#e8d9d8', '#3a2326'),
      '--dsw-alias-button-contrast-fill': p('#141212', '#f2eeea'),
      '--dsw-alias-button-elevated-fill': p('#faf8f4', '#1f1c1c'),
      '--dsw-alias-button-floating-fill': p('#f8f6f2', '#1c1919'),
      '--dsw-alias-button-floating-hover': p('#efeae3', '#262222'),
      '--dsw-alias-button-ghost-active-fill': p('#e9e3db', '#262323'),
      '--dsw-alias-button-ghost-active-hover': p('#f1ece4', '#2e2a2a'),
      '--dsw-alias-button-ghost-active-border': p('#b8afa2', '#4a4444'),
      '--dsw-alias-button-info-fill': p('#a30a1f', '#cd0523'),
      '--dsw-alias-button-info-hover': p('#c0142c', '#e01d3a'),
      '--dsw-alias-label-on-color': p('#faf7f4', '#fff8f6'),

      // Labels
      '--dsw-alias-label-primary': p('#141212', '#ececec'),
      '--dsw-alias-label-secondary': p('#5f5854', '#a39d9a'),
      '--dsw-alias-label-tertiary': p('#6f6862', '#8b8582'),
      '--dsw-alias-label-caption': p('#756d67', '#7a7471'),
      '--dsw-alias-label-dimmed': p('#d8d1c9', '#3a3535'),
      '--dsw-alias-label-primary-dimmed': p('#2a2624', '#d9d5d2'),
      '--dsw-alias-label-primary-inverted': p('#faf7f4', '#191717'),
      '--dsw-alias-label-primary-foreground': p('#faf7f4', '#191717'),
      '--dsw-alias-label-primary-bluish': p('#141212', '#e7e3df'),
      '--dsw-alias-label-shimmer': p('rgba(20, 18, 18, 0.30)', 'rgba(255, 255, 255, 0.45)'),
      '--dsw-alias-label-deep-diving': p('#a30a1f', '#e8a0a8'),
      '--dsw-alias-label-deep-diving-shimmer': p('rgba(163, 10, 31, 0.30)', 'rgba(232, 160, 168, 0.35)'),
      '--dsw-alias-menu-icon': p('#4a4440', '#d9d5d2'),
      '--dsw-alias-link': p('#9c1230', '#e0737f'),

      // Cards and hover cards
      '--dsw-alias-card-fill': p('#faf8f4', '#191717'),
      '--dsw-alias-card-fill-hover': p('#f2eee7', '#211e1e'),
      '--dsw-alias-card-tile-fill': p('rgba(255, 255, 255, 0.55)', 'rgba(255, 255, 255, 0.05)'),
      '--dsw-alias-hovercard-bg': p('#231f1d', '#1c1919'),
      '--dsw-alias-hovercard-label-primary': p('#faf7f4', '#f5f2ee'),
      '--dsw-alias-hovercard-label-secondary': p('#d8d1c9', '#cfc8c4'),
      '--dsw-alias-hovercard-label-tertiary': p('#a8a09a', '#a39d9a'),
      '--dsw-alias-hovercard-state-done': p('#8f9ad4', '#8f9ad4'),
      '--dsw-alias-hovercard-state-error': p('#ef6b7c', '#ef6b7c'),

      // Interaction
      '--dsw-alias-interactive-bg-hover': p('rgba(28, 22, 18, 0.06)', 'rgba(255, 255, 255, 0.07)'),
      '--dsw-alias-interactive-bg-hover-solid': p('#e9e3db', '#232020'),
      '--dsw-alias-interactive-bg-hover-accent': p('rgba(163, 10, 31, 0.10)', 'rgba(205, 5, 35, 0.18)'),
      '--dsw-alias-interactive-bg-hover-danger': p('rgba(163, 10, 31, 0.07)', 'rgba(226, 53, 75, 0.18)'),
      '--dsw-alias-interactive-bg-active': p('rgba(28, 22, 18, 0.10)', 'rgba(255, 255, 255, 0.12)'),

      // Markdown and code
      '--dsw-alias-markdown-code-block': p('#f4f0e8', '#131111'),
      '--dsw-alias-markdown-code-block-banner': p('#eae5dc', '#1b1919'),
      '--dsw-alias-markdown-inline-code': p('#f1ece4', '#1f1d1d'),
      '--dsw-alias-markdown-placeholder': p('#e8e2da', '#262323'),
      '--dsw-alias-markdown-tag': p('#ece7df', '#1e1b1b'),
      '--dsw-alias-markdown-citation': p('#f0ebe3', '#2a2626'),
      '--dsw-alias-markdown-code-segment-selected': p('#faf8f4', '#262323'),
      '--dsw-alias-markdown-code-segment-unselected': p('#e9e4dc', '#1a1818'),

      // Scrollbars
      '--dsw-alias-scrollbar-bg-l1': p('#cdc5b9', '#2f2b2b'),
      '--dsw-alias-scrollbar-bg-l2': p('#c4bbad', '#3a3535'),
      '--dsw-alias-scrollbar-hover-l1': p('#b3a99c', '#454040'),
      '--dsw-alias-scrollbar-hover-l2': p('#a1968a', '#514b4b'),

      // State
      '--dsw-alias-state-success-primary': p('#4d7358', '#6f8f74'),
      '--dsw-alias-state-success-secondary': p('#6f947a', '#86a389'),
      '--dsw-alias-state-success-tertiary': p('#e4ebe3', '#1d2a20'),
      '--dsw-alias-state-warn-primary': p('#8a6a2f', '#b8912f'),
      '--dsw-alias-state-warn-secondary': p('#a8843f', '#d0ad52'),
      '--dsw-alias-state-warn-tertiary': p('#f2e9d8', '#2b2317'),
      '--dsw-alias-state-warn-label': p('#8a6a2f', '#c9a45a'),
      '--dsw-alias-state-error-primary': p('#a30a1f', '#e2354b'),
      '--dsw-alias-state-error-secondary': p('#c04a58', '#ef6b7c'),
      '--dsw-alias-state-idle-primary': p('#b3aca4', '#7d7777'),
      '--dsw-alias-state-done-primary': p('#4a5596', '#8f9ad4'),
      '--dsw-alias-state-business-primary': p('#a30a1f', '#cd0523'),
      '--dsw-alias-state-business-tertiary': p('#f2e2e3', '#2b1418'),
      '--dsw-alias-switch-thumb': p('#ffffff', '#cfc8c4'),

      // Toasts and tooltips
      '--dsw-alias-toast-bg': p('#231f1d', '#1f1c1c'),
      '--dsw-alias-toast-label': p('#faf7f4', '#f2eeea'),
      '--dsw-alias-toast-action': p('#e8a0a8', '#e0a7ae'),
      '--dsw-alias-tooltip-bg': p('#2a2624', '#232020'),
      '--dsw-alias-tooltip-label': p('#faf7f4', '#f2eeea'),
      '--dsw-alias-tooltip-key-bg': p('#3a3532', '#332f2f'),

      // Trajectory, turn triggers and diffs
      '--dsw-alias-trajectory-accent': p('#a30a1f', '#cd0523'),
      '--dsw-alias-turn-trigger-bg': p('#f1ece4', 'rgba(255, 255, 255, 0.07)'),
      '--dsw-alias-turn-trigger-bg-hover': p('#e9e3db', 'rgba(255, 255, 255, 0.12)'),
      '--dsw-alias-code-diff-added': p('rgba(77, 115, 88, 0.10)', 'rgba(111, 143, 116, 0.14)'),
      '--dsw-alias-code-diff-deleted': p('rgba(163, 10, 31, 0.09)', 'rgba(226, 53, 75, 0.14)'),
      '--dsw-alias-file-diff-added-bg': p('#eaf0e6', '#1c2a20'),
      '--dsw-alias-file-diff-added-gutter': p('#f1f5ee', '#16201a'),
      '--dsw-alias-file-diff-added-marker': p('#4d7358', '#6f947a'),
      '--dsw-alias-file-diff-deleted-bg': p('#f6e7e6', '#2c1a1c'),
      '--dsw-alias-file-diff-deleted-gutter': p('#faf0ef', '#201416'),
      '--dsw-alias-file-diff-deleted-marker': p('#a30a1f', '#e2354b'),

      // Illustration
      '--dsw-alias-illustration-background': p('#f2eee7', '#1c1a1a'),
      '--dsw-alias-illustration-backing': p('#ddd5c9', '#2a2626'),
      '--dsw-alias-illustration-surface': p('#efeae3', '#3a3434'),
      '--dsw-alias-illustration-detail': p('#b7ada0', '#5a5353'),
      '--dsw-alias-illustration-inset': p('#ddd5c9', '#2a2626'),
      '--dsw-alias-illustration-shadow': p('#ddd5c9', '#2a2626'),

      // Composer, sidebar and menu surfaces
      '--dsw-specific-bubble': p('#f3e9e6', '#1d1a1a'),
      '--dsw-specific-bubble-highlight': p('#e9d7d2', '#2a2626'),
      '--dsw-specific-input-major': p('#fbf9f5', '#161414'),
      '--dsw-specific-login-input': p('#f6f3ee', '#161414'),
      '--dsw-specific-sidebar-fill': p('#e9e4dc', '#0f0e0e'),
      '--dsw-specific-sidebar-nav-item-active': p('#ded6cb', '#221f1f'),
      '--dsw-specific-sidebar-nav-item-active-accent': p('#e8d9d6', '#2e2224'),
      '--dsw-specific-sidebar-right-flash': p('#a30a1f', '#cd0523'),
      '--dsw-specific-selector': p('#ece7df', '#262323'),
      '--dsw-specific-tip': p('#f4f0e9', '#201d1d'),
      '--dsw-specific-guide-hero': p('#e6e0d7', '#262323'),
      '--dsw-specific-file-upload-track': p('rgba(30, 24, 20, 0.08)', 'rgba(0, 0, 0, 0.08)'),
      '--dsw-menu-surface-fill': p('rgba(250, 247, 242, 0.72)', 'rgba(26, 23, 23, 0.72)'),
      '--dsw-alias-menu-group-header-fill': p('rgba(243, 239, 232, 0.94)', 'rgba(30, 27, 27, 0.94)'),
      '--dsw-specific-menu': p('rgba(250, 247, 242, 0.72)', 'rgba(26, 23, 23, 0.72)'),
    };

    /** Seal of judgment: beam, post, two pans and a hanging diamond. */
    const CORNER_PATHS = [
      'M95 9H34Q9 9 9 34V95',
      'M66 21 75 30 66 39 57 30Z',
      'M59 44v12',
      'M42 56H76',
      'M42 56 34 64M42 56 50 64',
      'M34 64Q42 76 50 64',
      'M76 56 68 64M76 56 84 64',
      'M68 64Q76 76 84 64',
      'M52 72h14',
    ];

    /** Bottom brush edge: an irregular ink wash with a few detached drops. */
    const BAND_PATH = 'M0 64V30C60 24 110 38 170 30C230 22 280 40 340 32C400 24 450 42 510 30C570 18 620 38 680 30C740 22 790 40 850 32C910 24 960 40 1020 30C1080 20 1140 36 1200 28V64Z';
    const BAND_DROPS = [
      [86, 18, 2.2],
      [248, 12, 1.6],
      [404, 20, 2.6],
      [562, 10, 1.8],
      [718, 17, 2.1],
      [902, 12, 1.5],
      [1064, 16, 2.4],
    ];

    /** Loose ink blot used as a faint page watermark. */
    const BLOT_PATH = 'M18 66C10 44 34 22 62 24C84 8 122 12 134 30C158 28 178 44 172 62C190 78 168 100 142 96C120 112 86 108 74 94C48 100 24 88 18 66Z';

    const CSS = `
:root {
  --wt-mark: rgba(163, 10, 31, 0.45);
  --wt-gold: rgba(138, 90, 0, 0.50);
  --wt-ink: rgba(12, 9, 10, 0.16);
  --wt-wash: rgba(60, 45, 40, 0.06);
  --wt-vignette: rgba(60, 45, 40, 0.10);
  --wt-indigo: #293a78;
  --wt-indigo-ink: #e8edf9;
}
body[data-ds-dark-theme] {
  --wt-mark: rgba(205, 5, 35, 0.55);
  --wt-gold: rgba(184, 145, 47, 0.55);
  --wt-ink: rgba(0, 0, 0, 0.55);
  --wt-wash: rgba(0, 0, 0, 0.35);
  --wt-vignette: rgba(0, 0, 0, 0.45);
  --wt-indigo: #2b3a7a;
  --wt-indigo-ink: #e8edf9;
}
.wt-theme-root {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.wt-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(120% 100% at 50% 42%, transparent 58%, var(--wt-vignette) 100%);
}
.wt-frame-line {
  position: absolute;
  inset: 10px;
  border: 1px solid var(--wt-mark);
  border-radius: 10px;
  opacity: 0.35;
}
.wt-frame-line::after {
  content: "";
  position: absolute;
  inset: 3px;
  border: 1px solid var(--wt-gold);
  border-radius: 8px;
  opacity: 0.35;
}
.wt-corner {
  position: absolute;
  width: 96px;
  height: 96px;
  color: var(--wt-mark);
  opacity: 0.75;
}
.wt-corner-nw { top: 4px; left: 4px; }
.wt-corner-ne { top: 4px; right: 4px; transform: scaleX(-1); }
.wt-corner-sw { bottom: 4px; left: 4px; transform: scaleY(-1); }
.wt-corner-se { bottom: 4px; right: 4px; transform: scale(-1, -1); }
.wt-blot {
  position: absolute;
  color: var(--wt-wash);
  display: block;
}
.wt-blot-a { left: -70px; bottom: -50px; width: 420px; }
.wt-blot-b { right: -60px; top: -40px; width: 300px; transform: rotate(160deg); }
.wt-band {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 64px;
  display: block;
}
.wt-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0 6px 2px;
  pointer-events: none;
  opacity: 0.9;
}
.wt-seal svg {
  display: block;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.35));
}
`;

    /** Append the ornament stylesheet; returns its disposer. */
    function installStyle() {
      if (typeof document === 'undefined') return () => {};
      const element = document.createElement('style');
      element.setAttribute('data-dsh-theme', PACKAGE_ID);
      element.textContent = CSS;
      document.head.appendChild(element);
      return () => { element.remove(); };
    }

    /** One corner mark: scales of judgment inside a quarter frame. */
    function corner(className, key) {
      return h('svg', {
        key,
        className: 'wt-corner ' + className,
        viewBox: '0 0 96 96',
        width: 96,
        height: 96,
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('g', {
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }, CORNER_PATHS.map((d, index) => h('path', { key: index, d, opacity: index === 0 ? 1 : 0.85 }))));
    }

    /** Frame-wide decorations in the click-through overlay layer. */
    function WitchFrame() {
      return h('div', { className: 'wt-theme-root', 'aria-hidden': 'true' },
        h('div', { className: 'wt-vignette' }),
        h('div', { className: 'wt-frame-line' }),
        corner('wt-corner-nw', 'nw'),
        corner('wt-corner-ne', 'ne'),
        corner('wt-corner-sw', 'sw'),
        corner('wt-corner-se', 'se'),
        h('svg', { className: 'wt-blot wt-blot-a', viewBox: '0 0 200 120', 'aria-hidden': 'true', focusable: 'false' },
          h('path', { d: BLOT_PATH, fill: 'currentColor' })),
        h('svg', { className: 'wt-blot wt-blot-b', viewBox: '0 0 200 120', 'aria-hidden': 'true', focusable: 'false' },
          h('path', { d: BLOT_PATH, fill: 'currentColor' })),
        h('svg', {
          className: 'wt-band',
          viewBox: '0 0 1200 64',
          preserveAspectRatio: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('path', { d: BAND_PATH, fill: 'var(--wt-ink)', opacity: 0.45 }),
          h('g', { fill: 'var(--wt-ink)' }, BAND_DROPS.map(([cx, cy, r], index) =>
            h('circle', { key: index, cx, cy, r })))));
    }

    /** Magic-diamond seal shown under the composer. */
    function WitchSeal() {
      return h('div', { className: 'wt-seal', 'aria-hidden': 'true' },
        h('svg', { viewBox: '0 0 40 40', width: 20, height: 20, focusable: 'false' },
          h('path', {
            d: 'M20 2 37 20 20 38 3 20Z',
            fill: 'var(--wt-indigo)',
            stroke: 'var(--wt-gold)',
            strokeWidth: 1.2,
          }),
          h('path', {
            d: 'M20 7 33 20 20 33 7 20Z',
            fill: 'none',
            stroke: 'var(--wt-gold)',
            strokeWidth: 0.8,
            opacity: 0.65,
          }),
          h('path', {
            d: 'M6 20H2M34 20H38',
            stroke: 'var(--wt-gold)',
            strokeWidth: 1.2,
            strokeLinecap: 'round',
          }),
          h('path', {
            d: 'M20 11 22.6 17.4 29 20 22.6 22.6 20 29 17.4 22.6 11 20 17.4 17.4Z',
            fill: 'var(--wt-indigo-ink)',
          })));
    }

    return {
      inject: ['theme', 'slots'],
      apply(ctx) {
        if (ctx.theme !== undefined && typeof ctx.theme.overrideTokens === 'function') {
          ctx.effect(() => ctx.theme.overrideTokens(PACKAGE_ID, TOKENS), 'witch-trial: alias token layer');
        }
        ctx.effect(installStyle, 'witch-trial: ornament stylesheet');
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'witch-trial-frame',
          order: 90,
        }, WitchFrame));
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'witch-trial-seal',
          order: 90,
        }, WitchSeal));
      },
    };
  },
});
