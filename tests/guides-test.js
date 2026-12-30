// node tests/guides-test.js [puzzle]
// The guides without a solver: 4x4, 5x5, Megaminx, Square-1, Mirror, Fisher and Axis cube.
// Every demo must end solved, and must start as its name and text say.
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson", "puzzles/bigcubes", "puzzles/megaminx", "puzzles/square1", "puzzles/shapes", "puzzles/lessons-big", "puzzles/lessons-shape", "puzzles/index", "moves"]) require(`../js/${f}.js`);
const { RC } = globalThis;
const { V, M, Puzzle } = RC;

const about = (key) => RC.puzzles.find((p) => p.def.key === key);
const KEYS = ["cube4", "cube5", "megaminx", "square1", "mirror", "fisher", "axis"];

// What can be seen: every sticker's colour and exact outline, held so that any way of holding
// the solved puzzle counts as solved.
function looks(p, turnedBack = M.identity()) {
  return p.pieces.flatMap((q) => q.faces.filter((f) => f.color).map((f) =>
    f.color + f.pts.map((t) => M.apply(turnedBack, M.apply(q.rot, t)).map((x) => Math.round(x * 40) + 0).join()).sort().join("|"))).sort().join("/");
}
const solvedLook = Object.fromEntries(KEYS.map((k) => [k, looks(new Puzzle(about(k).def))]));
const isSolved = (key, p) => p.pieces.some((q) => solvedLook[key] === looks(p, M.transpose(q.rot)));

function make(p, moves) {
  for (const m of moves) {
    if (m.name === "/") assert(p.def.canTurnOver(p), "the right half is blocked");
    p.apply(m);
  }
}
// The puzzle in full colour as a demo starts.
function start(key, d) {
  const { def, lesson } = about(key), p = new Puzzle(def);
  p.at = () => 0;
  make(p, RC.prepareDemo(def, lesson, d).before);
  return p;
}
const row = (key, stage, name) => {
  const found = about(key).lesson.stages.find((s) => s.id === stage).demos.filter((d) => d.name.startsWith(name));
  assert.equal(found.length, 1, `${key} ${stage} ${name}`);
  return found[0];
};
const sideName = (def, n) => def.sides.find((s) => V.dot(s.n, n) > 0.99)?.id;
// Pieces with their home, their place and the colours seen on the sides there: "U:D F:R".
const list = (p) => p.pieces.map((q, i) => {
  const home = M.apply(q.rot, q.home);
  return {
    name: p.def.nameOf[i], home: q.home, now: home, rot: q.rot,
    place: p.def.nameOf[p.pieces.findIndex((o) => V.len(V.sub(o.home, home)) < 0.05)],
    shows: Object.fromEntries(q.faces.filter((f) => f.color).map((f) => [sideName(p.def, M.apply(q.rot, f.n)), sideName(p.def, f.n)])),
  };
});
const at = (p, place) => list(p).find((q) => q.place === [...place].sort().join(""));
const isTurned = (q) => q.rot.some((v, i) => Math.abs(v - (i % 4 ? 0 : 1)) > 1e-3);
const centreTwist = (q) => {
  const r = q.rot, cos = r[0] + r[4] + r[8];
  return cos > 2.99 ? "" : cos < 0 ? "half" : V.dot([r[7] - r[5], r[2] - r[6], r[3] - r[1]], q.home) < 0 ? "clockwise" : "anticlockwise";
};

