// The 3x3 lesson: what the Learn page says and what its 3D cube shows.
//
// A demo is:
//   name, text   what it is, and when to use it
//   moves        what plays. The cube starts so that moves, then after, would solve it.
//   after        the rest of the solve from there (not shown)
//   show         pieces in colour, by colour letters; the rest is grey. A small letter
//                greys that one sticker: "Dr" shows only the yellow of the yellow-red edge.
//   upright      white on top, as when entering a cube. Otherwise yellow is on top.
//   hold         turns of the whole puzzle for this demo, in place of the lesson's own hold
//
// A stage can also have more: [text, address], a link below its words.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { cube3, Puzzle, invert } = RC;

  const WHITE_EDGES = ["UR", "UF", "UL", "UB"];
  const WHITE_CORNERS = ["URF", "UFL", "ULB", "UBR"];
  const MIDDLE = ["FR", "FL", "BL", "BR"];
  const YELLOW_EDGES = ["DR", "DF", "DL", "DB"];
  const YELLOW_CORNERS = ["DFR", "DLF", "DBL", "DRB"];
  const YELLOW_EDGE_TOPS = ["Dr", "Df", "Dl", "Db"];
  const FIRST_LAYER = [...WHITE_EDGES, ...WHITE_CORNERS];
  const TWO_LAYERS = [...FIRST_LAYER, ...MIDDLE];
  const ALL = [...TWO_LAYERS, ...YELLOW_EDGES, ...YELLOW_CORNERS];

  const CROSS = "F R U R' U' F'";
  const EDGE_CYCLE = "R U R' U R U2 R'";
  const CORNER_CYCLE = "U R U' L' U R' U' L";
  const TWIST = "R' D' R D";
  const TWIST_2 = `${TWIST} ${TWIST}`, TWIST_4 = `${TWIST_2} ${TWIST_2}`;
  const LAST_TWISTS = `${TWIST_2} U ${TWIST_4} U'`;

  RC.cube3Lesson = {
    hold: "z2", // how the puzzle is held in the demos: white at the bottom
    always: [..."URFDLB"], // centres are always in colour
    title: "Learn the 3x3",
    intro: "Nine stages take any 3x3 from mixed up to solved. You do not need to know anything first. Tap a row and it plays on the cube.",

    parts: {
      title: "Parts of the cube",
      text: "A 3x3 has 26 pieces of three kinds. A piece never changes kind: an edge can only go where another edge was.",
      demos: [
        { name: "6 centres", text: "One colour each. They never move past each other, so the centre tells you what colour its side will be. White is always opposite yellow, green opposite blue, and red opposite orange.", show: [], upright: true },
        { name: "12 edges", text: "Two colours each. They sit between two corners.", show: [...WHITE_EDGES, ...MIDDLE, ...YELLOW_EDGES], upright: true },
        { name: "8 corners", text: "Three colours each.", show: [...WHITE_CORNERS, ...YELLOW_CORNERS], upright: true },
      ],
    },

    notation: {
      title: "How turns are written",
      text: "Each letter is one side of the cube as you hold it. A letter alone is a quarter turn clockwise, as if you were looking straight at that side. A ′ after it means anticlockwise, and a 2 means half way round.",
      groups: [
        { title: "Sides", rows: [["U", "Up, the top layer"], ["D", "Down, the bottom layer"], ["R", "Right side"], ["L", "Left side"], ["F", "Front"], ["B", "Back"]] },
        { title: "The whole cube", text: "These change how you hold the cube. Nothing gets mixed up.", rows: [["y", "Round, the same side stays on top"], ["x", "Over, following R"], ["z", "On its side, following F"]] },
        { title: "Turns you may meet elsewhere", text: "The nine stages below do not use these.", rows: [["M", "Slice between left and right"], ["E", "Slice between top and bottom"], ["S", "Slice between front and back"], ["r", "Right side with the slice next to it"]] },
      ],
    },

    stagesTitle: "Solve it in nine stages",
    stages: [
      {
        id: "flip", title: "Turn the cube over",
        text: ["White goes to the bottom and yellow on top. It stays like that for the whole solve, so the part you have finished is out of the way below."],
        demos: [{ name: "Turn it over", text: "Keep the same side in front.", moves: "z2", show: ALL, upright: true }],
      },
      {
        id: "daisy", title: "Make a daisy",
        text: [
          "Put the four white edges around the yellow centre with white facing up, like petals. Do not worry about their other colour.",
          "Before you lift an edge, check that the place above it is empty. If a petal is already there, turn the top first.",
        ],
        demos: [
          { name: "White edge in the middle layer", text: "One turn of the side it is on lifts it up.", moves: "R", after: "R2 F2 L2 B2", show: WHITE_EDGES },
          { name: "White edge at the bottom, white facing down", text: "Turn its side half way round.", moves: "F2", after: "R2 F2 L2 B2", show: WHITE_EDGES },
          { name: "White edge on top, white facing sideways", text: "Take it out to the middle layer, make room, then lift it.", moves: "F U' R", after: "R2 F2 L2 B2", show: WHITE_EDGES },
        ],
      },
      {
        id: "cross", title: "White cross",
        text: ["Take one petal at a time. Turn the top until the petal's other colour matches the centre below it, then turn that side half way round. White goes down to the white side."],
        demos: [{ name: "Match, then send it down", text: "The green petal is not above the green centre yet, so the top turns first.", moves: "U F2", after: "R2 L2 B2", show: WHITE_EDGES }],
      },
      {
        id: "corners", title: "White corners",
        text: [
          "Find a corner with white in the top layer. Its other two colours tell you where it belongs: between those two centres. Bring it above that place and hold it at the front right.",
          "Now look at where its white sticker faces.",
          "If no white corner is in the top layer but one at the bottom is wrong, hold that one at the front right and do R U R′. It comes up to the top.",
        ],
        demos: [
          { name: "White faces right", text: "In from the right.", moves: "R U R'", show: [...WHITE_EDGES, "UFL"] },
          { name: "White faces you", text: "In from the front.", moves: "F' U' F", show: [...WHITE_EDGES, "UFL"] },
          { name: "White faces up", text: "The first four turns make white face right. Then it goes in from the right.", moves: "R U2 R' U' R U R'", show: [...WHITE_EDGES, "UFL"] },
        ],
      },
      {
        id: "middle", title: "Middle layer",
        text: [
          "Find an edge in the top layer that has no yellow. Turn the top until its side colour matches the centre below it, and hold that side in front. Its top colour tells you which way it goes.",
          "If every edge on top has yellow but the middle layer is not finished, hold a wrong middle edge at the front right and do the first algorithm. It comes up to the top.",
        ],
        demos: [
          { name: "Top colour matches the right side", text: "The edge goes down to the right.", moves: "U R U' R' U' F' U F", show: [...FIRST_LAYER, "FL"] },
          { name: "Top colour matches the left side", text: "The same thing in the mirror.", moves: "U' L' U L U F U' F'", show: [...FIRST_LAYER, "FR"] },
        ],
      },
      {
        id: "yellow-cross", title: "Yellow cross",
        text: ["Look only at the four yellow edges on top, not at the corners. There is one algorithm. The shape you see tells you how to hold the cube and how many times you need it."],
        demos: [
          { name: "Line", text: "Hold it from left to right. Once is enough.", moves: CROSS, show: [...TWO_LAYERS, ...YELLOW_EDGE_TOPS] },
          { name: "Corner shape", text: "Hold it at the back and the left. You get a line, then do the algorithm again.", moves: CROSS, after: CROSS, show: [...TWO_LAYERS, ...YELLOW_EDGE_TOPS] },
          { name: "Only the centre", text: "Hold it any way. You get the corner shape.", moves: CROSS, after: `U2 ${CROSS} ${CROSS}`, show: [...TWO_LAYERS, ...YELLOW_EDGE_TOPS] },
        ],
      },
      {
        id: "yellow-edges", title: "Match the yellow edges",
        text: ["Turn the top until at least two of the cross's side colours match their centres. If all four match, this stage is done."],
        demos: [
          { name: "Two next to each other match", text: "Hold them at the back and the right. The last U lines everything up.", moves: `${EDGE_CYCLE} U`, show: [...TWO_LAYERS, ...YELLOW_EDGES] },
          { name: "Two opposite each other match", text: "Do it once from any side. Turn the top again, and two next to each other will match.", moves: EDGE_CYCLE, after: `U' ${EDGE_CYCLE}`, show: [...TWO_LAYERS, ...YELLOW_EDGES] },
        ],
      },
      {
        id: "place-corners", title: "Place the yellow corners",
        text: ["Look for a corner that is already between its own three colours. It does not matter if it is twisted."],
        demos: [
          { name: "One corner is in its place", text: "Hold it at the front right. It stays there while the other three move round. If they are still wrong, do it once more.", moves: CORNER_CYCLE, after: LAST_TWISTS, show: ALL },
          { name: "No corner is in its place", text: "Do it once from any side, and one will be.", moves: CORNER_CYCLE, after: `y ${CORNER_CYCLE} ${LAST_TWISTS}`, show: ALL },
        ],
      },
      {
        id: "twist-corners", title: "Twist the yellow corners",
        text: [
          "Hold a corner that needs twisting at the front right. Repeat R′ D′ R D until its yellow faces up. That takes two or four times.",
          "Then turn only the top to bring the next one to the front right, and do the same. Do not turn the whole cube.",
          "The lower layers get mixed up while you do this. That is normal. They come back when the last corner is done.",
        ],
        demos: [{ name: "Two corners to twist", text: "Two times for the first, U to bring the next, four times for that one, then U′ to line up the top.", moves: LAST_TWISTS, show: ALL }],
      },
    ],
  };

  const letters = (piece) => [...piece.toUpperCase()].sort().join("");

  // A solved puzzle with only some pieces in colour. No list means all of them.
  function coloured(def, show, always = []) {
    if (!show) return def.solved;
    const cells = [...def.solved].fill(".");
    def.slots.forEach((slot, i) => {
      const piece = [...always, ...show].find((p) => letters(p) === def.nameOf[i]);
      for (const cell of piece ? slot : []) if (def.placeOf || piece.includes(def.solved[cell])) cells[cell] = def.solved[cell];
    });
    return cells.join("");
  }

  // What a demo needs to play: the colours to paint, the turns that set it up, the turns to show.
  RC.prepareDemo = function (def, lesson, demo) {
    const puzzle = new Puzzle(def);
    const read = (text) => puzzle.parse(text || "");
    const moves = read(demo.moves);
    const before = demo.upright ? [] : [...read(demo.hold || lesson.hold), ...[...moves, ...read(demo.after)].reverse().map(invert)];
    return { cube: coloured(def, demo.show, lesson.always), before, moves };
  };
  RC.cube3Demo = (demo) => RC.prepareDemo(cube3, RC.cube3Lesson, demo);
})(globalThis);
