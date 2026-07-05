"""Slice the props sheet (already chroma-removed) into named sprites."""

from PIL import Image

SRC = r"C:\proyectos\personal\mundialCarritos\tmp_imagegen\candidates\props_nobg.png"
OUT = r"C:\proyectos\personal\mundialCarritos\public\assets\img"
NAMES = ["cone", "promo", "pothole", "puddle", "ice"]

img = Image.open(SRC).convert("RGBA")
alpha = img.getchannel("A")
w, h = img.size

# columns that contain any visible pixel
col_has = [False] * w
px = alpha.load()
for x in range(w):
    for y in range(0, h, 2):
        if px[x, y] > 8:
            col_has[x] = True
            break

# find horizontal runs separated by >=20 empty columns
runs = []
start = None
gap = 0
for x in range(w):
    if col_has[x]:
        if start is None:
            start = x
        gap = 0
    elif start is not None:
        gap += 1
        if gap >= 20:
            runs.append((start, x - gap))
            start = None
            gap = 0
if start is not None:
    runs.append((start, w - 1))

print(f"found {len(runs)} runs: {runs}")
assert len(runs) == len(NAMES), "unexpected sprite count"

for (x0, x1), name in zip(runs, NAMES):
    piece = img.crop((x0, 0, x1 + 1, h))
    bbox = piece.getchannel("A").getbbox()
    piece = piece.crop(bbox)
    piece.thumbnail((220, 220), Image.LANCZOS)
    piece.save(rf"{OUT}\{name}.png")
    print(name, piece.size)
