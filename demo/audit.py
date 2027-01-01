"""Finds grey or coloured AREAS in screenshots (smoothed edges of letters and lines don't count).
audit.py a.png b.png  ->  per picture: share of bad pixels and the biggest spots [x,y,w,h,colour]"""
import sys, numpy as np
from PIL import Image
def spots(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(int)
    bad = ~(((a < 30).all(2)) | ((a > 225).all(2)))
    flat = np.ones(bad.shape, bool)                        # an area = the same colour for 4 pixels both ways
    for d in range(1, 4):
        for ax in (0, 1): flat &= (np.abs(np.roll(a, -d, ax) - a).sum(2) < 12)
    hit = bad & flat; g = 24; H, W = hit.shape
    grid = np.add.reduceat(np.add.reduceat(hit, np.arange(0, H, g), 0), np.arange(0, W, g), 1) > 2
    seen = np.zeros_like(grid); out = []
    for y, x in zip(*np.nonzero(grid)):
        if seen[y, x]: continue
        st = [(y, x)]; seen[y, x] = 1; c = []
        while st:
            i, j = st.pop(); c.append((i, j))
            for n in ((i+1, j), (i-1, j), (i, j+1), (i, j-1)):
                if 0 <= n[0] < grid.shape[0] and 0 <= n[1] < grid.shape[1] and grid[n] and not seen[n]: seen[n] = 1; st.append(n)
        ys, xs = zip(*c); y0, y1, x0, x1 = min(ys)*g, min(H, (max(ys)+1)*g), min(xs)*g, min(W, (max(xs)+1)*g)
        m = hit[y0:y1, x0:x1]; col = np.median(a[y0:y1, x0:x1][m], 0).astype(int)
        out.append((int(m.sum()), [int(x0), int(y0), int(x1-x0), int(y1-y0)], "#%02x%02x%02x" % tuple(col)))
    return hit.mean(), sorted(out, reverse=True)
for f in sys.argv[1:]:
    s, o = spots(f); print(f"{f.split('/')[-1]:28} {s*100:.3f}%  " + "  ".join(f"{b}{c}({n})" for n, b, c in o[:7]))
