"""The drawings of the Linear Algebra class: inline SVG in the page's own colours, so they follow day and night.

Each figure is a list of panels side by side (they wrap on a phone). Classes: a (ochre), b (teal), i (ink), s (soft).
"""
import html
import math
import re


class Plane:
    """A small coordinate plane. Points are given in its own units, y going up."""

    def __init__(self, x0, x1, y0, y1, unit=40, grid=True, axes=True, pad=12):
        self.x0, self.y1, self.u, self.pad = x0, y1, unit, pad
        self.w, self.h = (x1 - x0) * unit + 2 * pad, (y1 - y0) * unit + 2 * pad
        self.out = []
        if grid:
            for x in range(math.ceil(x0), math.floor(x1) + 1):
                self.line((x, y0), (x, y1), 'g')
            for y in range(math.ceil(y0), math.floor(y1) + 1):
                self.line((x0, y), (x1, y), 'g')
        if axes:
            self.line((x0, 0), (x1, 0), 'ax')
            self.line((0, y0), (0, y1), 'ax')

    def p(self, pt):
        return round(self.pad + (pt[0] - self.x0) * self.u, 1), round(self.pad + (self.y1 - pt[1]) * self.u, 1)

    def line(self, a, b, cls, dash=False):
        (x1, y1), (x2, y2) = self.p(a), self.p(b)
        self.out.append(f'<line class="f-{cls}{" f-dash" if dash else ""}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>')

    def arrow(self, b, cls='a', a=(0, 0), dash=False):
        (x1, y1), (x2, y2) = self.p(a), self.p(b)
        d = math.hypot(x2 - x1, y2 - y1) or 1
        ux, uy = (x2 - x1) / d, (y2 - y1) / d
        bx, by = x2 - 9 * ux, y2 - 9 * uy
        self.out.append(
            f'<line class="f-v f-{cls}{" f-dash" if dash else ""}" x1="{x1}" y1="{y1}" x2="{bx:.1f}" y2="{by:.1f}"/>'
            f'<path class="f-h f-{cls}" d="M{x2} {y2}L{bx - 4.5 * uy:.1f} {by + 4.5 * ux:.1f}L{bx + 4.5 * uy:.1f} {by - 4.5 * ux:.1f}Z"/>')

    def poly(self, pts, cls, fill=True):
        d = ' '.join(f'{x},{y}' for x, y in map(self.p, pts))
        self.out.append(f'<polygon class="f-{cls} {"f-area" if fill else "f-edge"}" points="{d}"/>')

    def curve(self, pts, cls):
        d = 'M' + 'L'.join(f'{x} {y}' for x, y in map(self.p, pts))
        self.out.append(f'<path class="f-v f-none f-{cls}" d="{d}"/>')

    def dot(self, pt, cls='a', r=4.5):
        x, y = self.p(pt)
        self.out.append(f'<circle class="f-h f-{cls}" cx="{x}" cy="{y}" r="{r}"/>')

    def text(self, pt, s, cls='i', dx=0, dy=0, anchor='middle'):
        """_x and ^x are subscripts and superscripts; *x* is italic."""
        x, y = self.p(pt)
        s = html.escape(s)
        s = re.sub(r'\*([^*]+)\*', r'<tspan class="f-it">\1</tspan>', s)
        s = re.sub(r'_(\S)', r'<tspan class="f-sub" dy="4">\1</tspan><tspan dy="-4">&#8203;</tspan>', s)
        s = re.sub(r'\^(\(\d\)|\S)', r'<tspan class="f-sub" dy="-6">\1</tspan><tspan dy="6">&#8203;</tspan>', s)
        self.out.append(f'<text class="f-t f-t{cls}" x="{x + dx:.1f}" y="{y + dy + 5:.1f}" text-anchor="{anchor}">{s}</text>')

    def svg(self, label, caption=''):
        w, h = round(self.w), round(self.h)
        cap = f'<span class="f-cap">{html.escape(caption)}</span>' if caption else ''
        return (f'<span class="f-panel" style="max-width:{round(w * 1.15)}px"><svg viewBox="0 0 {w} {h}" role="img" '
                f'aria-label="{html.escape(label)}">{"".join(self.out)}</svg>{cap}</span>')


