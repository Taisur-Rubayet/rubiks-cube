// The Ivy cube: shape, check, solver. Four of the eight corners turn.
// L is the top left corner, R the top right one at the back, D the bottom one in front, and
// B the hidden one at the back.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, cube3 } = RC;

  const HALF = 1.5;
  const AXES = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
  const CORNERS = { L: [-1, 1, 1], R: [1, 1, -1], D: [1, -1, 1], B: [-1, -1, -1] };
  const PLACES = { L: "ULF", R: "URB", D: "DFR", B: "DBL" };
  const THIRD = (-2 * Math.PI) / 3;

  // ---- Shape ----
  // A turning corner carries everything inside a ball around it that reaches to the next
  // corners. On each side two such balls overlap in a leaf.

  const REACH = 2 * HALF, STEPS = 14, CORE = 0.56 * HALF;
  const onBall = (centre, p) => V.add(centre, V.scale(V.norm(V.sub(p, centre)), REACH));

  // The arc on one side, around corner c, from vertex p to vertex q.
  const arc = (c, p, q) => Array.from({ length: STEPS + 1 }, (_, i) => onBall(c, V.lerp(p, q, i / STEPS)));

  // Dark inner wall: from an arc, along the ball it lies on, down to the core.
  function wall(points, centre, target) {
    const faces = [], RINGS = 4;
    const ring = (k) => points.map((p) => onBall(centre, V.lerp(p, target, k / RINGS)));
    for (let k = 0; k < RINGS; k++) {
      const a = ring(k), b = ring(k + 1);
      for (let i = 0; i + 1 < a.length; i++) {
        const pts = [a[i], a[i + 1], b[i + 1], b[i]];
        const n = V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0]));
        if (V.len(n) > 1e-9) faces.push({ pts, n: V.norm(n), color: null });
      }
    }
    return faces;
  }

  // Pulls an outline in towards a point inside it and lifts it off the plastic.
  const pulledIn = (pts, mid, by, n, lift = 0.012) => pts.map((p) => {
    const d = V.sub(p, mid);
    return V.add(V.add(mid, V.scale(d, Math.max(0, 1 - by / V.len(d)))), V.scale(n, lift));
  });

  function ivySolids() {
    const at = Object.fromEntries(Object.entries(CORNERS).map(([k, c]) => [k, V.scale(c, HALF)]));
    const pieces = {};
    const leaves = [];
    for (const [id, n] of Object.entries(AXES)) {
      // The two turning corners on this side, and the two still ones the leaf runs between.
      const [a, c] = Object.keys(at).filter((k) => V.dot(at[k], n) > 0);
      const mid = V.scale(n, HALF), half = V.scale(V.sub(at[a], mid), 1);
      const across = V.cross(n, half), p = V.add(mid, across), q = V.sub(mid, across);
      const color = cube3.colors[id];
      for (const [own, other] of [[a, c], [c, a]]) {
        // Outside the ball of the other corner: from this corner out to its arc.
        const edge = arc(at[other], p, q);
        const pts = [at[own], ...edge];
        const heart = V.lerp(at[own], mid, 0.3);
        pieces[own] ??= { faces: [], home: at[own] };
        pieces[own].faces.push({ pts, n, color, heart, sticker: ivySticker(pts, heart, n) });
        const inner = V.scale(at[own], 1 / 3);
        pieces[own].faces.push(...wall(edge, at[other], inner));
      }
      const one = arc(at[a], p, q), two = arc(at[c], q, p);
      const pts = [...one, ...two.slice(1, -1)];
      const inner = V.scale(n, CORE * 0.9);
      leaves.push({
        home: mid,
        faces: [
          { pts, n, color, heart: mid, sticker: pulledIn(pts, mid, 0.1, n) },
          ...wall(one, at[a], inner), ...wall(two, at[c], inner),
        ],
      });
    }
    // A dark ball in the middle closes the gaps while a corner turns.
    const ball = [], ringAt = (i, j) => {
      const t = (Math.PI * i) / 8, f = (Math.PI * j) / 8;
      return V.scale([Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)], CORE);
    };
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 16; j++) {
        const pts = [ringAt(i, j), ringAt(i, j + 1), ringAt(i + 1, j + 1), ringAt(i + 1, j)];
        ball.push({ pts, n: V.norm(V.mean(pts)), color: null });
      }
    return [...Object.values(pieces), ...leaves, { faces: ball, home: [0, 0, 0], core: true }];
  }

  // The corner sticker: straight sides pulled in by the same amount as the arc.
  function ivySticker(pts, heart, n) {
    const [corner, ...edge] = pts, GAP = 0.055;
    const a = V.norm(V.sub(edge[0], corner)), b = V.norm(V.sub(edge.at(-1), corner));
    const inside = (p) => {
      const d = V.sub(p, corner);
      const x = Math.max(GAP, V.dot(d, a)), y = Math.max(GAP, V.dot(d, b));
      return V.add(V.add(corner, V.scale(a, x)), V.add(V.scale(b, y), V.scale(n, 0.012)));
    };
    const back = edge.map((p) => V.add(p, V.scale(V.norm(V.sub(corner, V.lerp(edge[0], edge.at(-1), 0.5))), 0.075)));
    return [inside(corner), ...back.filter((p) => V.dot(V.sub(p, corner), a) > GAP * 1.5 && V.dot(V.sub(p, corner), b) > GAP * 1.5).map(inside)];
  }

  const turns = {};
  for (const [name, at] of Object.entries(CORNERS)) turns[name] = { axis: V.norm(at), angle: THIRD, lo: 0.3, hi: 9 };
  for (const [name, side] of [["x", "R"], ["y", "U"], ["z", "F"]]) turns[name] = { axis: AXES[side], angle: -Math.PI / 2, lo: -9, hi: 9 };
  // Whole turns that put turning corners where turning corners were.
  turns.p = { axis: AXES.U, angle: Math.PI, lo: -9, hi: 9 };
  turns.q = { axis: V.norm(CORNERS.L), angle: THIRD, lo: -9, hi: 9 };

  const def = (RC.ivy = RC.definePuzzle({
    key: "ivy",
    name: "Ivy cube",
    colors: cube3.colors,
    colorNames: cube3.colorNames,
    solids: ivySolids(),
    turns,
    wholeTurns: ["p", "q"],
    radius: 2.8,
    pill: true,
    dragTurns: [..."LRDB"],
    labels: Object.entries(CORNERS).map(([text, at]) => ({ text, n: V.norm(at), at: V.scale(at, HALF * 1.08) })),
    sides: cube3.sides,
    words: {
      L: ["the top left corner clockwise", "the top left corner anticlockwise"],
      R: ["the top right corner, at the back, clockwise", "the top right corner, at the back, anticlockwise"],
      D: ["the bottom right corner clockwise", "the bottom right corner anticlockwise"],
      B: ["the hidden corner clockwise", "the hidden corner anticlockwise"],
    },
    scramble() {
      const pick = (list) => list[Math.floor(Math.random() * list.length)], moves = [];
      while (moves.length < 14) {
        const name = pick([..."LRDB"]);
        if (name !== moves.at(-1)?.name) moves.push({ name, count: pick([1, -1]) });
      }
      return moves;
    },
  }));

  const isLeaf = (n) => n.length === 1, isCorner = (n) => n.length === 3;

  RC.checkIvy = (state) => RC.checkPuzzle(def, state, [
    { word: "corner", is: isCorner }, { word: "leaf", is: isLeaf },
  ], (s) => {
    const like = RC.solvedLike(def, s, Object.values(PLACES));
    if (!like) return { kind: "frame", text: "The four corners cannot sit like this. Check that you held the cube the same way for every side." };
    const target = RC.placed(def, like, isLeaf).map((p) => p.piece);
    if (RC.isOdd(RC.placed(def, s, isLeaf).map((p) => target.indexOf(p.piece))))
      return { kind: "swap", text: "Two leaves have changed places. Check the leaf stickers. If they all match your cube, it was put together wrongly: take out two leaves and swap them." };
  });

  // ---- Solver: corners, the bottom leaf, the other five ----

  // Each takes the top leaf to that side, the leaf there to the opposite side, and that one up.
  const SEND = { R: "L R L' R'", L: "R L R' L'", F: "R' L' R L", B: "L' R' L R" };
  // Each takes the leaf from that side to the bottom.
  const DOWN = { U: "D L D' L'", F: "L' D L D'", L: "D L' D' L", R: "R D' R' D", B: "D' R D R'" };
  const WHERE = { U: "on top", F: "in front", L: "on the left", R: "on the right", B: "at the back" };
  const CALLED = { L: "top left", R: "top right", D: "bottom right" };

  RC.solveIvy = function (state) {
    const solve = new RC.Solve(def, state);
    const name = (letters) => RC.pieceName(def, letters);
    // The colour of every side, read from the finished corners.
    const sides = (s = solve.s) => ({ U: solve.at("ULF", s)[0], L: solve.at("ULF", s)[1], F: solve.at("ULF", s)[2], D: solve.at("DFR", s)[0], R: solve.at("DFR", s)[2], B: solve.at("URB", s)[2] });

    solve.stage("corners", "Turn the corners", "Four corners turn, and they never leave their place. Turn each one until every side has two corners of the same colour.");
    const like = RC.solvedLike(def, state, Object.values(PLACES));
    let target = like;
    for (const c of ["L", "R", "D", "B"]) {
      const hidden = c === "B", hold = hidden ? "y2" : "", turn = hidden ? "D" : c, place = PLACES[turn];
      const goal = solve.after(hold, target);
      const fix = ["", turn, turn + "'"].find((t) => solve.at(place, solve.after(`${hold} ${t}`)) === solve.at(place, goal));
      if (!fix) continue;
      const piece = solve.at(place, goal);
      solve.step(
        (hidden ? "The last corner is hidden at the back. Turn the cube round, so it comes to the bottom right. " : "") +
        `Turn the ${CALLED[turn]} corner until its ${name(piece)} stickers match the other corners.`,
        [piece], hold, fix
      );
      target = goal;
    }

    const want = sides();
    solve.stage("first-leaf", "The bottom leaf", "Now only the leaves are left. Start with the one that belongs at the bottom. The last stage never touches it.");
    const from = Object.keys(DOWN).find((side) => solve.at(side) === want.D);
    if (from) solve.step(`The ${name(want.D)} leaf belongs at the bottom. It is ${WHERE[from]} now. This brings it down.`, [want.D], "", DOWN[from]);

    solve.stage("leaves", "The other five leaves", "One move takes the top leaf to a side, the leaf there to the opposite side, and that one to the top. Choose the side you send it to.");
    const now = {};
    for (const side of "UFRBL") now[side] = Object.keys(want).find((k) => want[k] === solve.at(side));
    const colour = Object.fromEntries(Object.entries(want).map(([side, c]) => [side, RC.colourOf(def, c)]));
    if ([..."UFRBL"].some((side) => now[side] !== side))
      for (const send of RC.sendPlan(now)) solve.step(RC.sendText(send, colour, "leaf"), [want[send.piece]], "", SEND[send.to]);
    return solve.stages;
  };
})(globalThis);
