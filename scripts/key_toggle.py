"""Prepare the two toggle renders for the sidebar switch.

The renders already ship straight alpha (the background is alpha 0 with an
arbitrary dark RGB), so nothing is keyed here when an alpha channel exists; a
render without one falls back to compositing white out.

The two frame the switch differently: one is a tight crop, the other floats in
splatter, so the same on-screen height would render their knobs at different
sizes. The inner knob is located (bright disc, eroded so the pill rim and stray
specks drop out) and the image is cropped to a band whose height is a fixed
multiple of that knob. With the knob at a constant fraction of the asset height,
both switches project the same knob size at the same CSS height, and the taller
light render simply reads as the larger switch.

Both crops are then padded onto one canvas with the knob exactly in the middle
(264x112 as measured). The footer renders the two images stacked so the switch
can cross-fade, and that only lines up if both assets share a size and a knob
centre; it also keeps the button's box the same width in both schemes, so the
switch no longer jumps sideways when the scheme flips.

Two stages:

    python key_toggle.py            # pad the existing crops onto one canvas
    python key_toggle.py --rebuild  # re-crop from the original renders, then pad

The pad stage is idempotent, so it can run on already-padded assets.
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

try:
    import numpy as np
except ImportError:  # pragma: no cover - numpy ships with the runtime
    np = None

OUT = Path(__file__).resolve().parent.parent / "assets"
PILL_ALPHA = 200  # pixels at or above this belong to the solid switch body
KNOB_LUMA = 140  # the knob is the bright disc inside the pill
ERODE = 15  # drops the 2-3px rim and small highlights, keeps the knob core
KNOB_HEIGHT_FRACTION = 0.273  # knob diameter / asset height, from the dark render
PADDING = 4
KNOB_RADIUS = 24.0  # disc + groove + rim, measured on the radial luma profile

SOURCES = {
    "toggle-dark.png": r"C:\Users\zhiyuan ning\.dsh\attachments\v1\objects\83\83f3f15d79d1eb740a61053f34969a6e7cc7ef823cf75dadbec3d045f0861ab7",
    "toggle-light.png": r"C:\Users\zhiyuan ning\.dsh\attachments\v1\objects\54\54c09124ae5ac3594aef690fcd1f0b9a0bd1428f359082f1777e73fdcd630b95",
}


def load(image: Image.Image) -> Image.Image:
    """Straight-alpha RGBA; only a source without alpha is keyed off white."""
    if image.mode in ("RGBA", "LA") or "transparency" in image.info:
        return image.convert("RGBA")
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size
    for y in range(height):
        for x in range(width):
            r, g, b, _ = pixels[x, y]
            alpha = 1.0 - min(r, g, b) / 255.0
            if alpha <= 0.0:
                pixels[x, y] = (0, 0, 0, 0)
                continue
            color = []
            for channel in (r, g, b):
                value = (channel - 255.0 * (1.0 - alpha)) / alpha
                color.append(max(0, min(255, int(round(value)))))
            pixels[x, y] = (color[0], color[1], color[2], int(round(alpha * 255)))
    return rgba


def pill_box(image: Image.Image) -> tuple[int, int, int, int] | None:
    alpha = image.getchannel("A").point(lambda value: 255 if value >= PILL_ALPHA else 0)
    return alpha.getbbox()


def knob_box(image: Image.Image) -> tuple[int, int, int, int] | None:
    """Bright disc core: threshold luminance, then erode thin structures away."""
    rgb = image.convert("RGB")
    mask = Image.new("L", rgb.size, 0)
    source = rgb.load()
    target = mask.load()
    alpha = image.getchannel("A").load()
    try:
        import numpy as np

        data = np.asarray(image).astype("int16")
        luma = 0.299 * data[..., 0] + 0.587 * data[..., 1] + 0.114 * data[..., 2]
        bright = ((luma > KNOB_LUMA) & (data[..., 3] > PILL_ALPHA)).astype("uint8") * 255
        mask = Image.fromarray(bright)
    except ImportError:  # pragma: no cover - numpy ships with the runtime
        for y in range(rgb.height):
            for x in range(rgb.width):
                if alpha[x, y] <= PILL_ALPHA:
                    continue
                r, g, b = source[x, y]
                if 0.299 * r + 0.587 * g + 0.114 * b > KNOB_LUMA:
                    target[x, y] = 255
    return mask.filter(ImageFilter.MinFilter(ERODE)).getbbox()


def crop_band(image: Image.Image, center_y: int, height: int) -> Image.Image:
    half = height // 2
    top = max(0, center_y - half)
    bottom = min(image.height, top + height)
    top = max(0, bottom - height)
    return image.crop((0, top, image.width, bottom))


def trim(image: Image.Image) -> Image.Image:
    box = image.getbbox()  # alpha-aware for RGBA
    if box is None:
        return image
    left, top, right, bottom = box
    return image.crop(
        (
            max(0, left - PADDING),
            max(0, top - PADDING),
            min(image.width, right + PADDING),
            min(image.height, bottom + PADDING),
        )
    )


def rebuild() -> None:
    """Re-crop both renders from the original attachments (needs the sources)."""
    OUT.mkdir(parents=True, exist_ok=True)
    for name, source in SOURCES.items():
        rgba = load(Image.open(source))
        pill = pill_box(rgba)
        knob = knob_box(rgba)
        if pill is None:
            raise SystemExit(f"{name}: no opaque switch body found")
        if knob is None:
            raise SystemExit(f"{name}: no knob found")
        # The erosion shaved (ERODE - 1) / 2 px off each side of the disc.
        knob_size = ((knob[2] - knob[0]) + (knob[3] - knob[1])) / 2 + (ERODE - 1)
        band = max(1, round(knob_size / KNOB_HEIGHT_FRACTION))
        center_y = (pill[1] + pill[3]) // 2
        final = trim(crop_band(rgba, center_y, band))
        path = OUT / name
        final.save(path, "PNG", optimize=True)
        print(
            f"{name}: pill {pill[2] - pill[0]}x{pill[3] - pill[1]}, knob {knob_size:.1f}"
            f", band {band} -> {final.size}  {path.stat().st_size} bytes"
        )


def align() -> None:
    """Pad both crops onto one canvas, knob in the exact centre; idempotent."""
    images: dict[str, Image.Image] = {}
    for name in SOURCES:
        path = OUT / name
        if not path.is_file():
            raise SystemExit(f"{name}: missing under {OUT}; run with --rebuild first")
        images[name] = Image.open(path).convert("RGBA")

    geometry: dict[str, tuple[float, float, tuple[int, int, int, int]]] = {}
    for name, image in images.items():
        pill = pill_box(image)
        content = image.getbbox()  # alpha-aware
        if pill is None or content is None:
            raise SystemExit(f"{name}: no switch body found")
        geometry[name] = (
            (pill[0] + pill[2]) / 2,
            (pill[1] + pill[3]) / 2,
            content,
        )

    # Half-extents measured from the knob centre, so a padded asset maps back to
    # the same canvas and the stage can run twice without growing.
    half_w = max(max(cx - box[0], box[2] - cx) for cx, _, box in geometry.values())
    half_h = max(max(cy - box[1], box[3] - cy) for _, cy, box in geometry.values())
    width = 2 * math.ceil(half_w)
    height = 2 * math.ceil(half_h)

    for name, image in images.items():
        cx, cy, _ = geometry[name]
        canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        canvas.alpha_composite(image, (round(width / 2 - cx), round(height / 2 - cy)))
        path = OUT / name
        canvas.save(path, "PNG", optimize=True)
        print(
            f"{name}: {image.size} -> {canvas.size}, knob centre"
            f" ({cx:.1f}, {cy:.1f}) -> ({width / 2:.1f}, {height / 2:.1f})"
            f"  {path.stat().st_size} bytes"
        )
    print(
        f"canvas {width}x{height}; at the footer's 30px height the stage is"
        f" {30 * width / height:.2f}x30 CSS px"
    )


def knob_geometry(image: Image.Image) -> tuple[float, float, float] | None:
    """Knob centre and radius: the eroded core grown back by the erosion offset."""
    core = knob_box(image)
    if core is None:
        return None
    radius = ((core[2] - core[0]) + (core[3] - core[1])) / 4 + (ERODE - 1) / 2
    return (core[0] + core[2]) / 2, (core[1] + core[3]) / 2, radius


def clone_fill(
    image: Image.Image, cx: float, cy: float, radius: float, feather: float = 2.5
) -> Image.Image:
    """Cover the empty socket with the pill's own texture copied from beside it.

    The knob is a disc inside a bright ring, so the socket is the whole assembly;
    the patch comes from the adjacent pill interior (not the other cap, whose
    marbling differs) and is blurred just enough to hide the seam.
    """
    span = radius + feather
    size = int(round(span * 2))
    left = int(round(cx - span))
    top = int(round(cy - span))
    pill = pill_box(image)
    pill_cx = (pill[0] + pill[2]) / 2
    # Copy from the side that faces the middle of the pill: outside of it there
    # is nothing but the transparent margin around the artwork.
    offset = size if cx <= pill_cx else -size
    patch = image.crop((left + offset, top, left + offset + size, top + size))
    patch = patch.filter(ImageFilter.GaussianBlur(0.6))

    yy, xx = np.mgrid[0:size, 0:size]
    distance = np.hypot(xx + left - cx, yy + top - cy)
    alpha = np.clip((span - distance) / feather, 0.0, 1.0)
    mask = Image.fromarray((alpha * 255).astype(np.uint8))

    out = image.copy()
    out.paste(patch, (left, top), mask)
    return out


def extract_knob(
    image: Image.Image, cx: float, cy: float, radius: float, path: Path
) -> tuple[int, int]:
    """Cut the knob out on an antialiased circular alpha mask."""
    size = int(math.ceil(radius * 2))
    left = int(round(cx - radius))
    top = int(round(cy - radius))
    patch = image.crop((left, top, left + size, top + size))
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    patch.putalpha(ImageChops.multiply(patch.getchannel("A"), mask))
    patch.save(path, "PNG", optimize=True)
    return patch.size


def sprites() -> None:
    """Split each aligned render into a knob and a knob-free track.

    The switch slides instead of dissolving, so the knob has to leave its track:
    the disc is cut out with a little rim, and the socket it leaves behind is
    filled by diffusion from the surrounding pill so the track reads as whole
    while the knob is away.
    """
    results = {}
    for name in SOURCES:
        stem = Path(name).stem  # "toggle-dark"
        scheme = stem.split("-", 1)[1]
        image = Image.open(OUT / name).convert("RGBA")
        geometry = knob_geometry(image)
        if geometry is None:
            raise SystemExit(f"{name}: no knob found")
        cx, cy, radius = geometry
        # Radial profile of both renders: bright disc to r=16, dark groove to
        # r=20, bright rim to r=23, track from r=24. The moving knob is the whole
        # assembly, so the sprite is cut at 25 and the socket cleared at 24.
        sprite_radius = KNOB_RADIUS + 1
        socket_radius = KNOB_RADIUS
        track = clone_fill(image, cx, cy, socket_radius)
        track_path = OUT / f"{stem}-track.png"
        track.save(track_path, "PNG", optimize=True)
        knob_path = OUT / f"{stem}-knob.png"
        size = extract_knob(image, cx, cy, sprite_radius, knob_path)
        results[scheme] = (cx, cy, radius, size, track_path.stat().st_size, knob_path.stat().st_size)
        print(
            f"{stem}: knob ({cx:.1f}, {cy:.1f}) r={radius:.1f} -> sprite {size[0]}x{size[1]}"
            f" | track {track.size} {track_path.stat().st_size} bytes"
        )

    width, height = Image.open(OUT / "toggle-dark-track.png").size
    scale = 30 / height
    print(
        f"canvas {width}x{height} at 30px tall -> {width * scale:.2f}x30 CSS px;"
        f" knob centre x {results['dark'][0] / width * 100:.2f}% (dark) /"
        f" {results['light'][0] / width * 100:.2f}% (light);"
        f" travel {(results['light'][0] - results['dark'][0]) * scale:.2f}px;"
        f" sprite {results['dark'][3][0] * scale:.2f}px"
    )


def main() -> None:
    if "--rebuild" in sys.argv[1:]:
        rebuild()
    align()
    sprites()


if __name__ == "__main__":
    main()
