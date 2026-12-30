// node tests/play-test.js
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson", "puzzles/kit", "puzzles/cube2", "puzzles/pyraminx", "puzzles/skewb", "puzzles/ivy", "puzzles/lessons", "puzzles/bigcubes", "puzzles/megaminx", "puzzles/square1", "puzzles/shapes", "puzzles/lessons-big", "puzzles/lessons-shape", "puzzles/index", "playable"]) require(`../js/${f}.js`);
const { RC } = globalThis, { V } = RC;
assert.equal(RC.puzzles.length, 12);

for (const { def: plain } of RC.puzzles) {
  const def = RC.playable(plain);
  try {
    assert(RC.isDone(new RC.Puzzle(def)), "new is done");
    assert(RC.sidesNow(new RC.Puzzle(def)).every((s) => s.whole === 1), "every side whole");
    for (const length of [3, 6, def.full]) for (let n = 0; n < 6; n++) {
      const p = new RC.Puzzle(def), moves = RC.mixMoves(def, length);
      for (const m of moves) {
        if (m.name === "/") assert(def.canTurnOver(p), "blocked while mixing");
        p.apply(m);
      }
      assert(!RC.isDone(p), "still done after mixing");
      if (length === def.full) assert(RC.sidesNow(p).reduce((s, x) => s + x.whole, 0) / def.sides.length < 0.75, "mixed sides look whole");
      moves.reverse().forEach((m, i) => { p.apply(RC.invert(m)); });
      assert(RC.isDone(p), "done again");
    }
    // Held another way it is still done; one turn away it is not.
    const p = new RC.Puzzle(def);
    p.apply({ name: "y", count: 1 });
    assert(RC.isDone(p), "done when held another way");
    // Every sticker can be taken by some layer, except the middles of the
    // Megaminx and the half of the Square-1 that stays put.
    const q = new RC.Puzzle(def);
    for (const c of def.cells) assert(def.dragTurns.some((t) => q.isInTurn(q.pieces[c.piece], t) && V.len(V.cross(def.turns[t].axis, c.at)) > 0.1) || (def.key === "megaminx" && q.pieces[c.piece].faces.filter((f) => f.color).length === 1) || (def.key === "square1" && Math.abs(c.at[1]) < 0.1 && !q.isInTurn(q.pieces[c.piece], "/")), `a sticker on ${c.side} cannot be dragged`);
    // A turn changes the puzzle, unless it cannot be seen.
    for (const t of def.dragTurns) { const r = new RC.Puzzle(def); r.apply({ name: t, count: 1 }); assert(!RC.isDone(r) || t === "/", `${t} changes nothing`); }
    console.log("ok    " + def.name);
  } catch (e) { process.exitCode = 1; console.log(`FAIL  ${def.name}: ${e.message}`); }
}
