# Generates the swan constellation's wings in src/data/swan.js (run: python3 tools/sky/swanWing.py src/data/swan.js).
# Shape from the user's reference photo of trumpeter swans from below (2026-12-18; the photo isn't in the repo).
import math, re, sys
# One wing in Sadr's frame (fwd: toward the head; side: - is the left wing), from the user's reference photo of
# trumpeter swans from below: long wings of even width with a slight bulge at the wrist, a fan of five finger-like
# primaries at the tip, and a fine fringe of small pointed feather tips along the trailing edge.
S = (-0.02, -0.14)            # the shoulder
TIP = (-0.10, -1.16)          # the wingtip (before the fingers)
ex, ey = TIP[0]-S[0], TIP[1]-S[1]; span = math.hypot(ex, ey); e = (ex/span, ey/span)
n = (-e[1], e[0])             # perpendicular
if n[0] < 0: n = (-n[0], -n[1])   # n points toward the head (fwd +)
def at(u, off): return (S[0] + u*span*e[0] + off*n[0], S[1] + u*span*e[1] + off*n[1])
def interp(u, pts): 
    for (u0,v0),(u1,v1) in zip(pts, pts[1:]):
        if u0 <= u <= u1: t=(u-u0)/(u1-u0); return v0+(v1-v0)*t
    return pts[-1][1]
LEAD = [(0,0.10),(0.3,0.135),(0.6,0.10),(0.85,0.06),(1,0.0)]
TRAIL = [(0,0.13),(0.25,0.21),(0.6,0.20),(0.8,0.16),(1,0.08)]
lead = [at(u, interp(u, LEAD)) for u in [0,0.12,0.25,0.38,0.5,0.62,0.75,0.87,1.0]]
# Primaries: five fingers fanning from the tip round to the trailing edge, outermost longest and most outward.
fingers = []
F = 5
for i in range(F):
    k = i/(F-1)
    u = 1.0 - 0.2*k                       # where each finger leaves the wing
    base = at(u, -interp(u, TRAIL)*k*0.9) # along the tip, from the leading corner round to the trailing edge
    ang = math.radians(8 + 52*k)          # splay: outermost points nearly straight out, inner ones further back
    L = 0.14 - 0.05*k
    d = (math.cos(ang)*e[0] - math.sin(ang)*n[0], math.cos(ang)*e[1] - math.sin(ang)*n[1])
    tip = (base[0]+L*d[0], base[1]+L*d[1])
    fingers.append((base, tip))
poly = []
for i,(base,tip) in enumerate(fingers):
    if i == 0: poly.append(tip)
    else:
        # the slot between this finger and the last: a little way down between their bases
        pb = fingers[i-1][0]; mid = ((pb[0]+base[0])/2 - 0.03*e[0], (pb[1]+base[1])/2 - 0.03*e[1])  # a slot cut into the wing
        poly.append(mid); poly.append(tip)
# Then the fine fringe of the inner feathers back to the shoulder: small, evenly spaced points.
u_end = 1.0 - 0.2 - 0.03
teeth = 24
for j in range(teeth+1):
    u = u_end - (u_end - 0.04)*j/teeth
    b = at(u, -interp(u, TRAIL))
    poly.append(b)
    if j < teeth:
        um = u - (u_end - 0.04)/teeth/2
        t = at(um, -interp(um, TRAIL) - 0.018)
        poly.append((t[0]+0.008*e[0], t[1]+0.008*e[1]))   # each tip leans a touch outward
poly.append(at(0, -interp(0, TRAIL)))
lead.append(fingers[0][1])   # the leading edge flows straight into the outermost finger
R = lambda pts: [(f - 0.08*abs(sd), -sd*1.08) for f,sd in pts]
P = lambda pts: ", ".join(f"['sadr', {round(a,3)}, {round(b,3)}]" for a,b in pts)
def wing(name, lead, poly):
    return f"""    {{ // the {name} wing's leading edge: long and fairly straight, a slight bulge at the wrist, flowing into the outer
      // finger (shape from the user's photo of trumpeter swans from below, 2026-12-18)
      points: [{P(lead)}],
    }},
    {{ // its five finger-like primaries fanning at the tip, then a fine fringe of small pointed feather tips along the
      // trailing edge back to the body; drawn straight (sharp) so every tip is a point
      sharp: true,
      points: [{P(poly)}],
    }},
"""
p = sys.argv[1]
s = open(p).read()
start = s.index("    { // the left wing's leading edge")
end = s.index("  ],\n};")
s = s[:start] + wing('left', lead, poly) + wing('right', R(lead), R(poly)) + s[end:]
open(p, 'w').write(s)
print(len(lead), len(poly))
