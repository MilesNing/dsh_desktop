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

Run:
    python key_toggle.py
"""
from pathlib import Path

from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "assets"
PILL_ALPHA = 200  # pixels at or above this belong to the solid switch body
KNOB_LUMA = 140  # the knob is the bright disc inside the pill
ERODE = 15  # drops the 2-3px rim and small highlights, keeps the knob core
KNOB_HEIGHT_FRACTION = 0.273  # knob diameter / asset height, from the dark render
PADDING = 4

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


def main() -> None:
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


if __name__ == "__main__":
    main()
