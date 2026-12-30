// Builds the Learn page from the lesson of the puzzle in the address, see page.js.
(function () {
  const { Puzzle, View, Player, picture, primes } = RC;
  const $ = (id) => document.getElementById(id);
  const { def, lesson, solve } = RC.page("learn.html", "lesson");
  document.title = lesson.title;

  const make = (tag, className, text, parent) => {
    const el = document.createElement(tag);
    if (tag === "button") el.type = "button";
    if (className) el.className = className;
    if (text) el.textContent = text;
    parent?.append(el);
    return el;
  };

  const puzzle = new Puzzle(def);
  const sides = RC.sidesNow(new Puzzle(def)); // the solved ones: the page stays calm while you read
  let view = null, active = null;
  try {
    view = new View($("stage"), puzzle, { onDraw: () => RC.colourPage(view, sides) });
  } catch (e) {
    console.error(e); // the text and pictures still work
    $("stage").textContent = "The 3D view needs WebGL, which is turned off or missing in this browser.";
  }
  const player = new Player(puzzle, view);

  // Put something on the cube, and show which row it came from.
  function choose(button, demo) {
    active?.setAttribute("aria-pressed", "false");
    active = button;
    button.setAttribute("aria-pressed", "true");
    view?.resetLook();
    player.load(demo, true);
  }

  function demoRow(demo, parent) {
    const ready = { name: demo.name, ...RC.prepareDemo(def, lesson, demo) };
    const b = make("button", "demo", "", parent);
    b.setAttribute("aria-pressed", "false");

    const still = new Puzzle(def);
    def.paint(still, ready.cube);
    ready.before.forEach((m) => still.apply(m));
    make("span", "demo-picture", "", b).innerHTML = picture(still);

    const words = make("span", "demo-words", "", b);
    make("span", "demo-name", demo.name, words);
    if (demo.text) make("span", "demo-text", primes(demo.text), words);
    if (demo.moves) make("span", "demo-moves", primes(demo.moves), words);
    b.addEventListener("click", () => choose(b, ready));
  }

  function section(id, title, parent, level = "h2") {
    const s = make("section", "", "", parent);
    s.id = id;
    make(level, "", title, s);
    return s;
  }

  // ---- The page ----

  const page = $("content");
  make("h1", "", lesson.title, page);
  make("p", "intro", lesson.intro, page);

  const contents = make("ol", "contents", "", page);
  const link = (id, text) => {
    const a = make("a", "", text, make("li", "", "", contents));
    a.href = "#" + id;
  };

  link("parts", lesson.parts.title);
  const parts = section("parts", lesson.parts.title, page);
  make("p", "", lesson.parts.text, parts);
  lesson.parts.demos.forEach((d) => demoRow(d, parts));

  link("notation", lesson.notation.title);
  const notation = section("notation", lesson.notation.title, page);
  make("p", "", lesson.notation.text, notation);
  for (const group of lesson.notation.groups) {
    make("h3", "", group.title, notation);
    if (group.text) make("p", "", group.text, notation);
    // A row is a letter and what it turns, and its buttons if they are not the usual ones.
    for (const [letter, what, own] of group.rows) {
      const row = make("div", "turn-row", "", notation);
      make("span", "", what, row);
      const thirds = !own && Math.abs(def.turns[letter].angle) > 2;
      for (const turn of own || [letter, letter + "'", ...(thirds ? [] : [letter + "2"])]) {
        const [move] = puzzle.parse(turn);
        const b = make("button", "", RC.pretty(move, def), row);
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("aria-label", `${RC.pretty(move, def)}: turn ${RC.inWords(move, def)}`);
        b.addEventListener("click", () => choose(b, { name: what, cube: def.solved, before: [], moves: [move] }));
      }
    }
  }

  const stages = section("stages", lesson.stagesTitle, page);
  lesson.stages.forEach((stage, i) => {
    link(stage.id, stage.title);
    const s = section(stage.id, `${i + 1}. ${stage.title}`, stages, "h3");
    stage.text.forEach((t) => make("p", "", primes(t), s));
    if (stage.more) make("a", "more", stage.more[0], s).href = stage.more[1];
    stage.demos.forEach((d) => demoRow(d, s));
  });

  const end = make("p", "try", "", page);
  if (!solve) end.remove(); // no solver for this one
  end.append("Got a mixed-up one in your hand? ");
  make("a", "", "Enter its colours", end).href = `solve.html?puzzle=${def.key}`;
  end.append(" and follow the same stages on it.");

  player.load({ name: "Tap a row and it plays here", cube: def.solved, before: [], moves: [] }, false);

  // The page is built after the browser looked for #stage-name, so go there now.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
