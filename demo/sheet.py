"""Puts screenshots side by side: sheet.py out.png cols a.png b.png ..."""
import sys
from PIL import Image
o, n, f = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
im = [Image.open(x).convert("RGB") for x in f]; w = max(i.width for i in im); h = max(i.height for i in im)
s = Image.new("RGB", (n * w + (n - 1) * 20, -(-len(im) // n) * (h + 20) - 20), (255, 0, 0))
for k, i in enumerate(im): s.paste(i, ((k % n) * (w + 20), (k // n) * (h + 20)))
s.save(o)
