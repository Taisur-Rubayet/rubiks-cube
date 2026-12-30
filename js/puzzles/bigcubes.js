// The 4x4 and 5x5 cube. Every piece is 1 unit wide. Rw is the right side with the slice next to it.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, cube3 } = RC;
  const AXES = Object.fromEntries(cube3.sides.map((s) => [s.id, s.n]));
  const CLOCKWISE = -Math.PI / 2;

  function bigCube(key, name, size) {
    const half = size / 2, turns = {}, words = {};
    const beside = {
      U: ["the top two layers to the left", "the top two layers to the right", "the top two layers half way round"],
      D: ["the bottom two layers to the right", "the bottom two layers to the left", "the bottom two layers half way round"],
      R: ["the two layers on the right upwards", "the two layers on the right downwards", "the two layers on the right half way round"],
      L: ["the two layers on the left downwards", "the two layers on the left upwards", "the two layers on the left half way round"],
      F: ["the front two layers clockwise", "the front two layers anticlockwise", "the front two layers half way round"],
      B: ["the back two layers so their top goes left", "the back two layers so their top goes right", "the back two layers half way round"],
    };
    for (const [f, axis] of Object.entries(AXES)) {
      turns[f] = { axis, angle: CLOCKWISE, lo: half - 1, hi: half };
      turns[f + "w"] = { axis, angle: CLOCKWISE, lo: half - 2, hi: half };
      words[f + "w"] = beside[f];
    }
    for (const [whole, f] of [["x", "R"], ["y", "U"], ["z", "F"]]) turns[whole] = { axis: AXES[f], angle: CLOCKWISE, lo: -half, hi: half };

    if (size % 2) turns.M = { axis: AXES.L, angle: CLOCKWISE, lo: -0.5, hi: 0.5 };

    const planes = [];
    for (let d = 1 - half; d < half; d++) for (const f of "RUF") planes.push({ n: AXES[f], d });

    return RC.definePuzzle({
      key, name, turns, words,
      colors: cube3.colors,
      colorNames: cube3.colorNames,
      solids: RC.cutSolid(RC.box(half, half, half, cube3.colors), planes),
      sides: cube3.sides,
      pill: true,
      labels: [..."URFDLB"].map((text) => ({ text, n: AXES[text], at: V.scale(AXES[text], half + 0.02) })),
      dragTurns: [..."URFDLB"],
      radius: half * 1.74,
    });
  }

  RC.cube4 = bigCube("cube4", "4x4", 4);
  RC.cube5 = bigCube("cube5", "5x5", 5);
})(globalThis);
