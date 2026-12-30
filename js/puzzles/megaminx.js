// The Megaminx: a dodecahedron, twelve sides that each turn by a fifth.
// Turns are named after where a side is: five sides touch the top (F R BR BL L) and five the
// bottom, of which DR and DL can be seen from the front. In a state each side has one letter.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V } = RC;

  const FIFTH = (-2 * Math.PI) / 5;
  const SIZE = 1.9;            // from the middle to a side
  const CUT = 0.715 * SIZE;    // from the middle to a cut
  const ring = (degrees, up) => {
    const a = (degrees * Math.PI) / 180, flat = 2 / Math.sqrt(5);
    return [Math.sin(a) * flat, up / Math.sqrt(5), Math.cos(a) * flat];
  };
  // letter: [turn name, direction, colour, name of the colour]
  const SIDES = {
    U: ["U", [0, 1, 0], "#a3abb0", "Grey"],
    F: ["F", ring(0, 1), "#f97a16", "Orange"],
    R: ["R", ring(72, 1), "#7ccf3a", "Light green"],
    P: ["BR", ring(144, 1), "#f49ac1", "Pink"],
    Q: ["BL", ring(216, 1), "#efe2a4", "Cream"],
    L: ["L", ring(288, 1), "#4db8ea", "Light blue"],
    S: ["DR", ring(36, -1), "#ffd21f", "Yellow"],
    T: ["DBR", ring(108, -1), "#1559c9", "Blue"],
    W: ["DB", ring(180, -1), "#d3202f", "Red"],
    X: ["DBL", ring(252, -1), "#0b8a43", "Green"],
    Y: ["DL", ring(324, -1), "#7a3fa8", "Purple"],
    D: ["D", [0, -1, 0], "#f7f7f2", "White"],
  };

  // A big block, cut down to the twelve sides.
  let solid = RC.box(9, 9, 9, {});
  for (const [, n, color] of Object.values(SIDES)) {
    solid = RC.clipSolid(solid, n, SIZE);
    solid.faces.at(-1).color = color;
  }

  const clock = (what) => (count) => `${what} ${Math.abs(count) === 2 ? "two fifths" : "one fifth"} ${count > 0 ? "clockwise" : "anticlockwise"}`;
  const turns = {}, words = {
    U: (count) => `the top ${Math.abs(count) === 2 ? "two fifths" : "one fifth"} to the ${count > 0 ? "left" : "right"}`,
    F: clock("the front"), R: clock("the upper right side"), L: clock("the upper left side"),
    DR: clock("the lower right side"), DL: clock("the lower left side"), D: clock("the bottom"),
    BR: clock("the back right side"), BL: clock("the back left side"),
  };
  for (const [name, n] of Object.values(SIDES)) turns[name] = { axis: n, angle: FIFTH, lo: CUT, hi: 9 };
  // Turns of the whole puzzle. o goes round the front side, and is only used to set up the demos.
  turns.y = { axis: SIDES.U[1], angle: FIFTH, lo: -9, hi: 9 };
  turns.o = { axis: SIDES.F[1], angle: FIFTH, lo: -9, hi: 9 };
  words.y = (count) => `the whole puzzle to the ${count > 0 ? "left" : "right"}, ${Math.abs(count) === 2 ? "two sides" : "one side"} further`;

  RC.megaminx = RC.definePuzzle({
    key: "megaminx",
    name: "Megaminx",
    colors: Object.fromEntries(Object.entries(SIDES).map(([k, s]) => [k, s[2]])),
    colorNames: Object.fromEntries(Object.entries(SIDES).map(([k, s]) => [k, s[3]])),
    solids: RC.cutSolid(solid, Object.values(SIDES).map(([, n]) => ({ n, d: CUT }))),
    turns, words,
    pill: true,
    labels: Object.values(SIDES).filter(([name]) => words[name]).map(([text, n]) => ({ text, n, at: V.scale(n, SIZE + 0.02) })),
    dragTurns: Object.values(SIDES).map((s) => s[0]),
    radius: SIZE * 1.27,
    unpainted: "#3b4046", // darker than elsewhere, because one side is grey
    sides: Object.entries(SIDES).map(([id, [, n]]) => {
      const right = V.norm(V.cross(Math.abs(n[1]) > 0.9 ? [0, 0, -n[1]] : [0, 1, 0], n));
      return { id, n, right, down: V.cross(right, n) };
    }),
  });
})(globalThis);