def vector2d():
    p = Plane(-0.6, 4, -0.6, 3, 56)
    p.line((3, 0), (3, 2), 's', True)
    p.line((0, 2), (3, 2), 's', True)
    p.arrow((3, 2))
    p.text((3, 2), '*v* = (3, 2)', 'a', 4, -14)
    p.text((3, 0), '3', 's', 0, 14)
    p.text((0, 2), '2', 's', -12)
    p.text((0, 0), '*O*', 's', -10, 13)
    return [p.svg('The vector (3, 2) as an arrow from the origin')]


def iso(x, y, z):
    """A point of space on the page: x to the lower left, y to the right, z up."""
    return y - 0.5 * x, z - 0.38 * x


def vector3d():
    p = Plane(-1.7, 4, -1.4, 3, 56, grid=False, axes=False)
    p.poly([iso(0, 0, 0), iso(2, 0, 0), iso(2, 3, 0), iso(0, 3, 0)], 's')
    for end, name, dx, dy in ((iso(3.2, 0, 0), 'x', -8, 8), (iso(0, 3.7, 0), 'y', 10, 0), (iso(0, 0, 2.8), 'z', 0, -8)):
        p.line((0, 0), end, 'ax')
        p.text(end, f'*{name}*', 's', dx, dy)
    p.line(iso(2, 3, 0), iso(2, 3, 2), 's', True)
    p.arrow(iso(2, 3, 0), 'a')
    p.arrow(iso(2, 3, 2), 'b')
    p.text(iso(2, 3, 0), '*v* = (2, 3, 0)', 'a', 8, 16)
    p.text(iso(2, 3, 2), '*w* = (2, 3, 2)', 'b', 0, -12)
    p.text(iso(2, 3, 1), 'height 2', 's', 6, 0, 'start')
    return [p.svg('v lies flat on the ground, w is directly above it at height 2')]


def scaling():
    p = Plane(-1.7, 3.3, -2.3, 4.3, 44)
    p.arrow((2, 4), 's')
    p.arrow((1, 2), 'a')
    p.arrow((0.5, 1), 'i')
    p.arrow((-1, -2), 'b')
    p.text((2, 4), '2*v*', 's', 8, 0, 'start')
    p.text((1, 2), '*v*', 'a', 8, 2, 'start')
    p.text((0.5, 1), '0.5*v*', 'i', 9, 4, 'start')
    p.text((-1, -2), '−*v*', 'b', -14)
    return [p.svg('v, twice v, half of v, and minus v, all on the same line')]


def addition():
    a = Plane(-0.5, 4.6, -0.5, 3.4, 42)
    a.arrow((3, 1), 'a')
    a.arrow((4, 3), 'b', (3, 1))
    a.arrow((4, 3), 'i')
    a.text((1.7, 0.57), '*v*', 'a', 6, 14)
    a.text((3.5, 2), '*w*', 'b', 14, 6)
    a.text((2, 1.5), '*v* + *w*', 'i', -22, -12)
    b = Plane(-0.5, 4.6, -0.5, 3.4, 42)
    b.poly([(0, 0), (3, 1), (4, 3), (1, 2)], 's')
    b.line((3, 1), (4, 3), 's', True)
    b.line((1, 2), (4, 3), 's', True)
    b.arrow((3, 1), 'a')
    b.arrow((1, 2), 'b')
    b.arrow((4, 3), 'i')
    b.text((1.7, 0.57), '*v*', 'a', 6, 14)
    b.text((0.5, 1), '*w*', 'b', -12, -6)
    b.text((2.4, 1.8), '*v* + *w*', 'i', -14, -12)
    return [a.svg('Head to tail: v, then w, gives v plus w', 'Head to tail'),
            b.svg('The sum is the diagonal of the parallelogram of v and w', 'Parallelogram')]


def triangle():
    p = Plane(-0.4, 4.7, -0.4, 3.3, 56, grid=False, axes=False)
    p.arrow((3.2, 0.6), 'a')
    p.arrow((4.2, 2.9), 'b', (3.2, 0.6))
    p.arrow((4.2, 2.9), 'i')
    p.text((1.6, 0.3), '‖*v*‖', 'a', 6, 15)
    p.text((3.7, 1.75), '‖*w*‖', 'b', 24, 4)
    p.text((2.1, 1.45), '‖*v* + *w*‖', 'i', -34, -12)
    return [p.svg('The straight side of a triangle is never longer than the two other sides together')]


