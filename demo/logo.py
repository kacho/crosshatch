"""Draws the Crosshatch mark: a tile, half ink, half crosshatched."""
from PIL import Image, ImageDraw
def mark(size, ink, paper, wide=False):
    S = 4; n = size * S; u = n / 64
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); m = Image.new("L", (n, n), 0)
    box = [4 * u, 4 * u, 60 * u, 60 * u]; ImageDraw.Draw(m).rounded_rectangle(box, 13 * u, fill=255)
    face = Image.new("RGBA", (n, n), paper); d = ImageDraw.Draw(face)
    for k in range(-64, 129, 8):
        d.line([(k * u, 0), ((k + 64) * u, 64 * u)], fill=ink, width=round(2 * u)); d.line([((k + 64) * u, 0), (k * u, 64 * u)], fill=ink, width=round(2 * u))
    edge = lambda k: [(0, 0), ((64 + k) * u, 0), (k * u, 64 * u), (0, 64 * u)]
    d.polygon(edge(6.6), fill=paper); d.polygon(edge(2.6), fill=ink)     # a clean gap, closed by the next line
    im.paste(face, (0, 0), m); ImageDraw.Draw(im).rounded_rectangle(box, 13 * u, outline=ink, width=round(3.5 * u))
    return im.resize((size, size), Image.LANCZOS)
K, W = (0, 0, 0, 255), (255, 255, 255, 255); B = "/w/custom_components/crosshatch/brand/"
for f, s, a, b in (("icon", 256, K, W), ("icon@2x", 512, K, W), ("dark_icon", 256, W, K), ("dark_icon@2x", 512, W, K)): mark(s, a, b).save(B + f + ".png")
p = Image.new("RGB", (900, 300), (255, 255, 255)); p.paste((0, 0, 0), (450, 0, 900, 300)); x = 20
for s in (240, 96, 48, 24): i = mark(s, K, W); p.paste(i, (x, 30), i); i = mark(s, W, K); p.paste(i, (x + 450, 30), i); x += s + 12
p.save("/w/demo/shots/logo.png")
