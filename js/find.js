// Finds a side of a puzzle in a camera picture, near where the outline is drawn, and reads the
// colour of its stickers. No page, runs in Node.
//
// A picture is { data, size }: size by size pixels, four numbers each, as a canvas gives them.
// stickers: [{ pts, heart, room }] in shares of the picture, 0 to 1, as the outline draws them.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const HERE = { x: 0, y: 0, scale: 1, angle: 0 };

  // Where a point of the outline is in the picture, when the side is at spot.
  RC.atSpot = (spot, [x, y]) => {
    const c = Math.cos(spot.angle) * spot.scale, s = Math.sin(spot.angle) * spot.scale;
    return [0.5 + spot.x + c * (x - 0.5) - s * (y - 0.5), 0.5 + spot.y + s * (x - 0.5) + c * (y - 0.5)];
  };

  // The picture made small, which also smooths it.
  const SMALL = 120;
  function shrink({ data, size }) {
    const out = new Float32Array(SMALL * SMALL * 3), by = size / SMALL;
    for (let y = 0; y < SMALL; y++) for (let x = 0; x < SMALL; x++) {
      const x0 = Math.floor(x * by), x1 = Math.max(x0 + 1, Math.floor((x + 1) * by)), y0 = Math.floor(y * by), y1 = Math.max(y0 + 1, Math.floor((y + 1) * by));
      let r = 0, g = 0, b = 0, n = 0;
      for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) {
        const i = (v * size + u) * 4;
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
      out.set([r / n, g / n, b / n], (y * SMALL + x) * 3);
    }
    return out;
  }

  // A sticker is one even colour inside and something else just outside.
  function probes(stickers) {
    return stickers.map(({ pts, heart }) => {
      const inside = [heart], outside = [];
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (long < 0.03) return; // the rounding of a corner
        for (const t of long > 0.12 ? [0.25, 0.5, 0.75] : [0.5]) {
          const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], d = [m[0] - heart[0], m[1] - heart[1]], l = Math.hypot(...d);
          inside.push([m[0] - (d[0] / l) * 0.03, m[1] - (d[1] / l) * 0.03]);
          outside.push([m[0] + (d[0] / l) * 0.018, m[1] + (d[1] / l) * 0.018]);
        }
      });
      return { inside, outside };
    });
  }

  function fit(small, list, spot) {
    let sum = 0;
    const get = (p) => {
      const [x, y] = RC.atSpot(spot, p), u = Math.floor(x * SMALL), v = Math.floor(y * SMALL);
      return u < 0 || v < 0 || u >= SMALL || v >= SMALL ? -1 : (v * SMALL + u) * 3;
    };
    const gap = (a, r, g, b) => (a < 0 ? 0 : Math.min(60, Math.abs(small[a] - r) + Math.abs(small[a + 1] - g) + Math.abs(small[a + 2] - b)));
    for (const { inside, outside } of list) {
      let r = 0, g = 0, b = 0, n = 0;
      const at = inside.map(get);
      for (const a of at) if (a >= 0) { r += small[a]; g += small[a + 1]; b += small[a + 2]; n++; }
      if (n < inside.length) return -1; // out of the picture
      r /= n; g /= n; b /= n;
      let uneven = 0, edge = 0;
      for (const a of at) uneven += gap(a, r, g, b);
      for (const p of outside) edge += gap(get(p), r, g, b);
      sum += edge / outside.length - uneven / n;
    }
    return sum / list.length / 60; // 1 is perfect
  }

  // Returns { spot, sure }. sure is false if nothing there looks like a side.
  // last: where it was a moment ago. If it is still about there, the long search is skipped.
  RC.findSide = function (picture, stickers, last) {
    const small = shrink(picture), list = probes(stickers);
    let best = { spot: HERE, score: -1 };
    // A little less for far from the outline, to settle what is equal.
    const rate = (spot) => fit(small, list, spot) - 0.25 * Math.hypot(spot.x, spot.y) - 0.1 * Math.abs(Math.log(spot.scale)) - 0.05 * Math.abs(spot.angle);
    const follow = (near) => {
      for (const f of [1, 0.5, 0.25]) for (let again = 0; again < 4; again++) {
        const from = near;
        for (const [k, by] of [["x", 0.0125], ["y", 0.0125], ["scale", 0.03], ["angle", 0.05]]) for (const way of [-by * f, by * f]) {
          const spot = { ...near.spot, [k]: near.spot[k] + way }, score = rate(spot);
          if (score > near.score) near = { spot, score };
        }
        if (near === from) break;
      }
      return near;
    };
    if (last) {
      best = follow({ spot: last, score: rate(last) });
      if (best.score > 0.5) return { ...best, sure: true };
    }

    const seen = [];
    for (let scale = 0.66; scale < 1.2; scale += 0.06) for (let angle = -0.2; angle < 0.21; angle += 0.1)
      for (let x = -0.15; x < 0.151; x += 0.025) for (let y = -0.15; y < 0.151; y += 0.025) {
        const spot = { x, y, scale, angle };
        seen.push({ spot, score: rate(spot) });
      }
    // Go on from the best few: the top one can be off by a whole sticker.
    for (const start of seen.sort((a, b) => b.score - a.score).slice(0, 6)) {
      const near = follow(start);
      if (near.score > best.score) best = near;
    }
    return { spot: best.spot, sure: best.score > 0.35, score: best.score };
  };

  // The colour of each sticker: the middle part of what is there, without shine and shadow.
  RC.readSide = function ({ data, size }, stickers, spot) {
    return stickers.map(({ heart, room }) => {
      const [cx, cy] = RC.atSpot(spot, heart).map((v) => v * size), r = Math.max(2, room * 0.55 * spot.scale * size), found = [];
      for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(size - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(size - 1, cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        const i = (y * size + x) * 4;
        found.push([data[i], data[i + 1], data[i + 2]]);
      }
      if (!found.length) return [0, 0, 0];
      found.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
      const keep = found.slice(Math.floor(found.length * 0.25), Math.ceil(found.length * 0.75));
      return [0, 1, 2].map((k) => keep.reduce((s, p) => s + p[k], 0) / keep.length);
    });
  };
})(globalThis);
