// node tests/find-test.js [puzzle|all] [pictures per case]
// Paints pictures of sides that are off the outline, turned, small or without dark gaps, and
// checks that the side is found and its colours are read from the right places.
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson", "puzzles/kit", "puzzles/cube2", "puzzles/pyraminx", "puzzles/skewb", "puzzles/ivy", "puzzles/lessons", "puzzles/index", "colours", "find"]) require(`../js/${f}.js`);
const { RC } = globalThis, { V } = RC;
const only = process.argv[2] && process.argv[2] !== "all" ? process.argv[2] : null, N = Number(process.argv[3]) || 5;
let seed = 11;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), between = (a, b) => a + (b - a) * rnd();
Math.random = rnd;
const SIZE = 240;

// The stickers of a side as the page draws them, in shares of the picture.
function outline(def, id) {
  const { right, down } = def.sides.find((s) => s.id === id), flat = (p) => [V.dot(p, right), V.dot(p, down)];
  const own = def.cells.flatMap((c, i) => (c.side === id ? [i] : [])), all = own.flatMap((i) => def.cells[i].face.pts.map(flat));
  const lo = [0, 1].map((k) => Math.min(...all.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...all.map((p) => p[k])));
  const side = (Math.max(hi[0] - lo[0], hi[1] - lo[1]) + 0.16) * 1.22, share = (p) => p.map((v, k) => (v - (lo[k] + hi[k]) / 2) / side + 0.5);
  return own.map((cell) => {
    const { face } = def.cells[cell], pts = (face.sticker || RC.sticker(face, 0.055, 0.13, 0)).map(flat).map(share), heart = share(flat(face.heart || V.mean(face.pts)));
    const room = Math.min(...pts.map((p, k) => { const q = pts[(k + 1) % pts.length], d = V.sub([...q, 0], [...p, 0]), h = V.sub([...heart, 0], [...p, 0]), t = Math.min(1, Math.max(0, V.dot(h, d) / (V.dot(d, d) || 1))); return V.len(V.sub(h, V.scale(d, t))); }));
    return { cell, pts, heart, room, whole: face.pts.map(flat).map(share) };
  });
}
const isIn = (pts, x, y) => pts.reduce((odd, p, i) => { const q = pts[(i + 1) % pts.length]; return p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !odd : odd; }, false);
// bare: bright plastic all over, with only a thin line between the pieces.
function paint(def, state, stickers, spot, { bare, busy }) {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4), c = Math.cos(spot.angle) / spot.scale, s = Math.sin(spot.angle) / spot.scale;
  const back = Array.from({ length: busy ? 14 : 0 }, () => ({ x: rnd(), y: rnd(), r: between(0.05, 0.2), rgb: [between(30, 230), between(30, 230), between(30, 230)] }));
  const wall = [between(60, 200), between(60, 200), between(60, 200)], shine = [between(0.3, 0.7), between(0.3, 0.7)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const u = (x + 0.5) / SIZE, v = (y + 0.5) / SIZE, a = u - 0.5 - spot.x, b = v - 0.5 - spot.y, p = [0.5 + c * a + s * b, 0.5 - s * a + c * b];
    let rgb = back.find((o) => Math.abs(o.x - u) < o.r && Math.abs(o.y - v) < o.r)?.rgb || wall;
    const on = stickers.find((t) => isIn(t.whole, ...p));
    if (on) {
      const shape = bare ? on.whole.map((q) => q.map((w, k) => on.heart[k] + (w - on.heart[k]) * 0.96)) : on.pts, hex = def.colors[state[on.cell]];
      rgb = isIn(shape, ...p) ? [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) * 0.88) : [28, 28, 30];
      const glow = Math.max(0, 1 - Math.hypot(u - shine[0], v - shine[1]) / 0.12) * 0.5;
      rgb = rgb.map((w) => w + (255 - w) * glow);
    }
    data.set(rgb.map((w) => w + between(-9, 9)), (y * SIZE + x) * 4);
  }
  return { data, size: SIZE };
}
const mixed = (def) => { const p = new RC.Puzzle(def); def.scramble().forEach((m) => p.apply(m)); return def.facelets(p); };

for (const { def, check } of RC.puzzles.filter((p) => p.solve && (!only || p.def.key === only))) {
  for (const [name, look] of Object.entries({ "dark plastic": {}, "a busy background": { busy: true }, "bright plastic": { bare: true } })) {
    const t = performance.now();
    let right = 0, spots = 0, sides = 0, sure = 0;
    for (let n = 0; n < N; n++) {
      const state = mixed(def), seen = {};
      for (const { id } of def.sides) {
        const stickers = outline(def, id), spot = { x: between(-0.1, 0.1), y: between(-0.1, 0.1), scale: between(0.75, 1.08), angle: between(-0.14, 0.14) };
        const picture = paint(def, state, stickers, spot, look), found = RC.findSide(picture, stickers);
        const far = Math.max(...stickers.map(({ heart, room }) => { const a = RC.atSpot(spot, heart), b = RC.atSpot(found.spot, heart); return Math.hypot(a[0] - b[0], a[1] - b[1]) / (room * spot.scale); }));
        sides++; if (far < 0.45) spots++; if (found.sure) sure++;
        RC.readSide(picture, stickers, found.spot).forEach((rgb, i) => (seen[stickers[i].cell] = rgb));
      }
      if (RC.readColours(def, seen, check).state === state) right++;
    }
    const says = `${def.name}, ${name}: ${right}/${N} right, ${spots}/${sides} sides found, ${sure} sure (${Math.round((performance.now() - t) / sides)} ms a side)`;
    const good = right >= N * 0.8 && spots >= sides * 0.9;
    console.log((good ? "ok    " : "FAIL  ") + says);
    if (!good) process.exitCode = 1;
  }
}
// An empty wall is not a cube.
if (!only || only === "cube3") {
  const { def } = RC.puzzles[0], data = new Uint8ClampedArray(SIZE * SIZE * 4).map(() => 120 + between(-12, 12));
  const none = RC.findSide({ data, size: SIZE }, outline(def, "F"));
  assert(!none.sure, "found a side on an empty wall");
  console.log("ok    an empty wall is not a side");
}
