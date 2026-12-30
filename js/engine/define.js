// Turns a short description of a puzzle into the full definition the pages use.
//
// spec: name, colors, colorNames, solids, turns, sides, plus anything else, which is kept.
// sides: [{ id, n, right, down, ... }] in the order the stickers are written. right and down
// say how the side is read when it faces you.
//
// A state is a string with one letter per sticker, side by side, "." for an unpainted one.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M } = RC;
  const UNPAINTED = "#8b959b";

  RC.definePuzzle = function (spec) {
    const def = { aliases: {}, labels: [], ...spec };
    const solved = new RC.Puzzle(def);

    // Every sticker of the solved puzzle: which side, where, and which piece it is on.
    def.cells = [];
    for (const side of def.sides) {
      const found = [];
      solved.pieces.forEach((piece, p) => piece.faces.forEach((f) => {
        if (f.color && V.dot(f.n, side.n) > 0.99) found.push({ side: side.id, piece: p, n: f.n, at: V.mean(f.pts), face: f });
      }));
      const row = (c) => Math.round(V.dot(c.at, side.down) * 20), col = (c) => V.dot(c.at, side.right);
      found.sort((a, b) => row(a) - row(b) || col(a) - col(b));
      def.cells.push(...found);
    }

    def.cellAt = (n, at) => def.cells.findIndex((c) => V.dot(c.n, n) > 0.99 && V.len(V.sub(c.at, at)) < 0.05);

    // The stickers of each piece, clockwise seen from outside.
    def.slots = solved.pieces.map((piece, p) => {
      const cells = def.cells.flatMap((c, i) => (c.piece === p ? [i] : []));
      if (cells.length < 3) return cells;
      const out = V.norm(cells.reduce((sum, i) => V.add(sum, def.cells[i].n), [0, 0, 0]));
      const u = V.norm(V.cross(out, Math.abs(out[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), w = V.cross(out, u);
      const angle = (i) => Math.atan2(V.dot(def.cells[i].n, w), V.dot(def.cells[i].n, u));
      return cells.sort((a, b) => angle(b) - angle(a));
    }).filter((cells) => cells.length);

    // The name of a piece: its sides in the solved puzzle, for example "FRU". Pyraminx tips,
    // which share their colours with the piece below, get a star: "*FRU".
    const tidy = (name) => [...name.toUpperCase()].sort().join("");
    // A puzzle that is a 3x3 inside names its pieces by their place in that: placeOf(home).
    def.nameOf = def.placeOf ? solved.pieces.map((p) => tidy(def.placeOf(p.home))) : def.slots.map((cells) => tidy((def.isTip?.(def.cells[cells[0]]) ? "*" : "") + cells.map((i) => def.cells[i].side).join("")));

    // The stickers of a place, in the order of its letters: find("DFR") is [on D, on F, on R].
    def.find = (name) => {
      const cells = def.slots[def.nameOf.indexOf(tidy(name))];
      return [...name.replace("*", "")].map((side) => cells.find((i) => def.cells[i].side === side));
    };

    def.solved = def.cells.map((c) => c.side).join("");

    def.facelets = (puzzle) => {
      const nameOf = Object.fromEntries(Object.entries(def.colors).map(([k, c]) => [c, k]));
      const out = [];
      for (const s of puzzle.stickers()) out[def.cellAt(s.n, s.at)] = nameOf[s.color] || ".";
      return out.join("");
    };

    def.paint = (puzzle, state) => {
      puzzle.reset();
      for (const piece of puzzle.pieces)
        for (const f of piece.faces)
          if (f.color) f.color = def.colors[state[def.cellAt(f.n, V.mean(f.pts))]] || def.unpainted || UNPAINTED;
    };
    return def;
  };

  // The same turns as shuffles of the sticker string, for solvers.
  // table[name][count][i] is the cell whose sticker ends up in cell i. A count is left out
  // if it does not bring stickers to where stickers were: an Ivy cube looks different after
  // a quarter turn of the whole cube.
  RC.turnTable = function (def) {
    const solved = new RC.Puzzle(def), table = {};
    for (const [name, t] of Object.entries(def.turns)) {
      const thirds = Math.abs(Math.abs(t.angle) - (2 * Math.PI) / 3) < 1e-6;
      table[name] = {};
      for (const count of thirds ? [1, -1] : [1, 2, -1]) {
        const from = [];
        for (const piece of solved.pieces) {
          const r = solved.isInTurn(piece, name) ? M.rotation(t.axis, t.angle * count) : M.identity();
          for (const f of piece.faces) {
            if (!f.color) continue;
            const at = V.mean(f.pts);
            from[def.cellAt(M.apply(r, f.n), M.apply(r, at))] = def.cellAt(f.n, at);
          }
        }
        if (def.cells.every((_, i) => from[i] !== undefined)) table[name][count] = from;
      }
    }
    return table;
  };
})(globalThis);