def norms():
    out = []
    circle = [(math.cos(t / 48 * math.tau), math.sin(t / 48 * math.tau)) for t in range(48)]
    shapes = (('L¹: |x| + |y| = 1, a diamond', [(1, 0), (0, 1), (-1, 0), (0, -1)], 'a'),
              ('L²: a circle', circle, 'b'),
              ('L∞: the largest is 1, a square', [(1, 1), (-1, 1), (-1, -1), (1, -1)], 'i'))
    for name, pts, cls in shapes:
        p = Plane(-1.4, 1.4, -1.4, 1.4, 48)
        p.poly(pts, cls)
        p.poly(pts, cls, False)
        p.text((1, 0), '1', 's', 9, 13)
        p.text((0, 1), '1', 's', 9, -8)
        out.append(p.svg(f'All the vectors of length 1: {name}', name))
    return out


def cells(p, x, y, rows, hot):
    for i, r in enumerate(rows):
        for j, v in enumerate(r):
            if hot(i, j):
                p.poly([(x + j, y - i), (x + j + 1, y - i), (x + j + 1, y - i - 1), (x + j, y - i - 1)], 'b' if hot(i, j) == 'b' else 'a')
            p.text((x + j + 0.5, y - i - 0.5), v, 'i')
    h, w = len(rows), len(rows[0])
    for bx, d in ((x, 0.18), (x + w, -0.18)):
        p.line((bx, y), (bx, y - h), 'br')
        p.line((bx, y), (bx + d, y), 'br')
        p.line((bx, y - h), (bx + d, y - h), 'br')


def rowcol():
    p = Plane(0, 8.6, -2.8, 0.7, 40, grid=False, axes=False, pad=6)
    cells(p, 0.2, 0, [['2', '−1'], ['1', '3']], lambda i, j: 'a' if i == 0 else None)
    cells(p, 2.8, 0, [['1', '4'], ['0', '−2']], lambda i, j: 'b' if j == 1 else None)
    p.text((5.4, -1), '=')
    cells(p, 6, 0, [['2', '10'], ['1', '−2']], lambda i, j: 'a' if (i, j) == (0, 1) else None)
    p.text((1.2, 0.35), 'row 1', 'a')
    p.text((4.3, 0.35), 'column 2', 'b')
    p.text((4.3, -2.5), '2 · 4 + (−1) · (−2) = 10', 'i')
    return [p.svg('Row 1 of A times column 2 of B: 2 times 4 plus minus 1 times minus 2 is 10')]


def square_to(m, name, cap, box):
    p = Plane(*box, 46)
    sq = [(0, 0), (1, 0), (1, 1), (0, 1)]
    img = [(m[0][0] * x + m[0][1] * y, m[1][0] * x + m[1][1] * y) for x, y in sq]
    p.poly(sq, 's')
    p.poly(sq, 's', False)
    p.poly(img, 'a')
    p.poly(img, 'a', False)
    for k, cls in ((1, 'a'), (3, 'b')):
        if math.hypot(*img[k]) > 0:
            p.arrow(img[k], cls)
    return p.svg(name, cap)


def diagonal():
    return [square_to([[3, 0], [0, 2]], 'The unit square becomes a rectangle 3 wide and 2 high', 'd₁ = 3, d₂ = 2: stretched', (-0.5, 3.4, -0.5, 2.4)),
            square_to([[2, 0], [0, 0.5]], 'The unit square becomes a rectangle 2 wide and one half high', 'd₁ = 2, d₂ = 0.5: one way stretched, the other squeezed', (-0.5, 3.4, -0.5, 2.4))]


def rigid():
    c, s = math.cos(math.pi / 6), math.sin(math.pi / 6)
    box = (-1.4, 1.7, -0.5, 1.7)
    return [square_to([[c, -s], [s, c]], 'The unit square turned by 30 degrees', 'det = +1: a rotation (30°)', box),
            square_to([[-1, 0], [0, 1]], 'The unit square mirrored across the vertical axis', 'det = −1: a reflection', box)]


def projection():
    p = Plane(-0.4, 4.8, -0.5, 3.3, 54, grid=False, axes=False)
    v, w = (4.4, 1.1), (2, 2.9)
    k = (v[0] * w[0] + v[1] * w[1]) / (v[0] ** 2 + v[1] ** 2)
    foot = (k * v[0], k * v[1])
    p.line(w, foot, 's', True)
    p.arrow(v, 's')
    p.arrow(w, 'b')
    p.arrow(foot, 'a')
    p.text(v, '*v*', 's', 0, -14)
    p.text(w, '*w*', 'b', 4, -13)
    p.text((foot[0] / 2, foot[1] / 2), '*w* · *v̂*', 'a', 6, 18)
    p.text((0.42, 0.33), '*θ*', 'i', 5, -2)
    p.text(((w[0] + foot[0]) / 2, (w[1] + foot[1]) / 2), 'straight down', 's', 8, 0, 'start')
    return [p.svg('The shadow of w on the direction of v')]


