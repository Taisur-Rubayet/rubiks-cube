// Puzzle state and notation. Nothing here draws, so it also runs in Node.
//
// A definition is:
//   solids     pieces, usually from cutSolid. home is a piece's centre if it is not the
//              middle of its faces; core marks a piece with no stickers that must be drawn
//   turns      { name: { axis, angle, lo, hi } }: turns pieces whose centre lies
//              between lo and hi along the axis
//   dragTurns  names a drag on the puzzle may use
//   parse, format   only for a puzzle with its own way of writing turns (the Square-1)
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M } = RC;

  class Puzzle {
    constructor(def) {
      this.def = def;
      this.pieces = def.solids
        .filter((s) => s.core || s.faces.some((f) => f.color))
        .map((s) => ({
          faces: s.faces.map((f) => ({ ...f })), // own copies, so a puzzle can be repainted
          home: s.home || V.mean(s.faces.map((f) => V.mean(f.pts))),
          rot: M.identity(),
        }));
    }

    reset() {
      for (const p of this.pieces) p.rot = M.identity();
    }

    // A move is { name, count }, where count is in quarter (or base) turns and may be negative.
    angleOf(move) {
      return this.def.turns[move.name].angle * move.count;
    }

    isInTurn(piece, name) {
      const t = this.def.turns[name];
      const at = V.dot(M.apply(piece.rot, piece.home), t.axis);
      return at > t.lo && at < t.hi;
    }

    piecesIn(name) {
      return this.pieces.filter((p) => this.isInTurn(p, name));
    }

    apply(move) {
      const r = M.rotation(this.def.turns[move.name].axis, this.angleOf(move));
      for (const p of this.piecesIn(move.name)) p.rot = M.mul(r, p.rot);
    }

    // Every coloured face where it is now: { color, n, at }
    stickers() {
      return this.pieces.flatMap((p) =>
        p.faces.filter((f) => f.color).map((f) => ({
          color: f.color,
          n: M.apply(p.rot, f.n),
          at: M.apply(p.rot, V.mean(f.pts)),
        }))
      );
    }

    // Solved when stickers that face the same way share a colour, however the puzzle is held.
    isSolved() {
      const seen = [];
      for (const s of this.stickers()) {
        const side = seen.find((o) => V.dot(o.n, s.n) > 0.999);
        if (!side) seen.push(s);
        else if (side.color !== s.color) return false;
      }
      return true;
    }

    // "R U2 F'" -> moves. Throws an Error naming the first token it cannot read.
    parse(text) {
      if (this.def.parse) return this.def.parse(text);
      const tokens = text.replace(/[’‘`′]/g, "'").replace(/[(),]/g, " ").trim().split(/\s+/).filter(Boolean);
      return tokens.map((token) => {
        const m = /^([A-Z]{2}|[A-Za-z]w?)([23]?)('?)$/.exec(token);
        const name = m && (this.def.aliases[m[1]] || m[1]);
        if (!m || !Object.hasOwn(this.def.turns, name)) throw new Error(token);
        return { name, count: (Number(m[2]) || 1) * (m[3] ? -1 : 1) };
      });
    }
  }

  const invert = (move) => ({ name: move.name, count: -move.count });

  const format = (move) => {
    const n = Math.abs(move.count);
    return move.name + (n > 1 ? n : "") + (move.count < 0 ? "'" : "");
  };

  Object.assign(RC, { Puzzle, invert, format });
})(globalThis);
