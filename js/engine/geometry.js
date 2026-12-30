// Solid geometry: start from one convex solid and cut it into pieces with planes.
// A solid is { faces: [{ pts, n, color }] }. color is null on faces made by a cut.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const EPS = 1e-7;

  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => V.scale(a, 1 / V.len(a)),
    lerp: (a, b, t) => V.add(a, V.scale(V.sub(b, a), t)),
    mean: (pts) => V.scale(pts.reduce(V.add, [0, 0, 0]), 1 / pts.length),
  };

  // 3x3 matrices, row major.
  const M = {
    identity: () => [1, 0, 0, 0, 1, 0, 0, 0, 1],
    apply: (m, v) => [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
    ],
    transpose: (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]],
    mul: (a, b) => {
      const out = [];
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++)
          out.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]);
      return out;
    },
    // Right-handed rotation about a unit axis.
    rotation: (axis, angle) => {
      const [x, y, z] = axis;
      const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
      return [
        t * x * x + c, t * x * y - s * z, t * x * z + s * y,
        t * x * y + s * z, t * y * y + c, t * y * z - s * x,
        t * x * z - s * y, t * y * z + s * x, t * z * z + c,
      ];
    },
  };

  // Clip a convex polygon to the side where n.p <= d.
  function clipPolygon(pts, n, d) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const sa = V.dot(n, a) - d, sb = V.dot(n, b) - d;
      if (sa <= EPS) out.push(a);
      if ((sa < -EPS && sb > EPS) || (sa > EPS && sb < -EPS)) out.push(V.lerp(a, b, sa / (sa - sb)));
    }
    return out;
  }

  // Keep the part of a solid where n.p <= d, closing the hole with a new face.
  function clipSolid(solid, n, d) {
    const side = solid.faces.flatMap((f) => f.pts.map((p) => V.dot(n, p) - d));
    if (!side.some((s) => s > EPS)) return solid;
    if (!side.some((s) => s < -EPS)) return null;

    const faces = [], rim = [];
    for (const f of solid.faces) {
      const pts = clipPolygon(f.pts, n, d);
      for (const p of pts) {
        if (Math.abs(V.dot(n, p) - d) < 1e-6 && !rim.some((q) => V.len(V.sub(p, q)) < 1e-6)) rim.push(p);
      }
      if (pts.length >= 3) faces.push({ pts, n: f.n, color: f.color });
    }
    const mid = V.mean(rim);
    const u = V.norm(V.sub(rim[0], mid)), w = V.cross(n, u);
    const angle = (p) => Math.atan2(V.dot(V.sub(p, mid), w), V.dot(V.sub(p, mid), u));
    rim.sort((a, b) => angle(a) - angle(b));
    faces.push({ pts: rim, n, color: null });
    return { faces };
  }

  // Cut a solid by every plane { n, d } and return all the pieces.
  function cutSolid(solid, planes) {
    let parts = [solid];
    for (const { n, d } of planes) {
      parts = parts.flatMap((p) =>
        [clipSolid(p, n, d), clipSolid(p, V.scale(n, -1), -d)].filter(Boolean)
      );
    }
    return parts;
  }

  // An axis-aligned box centred on the origin. colors: { R, L, U, D, F, B }
  function box(hx, hy, hz, colors) {
    const face = (n, u, v, color) => {
      const h = [hx, hy, hz];
      const at = (a, b) => n.map((_, i) => (n[i] + a * u[i] + b * v[i]) * h[i]);
      return { pts: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], n, color };
    };
    return {
      faces: [
        face([1, 0, 0], [0, 1, 0], [0, 0, 1], colors.R),
        face([-1, 0, 0], [0, 0, 1], [0, 1, 0], colors.L),
        face([0, 1, 0], [0, 0, 1], [1, 0, 0], colors.U),
        face([0, -1, 0], [1, 0, 0], [0, 0, 1], colors.D),
        face([0, 0, 1], [1, 0, 0], [0, 1, 0], colors.F),
        face([0, 0, -1], [0, 1, 0], [1, 0, 0], colors.B),
      ],
    };
  }

  // The sticker for a face: pulled in from the edges, corners rounded, lifted off the plastic.
  function sticker(face, inset, radius, lift) {
    const mid = V.mean(face.pts);
    let pts = face.pts;
    face.pts.forEach((a, i) => {
      const b = face.pts[(i + 1) % face.pts.length];
      let out = V.norm(V.cross(face.n, V.sub(b, a)));
      if (V.dot(out, V.sub(mid, a)) > 0) out = V.scale(out, -1);
      pts = clipPolygon(pts, out, V.dot(out, a) - inset);
    });
    const rounded = [];
    pts.forEach((p, i) => {
      const reach = (q) => V.lerp(p, q, Math.min(0.45, radius / V.len(V.sub(q, p))));
      const a = reach(pts[(i + pts.length - 1) % pts.length]);
      const b = reach(pts[(i + 1) % pts.length]);
      for (let k = 0; k <= 6; k++) rounded.push(V.lerp(V.lerp(a, p, k / 6), V.lerp(p, b, k / 6), k / 6));
    });
    return rounded.map((p) => V.add(p, V.scale(face.n, lift)));
  }

  Object.assign(RC, { V, M, clipSolid, cutSolid, box, sticker });
})(globalThis);
