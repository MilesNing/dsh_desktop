# dsh-theme-witch-trial

Private witch-trial theme for the DeepSeek Harness web client, built from the
game's own extracted UI art. **Not published**: the package is `private` and
contains game-derived artwork — see [PRIVATE-NOTICE.md](PRIVATE-NOTICE.md).

## What it does

- **Palette.** Light becomes paper/stone (`#efece7`), dark becomes ink night
  (`#0b0b0c`); crimson `#ce0421` / `#a30a1f` carries brand, links, selection and
  the primary action. Fonts, sizes and hit targets are untouched.
- **Transcript backdrop** (`conversation.hero.frame`). A paper crop, a diamond
  screen-tone and a magic ring paint at `z-index: -1` — above the Conversation
  background, below every glyph. On the blank home the title logo appears as a
  faint watermark. The slot's `children` are rendered unchanged, so the
  transcript keeps its own layout and typography.
- **Window edges** (`shell.overlay`). Click-through ink strips at the top and
  both sides, plus a vignette.
- **Footer band** (`shell.bottom`). A 56px ink-wash strip with the scales stamp,
  the book divider, the flame stamp and the magic badge. It is a layout strip of
  its own, so it never overlaps content; it hides below 768px.
- **Composer seal** (`conversation.composer.dock`). The 22px magic-diamond badge.

No tools, no session data, no network calls, no storage. Disable or remove the
row in **Plugins** to restore the stock look.

## Textures

`lib/assets/*.webp` are crops of the game's extracted UI art (title logo, ink
frames, debate stamps, magic badges, stone screen, screen-tone sheet). They are
generated from a reference directory that stays outside this repository:

```powershell
python scripts/build_assets.py            # defaults to the Desktop extraction
python scripts/build_assets.py --source "<dir with TopFrame.png, ...>"
```

The script crops, resizes and re-encodes to WebP, names every file
`<key>-<sha1-12>.webp` (the host's package-asset convention, so a changed image
gets a new URL), removes stale files, rewrites the generated `ASSETS` block in
[client.js](client.js) and refreshes [docs/ASSETS.md](docs/ASSETS.md).

The host serves those files at `/plugins/dsh-theme-witch-trial/assets/<file>`
because the manifest publishes `"./assets/*": "./lib/assets/*"`. Every
background also carries a gradient fallback and every image hides itself on
error, so a missing asset degrades to a plain ink frame.

## Install

1. **Plugins → Add plugin** → pick this directory, or point the plugin manager's
   `install_bundle` at the absolute path.
2. The row appears as **Witch trial theme (private, textures) /
   魔女裁判主题（私有·贴图版）**.
3. **Restart DSH.** The asset route resolves through the package manifest, which
   the Host caches per process; a page refresh alone cannot see a new export.
   After a restart, refresh the page so the new client bundle loads.

## Verify

```powershell
node --check client.js
node scripts/verify.mjs        # manifest, patch, locales, tokens, asset hashes
```

Then confirm the asset route answers (same origin as the running GUI):

```powershell
Invoke-WebRequest "http://127.0.0.1:<port>/plugins/dsh-theme-witch-trial/assets/band-5a318dd09729.webp"
# 200 image/webp
```

## Limits

- Overrides alias tokens only; another theme plugin that overrides the same
  tokens stacks by load order.
- The footer band is dark in both colour schemes (it is the game's frame art)
  and reserves 56px of height; widen the window past 768px to see it.
- Decorative layers are `pointer-events: none`; none of them carries text.
- No settings, no animated intro, no icon or font replacement.
- Built and checked against DSH `0.2.2-rc.5`; see [docs/DESIGN.md](docs/DESIGN.md)
  for the re-verification steps after a host upgrade.

## Files

- `client.js` — token table, generated `ASSETS` map, stylesheet, and the four
  slot components (`HeroLayer`, `WitchFrame`, `Band`, `WitchSeal`).
- `scripts/build_assets.py` — the texture pipeline.
- `scripts/verify.mjs` — static checks.
- `lib/assets/` — generated WebP crops (game-derived, private).
- `docs/DESIGN.md` — seats, recipes, palette, upgrade checklist.
