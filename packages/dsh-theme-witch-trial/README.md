# dsh-theme-witch-trial

Private ink-and-stone theme for the DeepSeek Harness web client. Not published:
the package is `private` on purpose, and it carries no third-party artwork.

## What it changes

- **Palette.** The host's light scheme becomes paper/stone (`#efece7` base,
  warm ink text), the dark scheme becomes ink night (`#0b0b0c` base, bone
  text). Crimson `#a30a1f` / `#cd0523` carries brand, links, selection and the
  primary action; success/warn/error stay desaturated so status still reads.
- **Ornaments.** Corner scales-of-judgment marks with a hanging diamond, a thin
  double frame, two faint ink blots and a bottom brush-wash band, all drawn as
  original SVG in the frame-wide overlay layer.
- **Seal.** A 20 px magic-diamond seal below the composer (indigo field, gold
  rim, pale four-point star).

Everything is visual: no tools, no session data, no network, no storage. The
light/dark choice and font settings stay with the host **Settings → General →
Appearance**.

## Install (local directory)

The bundle is a normal DSH bundle; there is nothing to build.

1. In DSH, open **Plugins → Add plugin** and pick this directory
   (`packages/dsh-theme-witch-trial`), or run an agent with the plugin manager
   and point `install_bundle` at the absolute path.
2. The row appears as **Witch trial theme (private) / 魔女裁判主题（私有）**.
3. Client code loads on the next DSH start; a hot disable/enable only toggles the
   row. Refresh the page after installing.

Disable or remove the row in **Plugins** to restore the stock look — the token
layer, stylesheet and slot entries are all disposed with the plugin.

## Requirements and verification

- Built and checked against DSH `0.2.2-rc.5` (client `ctx.theme.overrideTokens`,
  `shell.overlay` list slot, `conversation.composer.dock`).
- `node --check client.js` and `node scripts/verify.mjs` cover syntax, the
  manifest, the patch row, locale detail paths and the token table. Visual
  rendering is verified on the running Web GUI.

## Limits

- Overrides alias tokens only. Another theme plugin that overrides the same
  tokens stacks by load order.
- Decorations sit in `shell.overlay`, above every column and click-through; a
  wallpaper plugin will simply layer with them.
- No settings in this version; no icon/font replacement; no animated intro.

## Files

- `client.js` — token table, ornament stylesheet, `WitchFrame` and `WitchSeal`.
- `index.js` — empty host half, present so the bundle row resolves.
- `cordis.patch.yml` — inserts the `theme-witch-trial` row.
- `docs/DESIGN.md` — sampled palette, motifs and how to re-verify after a host
  upgrade.
