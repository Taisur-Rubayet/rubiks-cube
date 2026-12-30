// Works out which colour each sticker has from what a camera saw. No page, runs in Node.
//
// Lamps tint everything, and red and orange are close, so no sticker is judged alone. All of
// them are sorted together: a cube has equally many of each colour, and every group should be
// alike. After that the rules of the puzzle settle the last doubts.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { M } = RC;

  const fromHex = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  // Oklab, where equal distances look equally different. Brightness counts less than colour,
  // because the sides of a cube never get the same light.
  const BRIGHTNESS = 0.45;
  function feel(rgb) {
    const [r, g, b] = rgb.map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4);
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b);
    const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
    const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    return [BRIGHTNESS * (0.2105 * l + 0.7936 * m - 0.0041 * s), 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  }
  // Dark and grey is the plastic between the stickers, or a shadow: it says nothing.
  const isBlank = (rgb) => Math.max(...rgb) < 60 && Math.max(...rgb) - Math.min(...rgb) < 25;
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const middle = (list) => [0, 1, 2].map((k) => {
    const s = list.map((v) => v[k]).sort((a, b) => a - b), h = s.length >> 1;
    return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
  });

  // The cheapest way to give every row its own column (Hungarian method). cost[row][column],
  // with at least as many columns as rows.
  function match(cost) {
    const n = cost.length, m = cost[0].length;
    const u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), row = Array(m + 1).fill(0), way = Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      const least = Array(m + 1).fill(Infinity), used = Array(m + 1).fill(false);
      let j = 0;
      row[0] = i;
      do {
        used[j] = true;
        let step = Infinity, next = 0;
        for (let k = 1; k <= m; k++) {
          if (used[k]) continue;
          const c = cost[row[j] - 1][k - 1] - u[row[j]] - v[k];
          if (c < least[k]) { least[k] = c; way[k] = j; }
          if (least[k] < step) { step = least[k]; next = k; }
        }
        for (let k = 0; k <= m; k++) {
          if (used[k]) { u[row[k]] += step; v[k] -= step; } else least[k] -= step;
        }
        j = next;
      } while (row[j]);
      while (j) { row[j] = row[way[j]]; j = way[j]; }
    }
    const out = [];
    for (let k = 1; k <= m; k++) if (row[k]) out[row[k] - 1] = k - 1;
    return out;
  }

  // Lamps to try when guessing how the colours look, from bluish to yellowish.
  const LAMPS = [[1, 1, 1], [0.85, 0.95, 1.1], [1.1, 0.97, 0.75], [1.15, 0.9, 0.55], [0.6, 0.6, 0.6]];

  // Sorts the stickers into equal groups, one per colour. fixed: cells whose colour is known.
  // Returns { cost, given, score }: cost[i][k] says how badly sticker i fits colour k.
  function group(def, cells, seen, fixed) {
    const look = cells.map((i) => (isBlank(seen[i]) ? null : feel(seen[i])));
    const letters = Object.keys(def.colors), each = def.solved.length / letters.length;
    let best = null;
    for (const lamp of LAMPS) {
      const known = letters.map((c) => feel(fromHex(def.colors[c]).map((v, k) => Math.min(255, v * lamp[k]))));
      let centres = known, given, cost;
      for (let round = 0; round < 12; round++) {
        cost = cells.map((cell, i) => letters.map((c, k) => (fixed.has(cell) && def.solved[cell] !== c ? 1e3 : !look[i] ? MOST / 2 : Math.min(MOST, apart(look[i], centres[k]) ** 2))));
        const next = match(cost.map((row) => row.flatMap((c) => Array(each).fill(c)))).map((k) => Math.floor(k / each));
        if (given && next.every((k, i) => k === given[i])) break;
        given = next;
        centres = letters.map((_, k) => {
          const own = look.filter((l, i) => l && given[i] === k);
          return own.length ? middle(own) : known[k];
        });
      }
      const spread = given.reduce((sum, k, i) => sum + cost[i][k], 0);
      const strange = centres.reduce((sum, c, k) => sum + apart(c, known[k]) ** 2, 0);
      const score = spread + 0.3 * strange;
      if (!best || score < best.score) best = { score, given, cost };
    }
    return best;
  }
  const MOST = 0.05; // no sticker counts more than this, or one bad reading would upset the rest

  // Which cell each sticker comes from when a side was held turned: ways[side][w][cell].
  function waysToHold(def) {
    if (def.waysToHold) return def.waysToHold;
    const ways = {};
    for (const { id, n } of def.sides) {
      const own = def.cells.flatMap((c, i) => (c.side === id ? [i] : []));
      ways[id] = [0, 90, 180, 270, 120, 240].map((deg) => {
        const r = M.rotation(n, (deg * Math.PI) / 180);
        return Object.fromEntries(own.map((i) => [i, def.cellAt(n, M.apply(r, def.cells[i].at))]));
      }).filter((way) => !Object.values(way).includes(-1));
    }
    return (def.waysToHold = ways);
  }

  // Puts real pieces into all the places, as cheaply as the stickers allow. Every piece is there
  // once, so what is known of one sticker helps with the others. Also tries every way the sides
  // may have been held; each turned side has to be worth TURNED.
  const TURNED = 0.02;
  function pieces(def, costOf) {
    const letters = Object.keys(def.colors), ways = waysToHold(def), sides = def.sides.map((s) => s.id);
    const kinds = {}; // places that can swap pieces
    def.slots.forEach((cells, s) => (kinds[cells.length + (def.isTip?.(def.cells[cells[0]]) ? "tip" : "")] ??= []).push(s));
    const fills = {}; // for each kind: every piece, every way round, as colour numbers
    for (const [kind, slots] of Object.entries(kinds)) fills[kind] = slots.map((s) => def.slots[s].map((_, by) => def.slots[s].map((_, i, l) => letters.indexOf(def.solved[l[(i + by) % l.length]]))));
    const cheapest = (cells, turnedTo) => {
      let least = Infinity, how = null;
      for (const colours of turnedTo) {
        let c = 0;
        for (let i = 0; i < cells.length; i++) c += costOf[cells[i]][colours[i]];
        if (c < least) { least = c; how = colours; }
      }
      return [least, how];
    };

    // First a quick look: each place on its own, for each way its sides can be held.
    const base = sides.map((id) => ways[id].length), step = base.map((_, k) => base.slice(0, k).reduce((a, b) => a * b, 1));
    const total = base.reduce((a, b) => a * b, 1), quick = new Float64Array(total);
    for (const [kind, slots] of Object.entries(kinds)) for (const s of slots) {
      const cells = def.slots[s], at = cells.map((i) => sides.indexOf(def.cells[i].side));
      const table = {}; // by the ways of the sides it touches
      for (let n = 0; n < total; n++) {
        let key = 0;
        for (const k of at) key = key * 4 + (Math.floor(n / step[k]) % base[k]);
        table[key] ??= Math.min(...fills[kind].map((f) => cheapest(cells.map((i, j) => ways[sides[at[j]]][key >> (2 * (at.length - 1 - j)) & 3][i]), f)[0]));
        quick[n] += table[key];
      }
    }
    const turnedIn = (n) => sides.filter((_, k) => Math.floor(n / step[k]) % base[k]);
    const order = Array.from(quick, (c, n) => ({ n, c: c + TURNED * turnedIn(n).length })).sort((a, b) => a.c - b.c).slice(0, 5);

    // Then properly, every piece once, for the likeliest few.
    let best = null;
    for (const n of new Set([0, ...order.map((o) => o.n)])) {
      const turned = turnedIn(n), places = [];
      const from = (i) => { const k = sides.indexOf(def.cells[i].side); return ways[sides[k]][Math.floor(n / step[k]) % base[k]][i]; };
      let cost = TURNED * turned.length;
      for (const [kind, slots] of Object.entries(kinds)) {
        const table = slots.map((s) => fills[kind].map((f) => cheapest(def.slots[s].map(from), f)));
        match(table.map((row) => row.map(([c]) => c))).forEach((piece, i) => {
          cost += table[i][piece][0];
          places.push({ kind, piece, cells: def.slots[slots[i]], seen: def.slots[slots[i]].map(from), colours: table[i][piece][1], cost: table[i][piece][0] });
        });
      }
      if (!best || cost < best.cost) best = { cost, turned, places, fills };
    }
    best.write = (changes = []) => {
      const s = [];
      best.places.forEach((p, k) => p.cells.forEach((cell, i) => (s[cell] = letters[(changes.find((c) => c.place === k)?.colours || p.colours)[i]])));
      return s.join("");
    };
    return best;
  }

  // All pieces are real ones, but turns could never bring them there: a piece is the wrong way
  // round, or two were taken for each other. Tries the likeliest changes first.
  const LIKELY = 0.04;
  function repair(def, found, costOf, check) {
    const { places, fills, write } = found, changes = [];
    const price = (p, colours) => p.seen.reduce((sum, cell, i) => sum + costOf[cell][colours[i]], 0) - p.cost;
    const best = (p, piece) => fills[p.kind][piece].map((colours) => ({ colours, more: price(p, colours) }));
    places.forEach((p, a) => {
      for (const { colours, more } of best(p, p.piece)) if (colours !== p.colours) changes.push({ more, list: [{ place: a, colours }] });
      places.forEach((q, b) => {
        if (b <= a || q.kind !== p.kind) return;
        for (const x of best(p, q.piece)) for (const y of best(q, p.piece)) changes.push({ more: x.more + y.more, list: [{ place: a, colours: x.colours }, { place: b, colours: y.colours }] });
      });
    });
    const likely = changes.filter((c) => c.more < LIKELY).sort((x, y) => x.more - y.more), few = likely.slice(0, 40);
    const tries = likely.slice(0, 400);
    few.forEach((x, k) => few.slice(k + 1).forEach((y) => {
      if (x.more + y.more < LIKELY && !x.list.some((c) => y.list.some((d) => c.place === d.place))) tries.push({ more: x.more + y.more, list: [...x.list, ...y.list] });
    }));
    for (const { list } of tries.sort((x, y) => x.more - y.more)) {
      const state = write(list);
      if (check(state).valid) return state;
    }
    return null;
  }

  // seen: { cell number: [r, g, b] }, some or all stickers.
  // check: the puzzle's own check. It is used once all stickers are there.
  // Returns { state, turned, unsure }: turned lists the sides that were held a quarter or half
  // turn off, unsure the cells whose colour did not look like the one they got.
  const UNSURE = 0.012;
  RC.readColours = function (def, seen, check) {
    const cells = Object.keys(seen).map(Number), letters = Object.keys(def.colors), fixed = new Set(def.fixed || []);
    const state = [...def.solved].map((c, i) => (fixed.has(i) ? c : "."));
    if (!cells.length) return { state: state.join(""), turned: [], unsure: [] };
    const read = (seen) => {
      const sorted = group(def, cells, seen, fixed);
      return { sorted, found: check && cells.length === def.solved.length && pieces(def, sorted.cost) };
    };

    let { sorted, found } = read(seen);
    cells.forEach((cell, i) => (state[cell] = letters[sorted.given[i]]));
    if (!found) return { state: state.join(""), turned: [], unsure: [] };

    // With fixed centres the sides can be told apart, so it does not matter if they came in
    // another order than asked for.
    if (def.fixed) {
      const free = group(def, cells, seen, new Set());
      const real = match(def.fixed.map((i) => free.cost[i])).map((k) => letters[k]); // side in the picture -> colour of its centre
      if (real.some((c, k) => c !== def.solved[def.fixed[k]])) {
        const moved = {};
        def.fixed.forEach((centre, k) => {
          const own = (id) => def.cells.flatMap((c, i) => (c.side === id ? [i] : []));
          own(real[k]).forEach((cell, j) => (moved[cell] = seen[own(def.cells[centre].side)[j]]));
        });
        const other = read(moved);
        if (other.found.cost + other.sorted.score + TURNED < found.cost + sorted.score) ({ sorted, found } = other);
      }
    }
    const best = found.write(), final = check(best).valid ? best : repair(def, found, sorted.cost, check) || best;
    const unsure = found.places.flatMap((p) => p.cells.filter((cell, i) => sorted.cost[p.seen[i]][letters.indexOf(final[cell])] > UNSURE));
    return { state: final, turned: found.turned, unsure };
  };
})(globalThis);
