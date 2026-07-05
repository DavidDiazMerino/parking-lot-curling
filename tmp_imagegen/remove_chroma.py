"""Remove a green chroma-key background with soft matte + despill.

Usage: python remove_chroma.py in.png out.png [--size 128]
"""

import sys

from PIL import Image


def remove_chroma(src: str, dst: str, size: int | None = None) -> None:
    img = Image.open(src).convert("RGBA")
    px = img.load()
    w, h = img.size

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # greenness: how much green dominates the other channels
            greenness = g - max(r, b)
            if greenness > 60:
                px[x, y] = (r, g, b, 0)
            elif greenness > 20:
                # soft matte edge + despill
                alpha = int(255 * (1 - (greenness - 20) / 40))
                g2 = min(g, max(r, b) + 10)
                px[x, y] = (r, g2, b, alpha)
            elif g > r and g > b:
                # mild despill on kept pixels
                px[x, y] = (r, min(g, max(r, b) + 25), b, a)

    # autocrop to content
    bbox = img.getchannel("A").getbbox()
    if bbox:
        img = img.crop(bbox)

    if size:
        img.thumbnail((size, size), Image.LANCZOS)

    img.save(dst)
    print(f"saved {dst} ({img.size[0]}x{img.size[1]})")


if __name__ == "__main__":
    size = None
    if "--size" in sys.argv:
        i = sys.argv.index("--size")
        size = int(sys.argv[i + 1])
        del sys.argv[i : i + 2]
    remove_chroma(sys.argv[1], sys.argv[2], size)
