// node tests/check-test.js
const assert = require("node:assert");
require("../js/engine/geometry.js");
require("../js/engine/puzzle.js");
require("../js/engine/define.js");
require("../js/puzzles/cube3.js");
require("../js/puzzles/cube3-check.js");
const { Puzzle, cube3, checkCube3 } = globalThis.RC;

const SOLVED = [..."URFDLB"].map((f) => f.repeat(9)).join("");
const EMPTY = [..."URFDLB"].map((f) => "...." + f + "....").join("");
const kinds = (s) => checkCube3(s).problems.map((p) => p.kind);
const put = (s, changes) => Object.entries(changes).reduce((t, [i, c]) => t.slice(0, i) + c + t.slice(+i + 1), s);
const cycle = (s, cells) => put(s, Object.fromEntries(cells.map((c, i) => [c, s[cells[(i + 1) % cells.length]]])));
const random = () => {
  const p = new Puzzle(cube3);
  cube3.scramble(40).forEach((m) => p.apply(m));
  return cube3.facelets(p);
};

const tests = {
  "solved and 500 scrambles are valid"() {
    assert(checkCube3(SOLVED).valid);
    for (let i = 0; i < 500; i++) assert(checkCube3(random()).valid);
  },
  "empty cube: no problems, not valid"() {
    const r = checkCube3(EMPTY);
    assert.equal(r.empty, 48);
    assert.deepEqual(r.problems, []);
    assert(!r.valid);
  },
  "part of a real cube never shows a problem"() {
    for (let i = 0; i < 300; i++) {
      const s = [...random()].map((c, k) => (k % 9 !== 4 && Math.random() < 0.5 ? "." : c)).join("");
      assert.deepEqual(checkCube3(s).problems, [], s);
    }
  },
  "any single wrong sticker is caught"() {
    const s = random();
    for (let i = 0; i < 54; i++) {
      if (i % 9 === 4) continue;
      for (const c of "URFDLB") if (c !== s[i]) assert(!checkCube3(put(s, { [i]: c })).valid);
    }
  },
  "twisted corner"() {
    for (const s of [SOLVED, random()]) assert.deepEqual(kinds(cycle(s, [8, 9, 20])), ["twist"]);
  },
  "flipped edge"() {
    for (const s of [SOLVED, random()]) assert.deepEqual(kinds(cycle(s, [23, 12])), ["flip"]);
  },
  "two swapped edges, two swapped corners"() {
    for (const s of [SOLVED, random()]) {
      assert.deepEqual(kinds(cycle(cycle(s, [5, 7]), [10, 19])), ["swap"]);
      assert.deepEqual(kinds(cycle(cycle(cycle(s, [8, 6]), [9, 18]), [20, 38])), ["swap"]);
    }
  },
  "two of each fault cancel out, as on a real cube"() {
    assert(checkCube3(cycle(cycle(SOLVED, [23, 12]), [21, 41])).valid);
    assert(checkCube3(cycle(cycle(SOLVED, [8, 9, 20]), [38, 18, 6])).valid);
  },
  "impossible pieces are named and located while half filled"() {
    const [p] = checkCube3(put(EMPTY, { 7: "U", 19: "D" })).problems;
    assert.equal(p.text, "No edge has white and yellow together.");
    assert.deepEqual(p.cells, [7, 19]);
    assert.equal(checkCube3(put(EMPTY, { 8: "R", 9: "R" })).problems[0].text, "No corner has red more than once.");
    assert.match(checkCube3(cycle(SOLVED, [9, 20])).problems[0].text, /^The white, green and red corner has its colours in the wrong order/);
  },
  "twins and counts"() {
    const twin = checkCube3(put(EMPTY, { 7: "U", 19: "F", 5: "F", 10: "U" })).problems;
    assert.deepEqual(twin.map((p) => p.text), ["The white and green edge is there twice. A cube has only one."]);
    assert.deepEqual(twin[0].cells, [5, 10, 7, 19]);
    assert(kinds(put(SOLVED, { 0: "R" })).includes("count"));
  },
  "painted colours read back the same, before and after a turn"() {
    const s = random(), p = new Puzzle(cube3);
    cube3.paint(p, s);
    assert.equal(cube3.facelets(p), s);
    p.parse("R U F2").forEach((m) => p.apply(m));
    assert(checkCube3(cube3.facelets(p)).valid);
    cube3.paint(p, EMPTY);
    p.reset();
    assert.equal(cube3.facelets(p), EMPTY);
    assert.equal(cube3.facelets(new Puzzle(cube3)), SOLVED);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log("ok    " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n" + e.message); }
}
process.exitCode = failed ? 1 : 0;
