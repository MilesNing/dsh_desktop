/**
 * Witch-trial theme — browser half, texture edition.
 *
 * Four seats, none of which paint over text:
 *
 *   - `conversation.hero.frame` wraps the scrolling transcript and paints the
 *     paper, diamond screen-tone and magic ring at `z-index: -1` — above the
 *     Conversation background, below all content. On the blank home it also
 *     shows the title logo as a faint watermark. The wrapped children are
 *     rendered unchanged, so layout and typography stay the host's.
 *   - `shell.overlay` (click-through, root list) draws the ink edge strips at
 *     the window border.
 *   - `shell.bottom` (empty by default) holds the 56px ink-wash footer band
 *     with the debate stamps, the book divider and the magic badge. It is a
 *     layout strip of its own and hides below 768px.
 *   - `conversation.composer.dock` shows the 22px magic-diamond seal.
 *
 * Every image is a package asset served from `/plugins/<pkg>/assets/`; the
 * generated ASSETS map below carries content-hashed names. Each background
 * keeps a gradient fallback, and images hide themselves when they fail, so a
 * missing asset degrades to a plain ink frame instead of a broken page.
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

    // @assets-begin
    const ASSETS = {
      edgeTop: 'plugins/dsh-theme-witch-trial/assets/edgeTop-e6ad1a16cf7b.webp',
      edgeSide: 'plugins/dsh-theme-witch-trial/assets/edgeSide-5132cf31ad05.webp',
      band: 'plugins/dsh-theme-witch-trial/assets/band-5a318dd09729.webp',
      paper: 'plugins/dsh-theme-witch-trial/assets/paper-1af7c94a3557.webp',
      tone: 'plugins/dsh-theme-witch-trial/assets/tone-181356224081.webp',
      ring: 'plugins/dsh-theme-witch-trial/assets/ring-38ae6569e84a.webp',
      logo: 'plugins/dsh-theme-witch-trial/assets/logo-f17239a4eae5.webp',
      libra: 'plugins/dsh-theme-witch-trial/assets/libra-82061f35e511.webp',
      book: 'plugins/dsh-theme-witch-trial/assets/book-f0b84681f2a0.webp',
      flame: 'plugins/dsh-theme-witch-trial/assets/flame-d11d1401d9e9.webp',
      magic: 'plugins/dsh-theme-witch-trial/assets/magic-a493f04485de.webp',
      magicBand: 'plugins/dsh-theme-witch-trial/assets/magicBand-831505fb078b.webp',
    };
    // @assets-end

    const CSS = `
:root {
  --wt-mark: rgba(163, 10, 31, 0.45);
  --wt-gold: rgba(138, 90, 0, 0.50);
  --wt-vignette: rgba(60, 45, 40, 0.10);
  --wt-blot: rgba(60, 45, 40, 0.07);
}
body[data-ds-dark-theme] {
  --wt-mark: rgba(205, 5, 35, 0.55);
  --wt-gold: rgba(184, 145, 47, 0.55);
  --wt-vignette: rgba(0, 0, 0, 0.45);
  --wt-blot: rgba(0, 0, 0, 0.30);
}

/* Frame-wide edge strips: window border only, never content. */
.wt-overlay {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.wt-edge {
  position: absolute;
  pointer-events: none;
  background-repeat: no-repeat;
  background-size: 100% 100%;
  opacity: 0.9;
}
.wt-edge-top {
  left: 0;
  right: 0;
  top: 0;
  height: 8px;
  background-image: url("${ASSETS.edgeTop}"), linear-gradient(180deg, rgba(6, 6, 6, 0.85), rgba(6, 6, 6, 0));
}
.wt-edge-left {
  top: 0;
  bottom: 0;
  left: 0;
  width: 6px;
  background-image: url("${ASSETS.edgeSide}"), linear-gradient(90deg, rgba(6, 6, 6, 0.8), rgba(6, 6, 6, 0));
}
.wt-edge-right {
  top: 0;
  bottom: 0;
  right: 0;
  width: 6px;
  transform: scaleX(-1);
  background-image: url("${ASSETS.edgeSide}"), linear-gradient(90deg, rgba(6, 6, 6, 0.8), rgba(6, 6, 6, 0));
}
body[data-ds-dark-theme] .wt-edge {
  filter: invert(1) brightness(1.15);
  opacity: 0.28;
}
.wt-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(120% 100% at 50% 42%, transparent 62%, var(--wt-vignette) 100%);
}
.wt-blot {
  position: absolute;
  left: -80px;
  bottom: 60px;
  width: 420px;
  height: 260px;
  opacity: 0.8;
  background: radial-gradient(closest-side, var(--wt-blot), transparent 72%);
}

