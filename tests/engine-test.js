// node tests/engine-test.js
const assert = require("node:assert");
require("../js/engine/geometry.js");
require("../js/engine/puzzle.js");
require("../js/engine/define.js");
require("../js/puzzles/cube3.js");
const { Puzzle, cube3, invert, format } = globalThis.RC;

const SOLVED = [..."URFDLB"].map((f) => f.repeat(9)).join("");
const after = (alg, times = 1) => {
  const p = new Puzzle(cube3);
  const moves = p.parse(alg);
  for (let i = 0; i < times; i++) moves.forEach((m) => p.apply(m));
  return cube3.facelets(p);
};
const tests = {
  "26 pieces, 54 stickers"() {
    const p = new Puzzle(cube3);
    assert.equal(p.pieces.length, 26);
    assert.equal(p.stickers().length, 54);
    assert.equal(cube3.facelets(p), SOLVED);
  },
  "R moves the right stickers"() {
    assert.equal(after("R"), "UUFUUFUUF" + "RRRRRRRRR" + "FFDFFDFFD" + "DDBDDBDDB" + "LLLLLLLLL" + "UBBUBBUBB");
  },
  "U moves the right stickers"() {
    assert.equal(after("U"), "UUUUUUUUU" + "BBBRRRRRR" + "RRRFFFFFF" + "DDDDDDDDD" + "FFFLLLLLL" + "LLLBBBBBB");
  },
  "F moves the right stickers"() {
    assert.equal(after("F"), "UUUUUULLL" + "URRURRURR" + "FFFFFFFFF" + "RRRDDDDDD" + "LLDLLDLLD" + "BBBBBBBBB");
  },
  "every turn has order 4"() {
    for (const t of Object.keys(cube3.turns)) {
      assert.equal(after(t, 4), SOLVED, t);
      assert.notEqual(after(t, 2), SOLVED, t);
    }
  },
  "known sequence orders"() {
    for (const [alg, order] of [["R U R' U'", 6], ["R U", 105], ["R U'", 63], ["R U R' U R U2 R'", 6], ["R U R' U' R' F R2 U' R' U' R U R' F'", 2]]) {
      for (let k = 1; k < order; k++) assert.notEqual(after(alg, k), SOLVED, `${alg} x${k}`);
      assert.equal(after(alg, order), SOLVED, alg);
    }
  },
  "slices, wides and rotations agree"() {
    assert.equal(after("M"), after("L' R x'"));
    assert.equal(after("E"), after("D' U y'"));
    assert.equal(after("S"), after("F' B z"));
    assert.equal(after("r"), after("L x"));
    assert.equal(after("Rw2 u'"), after("r2 u'"));
  },
  "scramble then inverse is solved, with no drift"() {
    const p = new Puzzle(cube3);
    const moves = cube3.scramble(5000);
    moves.forEach((m) => p.apply(m));
    assert(!p.isSolved());
    moves.reverse().forEach((m) => p.apply(invert(m)));
    assert.equal(cube3.facelets(p), SOLVED);
  },
  "solved however it is held"() {
    const p = new Puzzle(cube3);
    p.parse("x y2 z'").forEach((m) => p.apply(m));
    assert(p.isSolved());
    p.apply({ name: "R", count: 1 });
    assert(!p.isSolved());
  },
  "notation"() {
    const p = new Puzzle(cube3);
    assert.equal(p.parse("(R U2) R’, Fw' x2'").map(format).join(" "), "R U2 R' f' x2'");
    for (const bad of ["Q", "R4", "R''", "(R U)6", "constructor"]) assert.throws(() => p.parse(bad));
    assert.deepEqual(p.parse("  "), []);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log("ok    " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n" + e.message); }
}
process.exitCode = failed ? 1 : 0;
