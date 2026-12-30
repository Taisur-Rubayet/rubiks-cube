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
// The shades of three real kinds of cube: with stickers, bright plastic, and worn, where red
// and orange are close.
const SHADES = [
  { White: [240, 240, 240], Red: [185, 20, 45], Green: [0, 155, 72], Yellow: [255, 213, 0], Orange: [255, 88, 0], Blue: [0, 70, 173] },
  { White: [245, 245, 250], Red: [235, 40, 40], Green: [60, 200, 80], Yellow: [240, 230, 50], Orange: [255, 130, 30], Blue: [40, 110, 230] },
  { White: [225, 222, 210], Red: [195, 40, 40], Green: [30, 130, 70], Yellow: [225, 200, 40], Orange: [232, 95, 40], Blue: [30, 65, 140] },
];
// lamp: the tint of the light. uneven: how much darker a side can be. balance: how much the
// camera shifts its colours from one side to the next. haze: grey light over everything.
// shine: how often a sticker is partly washed out.
function photo(def, state, { lamp, noise, uneven, balance = 0, haze = 0, shine = 0 }) {
  const shades = SHADES[Math.floor(rnd() * SHADES.length)], seen = {};
  const side = Object.fromEntries(def.sides.map((s) => [s.id, { light: between(1 - uneven, 1), gain: lamp.map((v) => v * Math.exp(balance * bell())), grey: haze * rnd() }]));
  [...state].forEach((c, i) => {
    const { light, gain, grey } = side[def.cells[i].side], wash = rnd() < shine ? between(0.05, 0.3) : 0, dim = 1 + noise * bell();
    seen[i] = shades[def.colorNames[c]].map((v, k) => {
      const raw = (linear(v) * (1 - grey) + 0.3 * grey) * (1 - wash) + 0.9 * wash;
      return shown((raw + 0.008) * gain[k] * light * dim * (1 + (noise / 2) * bell()));
    });
  });
  return seen;
}
const LIGHT = {
  daylight: { lamp: [1, 1, 1], noise: 0.08, uneven: 0.25 },
  "warm lamp": { lamp: [1, 0.78, 0.5], noise: 0.08, uneven: 0.35 },
  "cold and dim": { lamp: [0.35, 0.42, 0.5], noise: 0.1, uneven: 0.35 },
  "a phone camera": { lamp: [0.9, 0.85, 0.75], noise: 0.1, uneven: 0.45, balance: 0.12, haze: 0.08, shine: 0.08 },
  "a poor webcam": { lamp: [0.75, 0.62, 0.45], noise: 0.13, uneven: 0.55, balance: 0.17, haze: 0.15, shine: 0.12 },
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
// A sticker that shows dark plastic is worked out from the others. One that shows a wrong colour
// can leave two cubes that are equally likely, but then it has to be pointed out.
for (const [name, count, bad, least] of [["two dark readings", 2, () => [30, 30, 32], 0.93], ["one wrong colour", 1, (all) => all[Math.floor(rnd() * all.length)], 0.75]]) tests[`3x3 with ${name}`] = () => {
  const { def, check } = RC.puzzles[0];
  let right = 0, silent = 0;
  for (let n = 0; n < N; n++) {
    const state = mixed(def), seen = photo(def, state, LIGHT["a phone camera"]), all = Object.values(seen);
    for (let k = 0; k < count; k++) seen[Math.floor(rnd() * all.length)] = bad(all);
    const r = RC.readColours(def, seen, check);
    if (r.state === state) right++;
    else if (!r.unsure.length) silent++;
  }
  assert(right >= N * least && !silent, `right ${right}, wrong without a word ${silent} of ${N}`);
  return `${right}/${N}`;
};
tests["3x3 sides shown in another order are sorted out"] = () => {
  const { def, check } = RC.puzzles[0], own = (id) => def.cells.flatMap((c, i) => (c.side === id ? [i] : []));
  let right = 0;
  for (let n = 0; n < N; n++) {
    const state = mixed(def), seen = photo(def, state, LIGHT.daylight), shown = {}, by = Math.floor(rnd() * 6);
    [..."FRBLUD"].forEach((f, k, l) => own(f).forEach((cell, j) => (shown[cell] = seen[own(l[(k + by) % 6])[j]])));
    if (RC.readColours(def, shown, check).state === state) right++;
  }
  assert(right >= N * 0.9, `right ${right} of ${N}`);
  return `${right}/${N}`;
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
