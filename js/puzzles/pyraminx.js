// The Pyraminx: shape, check, solver. A tetrahedron that turns around its four corners.
// U is the top corner, L and R the front ones, B the back one. Small letters turn only the tip.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V } = RC;

  const SIZE = 2.5; // from the middle to a corner
  const CORNERS = {
    U: [0, 1, 0],
    L: [-Math.sqrt(2 / 3), -1 / 3, Math.SQRT2 / 3],
    R: [Math.sqrt(2 / 3), -1 / 3, Math.SQRT2 / 3],
    B: [0, -1 / 3, (-2 * Math.SQRT2) / 3],
  };
  const COLORS = { F: "#0b9b4a", R: "#1559c9", L: "#d3202f", D: "#ffd21f" };
  const out = (corner) => V.scale(CORNERS[corner], -1); // the side opposite a corner
  const face = (a, b, c, opposite, color) => ({ pts: [a, b, c].map((k) => V.scale(CORNERS[k], SIZE)), n: out(opposite), color });
  const solid = {
    faces: [face("U", "L", "R", "B", COLORS.F), face("U", "R", "B", "L", COLORS.R), face("U", "B", "L", "R", COLORS.L), face("L", "B", "R", "U", COLORS.D)],
  };

  const THIRD = (-2 * Math.PI) / 3;
  const turns = {}, planes = [];
  for (const [name, axis] of Object.entries(CORNERS)) {
    turns[name] = { axis, angle: THIRD, lo: SIZE / 9 + 0.01, hi: 9 };
    turns[name.toLowerCase()] = { axis, angle: THIRD, lo: (SIZE * 5) / 9 + 0.01, hi: 9 };
    planes.push({ n: axis, d: SIZE / 9 }, { n: axis, d: (SIZE * 5) / 9 });
  }
  turns.y = { axis: CORNERS.U, angle: THIRD, lo: -9, hi: 9 };
  turns.v = { axis: CORNERS.R, angle: THIRD, lo: -9, hi: 9 }; // only to try every way of holding it

  // The three upright sides are read with the top corner up, the bottom one with the back
  // corner pointing down, as you see it after tipping the puzzle back.
  const upright = (id, opposite) => {
    const n = out(opposite), up = V.norm(V.sub(CORNERS.U, V.scale(n, V.dot(n, CORNERS.U))));
    return { id, n, down: V.scale(up, -1), right: V.cross(up, n) };
  };

  const def = (RC.pyraminx = RC.definePuzzle({
    key: "pyraminx",
    name: "Pyraminx",
    colors: COLORS,
    colorNames: { F: "Green", R: "Blue", L: "Red", D: "Yellow" },
    solids: RC.cutSolid(solid, planes).map((s) => ({ ...s, core: s.faces.every((f) => !f.color) })),
    turns,
    wholeTurns: ["y", "v"],
    corners: CORNERS,
    isTip: (cell) => Object.values(CORNERS).some((c) => V.dot(c, cell.at) > (SIZE * 5) / 9),
    radius: 2.6,
    focus: [0, 0.3, 0],
    pill: true,
    dragTurns: [..."ULRBulrb"],
    labels: Object.entries(CORNERS).map(([text, n]) => ({ text, n, at: V.scale(n, SIZE * 1.09) })),
    sides: [upright("F", "B"), upright("R", "L"), upright("L", "R"), { id: "D", n: out("U"), right: [1, 0, 0], down: [0, 0, -1] }],
    words: {
      U: ["the top corner to the left", "the top corner to the right"],
      L: ["the left corner clockwise", "the left corner anticlockwise"],
      R: ["the right corner clockwise", "the right corner anticlockwise"],
      B: ["the back corner clockwise", "the back corner anticlockwise"],
      u: ["only the top tip to the left", "only the top tip to the right"],
      l: ["only the left tip clockwise", "only the left tip anticlockwise"],
      r: ["only the right tip clockwise", "only the right tip anticlockwise"],
      b: ["only the back tip clockwise", "only the back tip anticlockwise"],
      y: ["the whole Pyraminx to the left, to the next side", "the whole Pyraminx to the right, to the next side"],
    },
    scramble() {
      const pick = (list) => list[Math.floor(Math.random() * list.length)], moves = [];
      while (moves.length < 14) {
        const name = pick([..."ULRB"]);
        if (name !== moves.at(-1)?.name) moves.push({ name, count: pick([1, -1]) });
      }
      return [...moves, ...[..."ulrb"].map((name) => ({ name, count: pick([-1, 0, 1]) })).filter((m) => m.count)];
    },
  }));

  // The three sides that meet at each corner, and what the corner is called.
  const AT = { U: "FRL", L: "FLD", R: "FDR", B: "RDL" };
  const CALLED = { U: "top", L: "left", R: "right", B: "back" };
  const isTip = (n) => n.startsWith("*"), isCentre = (n) => !isTip(n) && n.length === 3, isEdge = (n) => n.length === 2;

  RC.checkPyraminx = (state) => RC.checkPuzzle(def, state, [
    { word: "tip", is: isTip }, { word: "corner piece", is: isCentre }, { word: "edge", is: isEdge },
  ], (s) => {
    const like = RC.solvedLike(def, s, Object.values(AT));
    if (!like) return { kind: "frame", text: "The four corner pieces, just below the tips, cannot sit like this. Check that you held the Pyraminx the same way for every side." };
    for (const sides of Object.values(AT)) {
      const tip = def.find("*" + sides), below = def.find(sides);
      if (!RC.same(tip.map((i) => s[i]), below.map((i) => s[i])))
        return { kind: "tip", cells: tip, text: "This tip has other colours than the piece below it. A tip can only turn in its place, so check its stickers." };
    }
    const edges = RC.placed(def, s, isEdge), target = RC.placed(def, like, isEdge);
    // Compare with the solved puzzle held the same way.
    const order = edges.map((e) => target.findIndex((t) => t.piece === e.piece));
    if (RC.isOdd(order)) return { kind: "swap", text: "Two edges have changed places. Check the edge stickers. If they all match your Pyraminx, it was put together wrongly: take out two edges and swap them." };
    const flips = edges.reduce((n, e, i) => n + e.turned + target[i].turned, 0);
    if (flips % 2) return { kind: "flip", text: "One edge is flipped in its place. Check the edge stickers. If they all match your Pyraminx, it was put together wrongly: take one edge out and flip it." };
  });

  // ---- Solver: tips, corner pieces, bottom edges, top, last edges ----

  const RIGHT_IN = "L' U L", LEFT_IN = "R U' R'";
  const ROUND = "R U' R' U' R U' R'", ROUND_BACK = "R U R' U R U R'", FLIP = "R' L R L' U L' U' L";
  const Y = ["", "y", "y'"], U = ["", "U", "U'"];

  RC.solvePyraminx = function (state) {
    const solve = new RC.Solve(def, state);
    const colour = (c) => RC.colourOf(def, c), name = (letters) => RC.pieceName(def, letters);
    const like = RC.solvedLike(def, state, Object.values(AT));
    const target = (place) => def.find(place).map((i) => like[i]).join("");

    solve.stage("tips", "Turn the tips", "The four small tips turn on their own. Match each one to the piece just below it.");
    for (const c of "ULRB") {
      const turn = c.toLowerCase();
      const fix = ["", turn, turn + "'"].find((t) => { const s = solve.after(t); return solve.at("*" + AT[c], s) === solve.at(AT[c], s); });
      solve.step(`The ${CALLED[c]} tip does not match the piece below it. Turn only the tip until all three colours agree.`, [solve.at(AT[c])], fix);
    }

    solve.stage("centres", "Line up the corners", "Each side has three triangles that point down, one from each corner. Turn the corners until those three have the same colour on every side.");
    for (const c of "ULRB") {
      const fix = ["", c, c + "'"].find((t) => solve.at(AT[c], solve.after(t)) === target(AT[c]));
      solve.step(`Turn the ${CALLED[c]} corner until its ${name(solve.at(AT[c]))} triangles are on the sides with those colours.`, [solve.at(AT[c])], fix);
    }

    // From here on the colour of a side is read from its two lower corners.
    const sideColour = (side, s = solve.s) => (side === "R" ? solve.at("RFD", s)[0] : solve.at("LFD", s)["LFD".indexOf(side)]);
    const fits = (place, s = solve.s) => solve.at(place, s) === [...place].map((p) => sideColour(p, s)).join("");
    const LOW = ["FD", "RD", "LD"], HIGH = ["FL", "FR", "RL"];
    const bottom = colour(sideColour("D"));

    solve.stage("bottom-edges", "Bottom edges", `Fill the three gaps along the bottom. This finishes the ${bottom} side and the lowest row all round.`);
    while (solve.round()) {
      const open = LOW.filter((p) => !fits(p));
      if (!open.length) break;
      let best = null;
      for (const y of Y) for (const u of U) for (const alg of [LEFT_IN, RIGHT_IN]) {
        const before = `${y} ${u}`, held = solve.after(before), done = solve.after(alg, held);
        if (LOW.filter((p) => fits(p, done)).length <= 3 - open.length) continue;
        const cost = (y ? 1 : 0) + (u ? 1 : 0);
        if (!best || cost < best.cost) best = { before, alg, cost, turnsTop: Boolean(u), piece: solve.at("FD", done), front: colour(sideColour("F", held)) };
      }
      if (best) {
        const left = best.alg === LEFT_IN;
        solve.step(
          `The ${name(best.piece)} edge belongs at the bottom of the ${best.front} side. Hold ${best.front} in front` +
          (best.turnsTop ? ` and turn the top until the edge is at the upper ${left ? "left" : "right"}, with ${bottom} facing ${left ? "left" : "right"}. ` : `. The edge is at the upper ${left ? "left" : "right"}, with ${bottom} facing ${left ? "left" : "right"}. `) +
          `It goes in from the ${left ? "left" : "right"}.`,
          [best.piece], best.before, best.alg
        );
      } else {
        const y = Y.find((h) => !fits("FD", solve.after(h))), piece = solve.at("FD", solve.after(y));
        solve.step(`No edge in the upper part can go in now. The ${name(piece)} edge is at the bottom, in the wrong place or flipped. Bring it to the front and take it out.`, [piece], y, LEFT_IN);
      }
    }

    solve.stage("top", "Line up the top", "The top corner was turned along the way. Turn it back so its triangles match the sides.");
    solve.step("Turn the top until its three triangles match the sides again.", [solve.at("FRL")], U.find((u) => {
      const s = solve.after(u);
      return solve.at("FRL", s) === ["F", "R", "L"].map((p) => sideColour(p, s)).join("");
    }));

    solve.stage("last-edges", "Last three edges", "Only the three upper edges are left. First get them between the right colours, then flip the last two.");
    while (solve.round()) {
      if (HIGH.every((p) => fits(p))) break;
      const inPlace = HIGH.every((p) => RC.same(solve.at(p), [...p].map((x) => sideColour(x)).join("")));
      if (inPlace) {
        const y = Y.find((h) => fits("RL", solve.after(h)));
        solve.step("All three edges are between the right colours, but two of them are flipped. Hold the good one at the back. This flips the other two.", ["FL", "FR"].map((p) => solve.at(p, solve.after(y))), y, FLIP);
        continue;
      }
      // The edge at the upper left goes to the back, or to the upper right.
      const toBack = RC.same(solve.at("FL"), sideColour("R") + sideColour("L"));
      const alg = toBack ? ROUND : ROUND_BACK;
      const good = (y) => HIGH.every((p) => fits(p, solve.after(`${y} ${alg}`)));
      const y = Y.find(good) || "", piece = solve.at("FL", solve.after(y));
      solve.step(
        `The three edges have to move round. The ${name(piece)} one at the upper left belongs at the ${toBack ? "back" : "upper right"}, so use this direction.` +
        (good(y) ? (y ? " Held like this, all three also land the right way round." : " All three also land the right way round.") : ""),
        [piece], y, alg
      );
    }
    return solve.stages;
  };
})(globalThis);