def cosines():
    out = []
    v = (1.7, 0.3)
    for ang, cap in ((14, 'cos θ ≈ 1: same topic'), (90, 'cos θ = 0: unrelated'), (172, 'cos θ ≈ −1: opposite')):
        t = math.atan2(v[1], v[0]) + math.radians(ang)
        w = (1.35 * math.cos(t), 1.35 * math.sin(t))
        p = Plane(-1.6, 2, -0.5, 1.7, 40, grid=False, axes=False)
        p.arrow(v, 'a')
        p.arrow(w, 'b')
        p.text(v, '*v*', 'a', 6, 14)
        p.text(w, '*w*', 'b', 0, -13)
        out.append(p.svg(cap, cap))
    return out


def determinant():
    return [square_to([[3, 0], [0, 2]], 'The unit square becomes a 3 by 2 rectangle', 'det = 6: area 1 becomes 6', (-0.5, 3.4, -0.5, 2.4)),
            square_to([[-1, 0], [0, 1]], 'The unit square is flipped', 'det = −1: same area, flipped', (-1.4, 1.5, -0.5, 2.4)),
            square_to([[1, 0.5], [1, 0.5]], 'The unit square is flattened onto a line', 'det = 0: flattened onto a line', (-0.5, 1.9, -0.5, 2.4))]


def floor():
    p = Plane(-0.4, 5.6, -0.6, 4, 56, grid=False, axes=False)
    p.poly([(0, 0), (4.1, 0), (5.4, 1.7), (1.3, 1.7)], 's')
    p.poly([(0, 0), (4.1, 0), (5.4, 1.7), (1.3, 1.7)], 's', False)
    o, foot, bulb = (1, 0.45), (3.5, 0.95), (3.5, 3.4)
    p.arrow((2.5, 0.25), 's', o)
    p.arrow((1.75, 1.35), 's', o)
    p.text((2.5, 0.25), '*c*^(1)', 's', 14, 2)
    p.text((1.75, 1.35), '*c*^(2)', 's', 14, -4)
    p.line(bulb, foot, 'b', True)
    p.arrow(foot, 'a', o)
    p.dot(bulb, 'b', 6)
    p.dot(foot, 'a')
    p.line((3.5, 1.15), (3.3, 1.11), 'i')
    p.line((3.3, 1.11), (3.3, 0.91), 'i')
    p.text(bulb, '*b*, the bulb', 'b', 0, -15)
    p.text((3.5, 2.2), '*r* = *b* − *Ax̂*, the wire', 'b', -10, 0, 'end')
    p.text(foot, '*Ax̂*', 'a', 12, 4, 'start')
    p.text((2, 0), 'the floor, im(*A*)', 's', 0, 16)
    return [p.svg('The shortest wire from the bulb to the floor is perpendicular to the floor')]


def regression():
    p = Plane(-0.5, 2.8, -0.4, 4.4, 58)
    p.curve([(-0.2, 0.2), (2.4, 4.1)], 'a')
    for x, y in ((0, 1), (1, 1), (2, 4)):
        p.line((x, y), (x, 0.5 + 1.5 * x), 's', True)
        p.dot((x, y), 'b')
    p.text((0, 1), '+½', 's', -14, 4)
    p.text((1, 1.5), '−1', 's', 14, 4)
    p.text((2, 3.75), '+½', 's', -15, 2)
    p.text((1.4, 2.6), '*y* = ½ + 3/2 *x*', 'a', -10, -8, 'end')
    for x in (1, 2):
        p.text((x, 0), str(x), 's', 0, 13)
    return [p.svg('The line y = 1/2 + 3/2 x and the three points, with residuals one half, minus one, one half')]


