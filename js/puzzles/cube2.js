// The 2x2 cube: shape, check, solver. Only corners, each 1 unit wide.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, cube3 } = RC;

  const AXES = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
  const turns = {};
  for (const f of "URFDLB") turns[f] = { axis: AXES[f], angle: -Math.PI / 2, lo: 0.1, hi: 2 };
  for (const [name, f] of [["x", "R"], ["y", "U"], ["z", "F"]]) turns[name] = { axis: AXES[f], angle: -Math.PI / 2, lo: -2, hi: 2 };

  const def = (RC.cube2 = RC.definePuzzle({
    key: "cube2",
    name: "2x2",
    colors: cube3.colors,
    colorNames: cube3.colorNames,
    solids: RC.cutSolid(RC.box(1, 1, 1, cube3.colors), [AXES.R, AXES.U, AXES.F].map((n) => ({ n, d: 0 }))),
    turns,
    wholeTurns: ["x", "y"],
    radius: 1.75,
    pill: true,
    dragTurns: [..."URFDLB"],
    labels: [..."URFDLB"].map((text) => ({ text, n: AXES[text], at: V.scale(AXES[text], 1.02) })),
    sides: cube3.sides,
    scramble: () => cube3.scramble(14),
  }));

  RC.checkCube2 = (state) => RC.checkPuzzle(def, state, [{ word: "corner", is: () => true }], (s) => {
    const twist = RC.placed(def, s, () => true).reduce((n, p) => n + p.turned, 0);
    if (twist % 3) return { kind: "twist", text: "One corner is twisted in its place. Check the stickers. If they all match your cube, a corner on the real cube has been twisted: twist one back by hand." };
  });

  // ---- Solver: white layer, place the yellow corners, twist them ----

  const WHITE = "U", YELLOW = "D"; // colour letters
  const ACROSS = { F: "B", B: "F", L: "R", R: "L" };
  // Places round the cube, starting at the front right, each a y or U turn further away.
  const BELOW = ["DFR", "DRB", "DBL", "DLF"], ABOVE = ["UFR", "URB", "UBL", "ULF"];
  const Y = ["", "y", "y2", "y'"], U = ["", "U", "U2", "U'"];
  const CYCLE = "U R U' L' U R' U' L", TWIST = "R' D' R D";
  const mod = (n) => ((n % 4) + 4) % 4;
  const cheapest = (options) => options.reduce((a, b) => (b.cost < a.cost ? b : a));

  RC.solveCube2 = function (state) {
    const solve = new RC.Solve(def, state);
    const name = (letters) => RC.pieceName(def, letters);

    // The colour each side will have, judging by one finished white corner at the bottom.
    const sidesFrom = (place, s) => {
      const [, a, b] = solve.at(place, s), [, p, q] = place;
      return { [p]: a, [q]: b, [ACROSS[p]]: ACROSS[a], [ACROSS[q]]: ACROSS[b] };
    };
    const finished = (s, sides) => BELOW.filter((p) => solve.at(p, s) === WHITE + sides[p[1]] + sides[p[2]]);
    const bestStart = (s) => BELOW.filter((p) => solve.at(p, s)[0] === WHITE)
      .map((p) => ({ place: p, done: finished(s, sidesFrom(p, s)).length }))
      .reduce((a, b) => (b.done > a.done ? b : a), { done: 0 });

    // ---- 1. Hold it ----
    solve.stage("hold", "Pick a first corner", "White goes at the bottom. One white corner is enough to start: the others are placed next to it.");
    const start = ["", "x", "x'", "z", "z'", "x2"].map((hold) => ({ hold, ...bestStart(solve.after(hold)) }))
      .reduce((a, b) => (b.done > a.done ? b : a));
    const first = solve.at(start.place, solve.after(start.hold));
    solve.step(`Turn the whole cube until the white sticker of the ${name(first)} corner faces down.`, [first], start.hold);

    // ---- 2. White layer ----
    solve.stage("corners", "White layer", "Put the other white corners next to the first one, so that the colours on the sides match too.");
    let anchor = first;
    const sidesNow = () => sidesFrom(BELOW.find((p) => solve.at(p) === anchor || RC.same(solve.at(p), anchor)), solve.s);
    while (solve.round()) {
      const sides = sidesNow(), done = finished(solve.s, sides);
      if (done.length === 4) break;
      const open = BELOW.map((p, i) => ({ p, i })).filter(({ p }) => !done.includes(p));
      const ready = ABOVE.flatMap((p, i) => {
        const piece = solve.at(p);
        if (!piece.includes(WHITE)) return [];
        const home = open.find((o) => RC.same(piece, WHITE + sides[o.p[1]] + sides[o.p[2]]));
        const spin = mod(i - home.i);
        return [{ piece, hold: Y[home.i], spin: U[spin], cost: (home.i ? 1 : 0) + (spin ? 1 : 0) }];
      });
      if (!ready.length) {
        const { p, i } = cheapest(open.map((o) => ({ ...o, cost: o.i ? 1 : 0 })));
        const piece = solve.at(p);
        solve.step(`No white corner is waiting in the top layer. The ${name(piece)} corner is at the bottom, in the wrong place or twisted. Bring it to the front right and lift it out.`, [piece], Y[i], "R U R'");
        continue;
      }
      const c = cheapest(ready), before = `${c.hold} ${c.spin}`;
      const [up, front, right] = solve.at("UFR", solve.after(before));
      const next = sidesFrom(BELOW.find((p) => RC.same(solve.at(p, solve.after(before)), anchor)), solve.after(before));
      const text = `The ${name(c.piece)} corner belongs between the ${RC.colourOf(def, next.F)} and ${RC.colourOf(def, next.R)} sides. ` +
        (before.trim() ? "Bring it above that place, at the front right. " : "It is already above that place. ");
      if (right === WHITE) solve.step(text + "White faces right, so it goes in from the right.", [c.piece], before, "R U R'");
      else if (front === WHITE) solve.step(text + "White faces you, so it goes in from the front.", [c.piece], before, "F' U' F");
      else if (up === WHITE) solve.step(text + "White faces up, so first turn it to face sideways, then put it in from the right.", [c.piece], before, "R U2 R' U' R U R'");
    }

    // ---- 3. Place the yellow corners ----
    // A corner is in its place when it shares both side colours with the corner below it.
    const inPlace = (s) => ABOVE.filter((p, i) => RC.same(solve.at(p, s), YELLOW + solve.at(BELOW[i], s).slice(1)));
    solve.stage("place-corners", "Place the yellow corners", "Get each corner above the white corner that shares its two side colours. It may still be twisted: that is fixed in the last stage.");
    while (solve.round()) {
      const spins = U.map((u) => ({ u, right: inPlace(solve.after(u)) }));
      const all = spins.find((x) => x.right.length === 4);
      if (all) {
        solve.step("Turn the top until every corner is above the white corner with the same two side colours.", [], all.u);
        break;
      }
      const one = spins.find((x) => x.right.length === 1);
      if (!one) {
        solve.step("Turning the top never puts just one corner in its place. Do the algorithm once from any side, and then it will.", [], "", CYCLE);
        continue;
      }
      const piece = solve.at(one.right[0], solve.after(one.u));
      solve.step(
        (one.u ? "Turn the top until one corner is in its place. " : "") +
        `The ${name(piece)} corner is above the white corner with the same colours. Hold it at the front right. The algorithm leaves it there and moves the other three around.`,
        [piece], `${one.u} ${Y[ABOVE.indexOf(one.right[0])]}`, CYCLE
      );
    }

    // ---- 4. Twist them ----
    solve.stage("twist-corners", "Twist the yellow corners", "Turn the last corners so yellow faces up. Do not turn the whole cube in this stage, only the top layer.");
    for (let n = 0; solve.round(); n++) {
      const i = ABOVE.findIndex((p, k) => solve.at(p)[0] !== YELLOW && (k !== 2 || solve.at(ABOVE[3])[0] === YELLOW));
      if (i < 0) break;
      const piece = solve.at(ABOVE[i]);
      let alg = "";
      do alg += TWIST + " "; while (solve.at("UFR", solve.after(`${U[i]} ${alg}`))[0] !== YELLOW);
      solve.step(
        (i ? `Turn only the top to bring the ${name(piece)} corner to the front right. ` : `The ${name(piece)} corner is at the front right. `) +
        "Repeat R' D' R D until its yellow faces up." +
        (n ? "" : " The rest of the cube gets mixed up on the way. That is normal: it comes back with the last corner."),
        [piece], U[i], alg
      );
    }
    solve.step("Every yellow sticker faces up. Turn the top until the sides match.", [], U.find((u) => inPlace(solve.after(u)).length === 4));
    return solve.stages;
  };
})(globalThis);
