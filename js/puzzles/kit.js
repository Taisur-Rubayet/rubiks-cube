// Shared by the solvers and checkers of the 2x2, Pyraminx, Skewb and Ivy cube.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const tables = new Map();

  function table(def) {
    if (!tables.has(def)) tables.set(def, RC.turnTable(def));
    return tables.get(def);
  }

  // Keeps the sticker string while turns are made, and collects them into explained steps.
  class Solve {
    constructor(def, state) {
      Object.assign(this, { def, s: state, stages: [], moves: [], setup: null });
      this.table = table(def);
      this.reader = new RC.Puzzle(def);
      this.rounds = 0;
    }

    // Turn a count into the shortest one: 1, 2 or -1 for quarter turns, 1 or -1 for thirds.
    shortest(name, count) {
      const size = this.table[name][2] ? 4 : 3, n = ((count % size) + size) % size;
      return n > size / 2 ? n - size : n;
    }

    after(text, s = this.s) {
      for (const m of this.reader.parse(text)) {
        const n = this.shortest(m.name, m.count);
        if (n) s = this.table[m.name][n].map((i) => s[i]).join("");
      }
      return s;
    }

    stage(id, title, goal) {
      this.stages.push({ id, title, goal, steps: [] });
      this.rounds = 0;
    }

    // before holds the puzzle and lines things up; alg is the algorithm itself.
    step(text, focus, before, alg = "") {
      const read = (t) => this.reader.parse(t)
        .map((m) => ({ name: m.name, count: this.shortest(m.name, m.count) })).filter((m) => m.count);
      const first = read(before), moves = [...first, ...read(alg)];
      if (!moves.length) return;
      this.s = this.after(`${before} ${alg}`);
      this.stages.at(-1).steps.push({ text, focus, moves, setup: alg ? first.length : 0 });
    }

    // Colours now at a place: at("DFR") is the letters on its D, F and R sides.
    at(place, s = this.s) {
      return this.def.find(place).map((i) => s[i]).join("");
    }

    round() {
      if (++this.rounds > 14) throw new Error(`No solution in stage ${this.stages.at(-1).id}`);
      return true;
    }
  }

  const same = (a, b) => a.length === b.length && [...a].every((c) => b.includes(c));
  const colourOf = (def, c) => def.colorNames[c].toLowerCase();
  const list = (words) => (words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1));
  // White and yellow first, so a piece is always named the same way.
  const pieceName = (def, letters) => list([...letters].sort((a, b) => /[UD]/.test(b) - /[UD]/.test(a)).map((c) => colourOf(def, c)));

  // Every way of holding the puzzle, as the solved state seen that way.
  function holds(def) {
    if (def.holds) return def.holds;
    const seen = new Set([def.solved]);
    for (const s of seen)
      for (const name of def.wholeTurns) seen.add(table(def)[name][1].map((i) => s[i]).join(""));
    return (def.holds = [...seen]);
  }

  // What the solved puzzle looks like held as it is now, judged by pieces that never move
  // past each other. Undefined if they are not where they can be.
  RC.solvedLike = (def, state, fixed) => holds(def).find((h) => fixed.every((place) => {
    const cells = def.find(place);
    return same(cells.map((i) => state[i]), cells.map((i) => h[i]));
  }));

  RC.isOdd = (order) => order.reduce((odd, a, i) => odd !== (order.slice(i + 1).filter((b) => b < a).length % 2 === 1), false);

  // Which piece sits in each place of one kind, and how far it is turned round.
  RC.placed = (def, state, kind) => {
    const slots = def.slots.filter((_, i) => kind(def.nameOf[i]));
    return slots.map((cells) => {
      for (let piece = 0; piece < slots.length; piece++)
        for (let turned = 0; turned < cells.length; turned++)
          if (cells.every((c, i) => state[c] === def.solved[slots[piece][(i + turned) % cells.length]])) return { piece, turned };
      return null;
    });
  };

  // Finds wrong stickers. kinds: [{ word, is(name) }]. rules(state) looks at a full cube whose
  // pieces are all real, and returns a problem or nothing.
  RC.checkPuzzle = function (def, state, kinds, rules) {
    const counts = Object.fromEntries(Object.keys(def.colors).map((c) => [c, 0]));
    const each = def.solved.length / Object.keys(def.colors).length;
    let empty = 0;
    for (const c of state) c === "." ? empty++ : counts[c]++;
    const problems = [];
    for (const [c, n] of Object.entries(counts))
      if (n > each) problems.push({ kind: "count", cells: [], text: `There are ${n} ${colourOf(def, c)} stickers. This puzzle has ${each} of each colour.` });

    for (const { word, is } of kinds) {
      const slots = def.slots.filter((_, i) => is(def.nameOf[i]));
      const names = slots.map((cells) => cells.map((i) => def.solved[i]));
      const found = slots.map((cells) => {
        const got = cells.map((i) => state[i]);
        const known = got.filter((c) => c !== ".");
        const ways = (g) => names.flatMap((n, piece) => g.map((_, t) => ({ piece, n, t })).filter(({ t }) => g.every((c, i) => c === "." || c === n[(i + t) % n.length])));
        const options = ways(got);
        if (!options.length) {
          const swapped = known.length === 3 && ways([got[0], got[2], got[1]]).length;
          problems.push({
            kind: "piece", cells,
            text: swapped ? `The ${pieceName(def, known)} ${word} has its colours in the wrong order. Two of them are swapped, or one is the wrong colour.`
              : `No ${word} has ${new Set(known).size === 1 ? `${colourOf(def, known[0])} more than once` : `${pieceName(def, known)} together`}.`,
          });
        }
        return known.length === got.length && options.length ? options[0].piece : null;
      });
      names.forEach((n, piece) => {
        const twins = slots.filter((_, i) => found[i] === piece);
        if (twins.length > 1) problems.push({ kind: "twin", cells: twins.flat(), text: `The ${pieceName(def, n)} ${word} is there ${twins.length === 2 ? "twice" : twins.length + " times"}. There is only one.` });
      });
    }
    if (!empty && !problems.length) {
      const problem = rules(state);
      if (problem) problems.push({ cells: [], ...problem });
    }
    return { empty, counts, problems, valid: !empty && !problems.length };
  };

  // ---- The last five centres of the Skewb and leaves of the Ivy cube ----
  // One move, send(X), takes the top one to side X, the one on X to the opposite side, and
  // the one there to the top. now maps each of U F R B L to the side its piece belongs on.
  // Returns [{ to, why, piece }], where why is loosen, park, fetch, both or last.
  const OPPOSITE = { F: "B", B: "F", L: "R", R: "L" };
  RC.sendPlan = function (now, loosen = 2) {
    const plan = (x) => {
      const y = OPPOSITE[x], at = { ...now }, sends = [];
      const where = (piece) => Object.keys(at).find((side) => at[side] === piece);
      const send = (to, why, piece) => {
        const other = OPPOSITE[to];
        [at[to], at[other], at.U] = [at.U, at[to], at[other]];
        sends.push({ to, why, piece, x, y });
      };
      if (at[x] !== x || at[y] !== y) {
        // Park the piece of side y on x, get the piece of x on top, then send both home.
        const from = where(y);
        if (from === y) send(y, "park", y);
        else if (from !== x) {
          if (from !== "U") send(OPPOSITE[from], "fetch", y);
          send(x, "park", y);
        }
        const next = where(x);
        if (next === y) return null; // in the way: another side works
        if (next !== "U") send(OPPOSITE[next], "fetch", x);
        send(x, "both", x);
      }
      if (at.U !== "U") send(at.U, "last", at.U);
      return Object.entries(at).every(([side, piece]) => side === piece) ? sends : null;
    };
    const plans = ["F", "R", "B", "L"].map(plan).filter(Boolean);
    if (!plans.length && loosen) {
      // They are in each other's way on every side. Any one move changes that.
      for (const to of ["F", "R", "B", "L"]) {
        const after = { ...now, [to]: now.U, [OPPOSITE[to]]: now[to], U: now[OPPOSITE[to]] };
        const rest = RC.sendPlan(after, loosen - 1);
        if (rest) plans.push([{ to, why: "loosen", piece: now.U }, ...rest]);
      }
    }
    if (!plans.length) return null;
    return plans.reduce((a, b) => (b.length < a.length ? b : a));
  };

  RC.sendText = function (send, colour, word) {
    const c = (side) => colour[side];
    if (send.why === "loosen") return `The ${word === "leaf" ? "leaves" : word + "s"} are in each other's way, so none can be parked yet. Any move helps. This one sends the top one to the ${c(send.to)} side.`;
    if (send.why === "fetch") return `The ${c(send.piece)} ${word} is needed next. This brings it to the top.`;
    if (send.why === "park") return `Park the ${c(send.piece)} ${word} on the ${c(send.x)} side, opposite its own. It waits there for its partner.`;
    if (send.why === "both") return `The ${c(send.x)} ${word} is on top and the ${c(send.y)} one is parked on the ${c(send.x)} side. This sends both home at once.`;
    return `Only three are left. This sends the ${c(send.piece)} ${word} home from the top, and the other two follow.`;
  };

  Object.assign(RC, { Solve, same, colourOf, pieceName, OPPOSITE_SIDE: OPPOSITE });
})(globalThis);