/* Transcript backdrop: behind every glyph, above the Conversation background. */
.wt-hero-layer { display: contents; }
.wt-hero-paper,
.wt-hero-tone,
.wt-hero-ring,
.wt-hero-logo {
  position: absolute;
  z-index: -1;
  pointer-events: none;
}
.wt-hero-paper {
  inset: 0;
  background-image: url("${ASSETS.paper}");
  background-position: center;
  background-size: cover;
  opacity: 0.10;
}
.wt-hero-tone {
  inset: 0;
  background-image: url("${ASSETS.tone}");
  background-size: 256px 256px;
  background-repeat: repeat;
  opacity: 0.05;
  -webkit-mask-image: radial-gradient(76% 72% at 50% 45%, transparent 30%, #000 100%);
  mask-image: radial-gradient(76% 72% at 50% 45%, transparent 30%, #000 100%);
}
.wt-hero-ring {
  right: 5%;
  bottom: 8%;
  width: min(38vh, 320px);
  height: min(38vh, 320px);
  background: url("${ASSETS.ring}") center / contain no-repeat;
  opacity: 0.07;
}
.wt-hero-logo {
  left: 50%;
  top: 24%;
  width: min(46vw, 480px);
  height: auto;
  transform: translateX(-50%);
  opacity: 0.12;
  user-select: none;
}
body[data-ds-dark-theme] .wt-hero-paper {
  filter: invert(1) grayscale(1);
  opacity: 0.06;
}
body[data-ds-dark-theme] .wt-hero-logo {
  filter: invert(1) brightness(0.9);
  opacity: 0.10;
}

/* Footer band: its own layout strip, so it never overlaps content. */
.wt-band {
  position: relative;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 18px;
  background-color: #0a0a0b;
  background-image: url("${ASSETS.band}"), linear-gradient(180deg, #131313 0%, #050506 100%);
  background-size: 100% 100%, 100% 100%;
  background-repeat: no-repeat;
}
.wt-band-side {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.wt-band-rule {
  width: 72px;
  height: 1px;
  background: linear-gradient(90deg, rgba(205, 5, 35, 0), rgba(205, 5, 35, 0.55), rgba(205, 5, 35, 0));
}
.wt-band-stamp {
  display: block;
  width: auto;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6));
}
.wt-band-libra { height: 34px; opacity: 0.85; }
.wt-band-flame { height: 30px; opacity: 0.8; }
.wt-band-badge { height: 26px; opacity: 0.95; }
.wt-band-book { height: 26px; opacity: 0.7; }
.wt-band-center { display: flex; align-items: center; justify-content: center; }
@media (max-width: 767px) {
  .wt-band { display: none; }
}

/* Composer seal. */
.wt-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0 6px 2px;
  pointer-events: none;
}
.wt-seal-img {
  display: block;
  height: 22px;
  width: auto;
  opacity: 0.92;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.35));
}
`;

    /** Append the theme stylesheet; returns its disposer. */
    function installStyle() {
      if (typeof document === 'undefined') return () => {};
      const element = document.createElement('style');
      element.setAttribute('data-dsh-theme', PACKAGE_ID);
      element.textContent = CSS;
      document.head.appendChild(element);
      return () => { element.remove(); };
    }

    /** Hide a decorative image whose asset failed to resolve. */
    function hideOnError(event) {
      const image = event && event.currentTarget;
      if (image && image.style) image.style.display = 'none';
    }

    /** Decorative image bound to one generated asset. */
    function art(className, source, key) {
      return h('img', {
        key,
        className,
        src: source,
        alt: '',
        draggable: false,
        onError: hideOnError,
      });
    }

    /**
     * Transcript backdrop. The slot hands the wrapped scroll body through
     * `children`; the `display: contents` wrapper keeps it a direct flex item
     * and every decoration sits at `z-index: -1`.
     */
    function HeroLayer(props) {
      const hero = props !== undefined && props !== null && props.hero === true;
      const children = props === undefined || props === null ? undefined : props.children;
      return h('div', { className: 'wt-hero-layer' },
        h('div', { className: 'wt-hero-paper' }),
        h('div', { className: 'wt-hero-tone' }),
        h('div', { className: 'wt-hero-ring' }),
        hero ? art('wt-hero-logo', ASSETS.logo, 'logo') : null,
        children);
    }

    /** Window-edge ink strips in the click-through overlay layer. */
    function WitchFrame() {
      return h('div', { className: 'wt-overlay', 'aria-hidden': 'true' },
        h('div', { className: 'wt-edge wt-edge-top' }),
        h('div', { className: 'wt-edge wt-edge-left' }),
        h('div', { className: 'wt-edge wt-edge-right' }),
        h('div', { className: 'wt-vignette' }),
        h('div', { className: 'wt-blot' }));
    }

    /** 56px ink-wash footer band; it owns its height, so it reserves layout space. */
    function Band() {
      return h('div', { className: 'wt-band', 'aria-hidden': 'true' },
        h('div', { className: 'wt-band-side' },
          art('wt-band-stamp wt-band-libra', ASSETS.libra, 'libra'),
          h('div', { className: 'wt-band-rule' })),
        h('div', { className: 'wt-band-center' },
          art('wt-band-stamp wt-band-book', ASSETS.book, 'book')),
        h('div', { className: 'wt-band-side' },
          h('div', { className: 'wt-band-rule' }),
          art('wt-band-stamp wt-band-flame', ASSETS.flame, 'flame'),
          art('wt-band-badge', ASSETS.magicBand, 'badge')));
    }

    /** Magic-diamond seal below the composer. */
    function WitchSeal() {
      return h('div', { className: 'wt-seal', 'aria-hidden': 'true' },
        art('wt-seal-img', ASSETS.magic, 'magic'));
    }

    return {
      inject: ['theme', 'slots'],
      apply(ctx) {
        if (ctx.theme !== undefined && typeof ctx.theme.overrideTokens === 'function') {
          ctx.effect(() => ctx.theme.overrideTokens(PACKAGE_ID, TOKENS), 'witch-trial: alias token layer');
        }
        ctx.effect(installStyle, 'witch-trial: theme stylesheet');
        ctx.slots.inject('conversation.hero.frame', () => ctx.slots.register({
          name: 'conversation.hero.frame',
          id: 'witch-trial-backdrop',
        }, HeroLayer));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'witch-trial-frame',
          order: 90,
        }, WitchFrame));
        ctx.slots.inject('shell.bottom', () => ctx.slots.register({
          name: 'shell.bottom',
          id: 'witch-trial-band',
        }, Band));
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'witch-trial-seal',
          order: 90,
        }, WitchSeal));
      },
    };
  },
});
