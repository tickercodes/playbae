"""Turn product renders on white into transparent WebP game art.

Usage: python3 scripts/cutout-white.py <source-dir> <output-dir>

Only light areas connected to a sizeable patch of pure background are touched,
so highlights inside the object stay solid. Those areas are "unmatted": the
white is removed and what remains (rim glow, soft shadow) becomes partly
transparent colour instead of a white fringe.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WHITE = 246  # darkest channel of a pixel that counts as pure background
LIGHT = 150  # how far the background may bleed into glow and shadow
MIN_PATCH = 700  # smaller white patches are highlights, not holes
SIZE = 720
# White areas inside these are foil and flame, not holes to cut out.
NO_HOLES = {"scratch-and-tease", "slow-burn"}


def background_mask(low: np.ndarray, holes: bool = True) -> np.ndarray:
    """Light pixels connected to a large pure white patch."""
    # 0 = object, 128 = glow or shadow, 255 = pure white
    levels = np.where(low >= WHITE, 255, np.where(low >= LIGHT, 128, 0)).astype(np.uint8)
    # fromarray images are read-only, and floodfill silently does nothing on those.
    patches = Image.fromarray(np.where(levels == 255, 255, 0).astype(np.uint8)).copy()
    seeds = []
    while True:
        found = np.argwhere(np.asarray(patches) == 255)
        if len(found) == 0:
            break
        y, x = map(int, found[0])
        ImageDraw.floodfill(patches, (x, y), 100)
        if (np.asarray(patches) == 100).sum() >= MIN_PATCH:
            seeds.append((x, y))
        patches = patches.point(lambda v: 0 if v == 100 else v)
    if not holes:
        seeds = [(0, 0)]
    light = Image.fromarray(np.where(levels > 0, 255, 0).astype(np.uint8)).copy()
    for seed in seeds:
        if light.getpixel(seed) == 255:
            ImageDraw.floodfill(light, seed, 100)
    return np.asarray(light) == 100


def cut(path: Path, out: Path) -> None:
    rgb = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    low = rgb.min(axis=2)
    mask = background_mask(low, path.stem not in NO_HOLES)
    alpha = np.where(mask, np.clip((WHITE - low) / WHITE, 0, 1), 1.0)
    safe = np.maximum(alpha, 0.02)[..., None]
    colour = np.where(mask[..., None], (rgb - 255 * (1 - safe)) / safe, rgb)
    rgba = np.dstack([np.clip(colour, 0, 255), alpha * 255]).astype(np.uint8)
    image = Image.fromarray(rgba, "RGBA")
    image.putalpha(image.getchannel("A").filter(ImageFilter.GaussianBlur(0.6)))
    box = image.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    image = image.crop(box)
    side = int(max(image.size) * 1.04)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(image, ((side - image.width) // 2, (side - image.height) // 2))
    canvas.resize((SIZE, SIZE), Image.LANCZOS).save(out / f"{path.stem}.webp", quality=88, method=6)


if __name__ == "__main__":
    source, target = Path(sys.argv[1]), Path(sys.argv[2])
    target.mkdir(parents=True, exist_ok=True)
    for file in sorted(source.glob("*.jpg")):
        cut(file, target)
        print(file.stem)
