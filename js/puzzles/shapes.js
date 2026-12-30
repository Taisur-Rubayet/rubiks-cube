// Three puzzles that are a 3x3 inside and something else outside: the same cuts and turns, but
// through a block that sits off-centre (Mirror) or askew (Fisher and Axis).
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M, cube3 } = RC;

  // The pieces of a block. Each remembers its place in the 3x3 as its home, because its
  // own middle can be anywhere.
  function pieces(block) {
    const out = [];
    const part = (solid, n, k) => {
      if (k > -1) solid = solid && RC.clipSolid(solid, V.scale(n, -1), k === 1 ? -0.5 : 0.5);
      if (k < 1) solid = solid && RC.clipSolid(solid, n, k === -1 ? -0.5 : 0.5);
      return solid;
    };
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      const solid = part(part(part(block, [1, 0, 0], x), [0, 1, 0], y), [0, 0, 1], z);
      if (solid) out.push({ ...solid, home: [x, y, z] });
    }
    return out;
  }

  const turned = (block, r) => ({
    faces: block.faces.map((f) => ({ ...f, pts: f.pts.map((p) => M.apply(r, p)), n: M.apply(r, f.n) })),
  });
  const turnedSides = (r) => cube3.sides.map((s) => ({ ...s, n: M.apply(r, s.n), right: M.apply(r, s.right), down: M.apply(r, s.down) }));

  function shape(key, name, block, more) {
    return RC.definePuzzle({
      key, name,
      colors: cube3.colors,
      colorNames: cube3.colorNames,
      solids: pieces(block),
      turns: cube3.turns,
      aliases: cube3.aliases,
      sides: cube3.sides,
      dragTurns: [..."URFDLB"],
      placeOf: (home) => home.map((k, i) => (k ? (k > 0 ? "RUF" : "LDB")[i] : "")).join(""),
      pill: true,
      radius: 2.6,
      ...more,
    });
  }

  // ---- Mirror cube: all one colour, every side its own thickness ----
  const OUT = { D: 0.95, L: 1.15, B: 1.35, F: 1.65, R: 1.85, U: 2.05 }; // from the middle to each side
  const GOLD = Object.fromEntries([..."URFDLB"].map((f) => [f, "#dba520"]));
  const block = RC.box(1, 1, 1, GOLD);
  const stretch = (p) => p.map((v, i) => v * OUT[v > 0 ? "RUF"[i] : "LDB"[i]]);
  RC.mirror = shape("mirror", "Mirror cube", { faces: block.faces.map((f) => ({ ...f, pts: f.pts.map(stretch) })) }, {
    colors: GOLD,
    colorNames: Object.fromEntries([..."URFDLB"].map((f) => [f, "Gold"])),
    focus: [0.35, 0.55, 0.15],
    radius: 2.85,
    mixed: { focus: [0.1, 0.18, 0.05], radius: 3.4 }, // long pieces stick out in any direction
    labels: cube3.sides.map(({ id, n }) => ({ text: id, n, at: V.scale(n, OUT[id] + 0.02) })),
  });

  // ---- Fisher cube: the block is turned an eighth about the upright axis ----
  const EIGHTH = M.rotation([0, 1, 0], -Math.PI / 4), EDGE = 1.5 * Math.SQRT2;
  RC.fisher = shape("fisher", "Fisher cube", turned(RC.box(1.5, 1.5, 1.5, cube3.colors), EIGHTH), {
    look: { yaw: -0.3 }, // more from the front, so that both sides next to the F edge show
   
    sides: turnedSides(EIGHTH),
    labels: cube3.sides.map(({ id, n }) => ({ text: id, n, at: V.scale(n, (n[1] ? 1.5 : EDGE) + 0.04) })),
  });

  // ---- Axis cube: the block is turned a sixth about a line through two corners ----
  const SIXTH = M.rotation(V.norm([1, 1, 1]), Math.PI / 3);
  RC.axis = shape("axis", "Axis cube", turned(RC.box(1.5, 1.5, 1.5, cube3.colors), SIXTH), {
    sides: turnedSides(SIXTH),
    labels: cube3.sides.map(({ id, n }) => ({ text: id, n, at: V.scale(n, 2.45) })),
  });
})(globalThis);
