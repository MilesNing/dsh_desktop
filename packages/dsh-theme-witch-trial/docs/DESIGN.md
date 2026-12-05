# Design notes — witch-trial theme (texture edition)

Private theme. The package ships game-derived artwork; it must stay private and
must not be redistributed ([PRIVATE-NOTICE.md](../PRIVATE-NOTICE.md)). A clean,
redistributable direction exists in git history at `8492fc3` (v0.1.0, all
ornaments drawn as SVG).

## Where the look comes from

Reference material (read-only, never packaged as source): the extracted UI art of
*Mahou Shoujo no Majo Saiban* under `ui/` on the author's Desktop — `TopFrame`,
`BottomFrame`, `MenuFrame`, `StreamFrame`, `TitleLogo@ZhHans`,
`Debate_Deco_*`, `Magic_*@ZhHans`, `Shape_Annulus_AngleGradient`, `Diamonds15`
in `atlas/`.

Measured values that drive the palette:

| Where | Value |
| --- | --- |
| `MenuFrame` screen (stone) | `#a49a98` |
| `EvidenceFrame` interior ink | `#0c090a` |
| `TopFrame` brush ink | `#110f0f` |
| `TitleLogo` heavy strokes | `#ce0421` |
| magic-diamond indigo | `#293a78`, pale `#afbfe1` |
| antique gold | `#8a5a00` … `#b8912f` |

## Seats

| Seat | Occupant | Why it is safe |
| --- | --- | --- |
| `conversation.hero.frame` | `HeroLayer` | `display: contents` wrapper; decorations at `z-index: -1`, below content; `children` rendered unchanged. Shipped pattern: `@deepseek-ai/dsh-client-ui-brand-official` `PixelWhale`. |
| `shell.overlay` | `WitchFrame` | root list slot, click-through by contract; strips only at the window border. |
| `shell.bottom` | `Band` | empty by default; single occupant owns its height, so nothing overlaps. Hidden under 768px. |
| `conversation.composer.dock` | `WitchSeal` | the official decoration seat under the composer. |

Deliberately untouched: `sidebar.brand.*`, header seats, chat rows, any host
component class name. No font, size, weight or spacing token is overridden.

## Texture recipes

`scripts/build_assets.py` owns the table; every output is WebP with alpha and a
`sha1-12` in the file name.

| key | source | crop → size | displayed as |
| --- | --- | --- | --- |
| edgeTop | TopFrame | (0,0,2560,150) → 1600×94 | 8px top edge |
| edgeSide | BottomFrame | (0,250,2560,429) → 1600×112, then rotate 90° → 112×1600 | 6px side edges |
| band | BottomFrame | (0,120,2560,429) → 1600×193 | footer background, 56px |
| paper | MenuFrame | (150,190,730,950) → 290×380 | transcript backdrop, 10% |
| tone | atlas/Diamonds15 | → 256×256 | screen tone, 5%, center masked out |
| ring | Shape_Annulus_AngleGradient | → 240×240 | magic ring, 7%, bottom-right |
| logo | TitleLogo@ZhHans | → 480×281 | blank-home watermark, 12% |
| libra / book / flame | `Debate_Deco_*_White` | 112×119 / 300×96 / 102×102 | footer band stamps (white ink for the dark band) |
| magic | Magic_Purple@ZhHans | 60×52 | composer seal at 22px |
| magicBand | Magic_Yellow@ZhHans | 50×43 | footer badge at 26px |

Dark scheme inverts the paper crop and the logo watermark so they read on ink;
the edge strips invert to faint bone-white hairlines.

## Token layer

`ctx.theme.overrideTokens('dsh-theme-witch-trial', TOKENS)` stacks over the
host's active light/dark palette; it never changes the saved preference and its
disposer restores the stock look. Only visible, non-`--dsw-static-*` aliases are
listed (125 entries).

## Re-verifying after a DSH upgrade

1. Diff the alias names against
   `@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css`.
2. Confirm the four slots still exist in
   `@deepseek-ai/dsh-client-ui-layout` and `...-ui-conversation` slot maps.
3. `node --check client.js` and `node scripts/verify.mjs`.
4. Restart the Host (the asset route reads the package manifest once per
   process), then check the asset URL and both colour schemes on the running page.
