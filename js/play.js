// The first page: play with any of the puzzles, against the clock if you like.
//
// A mixed side has no colour to give, so the page turns grey, and gets its colour back while the
// puzzle is solved: see room.js.
(function () {
  const { Puzzle, View, V } = RC;
  const about = RC.page("index.html", "lesson"), def = RC.playable(about.def);
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("name").textContent = document.title = def.name;

  const puzzle = new Puzzle(def);
  let history = [];
  let race = null; // { level, start, moves, time }: start once the first turn is made, time once done
  let view;

  // ---- Turning ----

  // Every turn the user makes goes through here, so that undo and the clock know about it.
  function make(moves, ms, slide) {
    if (view.held) return;
    if (race?.time) race = null; // that one is over
    for (const move of moves) {
      history.push(move);
      view.turn(move, ms, slide);
      if (race && !race.time) {
        race.start ??= performance.now();
        race.moves++;
      }
    }
    tick();
    show();
  }

  const undo = () => {
    if (view.held || !history.length) return;
    view.turn(RC.invert(history.pop()), 160);
    show();
  };

  // Everything backwards, from here to solved, in three seconds at most.
  function rewind() {
    if (view.held) return;
    race = null;
    const back = history.reverse().map(RC.invert);
    history = [];
    back.forEach((m) => view.turn(m, Math.min(200, 3000 / back.length)));
    show();
  }

  // Whether the layer is free. If not, the page says why.
  function canTurn(name) {
    if (name !== "/" || def.canTurnOver(puzzle)) return true;
    say("A piece is in the way of the cut. Turn the top or the bottom first.");
    return false;
  }
  function tryTurn(move) {
    if (view.busy && move.name === "/") return; // cannot tell yet if it is free
    if (canTurn(move.name)) make([move]);
  }

  // ---- Racing the clock ----

  const LEVELS = [["3", "3 turns", 3], ["6", "6 turns", 6], ["full", "Fully", def.full]];
  const STORE = "play-best";
  const bests = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
  const bestOf = (level) => bests()[`${def.key} ${level}`];
  const clock = (ms) => {
    const s = Math.floor(ms / 100) / 10, min = Math.floor(s / 60);
    return min ? `${min}:${(s - min * 60).toFixed(1).padStart(4, "0")}` : s.toFixed(1);
  };

  function mix(level, length) {
    view.stop();
    puzzle.reset();
    const moves = RC.mixMoves(def, length);
    history = [...moves];
    race = null;
    moves.forEach((m) => view.turn(m, Math.min(150, 2200 / moves.length)));
    race = { level, moves: 0 };
    show();
  }

  function finish() {
    race.time = race.landed - race.start;
    const old = bestOf(race.level);
    race.best = !old || race.time < old;
    if (race.best) try { localStorage.setItem(STORE, JSON.stringify({ ...bests(), [`${def.key} ${race.level}`]: race.time })); } catch { /* private window: just not saved */ }
    history = [];
    view.cheer();
    showLevels();
  }

  function tick() {
    if (!race?.start || race.time) return;
    $("time").textContent = clock(performance.now() - race.start);
    clearTimeout(tick.next);
    tick.next = setTimeout(tick, 100);
  }

  // ---- What the page says ----

  let done = true, saying = "";
  const say = (text) => { saying = text; show(); };
  const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function show() {
    const busy = view.busy;
    $("time").hidden = !race;
    if (race) $("time").textContent = clock(race.time ?? (race.start ? performance.now() - race.start : 0));
    $("status").textContent = saying ? saying
      : race?.time ? `Solved in ${count(race.moves, "turn")}. ${race.best ? "Your best time." : `Your best is ${clock(bestOf(race.level))}.`}`
      : race?.start ? count(race.moves, "turn")
      : race ? "The clock starts with your first turn."
      : busy ? "" : done ? "Solved" : `${count(history.length, "turn")} made`;
    $("undo").disabled = !history.length || Boolean(race && !race.moves);
    $("rewind").disabled = !history.length;
  }

  function showLevels() {
    $("mix").replaceChildren(...LEVELS.map(([level, name, length], i) => {
      const b = document.createElement("button"), best = bestOf(level);
      b.type = "button";
      if (!i) b.className = "main";
      b.append(name);
      const small = document.createElement("small");
      small.textContent = best ? `Best ${clock(best)}` : "No time yet";
      b.append(small);
      b.addEventListener("click", () => { say(""); mix(level, length); });
      return b;
    }));
  }

  function landed() {
    done = RC.isDone(puzzle);
    if (race?.start && !race.time && done && !view.queue.length) {
      race.landed = performance.now();
      finish();
    }
    saying = "";
    colourKeys();
    show();
  }

  // ---- Buttons ----

  const named = [...new Set([...about.def.dragTurns, ...(def.canTurnOver ? ["U", "D", "/"] : [])])];
  const keys = named.map((name) => {
    const pair = document.createElement("div");
    pair.className = "pair";
    for (const n of name === "/" ? [1] : [1, -1]) {
      const move = { name, count: n }, b = document.createElement("button");
      b.type = "button";
      b.textContent = RC.pretty(move, def);
      const words = RC.inWords(move, def);
      b.title = words ? `Turn ${words}` : RC.pretty(move, def);
      b.setAttribute("aria-label", `${RC.pretty(move, def)}${words ? `: turn ${words}` : ""}`);
      b.addEventListener("click", () => tryTurn(move));
      pair.append(b);
    }
    $("keys").append(pair);
    return { pair, axis: def.turns[name].axis };
  });
  // Each key carries the colour in the middle of the side it turns, which moves with the puzzle.
  function colourKeys() {
    const now = puzzle.stickers();
    for (const { pair, axis } of keys) {
      const off = (s) => V.len(V.sub(s.at, V.scale(axis, V.dot(s.at, axis))));
      const on = now.filter((s) => V.dot(s.n, axis) > 0.99).sort((a, b) => off(a) - off(b))[0];
      pair.style.setProperty("--face", on ? on.color : "");
    }
  }

  const letters = named.filter((n) => /^[A-Z/]$/.test(n));
  $("keyboard").append("Keyboard: ", ...letters.flatMap((n) => { const k = document.createElement("kbd"); k.textContent = n; return [k, " "]; }), "turn, with ");
  $("keyboard").insertAdjacentHTML("beforeend", "<kbd>Shift</kbd> for the other way. <kbd>Backspace</kbd> undoes.");
  $("moves").placeholder = def.canTurnOver ? "(1,0) / (-1,0)" : letters.slice(0, 2).join(" ") + ` ${letters[0]}' ${letters[1]}'`;

  // ---- Start ----

  try {
    view = new View($("stage"), puzzle, {
      canTurn, onDraw: () => RC.colourPage(view), onTurn: landed,
      onDrag: (move, slide, ms) => make([move], ms, slide),
    });
  } catch (e) {
    console.error(e);
    $("stage").textContent = "The 3D puzzle needs WebGL, which is turned off or missing in this browser.";
    document.querySelectorAll("button, input").forEach((el) => (el.disabled = true));
    return;
  }

  $("undo").addEventListener("click", undo);
  $("rewind").addEventListener("click", rewind);
  $("reset-view").addEventListener("click", () => view.resetLook());
  $("letters").addEventListener("change", (e) => $("stage").classList.toggle("no-letters", !e.target.checked));
  $("apart").addEventListener("input", (e) => { view.apart = e.target.value / 100; view.redraw(); });

  $("moves-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const note = $("moves-note");
    note.textContent = "";
    try {
      const moves = puzzle.parse($("moves").value), ahead = new Puzzle(def);
      ahead.pieces.forEach((p, i) => (p.rot = puzzle.pieces[i].rot));
      if (!moves.length) note.textContent = "Type some moves first.";
      else if (view.busy) note.textContent = "Wait until the puzzle stands still.";
      else if (moves.some((m) => { const stuck = m.name === "/" && !def.canTurnOver(ahead); ahead.apply(m); return stuck; })) note.textContent = "A piece would be in the way of the cut.";
      else make(moves, 330);
    } catch (err) {
      note.textContent = `"${err.message}" is not a move of this puzzle.`;
    }
    $("moves").toggleAttribute("aria-invalid", Boolean(note.textContent));
  });

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches("input[type=text]")) return;
    const name = e.key.toUpperCase();
    if (e.key === "Backspace") undo();
    else if (letters.includes(name)) tryTurn({ name, count: e.shiftKey ? -1 : 1 });
    else return;
    e.preventDefault();
  });

  showLevels();
  colourKeys();
  // It arrives a little mixed and puts itself together, so the first look shows what the room does.
  if (!calm) {
    const moves = RC.mixMoves(def, def.canTurnOver ? 4 : 5);
    moves.forEach((m) => puzzle.apply(m));
    landed();
    moves.reverse().forEach((m) => view.turn(RC.invert(m), def.canTurnOver ? 170 : 260));
  }
  show();
})();
