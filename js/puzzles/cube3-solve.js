// Solves a 3x3 the way a beginner is taught, with a reason for every step.
//
// RC.solveCube3(facelets) takes a valid cube (see cube3-check.js) held with white on top and
// green in front, and returns stages: [{ id, title, goal, steps: [{ text, focus, moves, setup }] }].
// focus lists the pieces a step is about, by colour letters, for example ["UR"].
// setup is how many of the moves only bring things into place before the algorithm starts.
//
// The solve turns the cube over first, so white is at the bottom and yellow on top.
// Whole-cube turns (y) bring the work to the front right, so each algorithm reads the same
// every time it is used.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M, cube3 } = RC;
  const { CORNERS, EDGES } = RC.cube3Slots;

  const WHITE = "U", YELLOW = "D"; // colour letters
  const FRONT = 22, RIGHT = 13, LEFT = 40; // centre cells

  // Turns of the top layer (or of the whole cube) that bring a slot to the front, or front right.
  const TOP_EDGES = [
    { up: 7, side: 19, turns: 0 }, { up: 5, side: 10, turns: 1 },
    { up: 1, side: 46, turns: 2 }, { up: 3, side: 37, turns: -1 },
  ];
  const TO_FRONT = { 22: 0, 13: 1, 49: 2, 40: -1 }; // by centre cell
  const CORNER_TURNS = [0, -1, 2, 1]; // slots 0-3 on top, and 4-7 below them
  const MIDDLE_TURNS = { 8: 0, 9: -1, 10: 2, 11: 1 }; // edge slots

  const centreOf = (cell) => Math.floor(cell / 9) * 9 + 4;
  const quarter = (n) => [0, 1, 2, -1][((n % 4) + 4) % 4];
  const nameOf = (c) => cube3.colorNames[c].toLowerCase();
  const pieceName = (letters) => {
    const words = [...letters].map(nameOf);
    return words.slice(0, -1).join(", ") + " and " + words.at(-1);
  };

  // For each turn, where every cell's sticker comes from.
  const solved = new RC.Puzzle(cube3);
  const sources = {};
  for (const name of "URFDLByz") {
    const t = cube3.turns[name];
    const from = [];
    for (const piece of solved.pieces) {
      const r = solved.isInTurn(piece, name) ? M.rotation(t.axis, t.angle) : M.identity();
      for (const f of piece.faces) {
        if (!f.color) continue;
        const at = V.mean(f.pts);
        from[cube3.cellAt(M.apply(r, f.n), M.apply(r, at))] = cube3.cellAt(f.n, at);
      }
    }
    const twice = from.map((i) => from[i]);
    sources[name] = { 1: from, 2: twice, [-1]: twice.map((i) => from[i]) };
  }
  const turned = (s, name, count) => sources[name][count].map((i) => s[i]).join("");

  RC.solveCube3 = function (facelets) {
    let s = facelets;
    const stages = [];
    let moves = [], setup = null;

    const stage = (id, title, goal) => stages.push({ id, title, goal, steps: [] });
    const turn = (name, n) => {
      const count = quarter(n);
      if (!count) return;
      s = turned(s, name, count);
      moves.push({ name, count });
    };
    const alg = (text) => {
      setup ??= moves.length;
      for (const m of solved.parse(text)) turn(m.name, m.count);
    };
    const step = (text, focus, run) => {
      moves = [];
      setup = null;
      run();
      if (moves.length) stages.at(-1).steps.push({ text, focus, moves, setup: setup ?? 0 });
    };
    const lettersAt = (cells) => {
      // White or yellow first, so names read naturally.
      const got = cells.map((i) => s[i]);
      return got.sort((a, b) => /[UD]/.test(b) - /[UD]/.test(a)).join("");
    };
    const fits = (cells) => cells.every((i) => s[i] === s[centreOf(i)]);
    const belongs = (cells) => {
      const want = cells.map((i) => s[centreOf(i)]);
      return cells.every((i) => want.includes(s[i]));
    };
    const cheapest = (list) => list.reduce((a, b) => (b.cost < a.cost ? b : a));
    const guard = (n) => { if (n > 12) throw new Error(`No solution in stage ${stages.at(-1).id}`); };

    // ---- 1. Turn over ----
    stage("flip", "Turn the cube over", "White goes to the bottom and stays there. Yellow is on top for the whole solve.");
    step("You entered the cube with white on top. Turn it upside down, keeping green in front of you.", [], () => turn("z", 2));

    // ---- 2. Daisy ----
    stage("daisy", "Make a daisy", "Put the four white edges around the yellow centre, white facing up, like petals. Their other colour does not matter yet.");
    const crossDone = () => EDGES.slice(4, 8).every((cells) => fits(cells));
    if (!crossDone()) {
      const PETALS = [1, 3, 5, 7];
      for (let n = 0; ; n++) {
        guard(n);
        const whites = EDGES.flat().filter((i) => s[i] === WHITE);
        const placed = whites.filter((i) => PETALS.includes(i)).length;
        if (placed === 4) break;
        const { path, cell } = findPetal(whites, placed);
        const slot = EDGES.find((cells) => cells.includes(cell));
        const piece = lettersAt(slot), name = `The ${pieceName(piece)} edge`;
        const where = EDGES.indexOf(slot);
        let text;
        if (where < 4) text = `${name} is in the top layer, but white faces sideways. Take it out and bring it back with white facing up.`;
        else if (where >= 8) text = `${name} is in the middle layer. Lift it to the top so that white faces up.`;
        else if (cell >= 27 && cell < 36) text = `${name} is at the bottom with white facing down. A half turn of its side brings it to the top.`;
        else text = `${name} is at the bottom with white facing sideways. Move it to the middle layer first, then lift it to the top.`;
        if (placed && path.some((m) => m.name === "U")) text += " The top layer turns to make room, so no finished petal is lost.";
        step(text, [piece], () => path.forEach((m) => turn(m.name, m.count)));
      }
    }

    // ---- 3. White cross ----
    stage("cross", "White cross", "Send each petal down to the white side, but only when its other colour matches the centre next to it.");
    for (let n = 0; !crossDone(); n++) {
      guard(n);
      const petal = cheapest(TOP_EDGES.filter((e) => s[e.up] === WHITE).map((e) => {
        const face = TO_FRONT[Object.keys(TO_FRONT).find((c) => s[c] === s[e.side])];
        return { ...e, face, cost: (face ? 1 : 0) + (quarter(e.turns - face) ? 1 : 0) };
      }));
      const c = nameOf(s[petal.side]);
      const spin = quarter(petal.turns - petal.face);
      step(
        (petal.face ? `Turn the cube so the ${c} centre is in front. ` : "") +
        (spin ? `Turn the top until the ${c} petal sits above the ${c} centre. ` : `The ${c} petal sits above the ${c} centre. `) +
        "Then turn the front twice: white goes down and the colours match.",
        [WHITE + s[petal.side]],
        () => { turn("y", petal.face); turn("U", spin); turn("F", 2); }
      );
    }

    // ---- 4. White corners ----
    stage("corners", "White corners", "Fill the corners between the arms of the cross. This finishes the first layer.");
    for (let n = 0; ; n++) {
      guard(n);
      const open = CORNERS.slice(4).map((cells, i) => ({ cells, i })).filter((c) => !fits(c.cells));
      if (!open.length) break;
      const ready = CORNERS.slice(0, 4).flatMap((cells, i) => {
        const letters = cells.map((c) => s[c]);
        if (!letters.includes(WHITE)) return [];
        const home = open.find((o) => o.cells.every((c) => letters.includes(s[centreOf(c)])));
        const hold = CORNER_TURNS[home.i], spin = quarter(CORNER_TURNS[i] - hold);
        return [{ cells, hold, spin, cost: (hold ? 1 : 0) + (spin ? 1 : 0) }];
      });
      if (!ready.length) {
        const out = cheapest(open.map((o) => ({ ...o, cost: CORNER_TURNS[o.i] ? 1 : 0 })));
        const piece = lettersAt(out.cells);
        step(
          `No white corner is waiting in the top layer. The ${pieceName(piece)} corner is stuck at the bottom, in the wrong place or twisted. Bring it to the front right and lift it out.`,
          [piece], () => { turn("y", CORNER_TURNS[out.i]); alg("R U R'"); }
        );
        continue;
      }
      const c = cheapest(ready), piece = lettersAt(c.cells);
      step(cornerText(), [piece], () => {
        turn("y", c.hold);
        turn("U", c.spin);
        if (s[9] === WHITE) alg("R U R'");
        else if (s[20] === WHITE) alg("F' U' F");
        else alg("R U2 R' U' R U R'");
      });

      function cornerText() {
        let t = s; // look ahead to see which way white will face
        if (c.hold) t = turned(t, "y", quarter(c.hold));
        if (c.spin) t = turned(t, "U", c.spin);
        const start = `The ${pieceName(piece)} corner belongs between the ${nameOf(piece[1])} and ${nameOf(piece[2])} centres. ` +
          (c.hold || c.spin ? "Bring it above that place, at the front right. " : "It is already above that place. ");
        if (t[9] === WHITE) return start + "White faces right, so it goes in from the right.";
        if (t[20] === WHITE) return start + "White faces you, so it goes in from the front.";
        return start + "White faces up, so first turn it to face sideways, then put it in from the right.";
      }
    }

    // ---- 5. Middle layer ----
    stage("middle", "Middle layer", "Place the four edges that have no yellow. The white layer is broken for a moment and comes back at the end of each algorithm.");
    const TO_RIGHT = "U R U' R' U' F' U F", TO_LEFT = "U' L' U L U F U' F'";
    for (let n = 0; ; n++) {
      guard(n);
      const open = [8, 9, 10, 11].filter((i) => !fits(EDGES[i]));
      if (!open.length) break;
      const ready = TOP_EDGES.filter((e) => s[e.up] !== YELLOW && s[e.side] !== YELLOW).map((e) => {
        const hold = TO_FRONT[Object.keys(TO_FRONT).find((c) => s[c] === s[e.side])];
        const spin = quarter(e.turns - hold);
        return { ...e, hold, spin, cost: (hold ? 1 : 0) + (spin ? 1 : 0) };
      });
      if (!ready.length) {
        const slot = cheapest(open.map((i) => ({ i, cost: MIDDLE_TURNS[i] ? 1 : 0 }))).i;
        const piece = lettersAt(EDGES[slot]);
        step(
          `Every edge in the top layer has yellow, so none can go in yet. The ${pieceName(piece)} edge is in the middle layer, but in the wrong place or flipped. Bring it to the front right and push it out.`,
          [piece], () => { turn("y", MIDDLE_TURNS[slot]); alg(TO_RIGHT); }
        );
        continue;
      }
      const e = cheapest(ready), front = s[e.side], top = s[e.up];
      const after = e.hold ? turned(s, "y", quarter(e.hold)) : s;
      const right = after[RIGHT] === top;
      if (!right && after[LEFT] !== top) throw new Error("Middle edge matches neither side");
      step(
        `Hold the ${nameOf(front)} centre in front, with the ${pieceName(front + top)} edge above it. ` +
        `Its top colour is ${nameOf(top)}, and the ${nameOf(top)} centre is on the ${right ? "right" : "left"}, so the edge goes down to the ${right ? "right" : "left"}.`,
        [front + top], () => { turn("y", e.hold); turn("U", e.spin); alg(right ? TO_RIGHT : TO_LEFT); }
      );
    }

    // ---- 6. Yellow cross ----
    stage("yellow-cross", "Yellow cross", "Make a yellow cross on top. Only look at the four edges, not the corners.");
    for (let n = 0; ; n++) {
      guard(n);
      const up = (t) => ({ B: t[1] === YELLOW, L: t[3] === YELLOW, R: t[5] === YELLOW, F: t[7] === YELLOW });
      const now = up(s), count = Object.values(now).filter(Boolean).length;
      if (count === 4) break;
      const good = count === 0 ? () => true
        : now.L && now.R || now.F && now.B ? (u) => u.L && u.R : (u) => u.B && u.L;
      const spin = [0, 1, -1, 2].find((k) => good(up(k ? turned(s, "U", k) : s)));
      const text = count === 0
        ? "No yellow edge faces up yet. Do this algorithm once to get two of them."
        : now.L && now.R || now.F && now.B
          ? "Two yellow edges and the centre make a line. Hold the line from left to right. The same algorithm now finishes the cross."
          : "Two yellow edges make a corner with the centre. Hold them at the back and the left. The algorithm turns the corner shape into a line.";
      step(text, [], () => { turn("U", spin); alg("F R U R' U' F'"); });
    }

    // ---- 7. Yellow edges ----
    stage("yellow-edges", "Match the yellow edges", "The cross is there. Now the side colour of each of its edges has to match the centre below it.");
    const matching = (t) => TOP_EDGES.filter((e) => t[e.side] === t[centreOf(e.side)]);
    const bestSpin = () => [0, 1, -1, 2]
      .map((k) => ({ k, n: matching(k ? turned(s, "U", k) : s).length }))
      .reduce((a, b) => (b.n > a.n ? b : a));
    for (let n = 0; ; n++) {
      guard(n);
      const best = bestSpin();
      if (best.n === 4) {
        step("Turn the top until all four edges match their centres.", [], () => turn("U", best.k));
        break;
      }
      const t = best.k ? turned(s, "U", best.k) : s;
      const pair = matching(t);
      const opposite = quarter(pair[0].turns - pair[1].turns) === 2;
      // The matching pair goes to the back and the right.
      const hold = opposite ? 0 : [0, 1, -1, 2].find((k) => {
        const m = matching(k ? turned(t, "y", k) : t).map((e) => e.side);
        return m.includes(46) && m.includes(10);
      });
      const names = pair.map((e) => nameOf(t[e.side])).join(" and ");
      step(
        (best.k ? "Turn the top until two edges match their centres" : "Two edges match their centres") + `: ${names}. ` +
        (opposite
          ? "They are opposite each other, so do the algorithm once from any side. After it, two edges next to each other will match."
          : "Hold those two at the back and the right. The algorithm moves the other three around, and a last turn of the top lines them all up."),
        pair.map((e) => YELLOW + t[e.side]),
        () => { turn("U", best.k); turn("y", hold); alg("R U R' U R U2 R'"); if (!opposite) turn("U", bestSpin().k); }
      );
    }

    // ---- 8. Place the yellow corners ----
    stage("place-corners", "Place the yellow corners", "Get each corner between its own three colours. It may still be twisted: that is fixed in the last stage.");
    for (let n = 0; ; n++) {
      guard(n);
      const right = [0, 1, 2, 3].filter((i) => belongs(CORNERS[i]));
      if (right.length === 4) break;
      if (!right.length) {
        step("No corner is in its own place yet. Do the algorithm once from any side, and one will be.", [], () => alg("U R U' L' U R' U' L"));
        continue;
      }
      const piece = lettersAt(CORNERS[right[0]]);
      step(
        `The ${pieceName(piece)} corner is already between its own colours. Hold it at the front right. The algorithm leaves it alone and moves the other three around.`,
        [piece], () => { turn("y", CORNER_TURNS[right[0]]); alg("U R U' L' U R' U' L"); }
      );
    }

    // ---- 9. Twist the yellow corners ----
    stage("twist-corners", "Twist the yellow corners", "Turn the last corners so yellow faces up. Do not turn the whole cube in this stage, only the top layer.");
    for (let n = 0; ; n++) {
      guard(n);
      const bad = [0, 1, 2, 3].filter((i) => s[CORNERS[i][0]] !== YELLOW);
      if (!bad.length) break;
      const slot = cheapest(bad.map((i) => ({ i, cost: Math.abs(CORNER_TURNS[i]) }))).i;
      const piece = lettersAt(CORNERS[slot]);
      step(
        (CORNER_TURNS[slot] ? `Turn only the top to bring the ${pieceName(piece)} corner to the front right. ` : `The ${pieceName(piece)} corner is at the front right. `) +
        "Repeat R' D' R D until its yellow faces up." +
        (n === 0 ? " The rest of the cube gets mixed up on the way. That is normal: it comes back with the last corner." : ""),
        [piece], () => {
          turn("U", CORNER_TURNS[slot]);
          for (let k = 0; s[8] !== YELLOW; k++) { guard(k); alg("R' D' R D"); }
        }
      );
    }
    step("Every yellow sticker faces up. Turn the top until the sides match.", [], () => {
      turn("U", [0, 1, -1, 2].find((k) => matching(k ? turned(s, "U", k) : s).length === 4));
    });

    if (![0, 9, 18, 27, 36, 45].every((f) => s.slice(f, f + 9) === s[f].repeat(9))) throw new Error("The cube is not solved");
    return stages;
  };

  // The shortest way to add one petal and keep the finished ones, turning only sides the
  // user can see. whites are the cells of the four white edge stickers.
  function findPetal(whites, placed) {
    const PETAL = new Set([1, 3, 5, 7]);
    // Where a sticker goes, rather than where it comes from: the sources of the opposite turn.
    const go = (cells, name, count) => cells.map((i) => sources[name][count === 2 ? 2 : -count][i]);
    const COUNTS = [1, -1, 2];

    function search(cells, left, last, path) {
      if (cells.filter((i) => PETAL.has(i)).length > placed) return { path, cells };
      if (!left) return null;
      for (const name of "FRUD") {
        if (name === last) continue;
        for (const count of COUNTS) {
          const found = search(go(cells, name, count), left - 1, name, [...path, { name, count }]);
          if (found) return found;
        }
      }
      return null;
    }

    for (let length = 1; length <= 7; length++) {
      for (const hold of [0, ...COUNTS]) {
        const start = hold ? go(whites, "y", hold) : whites;
        const found = search(start, hold ? length - 1 : length, "", hold ? [{ name: "y", count: hold }] : []);
        if (!found) continue;
        const k = whites.findIndex((cell, i) => !PETAL.has(cell) && PETAL.has(found.cells[i]));
        return { path: found.path, cell: whites[k] };
      }
    }
    throw new Error("No way to add a petal");
  }
})(globalThis);
