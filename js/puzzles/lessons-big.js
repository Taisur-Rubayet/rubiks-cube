// Lessons for the 4x4, 5x5 and Megaminx. The format is described in cube3-lesson.js.
(function (root) {
  const RC = (root.RC = root.RC || {});

  const CENTRES = [..."URFDLB"];
  const FIRST_LAYER = ["UR", "UF", "UL", "UB", "URF", "UFL", "ULB", "UBR"];
  const TWO_LAYERS = [...FIRST_LAYER, "FR", "FL", "BL", "BR"];
  const YELLOW_TOPS = ["Dr", "Df", "Dl", "Db"];
  const ALL_EDGES = ["UR", "UF", "UL", "UB", "FR", "FL", "BL", "BR", "DR", "DF", "DL", "DB"];
  const ALL_CORNERS = ["URF", "UFL", "ULB", "UBR", "DFR", "DLF", "DBL", "DRB"];

  const PAIR = "Uw' R U R' F R' F' R Uw", FLIP = "R U R' F R' F' R";
  const PARITY = "Rw' U2 Lw F2 Lw' F2 Rw2 U2 Rw U2 Rw' U2 F2 Rw2 F2";
  const SWAP = "Rw2 F2 U2 Rw2 R2 U2 F2 Rw2";

  const SIDES = { title: "Sides", rows: [["U", "Up, the top layer"], ["D", "Down, the bottom layer"], ["R", "Right side"], ["L", "Left side"], ["F", "Front"], ["B", "Back"]] };
  const TWO_AT_ONCE = { title: "Two layers at once", text: "A small w means wide: the side and the layer next to it turn together.", rows: [["Rw", "Right side, two layers"], ["Lw", "Left side, two layers"], ["Uw", "Top, two layers"]] };
  const WHOLE = { title: "The whole cube", text: "These change how you hold it. Nothing gets mixed up.", rows: [["y", "Round, the same side stays on top"], ["x", "Over, away from you"], ["z", "Onto its side"]] };
  const NOTATION = "Each letter is one side of the cube as you hold it. A letter alone is a quarter turn clockwise, as if you were looking straight at that side. A ′ after it means anticlockwise, and a 2 means half way round.";
  const AS_3X3 = ["Open the 3x3 page", "learn.html?puzzle=cube3#cross"];

  // ---- 4x4 ----

  RC.cube4Lesson = {
    title: "Learn the 4x4",
    intro: "A 4x4 is turned into a 3x3 first: you build the centres, then join the edges in pairs. After that you only need what you know from the 3x3, and two fixes for cases a 3x3 never has. Tap a row and it plays on the cube.",
    hold: "z2",
    always: CENTRES,
    parts: {
      title: "Parts of the cube",
      text: "There are 56 pieces of three kinds. No centre is fixed, so the cube does not tell you which side is which colour. You have to know it: white is opposite yellow, green opposite blue, and red opposite orange. With white on top and green in front, red is on the right.",
      demos: [
        { name: "24 centre pieces", text: "One colour each, four for every side.", show: [], upright: true },
        { name: "24 edge pieces", text: "Two colours each. There are two of every kind, and they belong next to each other.", show: ALL_EDGES, upright: true },
        { name: "8 corners", text: "The same as on a 3x3.", show: ALL_CORNERS, upright: true },
      ],
    },
    notation: { title: "How turns are written", text: NOTATION, groups: [SIDES, TWO_AT_ONCE, WHOLE] },
    stagesTitle: "Solve it in six stages",
    stages: [
      {
        id: "first-centres", title: "White and yellow centres",
        text: [
          "Join two white pieces into a bar. Make a second white bar, and put the two together. Nothing else matters yet, so you can turn freely.",
          "Then build the yellow centre on the opposite side in the same way. When you turn a white bar out of the way, always turn it back.",
        ],
        demos: [
          { name: "Join two bars", text: "One bar is in front, one on top. The wide turn lifts the front bar next to the other, U2 makes room, and the wide turn back restores the rest.", moves: "Rw U2 Rw'" },
          { name: "Swap a single piece", text: "Swaps one piece of the front with one of the top.", moves: "Rw U Rw'" },
        ],
      },
      {
        id: "other-centres", title: "The other four centres",
        text: [
          "Hold white on the left and yellow on the right. The four sides between them are left. Build bars and join them as before.",
          "Think about the order of the colours before you start a side. Going round to the right from green comes red, then blue, then orange, when white is on top.",
          "The last two centres finish together. The two moves above do both of them, and leave the other four centres as they were.",
        ],
        demos: [],
      },
      {
        id: "pair-edges", title: "Join the edges in pairs",
        text: [
          "Find two edge pieces with the same two colours. Bring one to the front left and the other to the front right, by turning only whole sides. The centres stay whole.",
          "Look at their heights. They must be equally high, both in the upper half or both in the lower half, and show the same colour in front.",
          "Do this until all twelve edges are pairs. It works for the last two edges as well.",
        ],
        demos: [
          { name: "Equally high", text: "Joins the pair. Uw′ shifts the upper half of the cube, the turns in the middle turn the front right edge over, and Uw shifts back.", moves: PAIR, show: ["FL", "FR"] },
          { name: "One high, one low", text: "Flips the edge at the front right first. Then they are equally high.", moves: FLIP, after: PAIR, show: ["FL", "FR"] },
        ],
      },
      {
        id: "as-3x3", title: "Solve it like a 3x3",
        text: ["The four centre pieces count as one centre, and each pair as one edge. Turn only whole sides from now on. The stages are the same as on the 3x3: white cross, corners, middle layer, yellow cross, yellow edges, yellow corners.", "Two things can go wrong that a 3x3 cannot do. They are the next two stages. Skip them if you do not meet them."],
        more: AS_3X3,
        demos: [],
      },
      {
        id: "one-flipped", title: "One pair is flipped",
        text: ["You see it at the yellow cross. A 3x3 has none, two or four yellow edges facing up. If you have one or three, one pair is flipped. This is called parity. It is not your mistake: it happens on every second cube."],
        demos: [{ name: "Flip the front pair", text: "Hold a pair that does not face up in front. Afterwards go on with the yellow cross. Some corners and side pairs move too, but they are not placed yet anyway.", moves: PARITY, show: [...TWO_LAYERS, ...YELLOW_TOPS] }],
      },
      {
        id: "two-swapped", title: "Two pieces are swapped",
        text: ["You see it at the yellow corners. The yellow edges match, but either two corners are in their place and the other two are swapped, or none is, however often you do the algorithm. You never get exactly one. On a 3x3 that is impossible.", "Do the algorithm below once. It swaps two edges. Match the yellow edges again as before, and then the corners will work."],
        demos: [{ name: "Swap the front and the back pair", text: "Rw2 R2 in the middle turns only the inner layer.", moves: SWAP, show: [...ALL_EDGES, ...ALL_CORNERS] }],
      },
    ],
  };

  // ---- 5x5 ----

  RC.cube5Lesson = {
    title: "Learn the 5x5",
    intro: "A 5x5 is solved like a 4x4: build the centres, join the edges, then solve it as a 3x3. It takes longer, but there is only one special case. Tap a row and it plays on the cube.",
    hold: "z2",
    always: CENTRES,
    parts: {
      title: "Parts of the cube",
      text: "There are 98 pieces. The middle piece of each side never moves, so it tells you the colour of that side.",
      demos: [
        { name: "6 fixed centres and 48 pieces around them", text: "One colour each. A centre is a block of three by three.", show: [], upright: true },
        { name: "36 edge pieces", text: "Three of every kind: one in the middle and one on each side of it.", show: ALL_EDGES, upright: true },
        { name: "8 corners", text: "The same as on a 3x3.", show: ALL_CORNERS, upright: true },
      ],
    },
    notation: {
      title: "How turns are written", text: NOTATION,
      groups: [SIDES, TWO_AT_ONCE, { title: "The middle slice", rows: [["M", "Slice between left and right"]] }, WHOLE],
    },
    stagesTitle: "Solve it in five stages",
    stages: [
      {
        id: "first-centres", title: "White and yellow centres",
        text: [
          "Work with bars of three. Make the bar through the middle of the white side first. Then make another bar on a different side, and put it next to the first. Then the third.",
          "Do the same for yellow on the opposite side. When you turn a white bar out of the way, always turn it back.",
          "Inside a centre there are two kinds of pieces: corner pieces, and middle pieces that touch the fixed one. One kind can never take the place of the other.",
        ],
        demos: [{ name: "Put a bar in its place", text: "The bar in front goes up, U2 makes room, and the wide turn back restores the rest.", moves: "Rw U2 Rw'" }],
      },
      {
        id: "other-centres", title: "The other four centres",
        text: ["Hold white on the left and yellow on the right, and build the four sides between them from bars in the same way.", "At the end a few pieces may be left on two sides. Hold those sides on top and in front. These two change one piece of each and nothing else in the centres."],
        demos: [
          { name: "Swap two corner pieces", text: "Turn the top and the front first, so that the two pieces are where the picture shows them.", moves: "Rw U Lw' U' Rw' U Lw U'" },
          { name: "Swap two middle pieces", text: "The same idea with the middle slice.", moves: "M' U Rw R' U' M U R Rw'" },
        ],
      },
      {
        id: "join-edges", title: "Join the edges in threes",
        text: [
          "Take an edge and look at its middle piece. Find an outer piece with the same two colours. By turning only whole sides, bring the edge to the front left, with the place for the new piece high, and the outer piece to the front right.",
          "The new piece must be low there, and show the same colour in front as the middle piece. If it is high, flip its edge first. If the place for it is low, do it the other way round: hold the edge at the front right, and the new piece high at the front left.",
          "One turn of this often joins something on the other edge too.",
        ],
        demos: [
          { name: "The piece is low at the front right", text: "The high outer piece at the front left and the low one at the front right change places. Everything in the centres comes back.", moves: PAIR, show: ["FL", "FR"] },
          { name: "The piece is high at the front right", text: "Flips that edge first. Then the piece is low.", moves: FLIP, after: PAIR, show: ["FL", "FR"] },
        ],
      },
      {
        id: "last-edge", title: "The last edge",
        text: ["Sometimes eleven edges are done, and in the last one the two outer pieces are flipped. Nothing is left to swap them with. This is called parity, and it happens on every second cube."],
        demos: [{ name: "Flip the outer pieces", text: "Hold that edge at the top in front. Some whole edges and corners move too. That does not matter yet.", moves: PARITY, show: ALL_EDGES }],
      },
      {
        id: "as-3x3", title: "Solve it like a 3x3",
        text: ["Each centre is now one colour and each edge is one piece of three. Turn only whole sides, and follow the stages of the 3x3 from the white cross on. Nothing special can happen here."],
        more: AS_3X3,
        demos: [],
      },
    ],
  };

  // ---- Megaminx ----

  const mega = RC.megaminx;
  // The letters of the pieces at some places when the puzzle is held another way.
  const heldAs = (hold, places) => {
    const p = new RC.Puzzle(mega);
    p.parse(hold).forEach((m) => p.apply(m));
    const s = mega.facelets(p);
    return places.map((place) => mega.find(place).map((i) => s[i]).join(""));
  };
  const WHITE_UP = "o y' o2", WHITE_LOW = "o' y"; // white on top, white at the lower right
  const white = (list) => heldAs(WHITE_LOW, list);
  const WHITE_EDGES = ["SF", "SR", "ST", "SD", "SY"], WHITE_CORNERS = ["SFR", "SRT", "STD", "SDY", "SYF"];
  const BELOW = mega.nameOf.filter((n) => n.length > 1 && !n.includes("U"));
  const TOP_EDGES = ["UF", "UR", "UP", "UQ", "UL"], TOP_CORNERS = ["UFR", "URP", "UPQ", "UQL", "ULF"];
  const TOPS = TOP_EDGES.map((e) => "U" + e[1].toLowerCase());
  const CROSS = "F R U R' U' F'", EDGES = "R U R' U R U2' R'", CORNERS = "R U2' L' U2 R' U2' L U2";
  const TWIST = "R' DR' R DR", TWIST_2 = `${TWIST} ${TWIST}`, TWIST_4 = `${TWIST_2} ${TWIST_2}`;

  RC.megaminxLesson = {
    title: "Learn the Megaminx",
    intro: "A Megaminx has twelve sides, but almost everything on it is a move from the 3x3. You fill it from white upwards with the same two moves, and only the last side needs algorithms. Tap a row and it plays.",
    always: Object.keys(mega.colors),
    parts: {
      title: "Parts of the Megaminx",
      text: "There are 62 pieces. The colours here are common ones, but yours may differ. Look at the centres of your own puzzle: they never move, and they decide the colour of each side.",
      demos: [
        { name: "12 centres", text: "One colour each.", show: [] },
        { name: "30 edges", text: "Two colours each.", show: mega.nameOf.filter((n) => n.length === 2) },
        { name: "20 corners", text: "Three colours each.", show: mega.nameOf.filter((n) => n.length === 3) },
      ],
    },
    notation: {
      title: "How turns are written",
      text: "Hold it with one side flat on top and one side facing you. A letter alone is one fifth of a turn clockwise, as if you were looking straight at that side. A ′ after it means anticlockwise, and a 2 means two fifths.",
      groups: [
        { title: "Sides", rows: [["U", "The top"], ["F", "Front"], ["R", "Upper right"], ["L", "Upper left"], ["DR", "Lower right, below F and R"], ["DL", "Lower left, below F and L"]] },
        { title: "The whole puzzle", text: "This changes how you hold it. Nothing gets mixed up.", rows: [["y", "Round, the same side stays on top"]] },
      ],
    },
    stagesTitle: "Solve it in eight stages",
    stages: [
      {
        id: "star", title: "White star",
        text: ["Hold white on top. Bring the five white edges around it, each next to the centre that has its other colour. It is like the cross of a 3x3 with five arms.", "If an arm is above the wrong centre, take it out, turn the top, and put it back."],
        demos: [
          { name: "White edge at the front right", text: "White faces you, so one turn of the right side brings it up.", moves: "R", hold: WHITE_UP, show: heldAs(WHITE_UP, TOP_EDGES) },
          { name: "In its place, but flipped", text: "Take it out to the right, make room, and bring it back up.", moves: "F U' R U", hold: WHITE_UP, show: heldAs(WHITE_UP, TOP_EDGES) },
        ],
      },
      {
        id: "white-corners", title: "White corners",
        text: [
          "Now hold the puzzle so that white is at the lower right, below F and R. The top is a side you have not started.",
          "Find a white corner and bring it into the top layer. Turn the top until it is at the front right, above its place. It belongs between the two centres that have its other colours. Then see where white faces.",
          "These are the three moves of the 3x3.",
        ],
        demos: [
          { name: "White faces right", text: "In from the right.", moves: "R U R'", hold: WHITE_LOW, show: white([...WHITE_EDGES, "SFR"]) },
          { name: "White faces you", text: "In from the front.", moves: "F' U' F", hold: WHITE_LOW, show: white([...WHITE_EDGES, "SFR"]) },
          { name: "White faces up", text: "The first four turns make white face right.", moves: "R U2 R' U' R U R'", hold: WHITE_LOW, show: white([...WHITE_EDGES, "SFR"]) },
        ],
      },
      {
        id: "edges-between", title: "Edges above the white corners",
        text: ["Each white corner has one edge standing on it. Hold the gap at the front right, find its edge, and bring it into the top layer. Turn the top until the side colour of the edge matches the centre below it."],
        demos: [
          { name: "The edge goes down to the right", text: "It is above the front centre, and its top colour belongs to the right side.", moves: "U R U' R' U' F' U F", hold: WHITE_LOW, show: white([...WHITE_EDGES, ...WHITE_CORNERS, "FR"]) },
          { name: "The edge goes down to the left", text: "The same thing in the mirror.", moves: "U' L' U L U F U' F'", hold: WHITE_LOW, show: white([...WHITE_EDGES, ...WHITE_CORNERS, "FL"]) },
        ],
      },
      {
        id: "upwards", title: "Work your way up",
        text: [
          "Fill the rest in the same way, until only the side opposite white is left. There is nothing new to learn here: every gap is a corner, or the edge that stands on it.",
          "For each gap, hold the puzzle so that the gap is at the front right, everything finished is below, and an unfinished side is on top. Put in the corner first, then the edge above it.",
          "The place on top must still be free. So finish the gaps around one side before you go on to the next, and leave the side opposite white for the end.",
        ],
        demos: [
          { name: "A corner", text: "The move is the same wherever you are on the puzzle.", moves: "R U R'", show: ["DS", "ST", "SY", "FS", "RS", "DST", "DSY", "SFR"] },
          { name: "The edge on it", text: "", moves: "U R U' R' U' F' U F", show: ["DS", "ST", "SY", "FS", "RS", "DST", "DSY", "SFR", "FR"] },
        ],
      },
      {
        id: "last-star", title: "Last star",
        text: ["Hold the last side on top. Look only at its five edges. An even number of them does not face up: none, two or four. There is one algorithm."],
        demos: [
          { name: "Two wrong, with a right one between them", text: "Hold the wrong ones at the front and the back right. Once is enough.", moves: CROSS, show: [...BELOW, ...TOPS] },
          { name: "Two wrong next to each other", text: "Hold them at the front and the right. You get the case above.", moves: CROSS, after: CROSS, show: [...BELOW, ...TOPS] },
          { name: "Four wrong", text: "Hold the right one at the back left. You get two wrong ones with a right one between them.", moves: CROSS, after: `y2 ${CROSS} y2'`, show: [...BELOW, ...TOPS] },
        ],
      },
      {
        id: "last-edges", title: "Place the last edges",
        text: [
          "The algorithm moves three edges round: right to back right, back right to back left, back left to right. The ones at the front and the left stay.",
          "Turn the top until one edge matches its centre. Now get one of its neighbours right too. Hold the matching edge at the front or at the left, so that the edge you need and its place are both among the three that move, and do the algorithm once or twice. If neither way works, do it once and look again.",
          "Then hold those two at the front and the left. Do the algorithm once or twice more, and all five match.",
        ],
        demos: [{ name: "Three edges are left", text: "The front and the left one match. If the other three are still wrong afterwards, do it again.", moves: EDGES, show: [...BELOW, ...TOP_EDGES] }],
      },
      {
        id: "last-corners", title: "Place the last corners",
        text: [
          "The edges stay from here on. It does not matter yet if a corner is twisted. This algorithm moves three corners round: front right to right, right to back, back to front right. The two on the left stay.",
          "Choose any corner. Hold the puzzle so that the corner and its place are both among the three that move, and do the algorithm once or twice.",
          "Then do the same for a neighbour of it, with the right one held at the front left or the back left. If neither way works, do it once and look again.",
          "When two neighbours are right, hold them on the left. Do it once or twice more, and all five are right.",
        ],
        demos: [{ name: "Three corners are left", text: "The two on the left are right.", moves: CORNERS, show: [...BELOW, ...TOP_EDGES, ...TOP_CORNERS] }],
      },
      {
        id: "twist-corners", title: "Twist the last corners",
        text: [
          "Hold a corner that needs twisting at the front right. Repeat R′ DR′ R DR until its top colour faces up. That takes two or four times.",
          "Then turn only the top to bring the next one to the front right, and do the same. Do not turn the whole puzzle.",
          "The lower part gets mixed up while you do this. That is normal. It comes back when the last corner is done.",
        ],
        demos: [{ name: "Two corners to twist", text: "Two times for the first, U to bring the next, four times for that one, then U′ to line up the top.", moves: `${TWIST_2} U ${TWIST_4} U'` }],
      },
    ],
  };
})(globalThis);
