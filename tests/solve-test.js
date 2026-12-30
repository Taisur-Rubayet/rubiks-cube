// node tests/solve-test.js [how many random cubes]
const assert = require("node:assert");
require("../js/engine/geometry.js");
require("../js/engine/puzzle.js");
require("../js/engine/define.js");
require("../js/puzzles/cube3.js");
require("../js/puzzles/cube3-check.js");
require("../js/puzzles/cube3-solve.js");
const { Puzzle, cube3, solveCube3, format } = globalThis.RC;

const HOW_MANY = Number(process.argv[2]) || 3000;
const cubeAfter = (moves) => {
  const p = new Puzzle(cube3);
  moves.forEach((m) => p.apply(m));
  return cube3.facelets(p);
};
const cubeFrom = (text) => cubeAfter(new Puzzle(cube3).parse(text));

// Plays a solution on the real 3D puzzle, not the solver's own model of it,
// and checks what each stage promises.
function play(facelets) {
  const p = new Puzzle(cube3);
  cube3.paint(p, facelets);
  const stages = solveCube3(facelets);
  let count = 0;
  for (const { id, steps } of stages) {
    for (const s of steps) {
      assert(s.text && s.moves.length && Array.isArray(s.focus) && s.setup <= s.moves.length);
      for (const m of s.moves) { p.apply(m); count++; }
    }
    const f = cube3.facelets(p);
    const own = (cells) => cells.every((i) => f[i] === f[Math.floor(i / 9) * 9 + 4]);
    const sides = [9, 18, 36, 45];
    const cross = own([28, 30, 32, 34, ...sides.map((b) => b + 7)]);
    const layer = cross && own([27, 29, 33, 35, ...sides.flatMap((b) => [b + 6, b + 8])]);
    const two = layer && own(sides.flatMap((b) => [b + 3, b + 5]));
    const promise = {
      flip: f[4] === "D" && f[31] === "U" && f[22] === "F",
      daisy: cross || [1, 3, 5, 7].every((i) => f[i] === "U"),
      cross,
      corners: layer,
      middle: two,
      "yellow-cross": two && own([1, 3, 5, 7]),
      "yellow-edges": two && own([1, 3, 5, 7, ...sides.map((b) => b + 1)]),
      "place-corners": two && own([1, 3, 5, 7, ...sides.map((b) => b + 1)]),
      "twist-corners": p.isSolved(),
    };
    assert(promise[id], `${id} not done for ${facelets}`);
  }
  assert.equal(stages.length, 9);
  return { stages, count };
}

const tests = {
  [`${HOW_MANY} random cubes, every stage keeps its promise`]() {
    const counts = [];
    let slowest = 0;
    for (let i = 0; i < HOW_MANY; i++) {
      const cube = cubeAfter(cube3.scramble(30));
      const t = performance.now();
      solveCube3(cube);
      slowest = Math.max(slowest, performance.now() - t);
      counts.push(play(cube).count);
    }
    const mean = counts.reduce((a, b) => a + b) / counts.length;
    console.log(`      moves: ${Math.min(...counts)} to ${Math.max(...counts)}, average ${mean.toFixed(0)}; slowest solve ${slowest.toFixed(0)} ms`);
  },
  "easy and awkward cubes"() {
    for (const text of ["", "R", "U", "D'", "M2 E2 S2", "R L' F2 B2 R L' D2", "F2 D2 F2", "R U R' U' R' F R2 U' R' U' R U R' F'", "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2"]) {
      const start = cubeFrom(text);
      const centred = start[4] === "U" && start[22] === "F";
      if (centred) play(start);
    }
  },
  "a finished cross is left alone"() {
    const { stages } = play(cubeFrom("D R D' R'"));
    assert.equal(stages.find((s) => s.id === "daisy").steps.length, 0);
    assert.equal(stages.find((s) => s.id === "cross").steps.length, 0);
  },
  "only turns the user can follow"() {
    for (let i = 0; i < 200; i++)
      for (const st of solveCube3(cubeAfter(cube3.scramble())))
        for (const step of st.steps)
          for (const m of step.moves)
            assert(["U", "R", "F", "D", "L", "y"].includes(m.name) || (st.id === "flip" && m.name === "z"), m.name);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log("ok    " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n" + e.stack); }
}
if (process.argv[3] === "show") {
  for (const st of solveCube3(cubeAfter(cube3.scramble()))) {
    console.log(`\n## ${st.title}`);
    for (const s of st.steps) console.log(`- ${s.text}  [${s.focus}]\n    ${s.moves.map(format).join(" ")}`);
  }
}
process.exitCode = failed ? 1 : 0;
