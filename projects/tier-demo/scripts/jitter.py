"""Screen-space smoothness report from scripts/track.mjs output.
For each tracked point: 2nd difference of screen position |p[f+1] - 2p[f] + p[f-1]| in px/frame^2 (mean, p95, max).
PASS thresholds (60 fps, 1080x1920): mean <= 0.6, p95 <= 2.0, max <= 6.0 for anything the eye follows (Nazare v3 rider:
mean 0.30, p95 1.1, max 3.0 after the fix; 12.4 / 74 / 330 before). A single spike = a pop; a high p95 = shake/jitter.
usage: python3 scripts/jitter.py track.json
"""
import json, sys, numpy as np
R = json.load(open(sys.argv[1])); names = sorted({r['name'] for r in R}); bad = False
for n in names:
    P = sorted({r['f']: (r['x'], r['y']) for r in R if r['name'] == n}.items()); f = np.array([p[0] for p in P]); xy = np.array([p[1] for p in P])
    if len(xy) < 3: continue
    d2 = np.linalg.norm(xy[2:] - 2 * xy[1:-1] + xy[:-2], axis=1); mean, p95, mx = d2.mean(), np.percentile(d2, 95), d2.max()
    ok = mean <= 0.6 and p95 <= 2.0 and mx <= 6.0; bad |= not ok
    print(f"{n:>10}  frames {f[0]}-{f[-1]}  mean {mean:.2f}  p95 {p95:.2f}  max {mx:.2f} (at frame {f[1 + int(d2.argmax())]})  {'PASS' if ok else 'FAIL'}")
sys.exit(1 if bad else 0)
