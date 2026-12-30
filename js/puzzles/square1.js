// The Square-1: a top and a bottom layer of eight wedges each, and a middle layer of two halves.
// A turn is written (top, bottom), counted in twelfths of a full turn, and / turns the whole
// right half over. The top or bottom may only be cut where two wedges meet.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, cube3 } = RC;
  const HALF = 1.5, MID = 0.5;
  const UP = [0, 1, 0], DOWN = [0, -1, 0];

  // Directions seen from above, in degrees from the front towards the right.
  const at = (degrees) => { const a = (degrees * Math.PI) / 180; return [Math.sin(a), 0, Math.cos(a)]; };
  // The part of a solid between two directions less than half a circle apart.
  const wedge = (solid, from, to) => RC.clipSolid(RC.clipSolid(solid, at(from - 90), 0), at(to + 90), 0);

  const CUT = -15; // the cut runs just left of the middle in front
  const box = RC.box(HALF, HALF, HALF, cube3.colors);
  const above = (s, y) => RC.clipSolid(s, DOWN, -y), below = (s, y) => RC.clipSolid(s, UP, y);
  const solids = [];
  for (const layer of [above(box, MID), below(box, -MID)])
    for (let side = 0; side < 360; side += 90) solids.push(wedge(layer, side - 15, side + 15), wedge(layer, side + 15, side + 75));
  const middle = above(below(box, MID), -MID);
  solids.push(RC.clipSolid(middle, at(CUT - 90), 0), RC.clipSolid(middle, at(CUT + 90), 0));

  const TWELFTH = -Math.PI / 6;
  const turns = {
    U: { axis: UP, angle: TWELFTH, lo: MID, hi: 9 },
    D: { axis: DOWN, angle: TWELFTH, lo: MID, hi: 9 },
    "/": { axis: at(CUT + 90), angle: Math.PI, lo: 0, hi: 9 },
    y: { axis: UP, angle: -Math.PI / 2, lo: -9, hi: 9 },
  };

  // "(3,-1) / y2" -> moves. Top and bottom are made one after the other.
  function parse(text) {
    const moves = [];
    const rest = text.replace(/[−–]/g, "-").replace(/\(\s*(-?\d)\s*,\s*(-?\d)\s*\)|\/|y2|\s+/g, (token, top, bottom) => {
      if (token === "/") moves.push({ name: "/", count: 1 });
      else if (token === "y2") moves.push({ name: "y", count: 2 });
      else if (top !== undefined) {
        if (Number(top)) moves.push({ name: "U", count: Number(top) });
        if (Number(bottom)) moves.push({ name: "D", count: Number(bottom) });
      }
      return "";
    });
    if (rest) throw new Error(rest);
    return moves;
  }
  const signed = (n) => String(n).replace("-", "−");
  const format = ({ name, count }) =>
    name === "U" ? `(${signed(count)},0)` : name === "D" ? `(0,${signed(count)})` : name === "y" ? "y2" : "/";

  const STEPS = ["", "one step", "two steps", "a quarter turn", "four steps", "five steps", "half way round"];
  const round = (what, left, right) => (count) => {
    const n = Math.abs(count);
    return `${what} ${STEPS[n]}${n === 6 ? "" : ` to the ${count > 0 ? left : right}`}`;
  };

  RC.square1 = RC.definePuzzle({
    key: "square1",
    name: "Square-1",
    colors: cube3.colors,
    colorNames: cube3.colorNames,
    solids, turns, parse, format,
    words: {
      U: round("the top layer", "left", "right"),
      D: round("the bottom layer", "right", "left"),
      "/": () => "the right half over",
      y: () => "the whole cube half way round, same side on top",
    },
    sides: cube3.sides,
    dragTurns: [],
    radius: 2.6,
    // True if the right half can turn over: no wedge of the top or bottom lies across the cut.
    canTurnOver: (puzzle) => puzzle.pieces.every((p) => p.faces.every((f) => {
      const n = turns["/"].axis;
      const sides = f.pts.map((q) => V.dot(n, RC.M.apply(p.rot, q)));
      return !(Math.min(...sides) < -1e-6 && Math.max(...sides) > 1e-6);
    })),
  });
})(globalThis);
