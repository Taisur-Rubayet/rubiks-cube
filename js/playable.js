// What the Play page needs to know about each puzzle: which layers a finger can turn, how to mix
// it, and when it is back together. No page, runs in Node.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M } = RC;
  const THIRD = (-2 * Math.PI) / 3, QUARTER = -Math.PI / 2;
  const slice = (axis) => ({ axis, angle: QUARTER, lo: -0.5, hi: 0.5 });

  // more: turns only this page has. drag: every turn a finger can make. full: how many turns
  // mix it well. shifts: it changes its shape, so matching colours are not enough.
  const cornersOfSkewb = Object.fromEntries([["UBR", [1, 1, -1]], ["UBL", [-1, 1, -1]], ["DFR", [1, -1, 1]], ["DFL", [-1, -1, 1]], ["DBR", [1, -1, -1]], ["DBL", [-1, -1, -1]]]
    .map(([name, at]) => [name, { axis: V.norm(at), angle: THIRD, lo: 0.05, hi: 9 }]));
  const WIDE = ["Uw", "Rw", "Fw", "Dw", "Lw", "Bw"];
  const EXTRA = {
    cube2: { full: 14 },
    cube4: { full: 40, drag: WIDE },
    cube5: { full: 60, drag: [...WIDE, "M", "E", "S"], more: { E: slice([0, -1, 0]), S: slice([0, 0, 1]) } },
    pyraminx: { full: 16 },
    skewb: { full: 14, drag: Object.keys(cornersOfSkewb), more: cornersOfSkewb },
    ivy: { full: 12 },
    megaminx: { full: 60 },
    square1: { full: 12, drag: ["U", "D", "/"], shifts: true },
    mirror: { full: 25, drag: ["M", "E", "S"], shifts: true },
    fisher: { full: 25, drag: ["M", "E", "S"], shifts: true },
    axis: { full: 25, drag: ["M", "E", "S"], shifts: true },
  };

  RC.playable = function (def) {
    const { full = 25, drag = [], more = {}, shifts = false } = EXTRA[def.key] || {};
    return { ...def, turns: { ...def.turns, ...more }, dragTurns: [...def.dragTurns, ...drag], full, shifts };
  };

  // Some turns that leave the puzzle mixed. The Square-1 counts how often its half turns over.
  RC.mixMoves = function (def, length) {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const outer = def.dragTurns.filter((n) => !["M", "E", "S"].includes(n) && !/^[A-Z]w$/.test(n));
    for (;;) {
      const p = new RC.Puzzle(def), moves = [];
      const make = (m) => { p.apply(m); moves.push(m); };
      if (def.canTurnOver) {
        while (moves.filter((m) => m.name === "/").length < Math.max(2, length / 2)) {
          for (const name of ["U", "D"]) { const count = Math.floor(Math.random() * 12) - 5; if (count) make({ name, count }); }
          if (def.canTurnOver(p)) make({ name: "/", count: 1 });
        }
      } else while (moves.length < length) {
        const name = pick(outer), { axis, angle } = def.turns[name], last = moves.at(-1);
        if (last && Math.abs(V.dot(def.turns[last.name].axis, axis)) > 0.99) continue;
        make({ name, count: pick(Math.abs(angle) > 2 ? [1, -1] : [1, -1, 2]) });
      }
      if (!RC.isDone(p)) return moves;
    }
  };

  // Back together, however it is held.
  RC.isDone = function (puzzle) {
    if (!puzzle.isSolved()) return false;
    if (!puzzle.def.shifts) return true;
    const home = puzzle.pieces.flatMap((p) => p.faces.filter((f) => f.color).map((f) => ({ color: f.color, n: f.n, at: V.mean(f.pts) })));
    const now = puzzle.stickers();
    return puzzle.pieces.some(({ rot }) => {
      const back = M.transpose(rot);
      return now.every((s) => {
        const n = M.apply(back, s.n), at = M.apply(back, s.at);
        return home.some((h) => h.color === s.color && V.dot(h.n, n) > 0.999 && V.len(V.sub(h.at, at)) < 0.03);
      });
    });
  };

  // How far each side is together, from 0 to 1, with the colour it has most of.
  RC.sidesNow = function (puzzle) {
    const { def } = puzzle, now = puzzle.stickers();
    let whole = 1;
    if (new Set(Object.values(def.colors)).size === 1) { // one colour: go by how many pieces sit alike
      const alike = {};
      for (const { rot } of puzzle.pieces) { const k = rot.map((v) => Math.round(v * 9) + 0).join(); alike[k] = (alike[k] || 0) + 1; }
      whole = Math.max(...Object.values(alike)) / puzzle.pieces.length;
    }
    return def.sides.map((side) => {
      const count = {};
      for (const s of now) if (V.dot(s.n, side.n) > 0.99) count[s.color] = (count[s.color] || 0) + 1;
      const [color, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || ["#8b959b", 0];
      const share = (n / def.cells.filter((c) => c.side === side.id).length) * whole;
      return { n: side.n, color, whole: Math.max(0, (share - 0.3) / 0.7) };
    });
  };
})(globalThis);
