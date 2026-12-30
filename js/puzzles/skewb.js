// The Skewb: shape, check, solver. A cube that turns around its corners, half of it at a time.
// L is the top left corner in front, R the top right corner in front.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, cube3 } = RC;

  const HALF = 1.5;
  const AXES = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
  const TURNING = { L: [-1, 1, 1], R: [1, 1, 1] };
  const turns = {};
  for (const [name, at] of Object.entries(TURNING)) turns[name] = { axis: V.norm(at), angle: (-2 * Math.PI) / 3, lo: 0.05, hi: 9 };
  for (const [name, side] of [["x", "R"], ["y", "U"], ["z", "F"]]) turns[name] = { axis: AXES[side], angle: -Math.PI / 2, lo: -9, hi: 9 };

  const def = (RC.skewb = RC.definePuzzle({
    key: "skewb",
    name: "Skewb",
    colors: cube3.colors,
    colorNames: cube3.colorNames,
    solids: RC.cutSolid(RC.box(HALF, HALF, HALF, cube3.colors), [[1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1]].map((n) => ({ n: V.norm(n), d: 0 }))),
    turns,
    wholeTurns: ["x", "y"],
    radius: 2.7,
    pill: true,
    dragTurns: ["L", "R"],
    labels: Object.entries(TURNING).map(([text, at]) => ({ text, n: V.norm(at), at: V.scale(at, HALF * 1.08) })),
    sides: cube3.sides,
    words: {
      L: ["the top left corner clockwise", "the top left corner anticlockwise"],
      R: ["the top right corner clockwise", "the top right corner anticlockwise"],
    },
    scramble() {
      const pick = (list) => list[Math.floor(Math.random() * list.length)], moves = [];
      for (let i = 0; i < 14; i++) moves.push({ name: "y", count: pick([1, 2, -1]) }, { name: pick(["L", "R"]), count: pick([1, -1]) });
      return moves;
    },
  }));

  const isCentre = (n) => n.length === 1, isCorner = (n) => n.length === 3;

  // The corners alone have only 8748 arrangements, once four that never move past each other
  // are taken as fixed. Listing them is the surest way to know if one is possible.
  const FIXED = ["ULF", "URB", "DFR", "DBL"];
  let possible = null;
  const cornersOf = (s) => def.slots.filter((c) => c.length === 3).flat().map((i) => s[i]).join("");
  function cornerStates() {
    if (possible) return possible;
    const solve = new RC.Solve(def, def.solved);
    // Turning any of the four fixed corners: hold it at L, turn, and hold the cube as before.
    const steps = [["", ""], ["y2", "y2"], ["x' z'", "z x"], ["x' z", "z' x"], ["x2", "x2"], ["z2", "z2"], ["x z", "z' x'"], ["x z'", "z x'"]]
      .map(([a, b]) => `${a} L ${b}`);
    const shuffles = steps.map((t) => {
      const tagged = [...def.solved].map((_, i) => String.fromCharCode(0x100 + i)).join("");
      return [...solve.after(t, tagged)].map((c) => c.charCodeAt(0) - 0x100);
    }).filter((map) => FIXED.every((p) => RC.same(def.find(p), def.find(p).map((i) => map[i])) ));
    possible = new Set([cornersOf(def.solved)]);
    let edge = [def.solved];
    while (edge.length) {
      const next = [];
      for (const s of edge) for (const map of shuffles) {
        const t = map.map((i) => s[i]).join(""), key = cornersOf(t);
        if (!possible.has(key)) { possible.add(key); next.push(t); }
      }
      edge = next;
    }
    return possible;
  }

  RC.checkSkewb = (state) => RC.checkPuzzle(def, state, [
    { word: "corner", is: isCorner }, { word: "centre", is: isCentre },
  ], (s) => {
    const like = RC.solvedLike(def, s, FIXED);
    if (!like) return { kind: "frame", text: "The corners cannot sit like this. Check that you held the cube the same way for every side." };
    // Rename the colours so that the cube counts as held the usual way.
    const usual = Object.fromEntries([..."URFDLB"].map((side) => [like[def.find(side)[0]], side]));
    const renamed = [...s].map((c) => usual[c]).join("");
    if (!cornerStates().has(cornersOf(renamed)))
      return { kind: "twist", text: "One corner is twisted, or two have changed places. Check the corner stickers. If they all match your cube, a corner on the real cube has been twisted or it was put together wrongly." };
    if (RC.isOdd(RC.placed(def, renamed, isCentre).map((p) => p.piece)))
      return { kind: "swap", text: "Two centres have changed places. Check the centre stickers. If they all match your cube, it was put together wrongly: take out two centres and swap them." };
  });

  // ---- Solver: white side, top corners, centres ----

  const WHITE = "U"; // colour letter
  const ACROSS = { F: "B", B: "F", L: "R", R: "L" };
  const OPPOSITE_COLOUR = { U: "D", D: "U", F: "B", B: "F", L: "R", R: "L" };
  const Y = ["", "y", "y2", "y'"], BELOW = ["DFR", "DRB", "DBL", "DLF"];
  const MOVE = "L R' L' R", SEND = `${MOVE} y2 ${MOVE} y2`;

  // How the corner for the front right gap goes in, by where it is and where its white faces.
  const INSERT = {
    ULF: { L: "R'", F: "L R' L'", U: "R L R' L' R'" },
    URB: { B: "R", U: "R' L R' L'", R: "L R' L' R'" },
    DFR: { R: "R L R' L'", F: "L R L' R'" },
  };
  const SPOT = { ULF: "at the top left in front", URB: "at the top right at the back", DFR: "already in its place, but twisted" };
  const FACING = { L: "left", F: "you", U: "up", B: "the back", R: "right" };

  RC.solveSkewb = function (state) {
    const solve = new RC.Solve(def, state);
    const name = (letters) => RC.pieceName(def, letters);

    solve.stage("hold", "White centre at the bottom", "The white centre goes at the bottom and stays there. The first two stages never move it.");
    solve.step("Turn the whole cube until the white centre is at the bottom.", [WHITE], ["", "x", "x'", "z", "z'", "x2"].find((h) => solve.at("D", solve.after(h)) === WHITE));

    // The colour each side will have, judging by one finished white corner at the bottom.
    const sidesFrom = (place, s = solve.s) => {
      const [, a, b] = solve.at(place, s), [, p, q] = place;
      return { [p]: a, [q]: b, [ACROSS[p]]: OPPOSITE_COLOUR[a], [ACROSS[q]]: OPPOSITE_COLOUR[b] };
    };
    const finished = (sides, s = solve.s) => BELOW.filter((p) => solve.at(p, s) === WHITE + sides[p[1]] + sides[p[2]]);
    const starts = (s) => BELOW.filter((p) => solve.at(p, s)[0] === WHITE)
      .map((p) => ({ p, n: finished(sidesFrom(p, s), s).length })).sort((a, b) => b.n - a.n);
    // Ways to put one more corner in the front right gap.
    const inserts = (accept) => Y.flatMap((y) => Object.entries(INSERT).flatMap(([from, ways]) => {
      const held = solve.after(y), piece = solve.at(from, held);
      if (!piece.includes(WHITE)) return [];
      const facing = from[piece.indexOf(WHITE)], alg = ways[facing];
      if (!alg || !accept(solve.after(alg, held), piece)) return [];
      return [{ y, from, facing, alg, piece, cost: alg.split(" ").length + (y ? 1 : 0) }];
    })).sort((a, b) => a.cost - b.cost)[0];

    solve.stage("white-side", "White corners", "Put the four white corners around the white centre. The first can go anywhere. The others go next to it, so that the colours on the sides match.");
    if (!starts(solve.s).length) {
      const c = inserts((s) => solve.at("DFR", s)[0] === WHITE);
      solve.step(`Start with the ${name(c.piece)} corner. Its place does not matter yet, only that white faces down.`, [c.piece], c.y, c.alg);
    }
    const anchor = solve.at(starts(solve.s)[0].p);
    // Undefined while the first corner is not at the bottom.
    const sidesNow = (s = solve.s) => {
      const p = BELOW.find((q) => RC.same(solve.at(q, s), anchor));
      return p && sidesFrom(p, s);
    };
    while (solve.round()) {
      const done = finished(sidesNow());
      if (done.length === 4) break;
      const c = inserts((s) => sidesNow(s) && finished(sidesNow(s), s).length > done.length);
      if (c) {
        const sides = sidesNow(solve.after(c.y));
        solve.step(
          `The ${name(c.piece)} corner belongs between the ${RC.colourOf(def, sides.F)} and ${RC.colourOf(def, sides.R)} sides. Hold that place at the front right. ` +
          (c.from === "DFR" ? `The corner is already there, but twisted: white faces ${FACING[c.facing]}.` : `The corner is ${SPOT[c.from]}, and white faces ${FACING[c.facing]}.`),
          [c.piece], c.y, c.alg
        );
      } else {
        const i = BELOW.findIndex((p) => !done.includes(p) && solve.at(p).includes(WHITE)), piece = solve.at(BELOW[i]);
        solve.step(`The ${name(piece)} corner is at the bottom in the wrong place. Bring it to the front right and take it out.`, [piece], Y[i], "R");
      }
    }

    // ---- Top corners ----
    const TOP = ["ULF", "UFR", "URB", "UBL"], top = OPPOSITE_COLOUR[WHITE];
    const up = (s = solve.s) => TOP.filter((p) => solve.at(p, s)[0] === top).length;
    // The top colour on a side: on both of its upper corners, or on one of them.
    const onSide = (side, s) => TOP.filter((p) => p.includes(side) && solve.at(p, s)[p.indexOf(side)] === top).length;
    solve.stage("top-corners", "Top corners", "The top corners are already in the right places. They only have to be twisted until yellow faces up. One short move does it, once or twice.");
    while (solve.round() && up() < 4) {
      if (up() === 0) {
        const y = Y.find((h) => onSide("L", solve.after(h)) === 2);
        solve.step("No corner has yellow on top. One side has two yellow corner stickers next to each other. Hold that side on the left. This turns all four up.", [], y, MOVE);
      } else {
        const y = Y.find((h) => onSide("R", solve.after(h)) === 1);
        solve.step("Two corners have yellow on top and two do not. Hold the cube so that one of the yellow stickers on the sides faces right. After this no yellow faces up, and one more time finishes it.", [], y, MOVE);
      }
    }

    // ---- Centres ----
    solve.stage("centres", "The other five centres", "All corners are done. One longer move takes the top centre to the front, the front one to the back, and the back one to the top. Which side you hold in front decides where the top centre goes.");
    const sides = { ...sidesNow(), U: top };
    const now = {};
    for (const side of "UFRBL") now[side] = Object.keys(sides).find((k) => sides[k] === solve.at(side));
    const colour = Object.fromEntries(Object.entries(sides).map(([side, c]) => [side, RC.colourOf(def, c)]));
    if ([..."UFRBL"].some((side) => now[side] !== side)) {
      for (const send of RC.sendPlan(now)) {
        const y = Y.find((h) => sidesNow(solve.after(h)).F === sides[send.to]);
        solve.step(`${RC.sendText(send, colour, "centre")} Hold the ${colour[send.to]} side in front.`, [sides[send.piece]], y, SEND);
      }
    }
    return solve.stages;
  };
})(globalThis);
