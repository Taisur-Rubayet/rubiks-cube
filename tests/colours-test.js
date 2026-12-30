// node tests/colours-test.js [scans per puzzle]
// Reads made-up camera pictures of mixed puzzles: tinted light, uneven sides, noise.
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson", "puzzles/kit", "puzzles/cube2", "puzzles/pyraminx", "puzzles/skewb", "puzzles/ivy", "puzzles/lessons", "puzzles/index", "colours"]) require(`../js/${f}.js`);
const { RC } = globalThis;
const N = Number(process.argv[2]) || 60;

let seed = 7; // the same pictures every time
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const between = (a, b) => a + (b - a) * rnd();
const bell = () => rnd() + rnd() + rnd() + rnd() - 2;
Math.random = rnd;

const linear = (v) => ((v / 255 + 0.055) / 1.055) ** 2.4;
const shown = (v) => Math.round(255 * Math.min(1, Math.max(0, 1.055 * Math.max(v, 1e-6) ** (1 / 2.4) - 0.055)));

function mixed(def) {
  const p = new RC.Puzzle(def);
  def.scramble().forEach((m) => p.apply(m));
  return def.facelets(p);
}
// lamp is the tint of the light; each side gets its own brightness, each sticker some noise.
function photo(def, state, { lamp, noise, uneven }) {
  const side = Object.fromEntries(def.sides.map((s) => [s.id, between(1 - uneven, 1)])), seen = {};
  // Real stickers are not the colours on the screen: every cube has its own shades.
  const paint = Object.fromEntries(Object.entries(def.colors).map(([k, hex]) => [k, [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16)) * between(0.85, 1.15))]));
  [...state].forEach((c, i) => {
    const light = side[def.cells[i].side] * (1 + noise * bell());
    seen[i] = paint[c].map((v, k) => shown((v + 0.012) * lamp[k] * light * (1 + (noise / 2) * bell())));
  });
  return seen;
}
const LIGHT = {
  daylight: { lamp: [1, 1, 1], noise: 0.08, uneven: 0.25 },
  "warm lamp": { lamp: [1, 0.78, 0.5], noise: 0.08, uneven: 0.35 },
  "cold and dim": { lamp: [0.35, 0.42, 0.5], noise: 0.1, uneven: 0.35 },
};

const tests = {};
for (const { def, check } of RC.puzzles.filter((p) => p.solve)) for (const [name, light] of Object.entries(LIGHT)) {
  tests[`${def.name} in ${name}`] = () => {
    let right = 0;
    for (let n = 0; n < N; n++) {
      const state = mixed(def);
      if (RC.readColours(def, photo(def, state, light), check).state === state) right++;
    }
    assert(right >= N * 0.95, `only ${right} of ${N} read right`);
    return `${right}/${N}`;
  };
}
tests["a 3x3 side held turned is set right"] = () => {
  const { def, check } = RC.puzzles[0];
  let right = 0, wrong = 0;
  for (let n = 0; n < 12; n++) {
    const state = mixed(def), id = "UDFR"[n % 4], own = def.cells.flatMap((c, i) => (c.side === id ? [i] : []));
    const held = [...state];
    own.forEach((cell, k) => (held[cell] = state[own[(2 - (k % 3)) * 3 + Math.floor(k / 3)]]));
    const r = RC.readColours(def, photo(def, held.join(""), LIGHT.daylight), check);
    if (r.state === state) { right++; assert.deepEqual(r.turned, [id]); }
    else if (check(r.state).valid) wrong++;
  }
  assert(right >= 11 && wrong === 0, `right ${right}, wrong ${wrong} of 12`);
};
tests["a half-made scan keeps to the sides it has"] = () => {
  const { def, check } = RC.puzzles[0], state = mixed(def), seen = photo(def, state, LIGHT.daylight);
  for (const i in seen) if (!"FR".includes(def.cells[i].side)) delete seen[i];
  const r = RC.readColours(def, seen, check).state;
  def.cells.forEach((c, i) => assert.equal(r[i], "FR".includes(c.side) ? state[i] : def.fixed.includes(i) ? def.solved[i] : "."));
};
tests["no picture, no colours"] = () => {
  const { def } = RC.puzzles[0];
  assert.equal([...RC.readColours(def, {}).state].filter((c) => c === ".").length, 48);
};

for (const [name, run] of Object.entries(tests)) {
  const t = performance.now();
  try { const r = run(); console.log(`ok    ${name}${r ? " " + r : ""} (${Math.round(performance.now() - t)} ms)`); }
  catch (e) { process.exitCode = 1; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
