// node tests/lessons-test.js
// The 2x2, Pyraminx, Skewb and Ivy cube Learn pages: every demo really shows what it says, and
// every algorithm the solver uses is taught.
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson", "puzzles/kit", "puzzles/cube2", "puzzles/pyraminx", "puzzles/skewb", "puzzles/ivy", "puzzles/lessons", "puzzles/index"]) require(`../js/${f}.js`);
const { RC } = globalThis;
const { Puzzle, format } = RC;

const about = (key) => RC.puzzles.find((p) => p.def.key === key);
const demosOf = (lesson) => [...lesson.parts.demos, ...lesson.stages.flatMap((s) => s.demos)];
// The puzzle in full colour as a demo starts, and what is at a place, by the letters of its sides.
function start(key, demo) {
  const { def, lesson } = about(key), p = new Puzzle(def);
  RC.prepareDemo(def, lesson, demo).before.forEach((m) => p.apply(m));
  const s = def.facelets(p);
  return (place) => def.find(place).map((i) => s[i]).join("");
}
const demo = (key, stage, text) => {
  const found = about(key).lesson.stages.find((s) => s.id === stage).demos.filter((d) => d.name.startsWith(text));
  assert.equal(found.length, 1, text);
  return found[0];
};

const tests = {
  "every demo plays, shows only pieces that exist, and ends as it should"() {
    for (const { def, lesson } of RC.puzzles) for (const d of demosOf(lesson)) {
      const { cube, before, moves } = RC.prepareDemo(def, lesson, d), p = new Puzzle(def);
      def.paint(p, cube);
      [...before, ...moves, ...p.parse(d.after || "")].forEach((m) => p.apply(m));
      assert(d.upright || !d.moves || p.isSolved() || d.show, d.name);
      for (const piece of d.show || []) if (def.key !== "cube3") assert(def.find(piece).every((i) => cube[i] !== "."), `${def.key} ${piece}`);
      if (d.moves) { const at = start(def.key, d); assert(at); }
    }
  },
  "every stage of the solver has its place on the Learn page"() {
    for (const { def, solve, lesson } of RC.puzzles.filter((p) => p.solve)) {
      const p = new Puzzle(def);
      def.scramble().forEach((m) => p.apply(m));
      assert.deepEqual(solve(def.facelets(p)).map((s) => s.id), lesson.stages.map((s) => s.id), def.key);
    }
  },
  "every algorithm the solver uses is on the Learn page"() {
    for (const { def, solve, lesson } of RC.puzzles.slice(1).filter((p) => p.solve)) for (let i = 0; i < 300; i++) {
      const p = new Puzzle(def);
      def.scramble().forEach((m) => p.apply(m));
      for (const stage of solve(def.facelets(p))) {
        const page = lesson.stages.find((s) => s.id === stage.id);
        const taught = [...page.demos.map((d) => d.moves || ""), ...page.text.map((t) => t.replace(/′/g, "'"))].join(" | ");
        for (const step of stage.steps) {
          if (!step.setup && step.moves.length < 3 || step.moves.length - step.setup < 2) continue;
          let alg = step.moves.slice(step.setup).map(format).join(" ");
          if (def.key === "cube2") alg = alg.replace(/^(R' D' R D ?)+$/, "R' D' R D");
          assert(taught.includes(alg), `${def.key} ${stage.id}: ${alg}`);
        }
      }
    }
  },
  "2x2: the white corner faces the way the row says"() {
    for (const [text, k] of [["White faces up", 0], ["White faces you", 1], ["White faces right", 2]])
      assert.equal(start("cube2", demo("cube2", "corners", text))("UFR")[k], "U", text);
  },
  "2x2: one corner in place, or never just one"() {
    const inPlace = (at) => ["UFR", "URB", "UBL", "ULF"].filter((p) => RC.same(at(p).replace("D", ""), at(p.replace("U", "D")).replace("U", "")));
    assert.deepEqual(inPlace(start("cube2", demo("cube2", "place-corners", "One corner"))), ["UFR"]);
    const never = demo("cube2", "place-corners", "Never");
    for (const u of ["", "U", "U'", "U2"]) {
      const { def, lesson } = about("cube2"), p = new Puzzle(def);
      [...RC.prepareDemo(def, lesson, never).before, ...p.parse(u)].forEach((m) => p.apply(m));
      const s = def.facelets(p);
      assert(![1, 4].includes(inPlace((place) => def.find(place).map((i) => s[i]).join("")).length));
    }
  },
  "Pyraminx: the edge is where the row says"() {
    assert.equal(start("pyraminx", demo("pyraminx", "bottom-edges", "Bottom colour faces left"))("FL"), "FD");
    assert.equal(start("pyraminx", demo("pyraminx", "bottom-edges", "Bottom colour faces right"))("FR"), "FD");
    assert(RC.same(start("pyraminx", demo("pyraminx", "last-edges", "The upper left edge belongs at the back"))("FL"), "RL"));
    assert(RC.same(start("pyraminx", demo("pyraminx", "last-edges", "The upper left edge belongs at the upper right"))("FL"), "FR"));
    const at = start("pyraminx", demo("pyraminx", "last-edges", "Two edges"));
    assert.deepEqual([at("FL"), at("FR"), at("RL")], ["LF", "RF", "RL"]);
  },
  "Skewb: the white corner is where the row says"() {
    const spots = { "Top left in front": "ULF", "Top right at the back": "URB", "Already there": "DFR" };
    const faces = { left: "L", you: "F", up: "U", "the back": "B", right: "R" };
    const rows = about("skewb").lesson.stages.find((s) => s.id === "white-side").demos;
    assert.equal(rows.length, 8);
    for (const d of rows) {
      const [, spot, way] = d.name.match(/^(.*), white faces (.*)$/), at = start("skewb", d)(spots[spot]);
      assert.equal(at[spots[spot].indexOf(faces[way])], "U", d.name);
    }
  },
  "Skewb: the yellow stickers are where the row says"() {
    const top = ["ULF", "UFR", "URB", "UBL"];
    const none = start("skewb", demo("skewb", "top-corners", "No yellow"));
    assert(top.every((p) => none(p)[0] !== "D"));
    assert.equal(none("ULF")[1] + none("UBL")[2], "DD");
    const two = start("skewb", demo("skewb", "top-corners", "Two yellow"));
    assert.equal(top.filter((p) => two(p)[0] === "D").length, 2);
    assert.equal([two("UFR")[2], two("URB")[1]].filter((c) => c === "D").length, 1);
  },
  "Skewb and Ivy: the sending moves send as told"() {
    const at = start("skewb", demo("skewb", "centres", "Send"));
    // With white at the bottom, the top centre has the colour of the front corners, and so on.
    const front = at("DFR")[1], back = at("DRB")[2];
    assert.deepEqual([at("U"), at("F"), at("B")], [front, back, "D"]);
    const opposite = { R: "L", L: "R", F: "B", B: "F" };
    for (const [text, side] of [["right", "R"], ["left", "L"], ["front", "F"], ["back", "B"]]) {
      const ivy = start("ivy", demo("ivy", "leaves", `Send the top leaf to the ${text}`));
      assert.deepEqual([ivy("U"), ivy(side), ivy(opposite[side])], [side, opposite[side], "U"], text);
    }
    for (const [text, side] of [["on top", "U"], ["in front", "F"], ["on the left", "L"], ["on the right", "R"], ["at the back", "B"]])
      assert.equal(start("ivy", demo("ivy", "first-leaf", `It is ${text}`))(side), "D", text);
  },
};

for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log("ok    " + name); }
  catch (e) { process.exitCode = 1; console.log("FAIL  " + name + "\n      " + e.message.split("\n").slice(0, 12).join("\n      ")); }
}
