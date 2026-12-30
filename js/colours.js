// Works out which colour each sticker has from what a camera saw. No page, runs in Node.
//
// Lamps tint everything, and red and orange are close, so no sticker is judged alone. All of
// them are sorted together: a cube has equally many of each colour, and every group should be
// alike. After that the rules of the puzzle settle the last doubts.
(function (root) {
  const RC = (root.RC = root.RC || {});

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

  // seen: { cell number: [r, g, b] }, some or all stickers.
  // check: the puzzle's own check. Without it nothing is corrected.
  // Returns { state, turned }: turned lists the sides that were held a quarter or half turn off.
  RC.readColours = function (def, seen, check) {
    const cells = Object.keys(seen).map(Number), letters = Object.keys(def.colors), fixed = new Set(def.fixed || []);
    const each = def.solved.length / letters.length;
    const look = cells.map((i) => feel(seen[i]));
    const empty = [...def.solved].map((c, i) => (fixed.has(i) ? c : "."));
    if (!cells.length) return { state: empty.join(""), turned: [] };

    let best = null;
    for (const lamp of LAMPS) {
      const known = letters.map((c) => feel(fromHex(def.colors[c]).map((v, k) => Math.min(255, v * lamp[k]))));
      let centres = known, given, cost;
      for (let round = 0; round < 12; round++) {
        cost = cells.map((cell, i) => letters.map((c, k) => (fixed.has(cell) && def.solved[cell] !== c ? 1e3 : apart(look[i], centres[k]) ** 2)));
        const next = match(cost.map((row) => row.flatMap((c) => Array(each).fill(c)))).map((k) => Math.floor(k / each));
        if (given && next.every((k, i) => k === given[i])) break;
        given = next;
        centres = letters.map((_, k) => {
          const own = look.filter((_, i) => given[i] === k);
          return own.length ? middle(own) : known[k];
        });
      }
      const spread = given.reduce((sum, k, i) => sum + cost[i][k], 0);
      const strange = centres.reduce((sum, c, k) => sum + apart(c, known[k]) ** 2, 0);
      const score = spread + 0.3 * strange;
      if (!best || score < best.score) best = { score, given, cost };
    }

    const write = (given) => {
      const s = [...empty];
      cells.forEach((cell, i) => (s[cell] = letters[given[i]]));
      return s.join("");
    };
    const state = write(best.given);
    if (!check || cells.length < def.solved.length || check(state).valid) return { state, turned: [] };
    return heldRight(def, state, check) || swapped(best, write, check) || { state, turned: [] };
  };

  // Maybe a side was held turned. Only if exactly one way of turning sides back gives a cube
  // that can exist, and only where fixed centres say which side is which.
  function heldRight(def, state, check) {
    if (!def.fixed) return null;
    const by = Object.fromEntries(def.sides.map(({ id }) => {
      const own = def.cells.flatMap((c, i) => (c.side === id ? [i] : []));
      const quarter = (list) => list.map((_, k) => list[(2 - (k % 3)) * 3 + Math.floor(k / 3)]);
      const ways = [own];
      while (ways.length < 4) ways.push(quarter(ways.at(-1)));
      return [id, ways];
    }));
    const sides = def.sides.map((s) => s.id), found = [];
    for (let n = 1; n < 4 ** sides.length && found.length < 2; n++) {
      const s = [...state], turned = [];
      sides.forEach((id, k) => {
        const w = Math.floor(n / 4 ** k) % 4;
        if (!w) return;
        turned.push(id);
        by[id][0].forEach((cell, j) => (s[cell] = state[by[id][w][j]]));
      });
      const next = s.join("");
      if (next !== state && check(next).valid && !found.some((f) => f.state === next)) found.push({ state: next, turned });
    }
    return found.length === 1 ? found[0] : null;
  }

  // Maybe two stickers, or two pairs, got each other's colour. Tries the likeliest first.
  function swapped({ given, cost }, write, check) {
    const pairs = [];
    given.forEach((a, i) => given.forEach((b, j) => {
      if (j > i && a !== b) pairs.push({ i, j, more: cost[i][b] + cost[j][a] - cost[i][a] - cost[j][b] });
    }));
    pairs.sort((p, q) => p.more - q.more);
    const doubtful = pairs.filter((p) => p.more < 0.02);
    const few = doubtful.slice(0, 40), tries = doubtful.slice(0, 300).map((p) => ({ list: [p], more: p.more }));
    few.forEach((p, k) => few.slice(k + 1).forEach((q) => {
      if (![q.i, q.j].some((x) => x === p.i || x === p.j)) tries.push({ list: [p, q], more: p.more + q.more });
    }));
    tries.sort((p, q) => p.more - q.more);
    for (const { list } of tries) {
      const next = [...given];
      for (const { i, j } of list) [next[i], next[j]] = [next[j], next[i]];
      const state = write(next);
      if (check(state).valid) return { state, turned: [] };
    }
    return null;
  }
})(globalThis);
