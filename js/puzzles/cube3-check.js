// Can this 3x3 exist? Takes 54 letters (faces U R F D L B, "." for an empty sticker).
// Works on a half-filled cube too, so mistakes show up while the user is still typing.
(function (root) {
  const RC = (root.RC = root.RC || {});

  // The stickers of each piece, clockwise, starting from the U/D sticker (corners)
  // or the U/D, else F/B, sticker (edges).
  const CORNERS = [
    [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
    [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
  ];
  const EDGES = [
    [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
    [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
  ];
  RC.cube3Slots = { CORNERS, EDGES };
  const home = (cells) => cells.map((i) => "URFDLB"[Math.floor(i / 9)]);
  const rotate = (list, by) => list.map((_, i) => list[(i + by) % list.length]);

  // Every way a real piece could fill the slot: { piece, turned }.
  function fits(slots, got) {
    const found = [];
    slots.forEach((cells, piece) => {
      for (let turned = 0; turned < cells.length; turned++) {
        const want = rotate(home(cells), turned);
        if (got.every((c, i) => c === "." || c === want[i])) found.push({ piece, turned });
      }
    });
    return found;
  }

  function isOdd(order) {
    let odd = false;
    for (let i = 0; i < order.length; i++)
      for (let j = i + 1; j < order.length; j++) if (order[i] > order[j]) odd = !odd;
    return odd;
  }

  // Returns { empty, counts, problems: [{ kind, text, cells }], valid }
  RC.checkCube3 = function (facelets) {
    const names = RC.cube3.colorNames;
    const list = (letters) => {
      const words = letters.map((c) => names[c].toLowerCase());
      return words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1);
    };
    const counts = Object.fromEntries([..."URFDLB"].map((c) => [c, 0]));
    let empty = 0;
    for (const c of facelets) c === "." ? empty++ : counts[c]++;

    const problems = [];
    for (const c of "URFDLB") {
      if (counts[c] > 9)
        problems.push({ kind: "count", cells: [], text: `There are ${counts[c]} ${names[c].toLowerCase()} stickers. A cube has 9 of each colour.` });
    }

    const read = (slots, word) => slots.map((cells) => {
      const got = cells.map((i) => facelets[i]);
      const options = fits(slots, got);
      const known = got.filter((c) => c !== ".");
      if (!options.length) {
        const swapped = known.length === 3 && fits(slots, [got[0], got[2], got[1]]).length;
        problems.push({
          kind: "piece", cells,
          text: swapped
            ? `The ${list(known)} corner has its colours in the wrong order. Two of them are swapped, or one is the wrong colour.`
            : `No ${word} has ${known.length > 1 && new Set(known).size === 1 ? `${names[known[0]].toLowerCase()} more than once` : `${list(known)} together`}.`,
        });
      }
      return known.length === cells.length && options.length ? options[0] : null;
    });
    const findTwins = (slots, placed, word) => slots.forEach((cells, piece) => {
      const at = placed.flatMap((p, slot) => (p && p.piece === piece ? [slot] : []));
      if (at.length > 1)
        problems.push({
          kind: "twin", cells: at.flatMap((slot) => slots[slot]),
          text: `The ${list(home(cells))} ${word} is there ${at.length === 2 ? "twice" : at.length + " times"}. A cube has only one.`,
        });
    });

    const corners = read(CORNERS, "corner"), edges = read(EDGES, "edge");
    findTwins(CORNERS, corners, "corner");
    findTwins(EDGES, edges, "edge");

    // Every piece is real and present once. What is left are the three rules no turn can break.
    if (!empty && !problems.length) {
      const sum = (placed) => placed.reduce((n, p) => n + p.turned, 0);
      if (sum(corners) % 3)
        problems.push({ kind: "twist", cells: [], text: "One corner is twisted in its place. Check the corner stickers. If they all match your cube, a corner on the real cube has been twisted: twist one back by hand." });
      if (sum(edges) % 2)
        problems.push({ kind: "flip", cells: [], text: "One edge is flipped in its place. Check the edge stickers. If they all match your cube, it was put together wrongly: take one edge out and flip it." });
      if (isOdd(corners.map((p) => p.piece)) !== isOdd(edges.map((p) => p.piece)))
        problems.push({ kind: "swap", cells: [], text: "Two pieces have changed places. Check the stickers. If they all match your cube, it was put together wrongly: take out two edges and swap them." });
    }
    return { empty, counts, problems, valid: !empty && !problems.length };
  };
})(globalThis);
