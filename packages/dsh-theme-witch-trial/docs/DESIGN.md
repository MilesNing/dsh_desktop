# Design notes — witch-trial theme

Private theme. Keep this file out of any future public package unless the
palette and motifs stay as the original drawings they are here.

## Where the look comes from

Reference material (read-only, never packaged): the extracted UI art of
*Mahou Shoujo no Majo Saiban* kept on the author's Desktop (`ui/` — 513 PNGs,
including `TitleLogo@ZhHans`, `TopFrame`, `BottomFrame`, `MenuFrame`,
`StreamFrame`, `EvidenceFrame`, `ExecutionButton_Frame`, `UI_Trial`).

The extraction's own `_NOTICE.txt` allows local viewing only and forbids
reusing or redistributing game data, so this theme **samples colours and
re-composes motifs as original SVG paths**. No game bitmap ships with it.

## Sampled colours

Measured with Pillow region averages and saturated-pixel histograms:

| Where | Value |
| --- | --- |
| `MenuFrame` screen (stone) | `#a49a98` |
| `MenuFrame` bezel | `#000000` |
| `EvidenceFrame` interior ink | `#0c090a` |
| `TopFrame` brush ink | `#110f0f` |
| `TitleLogo` heavy strokes | `#ce0421` |
| `StreamFrame` LIVE dot | `#ff6969` |
| muted rose (trial atlas) | `#9b414b` |
| magic-diamond indigo | `#293a78` |
| magic-diamond pale blue | `#afbfe1`, `#ced9f1` |
| antique gold (`TIME UP`) | `#8a5a00` … `#b8912f` |

Scheme mapping in `client.js`:

- light = paper/stone (`#efece7` base, `#f8f6f2` raised, warm ink text `#141212`)
- dark = ink night (`#0b0b0c` base, `#141313` raised, bone text `#ececec`)
- crimson carries brand, links, selection and the primary action
- indigo + antique gold appear only in the ornaments and the seal

## Ornaments

All procedurally drawn in `client.js`, no assets:

1. `shell.overlay` — quarter-frame corner with a hanging diamond and a
   scales-of-judgment mark; a 10px double frame line; two faint ink blots; a
   bottom brush-wash band with detached drops.
2. `conversation.composer.dock` — a 20px magic-diamond seal (indigo field,
   gold rim, pale four-point star).

`--wt-*` variables are declared on `:root` and switched under
`body[data-ds-dark-theme]`. Everything is click-through and animation-free.

## Token layer

`ctx.theme.overrideTokens('dsh-theme-witch-trial', TOKENS)` stacks over the
host's active light/dark palette; it never changes the saved preference and
its disposer restores the stock look. Only visible, non-`--dsw-static-*`
aliases are listed; static palette steps are left to the host.

## Re-verifying after a DSH upgrade

1. Read the shipped `@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css`
   and diff the alias names against `TOKENS` in `client.js`.
2. Run `node --check client.js` and `node scripts/verify.mjs`.
3. Reinstall the bundle and confirm the plugin row has no warning; check both
   schemes on the running page.
