// Lessons for the 2x2, Pyraminx, Skewb and Ivy cube. The format is described in cube3-lesson.js.
(function (root) {
  const RC = (root.RC = root.RC || {});

  const TWIST = "R' D' R D", TWIST_2 = `${TWIST} ${TWIST}`, TWIST_4 = `${TWIST_2} ${TWIST_2}`;
  const LAST_TWISTS = `${TWIST_2} U ${TWIST_4} U'`;
  const CYCLE = "U R U' L' U R' U' L";
  const WHOLE_CUBE = { title: "The whole cube", text: "These change how you hold it. Nothing gets mixed up.", rows: [["y", "Round, the same side stays on top"], ["x", "Over, away from you"], ["z", "Onto its side"]] };
  const THIRDS = "A letter alone is one third of a turn clockwise, as if you were looking straight at that corner. A ′ after it means anticlockwise.";

  // ---- 2x2 ----

  const WHITE = ["UFR", "URB", "UBL", "ULF"];
  RC.cube2Lesson = {
    title: "Learn the 2x2",
    intro: "A 2x2 is a 3x3 with only the corners. Four stages solve it, and if you know the 3x3 you already know every move. Tap a row and it plays on the cube.",
    hold: "z2",
    parts: {
      title: "Parts of the cube",
      text: "There are only 8 corners. There are no centres, so nothing tells you which side is which colour. You decide that with the first corner. White is always opposite yellow, green opposite blue, and red opposite orange.",
      demos: [{ name: "8 corners", text: "Three colours each.", upright: true }],
    },
    notation: {
      title: "How turns are written",
      text: "Each letter is one side of the cube as you hold it. A letter alone is a quarter turn clockwise, as if you were looking straight at that side. A ′ after it means anticlockwise, and a 2 means half way round.",
      groups: [
        { title: "Sides", rows: [["U", "Up, the top layer"], ["D", "Down, the bottom layer"], ["R", "Right side"], ["L", "Left side"], ["F", "Front"], ["B", "Back"]] },
        WHOLE_CUBE,
      ],
    },
    stagesTitle: "Solve it in four stages",
    stages: [
      { id: "hold", title: "Pick a first corner", text: ["Take any corner with white and turn the whole cube until its white sticker faces down. It is now in its place, and it decides the colours of the sides."], demos: [{ name: "The first corner", text: "White faces down. Its other two colours show what those two sides will be.", show: ["ULF"] }] },
      {
        id: "corners", title: "White layer",
        text: [
          "Find a white corner in the top layer. It goes next to a finished corner that shares one of its other colours, so that the colours on that side match. Bring it above its place and hold it at the front right.",
          "Now look at where its white sticker faces.",
          "If no white corner is in the top layer but one at the bottom is wrong, hold that one at the front right and do R U R′. It comes up to the top.",
        ],
        demos: [
          { name: "White faces right", text: "In from the right.", moves: "R U R'", show: WHITE },
          { name: "White faces you", text: "In from the front.", moves: "F' U' F", show: WHITE },
          { name: "White faces up", text: "The first four turns make white face right. Then it goes in from the right.", moves: "R U2 R' U' R U R'", show: WHITE },
        ],
      },
      {
        id: "place-corners", title: "Place the yellow corners",
        text: ["Each yellow corner belongs above the white corner that has the same two side colours. It does not matter if it is twisted. Turn the top and look: you want all four in place, or exactly one."],
        demos: [
          { name: "One corner is in its place", text: "Hold it at the front right. It stays there while the other three move round. If they are still wrong, do it once more.", moves: CYCLE, after: LAST_TWISTS },
          { name: "Never just one", text: "If no turn of the top gives you one or four, do it once from any side. Then look again.", moves: CYCLE, after: `U2 y ${CYCLE} ${LAST_TWISTS}` },
        ],
      },
      {
        id: "twist-corners", title: "Twist the yellow corners",
        text: [
          "Hold a corner that needs twisting at the front right. Repeat R′ D′ R D until its yellow faces up. That takes two or four times.",
          "Then turn only the top to bring the next one to the front right, and do the same. Do not turn the whole cube.",
          "The bottom gets mixed up while you do this. That is normal. It comes back when the last corner is done.",
        ],
        demos: [{ name: "Two corners to twist", text: "Two times for the first, U to bring the next, four times for that one, then U′ to line up the top.", moves: LAST_TWISTS }],
      },
    ],
  };

  // ---- Pyraminx ----

  const TIPS = ["*FRL", "*LFD", "*FRD", "*RLD"], CORNERS = ["FRL", "LFD", "FRD", "RLD"];
  const LOW = [...TIPS, ...CORNERS, "FD", "RD", "LD"];
  RC.pyraminxLesson = {
    title: "Learn the Pyraminx",
    intro: "The Pyraminx is one of the easiest puzzles. Two of the five stages are only lining things up. Tap a row and it plays.",
    parts: {
      title: "Parts of the Pyraminx",
      text: "It has four sides, four corners and 14 pieces you can see.",
      demos: [
        { name: "4 tips", text: "They only turn in their place, so they never cause trouble.", show: TIPS },
        { name: "4 corner pieces", text: "One below each tip, seen as three triangles that point down. They never change places either. They tell you what colour each side will be.", show: CORNERS },
        { name: "6 edges", text: "Two colours each. These are the only pieces that move around.", show: ["FL", "FR", "RL", "FD", "RD", "LD"] },
      ],
    },
    notation: {
      title: "How turns are written",
      text: `Each letter is a corner. ${THIRDS} A small letter turns only the tip.`,
      groups: [
        { title: "Corners, two rows at a time", rows: [["U", "Top corner"], ["L", "Left corner"], ["R", "Right corner"], ["B", "Back corner"]] },
        { title: "Tips", rows: [["u", "Top tip"], ["l", "Left tip"], ["r", "Right tip"], ["b", "Back tip"]] },
        { title: "The whole Pyraminx", text: "This changes how you hold it. Nothing gets mixed up.", rows: [["y", "Round, to the next side"]] },
      ],
    },
    stagesTitle: "Solve it in five stages",
    stages: [
      { id: "tips", title: "Turn the tips", text: ["Turn each tip until its three colours match the piece just below it."], demos: [{ name: "One tip", text: "Only the tip moves.", moves: "u" }] },
      { id: "centres", title: "Line up the corners", text: ["Look at the three triangles on each side that point down. Turn the corners until those three have the same colour on every side."], demos: [{ name: "One corner", text: "The right corner is off by one turn.", moves: "R", show: [...TIPS, ...CORNERS] }] },
      {
        id: "bottom-edges", title: "Bottom edges",
        text: [
          "Look at the colour of the bottom side. Find an edge in the upper part that has it. Hold the side with the edge's other colour in front, and turn the top until that other colour faces you.",
          "The bottom colour now faces left or right. That tells you which move to use.",
          "If no such edge is in the upper part but one at the bottom is wrong, bring that one to the front and do R U′ R′. It comes out.",
        ],
        demos: [
          { name: "Bottom colour faces left", text: "The edge is at the upper left. It goes in from the left.", moves: "R U' R'", show: LOW },
          { name: "Bottom colour faces right", text: "The same thing in the mirror.", moves: "L' U L", show: LOW },
        ],
      },
      { id: "top", title: "Line up the top", text: ["Turn the top until its three triangles match the sides again."], demos: [{ name: "Top off by one turn", text: "Look at the triangles, not at the edges.", moves: "U", show: LOW }] },
      {
        id: "last-edges", title: "Last three edges",
        text: [
          "If none of the three upper edges is between its two colours, they have to move round. Look at the one at the upper left. Where does it belong?",
          "When all three are between the right colours, either you are done or two of them are flipped.",
        ],
        demos: [
          { name: "The upper left edge belongs at the back", text: "Moves the three round one way.", moves: "R U' R' U' R U' R'" },
          { name: "The upper left edge belongs at the upper right", text: "Moves them round the other way.", moves: "R U R' U R U R'" },
          { name: "Two edges are flipped", text: "Hold the good one at the back.", moves: "R' L R L' U L' U' L" },
        ],
      },
    ],
  };

  // ---- Skewb ----

  const MOVE = "L R' L' R", SEND = `${MOVE} y2 ${MOVE} y2`;
  const WHITE_SIDE = ["U", "UFR", "URB", "UBL", "ULF"];
  const ALL_CORNERS = [...WHITE_SIDE, "DFR", "DRB", "DBL", "DLF"];
  RC.skewbLesson = {
    title: "Learn the Skewb",
    intro: "Every turn of a Skewb moves half of the cube, which looks wild. But after the white side, one move of four turns does all the rest. Tap a row and it plays on the cube.",
    hold: "z2",
    parts: {
      title: "Parts of the cube",
      text: "A Skewb has 14 pieces. Unlike on a 3x3, the centres move around.",
      demos: [
        { name: "8 corners", text: "Three colours each. They tell you what colour a side will be.", show: ALL_CORNERS.slice(1), upright: true },
        { name: "6 centres", text: "One colour each.", show: [..."URFDLB"], upright: true },
      ],
    },
    notation: {
      title: "How turns are written",
      text: `Each letter is a corner, and the half of the cube around it turns. Two letters are enough here, because you can turn the whole cube to bring any corner there. ${THIRDS} Other pages and videos may name the corners differently.`,
      groups: [
        { title: "Corners", rows: [["L", "Top left corner in front"], ["R", "Top right corner in front"]] },
        WHOLE_CUBE,
      ],
    },
    stagesTitle: "Solve it in four stages",
    stages: [
      { id: "hold", title: "White centre at the bottom", text: ["Turn the whole cube until the white centre is at the bottom. The first two stages never move it."], demos: [] },
      {
        id: "white-side", title: "White corners",
        text: [
          "Put a first white corner at the bottom, with white facing down. Any place will do. Each of the others goes next to a finished one, so that the colours on the sides match.",
          "Hold the empty place at the front right. The corner that belongs there can only be in three spots. Find it, see where its white faces, and pick the row.",
          "If the corner you need is at the bottom in another wrong place, hold that place at the front right and do R. It comes out.",
        ],
        demos: [
          { name: "Top left in front, white faces left", text: "One turn.", moves: "R'", show: WHITE_SIDE },
          { name: "Top left in front, white faces you", text: "", moves: "L R' L'", show: WHITE_SIDE },
          { name: "Top left in front, white faces up", text: "The longest one.", moves: "R L R' L' R'", show: WHITE_SIDE },
          { name: "Top right at the back, white faces the back", text: "One turn.", moves: "R", show: WHITE_SIDE },
          { name: "Top right at the back, white faces up", text: "", moves: "R' L R' L'", show: WHITE_SIDE },
          { name: "Top right at the back, white faces right", text: "", moves: "L R' L' R'", show: WHITE_SIDE },
          { name: "Already there, white faces right", text: "Twisted in its place.", moves: "R L R' L'", show: WHITE_SIDE },
          { name: "Already there, white faces you", text: "Twisted the other way.", moves: "L R L' R'", show: WHITE_SIDE },
        ],
      },
      {
        id: "top-corners", title: "Top corners",
        text: ["The four top corners are already in the right places. They are only twisted. Look at where their yellow stickers are."],
        demos: [
          { name: "No yellow on top", text: "One side has two yellow corner stickers next to each other. Hold that side on the left. All four turn up.", moves: MOVE, show: ALL_CORNERS },
          { name: "Two yellow on top", text: "Hold the cube so that one of the other two yellow stickers faces right. You get the case above.", moves: MOVE, after: `y ${MOVE}`, show: ALL_CORNERS },
        ],
      },
      {
        id: "centres", title: "The other five centres",
        text: [
          "Do the same four turns twice, with half a turn of the cube in between. This takes the top centre to the front, the front one to the back and the back one to the top. The corners stay.",
          "If three centres are left, hold the side where the top centre belongs in front. Once is enough.",
          "If more are wrong, take two opposite sides, say green and blue. Get the blue centre on top and send it to the green side. It is parked there. Now get the green centre on top and send it to the green side too. Green goes home and pushes blue home.",
          "To get a centre on top, hold the side opposite it in front and do the move.",
        ],
        demos: [
          { name: "Send the top centre to the front", text: "Three centres change places.", moves: SEND },
          { name: "Park one, then send both home", text: "The same move twice from the same side. First the top centre is parked in front. Then the next one pushes it to the back.", moves: `${SEND} ${SEND}` },
        ],
      },
    ],
  };

  // ---- Ivy cube ----

  const IVY_CORNERS = ["ULF", "URB", "DFR", "DBL"];
  RC.ivyLesson = {
    title: "Learn the Ivy cube",
    intro: "The Ivy cube is the smallest puzzle here: only four corners turn. Line them up, then move the leaves three at a time. Tap a row and it plays on the cube.",
    parts: {
      title: "Parts of the cube",
      text: "Each side has a leaf in the middle and two corners.",
      demos: [
        { name: "4 corners", text: "They turn in their place and never move away. They tell you what colour each side will be.", show: IVY_CORNERS },
        { name: "6 leaves", text: "One colour each. These move around.", show: [..."URFDLB"] },
      ],
    },
    notation: {
      title: "How turns are written",
      text: `Each letter is one of the four corners that turn. Hold the cube so that the leaf in front runs from the bottom left to the top right. ${THIRDS} Other pages and videos may name the corners differently.`,
      groups: [{ title: "Corners", rows: [["L", "Top left, in front"], ["R", "Top right, at the back"], ["D", "Bottom right, in front"], ["B", "The hidden one, at the back"]] }],
    },
    stagesTitle: "Solve it in three stages",
    stages: [
      { id: "corners", title: "Turn the corners", text: ["Ignore the leaves. Turn the four corners until every side has two corners of the same colour."], demos: [{ name: "One corner", text: "The right corner is off by one turn.", moves: "R", show: IVY_CORNERS }] },
      {
        id: "first-leaf", title: "The bottom leaf",
        text: ["The corners tell you what colour the bottom side is. Find the leaf of that colour and bring it down. The corners end up as they were."],
        demos: [
          { name: "It is on top", text: "", moves: "D L D' L'", show: [...IVY_CORNERS, "D"] },
          { name: "It is in front", text: "", moves: "L' D L D'", show: [...IVY_CORNERS, "D"] },
          { name: "It is on the left", text: "", moves: "D L' D' L", show: [...IVY_CORNERS, "D"] },
          { name: "It is on the right", text: "", moves: "R D' R' D", show: [...IVY_CORNERS, "D"] },
          { name: "It is at the back", text: "", moves: "D' R D R'", show: [...IVY_CORNERS, "D"] },
        ],
      },
      {
        id: "leaves", title: "The other five leaves",
        text: [
          "Each of these takes the top leaf to one side, the leaf there to the opposite side, and that one to the top.",
          "If three leaves are left, send the top one to its own side. Once is enough.",
          "If more are wrong, take two opposite sides, say front and back. Get the leaf that belongs at the back on top and send it to the front. It is parked there. Now get the front leaf on top and send it to the front too. It goes home and pushes the other one home.",
          "To get a leaf on top, use the row for the side opposite it.",
        ],
        demos: [
          { name: "Send the top leaf to the right", text: "Right goes to the left, left comes up.", moves: "L R L' R'" },
          { name: "Send the top leaf to the left", text: "Left goes to the right, right comes up.", moves: "R L R' L'" },
          { name: "Send the top leaf to the front", text: "Front goes to the back, back comes up.", moves: "R' L' R L" },
          { name: "Send the top leaf to the back", text: "Back goes to the front, front comes up.", moves: "L' R' L R" },
          { name: "Park one, then send both home", text: "The move to the front, twice. First the top leaf is parked in front. Then the next one pushes it to the back.", moves: "R' L' R L R' L' R L" },
        ],
      },
    ],
  };
})(globalThis);