const tests = {
  "every demo ends solved, and no turn is blocked"(only) {
    for (const key of only) for (const stage of [{ id: "parts", demos: about(key).lesson.parts.demos }, ...about(key).lesson.stages]) for (const d of stage.demos) {
      const { def, lesson } = about(key), p = new Puzzle(def), { before, moves } = RC.prepareDemo(def, lesson, d);
      make(p, before);
      if (d.moves) assert(!isSolved(key, p), `${key} ${d.name} starts solved`);
      make(p, [...moves, ...p.parse(d.after || "")]);
      assert(isSolved(key, p), `${key} ${stage.id} ${d.name}`);
    }
  },
  "every piece a demo shows exists, and every stage has text"(only) {
    for (const key of only) {
      const { def, lesson } = about(key), ids = new Set();
      for (const stage of [{ ...lesson.parts, id: "parts", text: [lesson.parts.text] }, ...lesson.stages]) {
        assert(!ids.has(stage.id)); ids.add(stage.id);
        assert(stage.title && stage.text.length && stage.text.every(Boolean), stage.id);
        for (const d of stage.demos) for (const name of d.show || [])
          assert(def.nameOf.includes([...name.toUpperCase()].sort().join("")), `${key} ${d.name}: ${name}`);
      }
    }
  },
  "every turn has words"(only) {
    for (const key of only) for (const stage of about(key).lesson.stages) for (const d of stage.demos)
      for (const m of new Puzzle(about(key).def).parse(d.moves || "")) assert(RC.inWords(m, about(key).def)?.length > 5, `${key} ${m.name}`);
  },
  "4x4 and 5x5: the algorithms change only what they say"(only) {
    for (const key of only.filter((k) => /cube/.test(k))) {
      const { def } = about(key);
      const changed = (alg) => {
        const p = new Puzzle(def);
        p.parse(alg).forEach((m) => p.apply(m));
        const s = def.facelets(p);
        return def.slots.map((c, i) => (c.every((q) => s[q] === def.solved[q]) ? "" : def.nameOf[i])).filter(Boolean);
      };
      const all = about(key).lesson.stages.flatMap((s) => s.demos);
      const centres = (alg) => changed(alg).filter((n) => n.length === 1).sort().join("");
      assert.match(centres("Rw U2 Rw'"), /^F+U+$/);
      if (key === "cube4") {
        assert.equal(centres("Rw U Rw'"), "FU");
        assert.deepEqual(changed(row(key, "two-swapped", "Swap").moves).sort(), ["BU", "BU", "FU", "FU"]);
        // Below the top, the flip changes nothing, and in the top it flips exactly one pair.
        const p = start(key, row(key, "one-flipped", "Flip")), s = def.facelets(p);
        const tops = ["F", "R", "B", "L"].map((f) => def.cells.map((c, i) => i).filter((i) => def.cells[i].side === "U" && def.slots.some((x, k) => x.includes(i) && def.nameOf[k] === ["U", f].sort().join(""))).map((i) => s[i]).join(""));
        assert.deepEqual([tops[0].includes("D"), ...tops.slice(1)], [false, "DD", "DD", "DD"]);
        const solved = def.facelets(start(key, { moves: "" }));
        def.cells.forEach((c, i) => { if (c.at[1] < 0.9) assert.equal(s[i], solved[i]); });
      } else {
        for (const d of all.filter((x) => /^Swap two/.test(x.name))) assert.equal(centres(d.moves), "FU", d.name);
        const flipped = changed(row(key, "last-edge", "Flip").moves).filter((n) => n.length === 2);
        assert.equal(flipped.filter((n) => n === "FU").length, 2); // the two outer pieces, not the middle one
      }
      for (const d of all.filter((x) => /Uw/.test(x.moves) || x.after)) assert.equal(centres(d.moves), "", d.name);
    }
  },
  "4x4 and 5x5: the pieces to join are as high as the row says"(only) {
    for (const [key, name, want] of [["cube4", "Equally high", true], ["cube4", "One high", false], ["cube5", "The piece is low", true], ["cube5", "The piece is high", false]]) {
      if (!only.includes(key)) continue;
      const { def } = about(key), p = start(key, row(key, key === "cube4" ? "pair-edges" : "join-edges", name)), s = def.facelets(p);
      const wings = def.slots.filter((c, i) => c.length === 2 && ["FL", "FR"].includes(def.nameOf[i])).map((c) => {
        const f = c.find((i) => def.cells[i].side === "F"), o = c.find((i) => i !== f);
        return { left: def.cells[f].at[0] < 0, y: Math.round(def.cells[f].at[1] * 2), front: s[f], other: s[o] };
      }).filter((w) => w.y);
      const low = Math.min(...wings.map((w) => w.y));
      const good = wings.find((w) => w.left && w.y === low); // stays: the low one at the front left
      const mate = wings.find((w) => !w.left && [w.front, w.other].sort().join() === [good.front, good.other].sort().join());
      assert.equal(mate.y === low && mate.front === good.front, want, `${key} ${name}`);
    }
  },
  "Megaminx: the pieces are where the rows say"(only) {
    if (!only.includes("megaminx")) return;
    const { def } = about("megaminx");
    const seen = (stage, name) => at.bind(null, start("megaminx", row("megaminx", stage, name)));
    assert.equal(seen("star", "White edge")("FR").shows.F, "D");
    assert.equal(seen("star", "In its place")("UF").shows.F, "D");
    for (const [name, side] of [["White faces right", "R"], ["White faces you", "F"], ["White faces up", "U"]]) assert.equal(seen("white-corners", name)("UFR").shows[side], "D", name);
    const facingUp = (name) => ["UF", "UR", "UP", "UQ", "UL"].map((e) => (seen("last-star", name)(e).shows.U === "U" ? 1 : 0)).join("");
    assert.equal(facingUp("Two wrong, with"), "01011");
    assert.equal(facingUp("Two wrong next"), "00111");
    assert.equal(facingUp("Four"), "00010");
    const edges = seen("last-edges", "Three");
    for (const e of ["UF", "UL"]) assert(!isTurned(edges(e)));
    for (const e of ["UR", "UP", "UQ"]) assert(edges(e).shows.U === "U" && isTurned(edges(e)));
    const corners = seen("last-corners", "Three");
    for (const c of ["UQL", "ULF"]) assert(!isTurned(corners(c)));
    // It moves them the way the text says, and leaves everything else alone.
    const moved = start("megaminx", { moves: "" });
    moved.parse(row("megaminx", "last-corners", "Three").moves).forEach((m) => moved.apply(m));
    assert.equal(list(moved).filter(isTurned).length, 3);
    assert.deepEqual([at(moved, "URP").name, at(moved, "UPQ").name, at(moved, "UFR").name], ["FRU", "PRU", "PQU"]);
    const round = start("megaminx", { moves: "" });
    round.parse(row("megaminx", "last-edges", "Three").moves).forEach((m) => round.apply(m));
    assert.deepEqual([at(round, "UP").name, at(round, "UQ").name, at(round, "UR").name], ["RU", "PU", "QU"]);
    assert.equal(list(start("megaminx", row("megaminx", "twist-corners", "Two"))).filter(isTurned).length, 2);
    assert(def.cells.length === 132);
  },
  "Megaminx: the rules for the last edges and corners finish from every order"(only) {
    if (!only.includes("megaminx")) return;
    // Places 0-4 round the top. held at h, the places h+a, h+b and h+c move round, the other two stay.
    // o[place] is the piece there. For edges the top can also be turned to make any one of them match.
    const orders = (n) => (n ? orders(n - 1).flatMap((o) => o.concat(n - 1).map((_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)])) : [[]]);
    const even = (o) => o.flatMap((x, i) => o.slice(i).filter((y) => y < x)).length % 2 === 0;
    const use = (o, h) => { const n = [...o], at = (k) => (h + k) % 5; n[at(1)] = o[at(3)]; n[at(2)] = o[at(1)]; n[at(3)] = o[at(2)]; return n; };
    const done = (o) => o.every((x, i) => x === i);
    // Moves the piece for place into it, with the holds that keep "keep" still. Null if neither works.
    const bring = (o, place, keep) => {
      for (let h = 0; h < 5; h++) {
        const moving = [1, 2, 3].map((k) => (h + k) % 5);
        if (moving.includes(place) && moving.includes(o.indexOf(place)) && !keep.some((k) => moving.includes(k))) {
          let n = 0; while (o[place] !== place) { o = use(o, h); n++; }
          return [o, n];
        }
      }
      return null;
    };
    for (const first of orders(5).filter(even)) for (let one = 0; one < 5; one++) for (const turned of [false, true]) {
      let o = first, uses = 0, r;
      if (turned) { const by = o.indexOf(one) - one + 5; o = o.map((_, i) => o[(i + by) % 5]); }
      else { [o, r] = bring(o, one, []); uses += r; }
      const sides = [(one + 1) % 5, (one + 4) % 5];
      for (let tries = 0; !sides.some((s) => o[s] === s); tries++) {
        assert(tries < 2, "still no neighbour");
        const next = bring(o, sides[0], [one]) || bring(o, sides[1], [one]);
        if (next) { o = next[0]; uses += next[1]; }
        else { o = use(o, one); uses++; } // held at the still place 0
      }
      const other = sides.find((s) => o[s] === s), h = [0, 1, 2, 3, 4].find((k) => ![1, 2, 3].some((x) => [one, other].includes((k + x) % 5)));
      for (let n = 0; !done(o); n++) { assert(n < 2, "last three"); o = use(o, h); uses++; }
      assert(uses <= 7);
    }
  },
  "Square-1: every row starts as it says"(only) {
    if (!only.includes("square1")) return;
    const layer = (p, up) => list(p).filter((q) => Math.abs(q.now[1]) > 0.5 && q.now[1] > 0 === up);
    // Where a piece is, seen from above: 0 in front, 90 right, 180 back, 270 left.
    const angle = (q) => (Math.round((Math.atan2(q.now[0], q.now[2]) * 180) / Math.PI / 15) * 15 + 360) % 360;
    const isCorner = (q) => q.name.length === 3;
    const PLACE = { 0: "front", 90: "right", 180: "back", 270: "left", 45: "front right", 135: "back right", 225: "back left", 315: "front left" };
    const wrong = (p, up, corner) => layer(p, up).filter((q) => isCorner(q) === corner && !q.name.includes(up ? "U" : "D")).map((q) => PLACE[angle(q)]).sort().join();
    const begin = (stage, name) => start("square1", row("square1", stage, name));

    const starred = begin("star", "Two rows");
    make(starred, starred.parse("/"));
    assert(layer(starred, false).every(isCorner) && layer(starred, false).length === 6);
    ["No edge", "One edge", "Two edges", "Three edges", "Four edges"].forEach((name, n) => {
      const p = begin("cube-shape", name);
      assert(layer(p, false).every(isCorner) && layer(p, false).length === 6, name);
      const [a, b] = layer(p, true).filter(isCorner).map(angle), apart = Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
      assert.equal(apart / 30 - 2, n, name);
    });
    for (const [name, top, bottom] of [
      ["One wrong", "back right", "back left"], ["Two next", "back right,front right", "back right,front right"],
      ["Two across", "back left,front right", "back right,front left"], ["Next to", "back right,front right", "back right,front left"],
    ]) assert.deepEqual([wrong(begin("corner-layers", name), true, true), wrong(begin("corner-layers", name), false, true)], [top, bottom], name);
    for (const [name, top, bottom] of [["Two across", "back,front", "back,front"], ["One wrong", "back", "right"], ["Two next", "back,right", "back,left"]]) {
      const p = begin("edge-layers", name);
      assert.deepEqual([wrong(p, true, false), wrong(p, false, false)], [top, bottom], name);
      assert.deepEqual([wrong(p, true, true), wrong(p, false, true)], ["", ""], name);
    }
    // Sides on which two neighbouring corners match.
    const pairs = (p, up) => ["F", "R", "B", "L"].filter((s) => {
      const c = layer(p, up).filter((q) => isCorner(q) && q.shows[s]).map((q) => q.shows[s]);
      return c.length === 2 && c[0] === c[1];
    }).join("");
    const top = begin("place-corners", "Only"), both = begin("place-corners", "One matching");
    assert.deepEqual([pairs(top, true), pairs(top, false)], ["R", "FRBL"]);
    assert.deepEqual([pairs(both, true), pairs(both, false)], ["F", "F"]);
    const movedPlaces = (p) => list(p).filter((q) => q.name.length === 2 && q.place !== q.name).map((q) => q.place).sort().join();
    assert.equal(movedPlaces(begin("place-edges", "Three")), "BU,LU,RU");
    assert.equal(movedPlaces(begin("place-edges", "Two swapped")), "BD,BU,DR,LU");
    assert.equal(movedPlaces(begin("parity", "Swap")), "BU,FU");
    assert.equal(list(begin("middle", "Middle")).filter((q) => q.name.length > 1 && isTurned(q)).map((q) => q.name).join(), "BFR");
  },
  "Square-1: the rule for rows of corners always gives a star within five"(only) {
    if (!only.includes("square1")) return;
    // A layer as twelve places: e is an edge, c and C the two halves of a corner.
    const turned = (l, n) => l.slice(n) + l.slice(0, n), free = (l) => l[0] !== "C" && l[6] !== "C";
    const over = (h) => [...h].reverse().map((x) => ({ c: "C", C: "c", e: "e" })[x]).join("");
    const name = (l) => Array.from({ length: 12 }, (_, k) => turned(l, k)).filter((x) => x[0] !== "C").sort()[0];
    const key = (s) => s.map(name).sort().join(" "), STAR = "cC".repeat(6);
    const next = (s) => {
      const out = new Map();
      for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
        const [t, u] = [turned(s[0], a), turned(s[1], b)];
        if (!free(t) || !free(u)) continue;
        const to = [over(u.slice(0, 6)) + t.slice(6), over(t.slice(0, 6)) + u.slice(6)];
        out.set(key(to), to);
      }
      return out;
    };
    const rows = (l) => { const n = name(l), i = n.indexOf("e"); return i < 0 ? [6] : (turned(n, i).match(/(cC)+/g) || []).map((r) => r.length / 2); };
    const score = (s) => { const r = s.map(rows); return r.reduce((n, x) => n + 20 * Math.min(3, Math.max(0, ...x)) - x.length, 0); };
    const cube = ["ecC".repeat(4), "ecC".repeat(4)], shapes = new Map([[key(cube), cube]]);
    for (const s of shapes.values()) for (const [k, v] of next(s)) if (!shapes.has(k)) shapes.set(k, v);
    assert.equal(shapes.size, 90);
    const isStar = (s) => s.map(name).includes(STAR);
    // Counting the worst choice whenever several are equally good.
    const worst = (s, seen, n) => {
      if (isStar(s)) return n;
      assert(n < 6, "too many");
      const ways = [...next(s)].filter(([k]) => !seen.includes(k)).map(([, v]) => v);
      const best = Math.max(...ways.map((v) => (isStar(v) ? 1e6 : score(v))));
      return Math.max(...ways.filter((v) => (isStar(v) ? 1e6 : score(v)) === best).map((v) => worst(v, [...seen, key(s)], n + 1)));
    };
    assert.equal(Math.max(...[...shapes.values()].map((s) => worst(s, [], 0))), 5);
  },
  "Mirror, Fisher, Axis: the shared rows start as they say"(only) {
    const cube = new Puzzle(RC.cube3);
    for (const key of only.filter((k) => ["mirror", "fisher", "axis"].includes(k))) {
      // The turns are those of the 3x3, so what a row says can be read off a 3x3.
      const seen = (stage, name) => {
        cube.reset();
        RC.prepareDemo(about(key).def, about(key).lesson, row(key, stage, name)).before.forEach((m) => cube.apply(m));
        const s = RC.cube3.facelets(cube);
        return (place) => RC.cube3.find(place).map((i) => s[i]).join("");
      };
      assert.equal(seen("first-cross", "Straight")("UF"), "DF");
      assert.equal(seen("first-cross", "The other")("UF"), "FD");
      for (const [name, k] of [["Its bottom side faces up", 0], ["Its bottom side faces you", 1], ["Its bottom side faces right", 2]]) assert.equal(seen("first-corners", name)("UFR")[k], "D");
      const right = (name) => ["UF", "UR", "UB", "UL"].map((e) => (seen("top-cross", name)(e)[0] === "U" ? 1 : 0)).join("");
      assert.equal(right("Two right ones across"), "0101");
      assert.equal(right("Two right ones next"), "0011");
      assert.equal(right("None"), "0000");
      if (key === "fisher") assert([...right("One or three")].filter((x) => x === "1").length % 2 === 1);
      const inPlace = (name) => ["UFR", "URB", "UBL", "ULF"].filter((c) => [...seen("place-corners", name)(c)].sort().join("") === [...c].sort().join("")).join();
      assert.equal(inPlace("One corner"), "UFR");
      assert.equal(inPlace("No corner"), "");
    }
  },
  "Fisher and Axis: the pieces have as many colours as the text says"(only) {
    const colours = (key) => {
      const { def } = about(key), out = { 1: [], 2: [], 3: [] };
      new Puzzle(def).pieces.forEach((q, i) => { if (def.nameOf[i]) out[def.nameOf[i].length].push(new Set(q.faces.map((f) => f.color).filter(Boolean)).size); });
      return Object.values(out).map((l) => l.sort().join("")).join(" ");
    };
    if (only.includes("fisher")) assert.equal(colours("fisher"), "112222 111133333333 22222222");
    if (only.includes("axis")) assert.match(colours("axis"), /^\d{6} \d{12} 11111133$/);
  },
  "Fisher and Axis: the centre rows twist only the centres they name"(only) {
    for (const key of only.filter((k) => ["fisher", "axis"].includes(k))) {
      const after = (name) => {
        const p = new Puzzle(about(key).def);
        p.parse(row(key, "centres", name).moves).forEach((m) => p.apply(m));
        return list(p).filter(isTurned).map((q) => `${q.name} ${centreTwist(q)}`).sort().join();
      };
      if (key === "fisher") {
        assert.equal(after("A quarter clockwise"), "F clockwise,U anticlockwise");
        assert.equal(after("A quarter anticlockwise"), "F anticlockwise,U clockwise");
      } else {
        assert.equal(after("Front clockwise"), "F clockwise,U anticlockwise");
        assert.equal(after("Front anticlockwise"), "F anticlockwise,U clockwise");
        assert.equal(after("Top half"), "U half");
      }
    }
  },
};

const only = process.argv[2] ? [process.argv[2]] : KEYS;
for (const [name, run] of Object.entries(tests)) {
  try { run(only); console.log("ok    " + name); }
  catch (e) { process.exitCode = 1; console.log("FAIL  " + name + "\n      " + e.message.split("\n").slice(0, 10).join("\n      ") + "\n" + e.stack.split("\n").find((l) => l.includes("guides-test"))); }
}