def eigen():
    p = Plane(-1.6, 3.5, -1.7, 3.5, 46)
    p.line((-1.6, -1.6), (3.4, 3.4), 's', True)
    p.line((-1.6, 1.6), (1.6, -1.6), 's', True)
    p.arrow((3, 3), 'a', dash=True)
    p.arrow((1, 1), 'a')
    p.arrow((-1, 1), 'b', dash=True)
    p.arrow((1, -1), 'b')
    p.arrow((1, 0), 'i')
    p.arrow((1, 2), 'i', dash=True)
    p.text((1, 1), '*v*^(1)', 'a', 16, 6)
    p.text((3, 3), '3*v*^(1)', 'a', -20, -4)
    p.text((1, -1), '*v*^(2)', 'b', 16, 4)
    p.text((-1, 1), '−*v*^(2)', 'b', -4, -14)
    p.text((1, 0), '*e*^(1)', 'i', 14, 10)
    p.text((1, 2), '*Ae*^(1)', 'i', -4, -14)
    return [p.svg('The two eigenvectors stay on their own line, the vector e1 is turned')]


CLOUD = [(-2.3, -1.0), (-1.9, -1.5), (-1.6, -0.6), (-1.2, -1.0), (-0.9, -0.1), (-0.7, -0.8), (-0.3, 0.2), (-0.1, -0.5),
         (0.3, 0.5), (0.4, -0.1), (0.8, 0.2), (1.0, 0.9), (1.4, 0.4), (1.7, 1.3), (2.0, 0.8), (2.4, 1.5)]


def pca():
    p = Plane(-2.8, 3, -2, 2.2, 50)
    t = 0.52
    u, n = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t))
    p.line((-2.7 * u[0], -2.7 * u[1]), (3 * u[0], 3 * u[1]), 's', True)
    for pt in CLOUD:
        k = pt[0] * u[0] + pt[1] * u[1]
        p.line(pt, (k * u[0], k * u[1]), 's')
        p.dot(pt, 'b', 3.5)
    p.arrow((2.2 * u[0], 2.2 * u[1]), 'a')
    p.arrow((0.9 * n[0], 0.9 * n[1]), 'i')
    p.text((2.2 * u[0], 2.2 * u[1]), 'PC1', 'a', 6, 24)
    p.text((0.9 * n[0], 0.9 * n[1]), 'PC2', 'i', -4, -12)
    return [p.svg('A cloud of points: PC1 follows its long direction, PC2 is perpendicular')]


def movies():
    p = Plane(-0.4, 8, -0.4, 8, 40)
    p.line((0.2, 0.2), (7.8, 7.8), 'a', True)
    for i, (x, y) in enumerate(((1, 3), (3, 1), (4, 4), (5, 7), (7, 5)), 1):
        k = (x + y) / 2
        p.line((x, y), (k, k), 's', True)
        p.dot((k, k), 'a', 5)
        if x != y:
            p.dot((x, y), 'b')
        p.text((x, y), str(i), 'b' if x != y else 'a', -11 if x < y else 11, -9 if x < y else 11)
    p.text((7.2, 7.6), 'PC1', 'a', -24, 0)
    p.text((4, -0.2), 'action', 's', 0, 0)
    p.text((0.1, 7.7), 'effects', 's', 6, 0, 'start')
    return [p.svg('Films 1 and 2 land on the same point of PC1, and so do films 4 and 5')]


CAPTIONS = {
    'vector3d': 'v lies on the ground, w is straight above it.',
    'scaling': 'Multiplying by a number never leaves the line.',
    'norms': 'All the vectors of length 1, for each way of measuring.',
    'rowcol': 'One entry of AB: a row of A with a column of B.',
    'diagonal': 'Grey: the unit square before. Ochre: after.',
    'rigid': 'Grey: the unit square before. Ochre: after. The shape never changes.',
    'projection': 'The ochre arrow is the shadow of w on the direction of v.',
    'determinant': 'Grey: the unit square, area 1. Ochre: what the matrix makes of it.',
    'floor': 'The best prediction is the point of the floor right under the bulb.',
    'regression': 'The best line. The residuals ½, −1, ½ add up to 0.',
    'eigen': 'Solid: before. Dashed: after multiplying by A. Only e turns off its line.',
    'pca': 'Each point drops straight onto PC1.',
    'movies': 'Blue: the five films. Ochre: where they land on PC1.',
}

FIGURES = [vector2d, vector3d, scaling, addition, triangle, norms, rowcol, diagonal, rigid, projection, cosines,
           determinant, floor, regression, eigen, pca, movies]


def figure(name):
    fn = next((f for f in FIGURES if f.__name__ == name), None)
    if fn is None:
        raise SystemExit(f'unknown figure [[{name}]]')
    cap = f'<figcaption>{html.escape(CAPTIONS[name])}</figcaption>' if name in CAPTIONS else ''
    return f'<figure class="fig"><div class="f-row">{"".join(fn())}</div>{cap}</figure>'
