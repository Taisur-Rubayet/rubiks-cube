// node tests/puzzles-test.js [puzzle] [how many random ones]
// The 2x2, Pyraminx, Skewb and Ivy cube: the solver always solves, and the checker accepts
// every puzzle that can exist and rejects the ones that cannot.
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson", "puzzles/kit", "puzzles/cube2", "puzzles/pyraminx", "puzzles/skewb", "puzzles/ivy", "puzzles/lessons", "puzzles/index"]) {
  require(`../js/${f}.js`);
}
const { RC } = globalThis;
const { Puzzle, format, cube2, pyraminx, skewb, ivy } = RC;
const HOW_MANY = Number(process.argv[3]) || 1500;

const PUZZLES = {
  cube2: { def: cube2, check: RC.checkCube2, solve: RC.solveCube2, letters: "URFDLxyz" },
  pyraminx: { def: pyraminx, check: RC.checkPyraminx, solve: RC.solvePyraminx, letters: "ULRBulrby" },
  skewb: { def: skewb, check: RC.checkSkewb, solve: RC.solveSkewb, letters: "LRxyz" },
  ivy: { def: ivy, check: RC.checkIvy, solve: RC.solveIvy, letters: "LRDxyz" },
};

function test(key) {
  const { def, check, solve, letters } = PUZZLES[key];
  const shuffled = () => {
    const p = new Puzzle(def);
    def.scramble().forEach((m) => p.apply(m));
    // Held any way at all, as a user might.
    const whole = def.wholeTurns;
    for (let i = 0; i < 6; i++) p.apply({ name: whole[Math.floor(Math.random() * whole.length)], count: 1 });
    return def.facelets(p);
  };
  const swap = (s, from, to) => { const out = [...s]; from.forEach((c, i) => (out[c] = s[to[i]])); return out.join(""); };
  const kinds = (s) => check(s).problems.map((p) => p.kind);
  let slowest = 0;
  const counts = [], stageCounts = {};

  // Plays every solution on the 3D puzzle itself, not on the solver's own model.
  for (let i = 0; i < HOW_MANY; i++) {
    const state = i ? shuffled() : def.solved;
    assert(check(state).valid, `${key} rejected ${state}: ${JSON.stringify(check(state).problems)}`);
    const t = performance.now();
    const stages = solve(state);
    slowest = Math.max(slowest, performance.now() - t);
    const p = new Puzzle(def);
    def.paint(p, state);
    let n = 0;
    for (const st of stages) {
      assert(st.title && st.goal);
      for (const step of st.steps) {
        assert(step.text && step.moves.length && Array.isArray(step.focus), st.id);
        assert(step.setup >= 0 && step.setup <= step.moves.length);
        assert(!/undefined|null|NaN/.test(step.text), step.text);
        for (const m of step.moves) { assert(letters.includes(m.name), `${st.id} ${m.name}`); p.apply(m); n++; }
      }
      stageCounts[st.id] = Math.max(stageCounts[st.id] || 0, st.steps.length);
    }
    assert(p.isSolved(), `${key} not solved: ${state}`);
    counts.push(n);
  }
  console.log(`      ${key}: ${Math.min(...counts.slice(1))} to ${Math.max(...counts)} moves, average ${(counts.reduce((a, b) => a + b) / counts.length).toFixed(0)}, slowest ${slowest.toFixed(0)} ms, most steps ${JSON.stringify(stageCounts)}`);

  // Half-filled real puzzles never show a problem. One wrong sticker is always caught.
  for (let i = 0; i < 200; i++) {
    const s = shuffled(), part = [...s].map((c) => (Math.random() < 0.5 ? "." : c)).join("");
    assert.deepEqual(check(part).problems, [], part);
    const k = Math.floor(Math.random() * s.length);
    const wrong = Object.keys(def.colors).find((c) => c !== s[k]);
    assert(!check(s.slice(0, k) + wrong + s.slice(k + 1)).valid);
  }
  assert.equal(check(".".repeat(def.solved.length)).empty, def.solved.length);

  // Faults no turn can make.
  for (let i = 0; i < 100; i++) {
    const s = i ? shuffled() : def.solved;
    if (key === "cube2") {
      const c = def.slots[i % 8];
      assert.deepEqual(kinds(swap(s, c, [c[1], c[2], c[0]])), ["twist"]);
    }
    if (key === "pyraminx") {
      const [a, b] = def.slots.filter((x) => x.length === 2);
      assert.deepEqual(kinds(swap(s, a, [a[1], a[0]])), ["flip"]);
      assert.deepEqual(kinds(swap(swap(s, a, b), b, a).split("").map((c, k) => (b.includes(k) ? s[a[b.indexOf(k)]] : c)).join("")), ["swap"]);
    }
    if (key === "skewb" || key === "ivy") {
      const [a, b] = def.slots.filter((x) => x.length === 1).map((x) => x[0]);
      assert.deepEqual(kinds(swap(s, [a, b], [b, a])), ["swap"]);
    }
    if (key === "skewb") {
      const c = def.slots.filter((x) => x.length === 3)[i % 8];
      assert.deepEqual(kinds(swap(s, c, [c[1], c[2], c[0]])), ["twist"]);
    }
  }
}

const only = process.argv[2] && process.argv[2] !== "all" ? [process.argv[2]] : Object.keys(PUZZLES);
for (const key of only) {
  try { test(key); console.log("ok    " + key); }
  catch (e) { process.exitCode = 1; console.log("FAIL  " + key + "\n" + e.stack.split("\n").slice(0, 6).join("\n")); }
}
if (process.argv[4] === "show") {
  const { def, solve } = PUZZLES[only[0]], p = new Puzzle(def);
  def.scramble().forEach((m) => p.apply(m));
  for (const st of solve(def.facelets(p))) {
    console.log(`\n## ${st.title}`);
    for (const s of st.steps) console.log(`- ${s.text} [${s.focus}]\n    ${s.moves.map(format).join(" ")}`);
  }
}
