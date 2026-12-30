// The 3x3 cube. Each piece is 1 unit wide, so the cube runs from -1.5 to 1.5.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V } = RC;

  const COLORS = {
    U: "#f7f7f2", R: "#d3202f", F: "#0b9b4a", D: "#ffd21f", L: "#f97a16", B: "#1559c9",
  };
  const COLOR_NAMES = { U: "White", R: "Red", F: "Green", D: "Yellow", L: "Orange", B: "Blue" };
  const AXES = {
    U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1],
  };
  const CLOCKWISE = -Math.PI / 2; // seen from outside the face

  const turns = {}, aliases = {};
  const turn = (axis, lo, hi) => ({ axis: AXES[axis], angle: CLOCKWISE, lo, hi });
  for (const f of "URFDLB") {
    turns[f] = turn(f, 0.5, 2);
    turns[f.toLowerCase()] = turn(f, -0.5, 2); // wide: the face and the slice beside it
    aliases[f + "w"] = f.toLowerCase();
  }
  Object.assign(turns, {
    M: turn("L", -0.5, 0.5), E: turn("D", -0.5, 0.5), S: turn("F", -0.5, 0.5),
    x: turn("R", -2, 2), y: turn("U", -2, 2), z: turn("F", -2, 2),
  });

  const planes = [AXES.R, AXES.U, AXES.F].flatMap((n) => [{ n, d: -0.5 }, { n, d: 0.5 }]);

  RC.cube3 = RC.definePuzzle({
    key: "cube3",
    fixed: [4, 13, 22, 31, 40, 49], // centres never move, so their colours are known
    name: "3x3",
    colors: COLORS,
    colorNames: COLOR_NAMES,
    solids: RC.cutSolid(RC.box(1.5, 1.5, 1.5, COLORS), planes),
    turns,
    aliases,
    dragTurns: [..."URFDLBMES"],
    labels: [..."URFDLB"].map((text) => ({ text, n: AXES[text], at: V.scale(AXES[text], 1.52) })),
    radius: 2.6,

    // Each side as it is read: left to right, then top to bottom, in the usual unfolded net.
    sides: [
      { id: "U", n: AXES.U, right: AXES.R, down: AXES.F },
      { id: "R", n: AXES.R, right: AXES.B, down: AXES.D },
      { id: "F", n: AXES.F, right: AXES.R, down: AXES.D },
      { id: "D", n: AXES.D, right: AXES.R, down: AXES.B },
      { id: "L", n: AXES.L, right: AXES.F, down: AXES.D },
      { id: "B", n: AXES.B, right: AXES.L, down: AXES.D },
    ],

    // Random turns, never the same axis twice in a row.
    scramble(length = 25) {
      const moves = [];
      let last = -1;
      while (moves.length < length) {
        const f = Math.floor(Math.random() * 6);
        if (f % 3 === last) continue;
        last = f % 3;
        moves.push({ name: "URFDLB"[f], count: [1, 2, -1][Math.floor(Math.random() * 3)] });
      }
      return moves;
    },
  });
})(globalThis);
