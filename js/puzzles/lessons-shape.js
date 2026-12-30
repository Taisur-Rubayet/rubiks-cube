// Lessons for the Square-1, Mirror, Fisher and Axis cube. The format is described in
// cube3-lesson.js.
(function (root) {
  const RC = (root.RC = root.RC || {});

  // ---- Square-1 ----

  const TOP = ["UFR", "URB", "UBL", "ULF"], BOTTOM = ["DFR", "DRB", "DBL", "DLF"];
  const TOP_EDGES = ["UF", "UR", "UB", "UL"], BOTTOM_EDGES = ["DF", "DR", "DB", "DL"];
  // Only the top or bottom colour of each: "Ufr".
  const capped = (list) => list.map((n) => n[0] + n.slice(1).toLowerCase());
  const CORNER_CAPS = capped([...TOP, ...BOTTOM]), EDGE_CAPS = capped([...TOP_EDGES, ...BOTTOM_EDGES]);
  const CORNERS = [...TOP, ...BOTTOM], EDGES = [...TOP_EDGES, ...BOTTOM_EDGES], MIDDLE = ["FRB", "FLB"];

  RC.square1Lesson = {
    title: "Learn the Square-1",
    intro: "The Square-1 changes its shape while you mix it. So first you make it a cube again, and then you sort the pieces. This is the hardest puzzle here. Take one stage at a time. Tap a row and it plays.",
    parts: {
      title: "Parts of the Square-1",
      text: "The top and the bottom have eight pieces each, cut like a cake. The middle layer has only two.",
      demos: [
        { name: "8 corners", text: "Wide pieces with three colours. Each takes two twelfths of a layer.", show: CORNERS },
        { name: "8 edges", text: "Narrow pieces with two colours. Each takes one twelfth.", show: EDGES },
        { name: "2 middle pieces", text: "They are finished last, with one short move.", show: MIDDLE },
      ],
    },
    notation: {
      title: "How turns are written",
      text: "Hold it so that the cut in the front of the middle layer is a little left of the centre. Two numbers in brackets turn the top and the bottom, counted in twelfths. 3 is a quarter turn and 6 is half way round. A plain number is clockwise, as if you were looking straight at that layer, and a minus means anticlockwise. A / turns the right half over. The turns on the cube play the top and the bottom one after the other.",
      groups: [
        { title: "Top and bottom", rows: [["(1,0)", "Top, one step", ["(1,0)", "(-1,0)", "(3,0)"]], ["(0,1)", "Bottom, one step", ["(0,1)", "(0,-1)", "(0,3)"]]] },
        { title: "The right half", text: "It only turns over if no piece of the top or bottom lies across the cut.", rows: [["/", "Right half over", ["/"]]] },
      ],
    },
    stagesTitle: "Solve it in eight stages",
    stages: [
      {
        id: "star", title: "Six corners in one layer",
        text: [
          "Forget the colours and look only at the shape. The goal is one layer with six corners and nothing else. It looks like a star.",
          "Corners that touch each other make a row. Before each /, turn the top and the bottom so that afterwards the longest row in the top and the longest row in the bottom are as long as possible. Three is enough: a longer row does not count more. If several ways are equal, take the one that leaves fewer separate rows. Never go back to a shape you just had.",
          "Once both layers have a row of three, turn one row into the right half of its layer and the other into the left half of its layer. One / joins them. If you follow this, five times / is always enough.",
        ],
        demos: [{ name: "Two rows of three", text: "One row is in the top on the right, one in the bottom on the left. After / the bottom is a star.", moves: "/", after: "(2,0) / (2,4) / (1,2) / (-3,-3) /", show: [] }],
      },
      {
        id: "cube-shape", title: "From the star to a cube",
        text: ["Hold the star at the bottom. The top now has two corners and eight edges. Count the edges between the two corners, on the shorter way round. Turn the top until it looks like the picture of that row, then do the turns."],
        demos: [
          { name: "No edge between the corners", text: "", moves: "(2,0) / (2,4) / (1,2) / (-3,-3) /", show: [] },
          { name: "One edge between the corners", text: "", moves: "/ (-2,0) / (-3,0) / (0,-4) / (-1,4) / (0,-3) /", show: [] },
          { name: "Two edges between the corners", text: "", moves: "(3,0) / (-4,-2) / (-1,4) / (-3,0) /", show: [] },
          { name: "Three edges between the corners", text: "", moves: "(-1,0) / (0,-2) / (3,0) / (-4,0) / (-1,4) / (-3,0) /", show: [] },
          { name: "Four edges on both sides", text: "", moves: "/ (-2,-2) / (-1,-2) / (-3,-3) /", show: [] },
        ],
      },
      {
        id: "corner-layers", title: "Corners to their layer",
        text: [
          "From here on the cube stays a cube. Turn the layers straight before you start a row.",
          "Choose white or yellow for the top and count the corners with the wrong colour in the top. If there are three or four, turn the cube upside down. As many are wrong in the bottom as in the top.",
          "Turn both layers until the wrong corners are where the row says. Drag the cube to see the bottom. The middle layer may look twisted. Leave it until the last stage.",
        ],
        demos: [
          { name: "One wrong in each layer", text: "Top: at the back right. Bottom: at the back left.", moves: "(0,-1) / (0,-3) / (0,1)", show: CORNER_CAPS },
          { name: "Two next to each other in both layers", text: "Both pairs on the right.", moves: "(0,-1) / (0,1)", show: CORNER_CAPS },
          { name: "Two across from each other in both layers", text: "Top: front right and back left. Bottom: front left and back right.", moves: "(1,0) / (2,2) / (0,1)", show: CORNER_CAPS },
          { name: "Next to each other in the top, across in the bottom", text: "Top: on the right. Bottom: front left and back right. If it is the other way round, turn the cube upside down.", moves: "(0,-1) / (0,-3) / (0,-3) / (0,1)", show: CORNER_CAPS },
        ],
      },
      {
        id: "edge-layers", title: "Edges to their layer",
        text: [
          "Now do the same with the edges. The corners stay in their layers.",
          "First look for two wrong edges across from each other in one layer. If you find them, use the first row, and hold two in the other layer the same way, wrong ones if there are any. Afterwards count again.",
        ],
        demos: [
          { name: "Two across from each other", text: "In both layers at the front and the back.", moves: "(1,0) / (-1,-1) / (0,1)", show: [...CORNER_CAPS, ...EDGE_CAPS] },
          { name: "One wrong in each layer", text: "Top: at the back. Bottom: on the right.", moves: "(0,-1) / (0,3) / (1,-2) / (-1,2) / (0,-3) / (0,1)", show: [...CORNER_CAPS, ...EDGE_CAPS] },
          { name: "Two next to each other in both layers", text: "Top: at the back and on the right. Bottom: at the back and on the left.", moves: "(1,0) / (0,3) / (-1,-1) / (0,-3) / (0,1)", show: [...CORNER_CAPS, ...EDGE_CAPS] },
        ],
      },
      {
        id: "place-corners", title: "Place the corners",
        text: [
          "Two neighbours are a matching pair if they show the same colour on the side they share. In each layer either all four corners match, or there is one matching pair, or there is none.",
          "No matching pair in the top: do the first row once from any side, and there will be one. If only the bottom is wrong, turn the cube upside down.",
        ],
        demos: [
          { name: "Only the top is wrong", text: "Hold its matching pair on the right.", moves: "(0,-1) / (0,-3) / (0,3) / (-3,0) / (-3,3) / (0,-3) / (0,1)", show: [...CORNERS, ...EDGE_CAPS] },
          { name: "One matching pair in both layers", text: "Hold both pairs in front. This does the two layers at once.", moves: "(0,-1) / (3,0) / (-3,-3) / (0,3) / (0,1)", show: [...CORNERS, ...EDGE_CAPS] },
        ],
      },
      {
        id: "place-edges", title: "Place the edges",
        text: [
          "Look at one layer at a time, and turn the cube upside down for the other one. An edge is right if it matches the corners beside it.",
          "One right and three wrong: use the first row once or twice. All four wrong: use it once from any side and look again.",
          "Two right and two swapped, in both layers: do the second row once. Then go back to the first row.",
          "Two right and two swapped in only one layer: that is the next stage.",
        ],
        demos: [
          { name: "Three edges of the top", text: "Hold the right one in front. If the others are still wrong, do it again.", moves: "(0,-1) / (3,0) / (1,0) / (0,-3) / (-1,0) / (-3,0) / (1,0) / (0,3) / (-1,1)", show: [...CORNERS, ...EDGES] },
          { name: "Two swapped in both layers", text: "This swaps the back and the left edge of the top, and the back and the right edge of the bottom.", moves: "(1,0) / (2,-1) / (1,1) / (-3,0) / (-1,0)", show: [...CORNERS, ...EDGES] },
        ],
      },
      {
        id: "parity", title: "Only two edges are swapped",
        text: ["This is called parity, and it happens on every second Square-1. The cube loses its shape on the way and gets it back at the end. Go slowly: one mistake means starting over.", "If the two swapped edges are next to each other, do it once anyway. Then three edges are wrong, and the first row of stage 6 finishes them."],
        demos: [{ name: "Swap the front and the back edge", text: "Hold the layer with the two swapped edges on top.", moves: "/ (3,3) / (1,0) / (-2,-2) / (2,0) / (2,2) / (-1,0) / (-3,-3) / (-2,0) / (3,3) / (3,0) / (-1,-1) / (-3,0) / (1,1) / (-4,-3)", show: [...CORNERS, ...EDGES] }],
      },
      {
        id: "middle", title: "The middle layer",
        text: ["The top and the bottom are done. If the middle layer is not square, one short move turns its right half."],
        demos: [{ name: "Middle layer not square", text: "Everything else comes back to its place.", moves: "/ (6,0) / (6,0) / (6,0)" }],
      },
    ],
  };

  // ---- Mirror, Fisher and Axis cube: the 3x3 solve on another shape ----

  const LOW_EDGES = ["DF", "DR", "DB", "DL"], LOW = [...LOW_EDGES, "DFR", "DRB", "DBL", "DLF"];
  const TWO_LAYERS = [...LOW, "FR", "FL", "BL", "BR"], WITH_CROSS = [...TWO_LAYERS, "UF", "UR", "UB", "UL"];
  const CROSS = "F R U R' U' F'", EDGE_CYCLE = "R U R' U R U2 R'", CORNER_CYCLE = "U R U' L' U R' U' L";
  const TWIST = "R' D' R D", TWIST_2 = `${TWIST} ${TWIST}`, TWIST_4 = `${TWIST_2} ${TWIST_2}`;
  const LAST_TWISTS = `${TWIST_2} U ${TWIST_4} U'`;
  const UPRIGHT = "R U R' U R U R' U R U R' U R U R' U R U R' U";
  const QUARTER = "S E S' U S E' S' U'", QUARTER_BACK = "U S E S' U' S E' S'";

  // The stages all three share. say has the words that differ, by stage.
  const shared = (say) => [
    {
      id: "first-cross", title: "First cross", text: say.cross,
      demos: [
        { name: "Straight down", text: "The edge is above its place and the right way round.", moves: "F2", show: LOW_EDGES },
        { name: "The other way round", text: "It is above its place, but it would arrive flipped. Take it to the right and bring it in from there.", moves: "U' R' F R", show: LOW_EDGES },
      ],
    },
    {
      id: "first-corners", title: "First corners", text: say.corners,
      demos: [
        { name: "Its bottom side faces right", text: "In from the right.", moves: "R U R'", show: [...LOW_EDGES, "DFR"] },
        { name: "Its bottom side faces you", text: "In from the front.", moves: "F' U' F", show: [...LOW_EDGES, "DFR"] },
        { name: "Its bottom side faces up", text: "The first four turns make it face right.", moves: "R U2 R' U' R U R'", show: [...LOW_EDGES, "DFR"] },
      ],
    },
    {
      id: "middle", title: "Middle layer", text: say.middle,
      demos: [
        { name: "Down to the right", text: "The edge is above the front centre and belongs at the front right.", moves: "U R U' R' U' F' U F", show: [...LOW, "FR"] },
        { name: "Down to the left", text: "The same thing in the mirror.", moves: "U' L' U L U F U' F'", show: [...LOW, "FL"] },
      ],
    },
    {
      id: "top-cross", title: "Top cross", text: say.topCross,
      demos: [
        { name: "Two right ones across from each other", text: "Hold them left and right. Once is enough.", moves: CROSS, show: WITH_CROSS },
        { name: "Two right ones next to each other", text: "Hold them at the back and the left. You get the case above.", moves: CROSS, after: CROSS, show: WITH_CROSS },
        { name: "None is right", text: "Hold it any way. You get two next to each other.", moves: CROSS, after: `U2 ${CROSS} ${CROSS}`, show: WITH_CROSS },
        ...(say.topCrossDemos || []),
      ],
    },
    {
      id: "top-edges", title: "Match the top edges", text: say.topEdges,
      demos: [
        { name: "Two next to each other fit", text: "Hold them at the back and the right. The last U lines everything up.", moves: `${EDGE_CYCLE} U`, show: WITH_CROSS },
        { name: "Two across from each other fit", text: "Do it once from any side. Turn the top again, and two next to each other will fit.", moves: EDGE_CYCLE, after: `U' ${EDGE_CYCLE}`, show: WITH_CROSS },
      ],
    },
    {
      id: "place-corners", title: "Place the top corners", text: say.placeCorners,
      demos: [
        { name: "One corner is in its place", text: "Hold it at the front right. It stays there while the other three move round. If they are still wrong, do it once more.", moves: CORNER_CYCLE, after: LAST_TWISTS },
        { name: "No corner is in its place", text: "Do it once from any side, and one will be.", moves: CORNER_CYCLE, after: `y ${CORNER_CYCLE} ${LAST_TWISTS}` },
      ],
    },
    {
      id: "twist-corners", title: "Twist the top corners",
      text: [
        say.twist,
        "Then turn only the top to bring the next one to the front right, and do the same. Do not turn the whole cube.",
        "The lower layers get mixed up while you do this. That is normal. They come back when the last corner is done.",
      ],
      demos: [{ name: "Two corners to twist", text: "Two times for the first, U to bring the next, four times for that one, then U′ to line up the top.", moves: LAST_TWISTS }],
    },
  ];

  const WHOLE = { title: "The whole cube", text: "These change how you hold it. Nothing gets mixed up.", rows: [["y", "Round, the same side stays on top"], ["x", "Over, away from you"], ["z", "Onto its side"]] };
  const NOTATION = "A letter alone is a quarter turn clockwise, as if you were looking straight at that side. A ′ after it means anticlockwise, and a 2 means half way round.";
  const SIDE_ROWS = [["U", "Up, the top layer"], ["D", "Down, the bottom layer"], ["R", "Right side"], ["L", "Left side"], ["F", "Front"], ["B", "Back"]];
  const SLICES = { title: "Slices", text: "Only the last stage needs these.", rows: [["S", "Slice between front and back"], ["E", "Slice between top and bottom"]] };
  const CENTRE_NAMES = [..."URFDLB"];
  const EDGE_NAMES = WITH_CROSS.filter((n) => n.length === 2);
  const CORNER_NAMES = ["DFR", "DRB", "DBL", "DLF", "UFR", "URB", "UBL", "ULF"];

  RC.mirrorLesson = {
    title: "Learn the Mirror cube",
    intro: "Inside, a Mirror cube is a 3x3. It has one colour, and every piece has its own size. You solve it with exactly the same turns, and look at thickness where you used to look at colour. Tap a row and it plays on the cube.",
    always: CENTRE_NAMES,
    parts: {
      title: "Parts of the cube",
      text: "The centres never move. Each stands out from the core by its own amount, so each side has its own thickness. A piece is in its place when it is level with the pieces around it.",
      demos: [
        { name: "6 centres", text: "They show how thick each side is. Three are thin and three are thick, and every thin one is opposite a thick one.", show: [] },
        { name: "12 edges", text: "Their two thicknesses are what two colours are on a 3x3.", show: EDGE_NAMES },
        { name: "8 corners", text: "Three thicknesses each.", show: CORNER_NAMES },
      ],
    },
    notation: { title: "How turns are written", text: `Each letter is one side as you hold it. ${NOTATION} While the cube is mixed, go by the centre of each side.`, groups: [{ title: "Sides", rows: SIDE_ROWS }, WHOLE] },
    stagesTitle: "Solve it in seven stages",
    stages: shared({
      cross: [
        "Find the side with the thinnest centre and hold it at the bottom. The four edges that belong there are the thinnest ones.",
        "Bring each edge above its place first. To find its place, try it: next to the right centre it is level with it, and beside a wrong one there is a step.",
      ],
      corners: ["Look for a corner that is as thin as the bottom layer in one direction. That thin direction is its bottom side. Turn the top until the corner is above its place, and check its other two thicknesses against the sides next to it.", "If no such corner is in the top layer but one at the bottom sticks out, hold that one at the front right and do R U R′. It comes up to the top."],
      middle: ["The bottom layer is level now. Four edges belong on top, and each of them has the thickness of the top side, the thickest of all. Find an edge in the top layer that does not have it. That one belongs in the middle.", "Turn the top until the edge is level with the centre in front of it. Then see on which side it belongs.", "If there is no such edge on top but the middle layer is not level, hold a wrong middle edge at the front right and do the first row. It comes up to the top."],
      topCross: ["Look only at the four edges of the top. An edge is right if it is as high as the top centre. A wrong one is lower or sticks out."],
      topEdges: ["All four edges are equally high now. Turn the top until at least two of them are level with the sides below. If all four are, this stage is done."],
      placeCorners: ["A corner is in its place if its three thicknesses are the ones of the three sides around it, even if it is twisted. Compare it with the edges next to it."],
      twist: "Hold a corner that sticks out at the front right. Repeat R′ D′ R D until it is level with the top. That takes two or four times.",
    }),
  };

  RC.fisherLesson = {
    title: "Learn the Fisher cube",
    intro: "Inside, a Fisher cube is a 3x3, but the cube around it is turned by an eighth. So the pieces have swapped their looks: corners look like edges, and edges look like corners. The turns are the ones you know from the 3x3. Tap a row and it plays on the cube.",
    always: CENTRE_NAMES,
    parts: {
      title: "Parts of the cube",
      text: "Hold it with a slanted square on top and an upright edge of the cube facing you. The names below say what a piece does, not what it looks like.",
      demos: [
        { name: "6 centres", text: "The slanted squares on top and bottom, and the four pieces on the upright edges of the cube. They never move away, but they can be twisted.", show: [] },
        { name: "8 corners", text: "The small pieces with two colours, in the middle of each long edge of the top and bottom.", show: CORNER_NAMES },
        { name: "8 edges, top and bottom", text: "The pieces at the corners of the cube, with three colours.", show: EDGE_NAMES.filter((n) => /[UD]/.test(n)) },
        { name: "4 edges in the middle layer", text: "The big pieces with a single colour, in the middle of the four sides.", show: EDGE_NAMES.filter((n) => !/[UD]/.test(n)) },
      ],
    },
    notation: { title: "How turns are written", text: `F is the upright edge that faces you, and R is the one on the right. ${NOTATION}`, groups: [{ title: "Sides", rows: SIDE_ROWS }, SLICES, WHOLE] },
    stagesTitle: "Solve it in eight stages",
    stages: [
      ...shared({
        cross: ["Hold a slanted square at the bottom. Its four edges have its colour and two more. Each belongs under the centre that has the same two other colours.", "The centres on the upright edges may be twisted. Go by their two colours, not by how they stand. The last stage puts them right."],
        corners: ["Find a small corner piece with the bottom colour. Its other colour tells you which side of the cube it belongs to: the one between the two centres that both have it.", "If no such corner is in the top layer but one at the bottom is wrong, hold that one at the front right and do R U R′. It comes up to the top."],
        middle: ["Look for a big piece with one colour in the top layer. It belongs between the two centres that both have its colour. Turn the top until it is above one of them, and hold that one in front.", "It has only one colour, so you cannot see if it goes in the right way round. That is fine. If it does not, you notice at the next stage.", "If no big piece is on top but the middle layer is wrong, hold a wrong one at the front right and do the first row."],
        topCross: ["Look only at the four edges of the top. An edge is right if the colour of the slanted square faces up. Usually none, two or four are right.", "If one or three are right, a big piece in the middle layer went in the wrong way round. The last row fixes that. Then count again."],
        topCrossDemos: [{ name: "One or three are right", text: "Flips the big piece at the front right. You cannot see a difference on it, but afterwards the number on top is even.", moves: "R U2 R' U R U2 R' U F' U' F", show: WITH_CROSS }],
        topEdges: ["Turn the top until at least two of its edges stand above the centre with the same two colours. If all four do, this stage is done."],
        placeCorners: ["A top corner is in its place if its side colour is the one of the big piece below it, even if it is twisted."],
        twist: "Hold a corner that is twisted at the front right. Repeat R′ D′ R D until the top colour faces up. That takes two or four times.",
      }),
      {
        id: "centres", title: "Turn the centres",
        text: ["Only the four centres on the upright edges can be wrong now. Hold a twisted one in front, and turn it a quarter at a time. The square on top turns too, but you cannot see that.", "A centre that is upside down needs either row twice."],
        demos: [
          { name: "A quarter clockwise", text: "Only the front centre looks different afterwards.", moves: QUARTER },
          { name: "A quarter anticlockwise", text: "The same turns backwards.", moves: QUARTER_BACK },
        ],
      },
    ],
  };

  RC.axisLesson = {
    title: "Learn the Axis cube",
    intro: "Inside, an Axis cube is a 3x3, but the cube around it is tilted. No two pieces look the same, and when it is mixed it looks like a pile of splinters. The turns are still the ones you know from the 3x3. Solve a normal 3x3 first, then this one. Tap a row and it plays on the cube.",
    always: CENTRE_NAMES,
    parts: {
      title: "Parts of the cube",
      text: "Forget the outside, and look at how a piece sits: in the middle of a turning side, between two corners, or at a corner. That tells you what it is.",
      demos: [
        { name: "6 centres", text: "They stay in the middle of their side, but they can be twisted.", show: [] },
        { name: "12 edges", text: "Every one has its own shape or its own colours.", show: EDGE_NAMES },
        { name: "8 corners", text: "Two of them are normal cube corners, at opposite ends. The other six have one colour each.", show: CORNER_NAMES },
      ],
    },
    notation: { title: "How turns are written", text: `Each letter is one turning side as you hold it. The sides are tilted, so use the letters on the cube. ${NOTATION}`, groups: [{ title: "Sides", rows: SIDE_ROWS }, SLICES, WHOLE] },
    stagesTitle: "Solve it in eight stages",
    stages: [
      ...shared({
        cross: ["Choose one centre, hold it at the bottom, and find its four edges. A piece belongs there if its flat sides carry on the flat sides of the centre, in the same colours.", "Do not worry if a centre is twisted. The last stage puts that right."],
        corners: ["One at a time, find the corner that fits between two finished edges. Try it: in the right place its outside is flat with the pieces around it.", "To choose the row, imagine the piece in its place. The side that would lie at the bottom is the one that counts.", "If a corner at the bottom is wrong, hold it at the front right and do R U R′. It comes up to the top."],
        middle: ["Find the four edges that belong between the side centres. Compare shape and colour with the corners below. Turn the top until the edge is above one of its two centres, and hold that one in front.", "If a wrong edge is in the middle layer, hold it at the front right and do the first row. It comes up to the top."],
        topCross: ["Look only at the four edges of the top. An edge is right if its outside carries on the outside of the top centre, or would do so after turning that centre. The number of right ones is none, two or four."],
        topEdges: ["Turn the top until at least two of its edges fit the pieces below them. If all four do, this stage is done."],
        placeCorners: ["Find a top corner that is in its place, even if it is twisted. Compare its shape and colours with the gap. One of the four top corners is always a normal cube corner, and that one is easy to check."],
        twist: "Hold a corner that is twisted at the front right. Repeat R′ D′ R D until it lies flat with the pieces around it. That takes two or four times.",
      }),
      {
        id: "centres", title: "Turn the centres",
        text: [
          "Everything is in its place, and only some centres are twisted. The number of centres that are off by a quarter is always even.",
          "Take two of those that are next to each other, and hold them on top and in front. If they are opposite each other, use a centre between them as a go-between, once with each.",
          "If the front one is right afterwards but the top one is upside down, the last row fixes it.",
        ],
        demos: [
          { name: "Front clockwise, top anticlockwise", text: "A quarter each. Nothing else changes.", moves: QUARTER },
          { name: "Front anticlockwise, top clockwise", text: "The same turns backwards.", moves: QUARTER_BACK },
          { name: "Top half way round", text: "The same four turns, five times. Only the top centre changes.", moves: UPRIGHT },
        ],
      },
    ],
  };
})(globalThis);
