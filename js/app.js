(function () {
  const { Puzzle, View, cube3, invert, format } = RC;
  const $ = (id) => document.getElementById(id);

  const FACE_NAMES = { U: "Up", R: "Right", F: "Front", D: "Down", L: "Left", B: "Back", M: "Middle", E: "Equator", S: "Standing" };
  const HISTORY_SHOWN = 60;

  const puzzle = new Puzzle(cube3);
  let history = [];
  let view;

  // Every turn the user makes goes through here so undo knows about it.
  function make(moves, ms) {
    for (const move of moves) {
      history.push(move);
      view.turn(move, ms);
    }
    show();
  }

  function undo() {
    const move = history.pop();
    if (move) view.turn(invert(move), 160);
    show();
  }

  function show() {
    const settled = !view.busy;
    const count = `${history.length} ${history.length === 1 ? "move" : "moves"}`;
    $("status").textContent = settled && puzzle.isSolved() ? "Solved" : settled ? `Not solved, ${count}` : "Turning";
    $("undo").disabled = !history.length;
    const shown = history.slice(-HISTORY_SHOWN).map(format).join("  ");
    $("history").textContent = history.length ? (history.length > HISTORY_SHOWN ? "…  " : "") + shown : "None yet";

    // Each key carries the colour of the centre it turns, which changes when the cube is rotated.
    const facelets = cube3.facelets(puzzle);
    [..."URFDLB"].forEach((f, i) => {
      $("key-" + f).style.setProperty("--face", cube3.colors[facelets[i * 9 + 4]]);
    });
  }

  for (const f of "URFDLBMES") {
    const pair = document.createElement("div");
    pair.className = "pair";
    pair.id = "key-" + f;
    for (const [count, way] of [[1, "clockwise"], [-1, "anticlockwise"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = format({ name: f, count });
      b.title = `${FACE_NAMES[f]}, ${way}`;
      b.setAttribute("aria-label", b.title);
      b.addEventListener("click", () => make([{ name: f, count }]));
      pair.append(b);
    }
    $("keys").append(pair);
  }

  try {
    view = new View($("stage"), puzzle, { onTurn: show, onDrag: (move) => make([move]) });
  } catch (e) {
    console.error(e);
    $("stage").textContent = "The 3D cube needs WebGL, which is turned off or missing in this browser.";
    document.querySelectorAll("button, input").forEach((el) => (el.disabled = true));
    return;
  }

  $("scramble").addEventListener("click", () => make(cube3.scramble(), 75));
  $("undo").addEventListener("click", undo);
  $("reset").addEventListener("click", () => {
    view.stop();
    puzzle.reset();
    history = [];
    show();
  });
  $("reset-view").addEventListener("click", () => view.resetLook());
  $("letters").addEventListener("change", (e) => $("stage").classList.toggle("no-letters", !e.target.checked));

  $("moves-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const note = $("moves-note");
    try {
      const moves = puzzle.parse($("moves").value);
      note.textContent = moves.length ? "" : "Type some moves first, for example R U R' U'.";
      make(moves, 330);
    } catch (err) {
      note.textContent = `"${err.message}" is not a move. Use letters like R, U or F, then ' or 2 if needed.`;
    }
    $("moves").toggleAttribute("aria-invalid", Boolean(note.textContent));
  });

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches("input[type=text]")) return;
    const name = e.key.toUpperCase();
    if (e.key === "Backspace") undo();
    else if (name.length === 1 && "URFDLBMES".includes(name)) make([{ name, count: e.shiftKey ? -1 : 1 }]);
    else return;
    e.preventDefault();
  });

  show();
})();
