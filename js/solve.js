(function () {
  const { Puzzle, View, Guide, V } = RC;
  const about = RC.page("solve.html", "solve"), { def } = about;
  const $ = (id) => document.getElementById(id);
  document.title = $("heading").textContent = $("g-heading").textContent = `Solve my ${def.name}`;

  const fixed = new Set(def.fixed || []);
  const EMPTY = [...def.solved].map((c, i) => (fixed.has(i) ? c : ".")).join("");
  const STORE = def.key + "-colours";
  const ORDER = [..."FRBLUD"].filter((f) => def.sides.some((s) => s.id === f)); // how the user goes round
  const each = def.solved.length / Object.keys(def.colors).length;

  // White letters on dark colours, dark letters on light ones.
  const inkOn = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
    return 0.21 * r + 0.72 * g + 0.07 * b > 0.3 ? "#17181b" : "#fff";
  };

  // How to hold the puzzle for each side. A 3x3 has centres to go by. The others start from any
  // side, and the solver works out the rest.
  const NAMES = { F: "Front", R: "Right", B: "Back", L: "Left", U: "Top", D: "Bottom" };
  const HOLD = fixed.size ? {
    F: "White on top, green facing you.",
    R: "White on top, red facing you.",
    B: "White on top, blue facing you.",
    L: "White on top, orange facing you.",
    U: "White facing you, green at the bottom.",
    D: "Yellow facing you, green at the top.",
  } : def.key === "pyraminx" ? {
    F: "Start with any side facing you, one corner up.",
    R: "Same corner up. Turn it so the side on the right faces you.",
    L: "Same corner up. Go round once more, to the last upright side.",
    D: "Front side facing you again, then tip it back until you see the bottom. The back corner points down.",
  } : {
    F: def.key === "ivy" ? "Start with any side whose leaf runs like this one." : "Start with any side facing you.",
    R: "Same side on top. Turn the cube so the side on the right faces you.",
    B: "Same side on top. Go round once more.",
    L: "Same side on top. Go round once more.",
    U: "Front side facing you again, then tip the top towards you.",
    D: "Front side facing you again, then tip the bottom towards you.",
  };
  // The same for the camera. One that faces the user sees the puzzle from the other side, so its
  // right is the user's left.
  const holdForCamera = (f, mirrored) => {
    if (fixed.size) return HOLD[f].replace("facing you", "facing the camera");
    const right = mirrored ? "left" : "right", front = "Front side to the camera again, then tip ";
    if (def.key === "pyraminx") return {
      F: "Start with any side facing the camera, one corner up.",
      R: `Same corner up. Turn it so the side on your ${right} faces the camera.`,
      L: "Same corner up. Turn it the same way once more, to the last upright side.",
      D: front + "it until the camera sees the bottom. The corner that was at the back points down.",
    }[f];
    return {
      F: def.key === "ivy" ? "Start with any side whose leaf fits the outline." : "Start with any side facing the camera.",
      R: `Same side on top. Turn the cube so the side on your ${right} faces the camera.`,
      B: "Same side on top. Turn it the same way once more.",
      L: "Same side on top. Turn it the same way once more.",
      U: front + "the top towards the camera.",
      D: front + "the bottom towards the camera.",
    }[f];
  };
  const AROUND = { F: "URDL", R: "UBDF", B: "ULDR", L: "UFDB", U: "BRFL", D: "FRBL" }; // touching sides, clockwise
  const lookAt = (f) => {
    const { n } = def.sides.find((s) => s.id === f);
    return Math.abs(n[1]) > 0.9 ? [-0.15, n[1] * 1.15] : [-Math.atan2(n[0], n[2]) - 0.4, 0.4];
  };

  const colorName = (c) => (c === "." ? "empty" : def.colorNames[c].toLowerCase());
  const faceOf = (i) => def.cells[i].side;
  const make = (tag, className, parent) => {
    const el = document.createElement(tag);
    if (tag === "button") el.type = "button";
    if (className) el.className = className;
    parent?.append(el);
    return el;
  };

  let cube = load();
  let side = "F";
  let brush = Object.keys(def.colors)[0];
  let past = [];
  let view = null;
  let guide = null;
  let scan = null;
  let note = ""; // said once, about the last scan
  const unsure = new Set(); // stickers the camera could not read well

  const puzzle = new Puzzle(def);
  def.paint(puzzle, cube);

  // ---- Saved between visits, in this browser only ----

  function load() {
    try {
      const s = localStorage.getItem(STORE) || "";
      const ok = s.length === EMPTY.length && [...s].every((c, i) => (c === "." || def.colors[c]) && (!fixed.has(i) || c === EMPTY[i]));
      return ok ? s : EMPTY;
    } catch { return EMPTY; }
  }
  function save() {
    try { localStorage.setItem(STORE, cube); } catch { /* private window: just not saved */ }
  }

  // ---- Changing the cube ----

  function change(next, remember = true) {
    if (next === cube) return;
    if (remember) past.push(cube);
    for (const i of unsure) if (next[i] !== cube[i]) unsure.delete(i);
    cube = next;
    note = "";
    save();
    def.paint(puzzle, cube);
    view?.repaint();
    show();
  }

  function paintCell(i, remember) {
    if (unsure.delete(i)) show(); // looked at
    if (!fixed.has(i)) change(cube.slice(0, i) + brush + cube.slice(i + 1), remember);
  }

  function goTo(face, turnView = true) {
    side = face;
    if (turnView) view?.lookFrom(...lookAt(face));
    show();
  }

  const step = (by) => goTo(ORDER[(ORDER.indexOf(side) + by + ORDER.length) % ORDER.length]);

  // ---- Parts that are built once ----

  const swatches = [...Object.keys(def.colors), "."].map((c) => {
    const b = make("button", "swatch", $("palette"));
    b.setAttribute("role", "radio");
    const chip = make("span", "chip", b);
    if (c !== ".") chip.style.setProperty("--c", def.colors[c]);
    make("span", "", b).textContent = c === "." ? "Erase" : def.colorNames[c];
    const left = make("span", "left", b);
    b.addEventListener("click", () => { brush = c; show(); });
    return { c, b, left };
  });
  $("palette").addEventListener("keydown", (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const at = (swatches.findIndex((s) => s.c === brush) + by + swatches.length) % swatches.length;
    brush = swatches[at].c;
    show();
    swatches[at].b.focus();
  });

  $("palette").style.setProperty("--n", swatches.length);

  // A drawing of one side, seen straight on. Returns the shapes of its stickers by cell number,
  // each with its heart, where its colour is looked for, and the room around that.
  const SVG = "http://www.w3.org/2000/svg";
  function draw(f, parent, label) {
    const { right, down } = def.sides.find((s) => s.id === f);
    const flat = (p) => [V.dot(p, right), V.dot(p, down)];
    const add = (tag, attrs, to) => {
      const el = document.createElementNS(SVG, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      to.append(el);
      return el;
    };
    const own = def.cells.flatMap((c, i) => (c.side === f ? [i] : []));
    const all = own.flatMap((i) => def.cells[i].face.pts.map(flat));
    const [x0, y0, x1, y1] = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...all.map((p) => p[k % 2])));
    const edge = 0.08;
    const svg = add("svg", { viewBox: [x0 - edge, y0 - edge, x1 - x0 + 2 * edge, y1 - y0 + 2 * edge].join(" ") }, parent);
    const outline = (pts) => pts.map((p) => p.map((v) => v.toFixed(3)).join()).join(" ");
    for (const i of own) add("polygon", { class: "plastic", points: outline(def.cells[i].face.pts.map(flat)) }, svg);
    const shapes = {};
    for (const i of own) {
      const { face } = def.cells[i];
      const pts = (face.sticker || RC.sticker(face, 0.055, 0.13, 0)).map(flat);
      const heart = flat(face.heart || V.mean(face.pts));
      const ring = outline(pts.map((p) => p.map((v, k) => heart[k] + (v - heart[k]) * 0.8)));
      const g = add("g", {}, svg);
      const cell = add("polygon", { class: "cell", points: outline(pts) }, g);
      add("polygon", { class: "ring dark", points: ring }, g);
      add("polygon", { class: "ring", points: ring }, g);
      const room = Math.min(...pts.map((p, k) => {
        const q = pts[(k + 1) % pts.length], d = [q[0] - p[0], q[1] - p[1]], h = [heart[0] - p[0], heart[1] - p[1]];
        const t = Math.min(1, Math.max(0, (h[0] * d[0] + h[1] * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
        return Math.hypot(h[0] - t * d[0], h[1] - t * d[1]);
      }));
      shapes[i] = { g, cell, pts, heart, room };
      if (label) shapes[i].text = add("text", { x: heart[0], y: heart[1], "aria-hidden": "true" }, g);
    }
    return { f, svg, own, shapes };
  }

  // The bars around the drawing are only for a puzzle whose sides have a known colour.
  const strips = fixed.size ? ["top", "right", "bottom", "left"].map((where) => make("span", "strip " + where, $("editor"))) : [];
  const grid = make("div", "cells", $("editor"));
  const cells = [];
  const sheets = def.sides.map(({ id }) => {
    const sheet = draw(id, grid, true);
    sheet.svg.setAttribute("role", "group");
    for (const i of sheet.own) {
      const { cell } = sheet.shapes[i];
      cells[i] = cell;
      cell.setAttribute("role", "button");
      if (fixed.has(i)) cell.setAttribute("aria-disabled", "true");
      else cell.setAttribute("tabindex", "0");
    }
    return sheet;
  });

  $("net").classList.add("net-" + def.sides.length);
  $("editor").classList.toggle("wide", def.sides.length === 4); // triangles need more room
  const minis = def.sides.map(({ id }) => {
    const b = make("button", "mini side-" + id, $("net"));
    b.addEventListener("click", () => goTo(id));
    return { ...draw(id, b, false), b };
  });

  // Tap or drag across stickers. One drag is one undo.
  let stroke = null;
  const cellIndex = (el) => cells.indexOf(el);
  grid.addEventListener("pointerdown", (e) => {
    const i = cellIndex(e.target);
    if (stroke || i < 0 || e.button !== 0) return;
    e.target.releasePointerCapture?.(e.pointerId);
    stroke = { id: e.pointerId, before: cube };
    paintCell(i, false);
  });
  addEventListener("pointermove", (e) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const i = cellIndex(document.elementFromPoint(e.clientX, e.clientY));
    if (i >= 0) paintCell(i, false);
  });
  for (const type of ["pointerup", "pointercancel"]) {
    addEventListener(type, (e) => {
      if (!stroke || e.pointerId !== stroke.id) return;
      if (stroke.before !== cube) past.push(stroke.before);
      stroke = null;
      show();
    });
  }
  grid.addEventListener("keydown", (e) => {
    const i = cellIndex(e.target);
    if (i < 0 || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    paintCell(i, true);
  });
  // Screen readers send a click with no pointer behind it.
  grid.addEventListener("click", (e) => {
    if (e.detail === 0 && cellIndex(e.target) >= 0) paintCell(cellIndex(e.target), true);
  });

  $("prev").addEventListener("click", () => step(-1));
  $("next").addEventListener("click", () => step(1));
  $("undo").addEventListener("click", () => { if (past.length) change(past.pop(), false); show(); });
  $("clear").addEventListener("click", () => change(EMPTY));
  $("example").addEventListener("click", () => {
    const p = new Puzzle(def);
    def.scramble().forEach((m) => p.apply(m));
    change(def.facelets(p));
  });

  // ---- Showing the current state ----

  function dress({ g, text }, c, wrong) {
    g.style.setProperty("--c", c === "." ? "" : def.colors[c]);
    g.classList.toggle("empty", c === ".");
    g.classList.toggle("wrong", wrong);
    if (!text) return;
    text.style.fill = c === "." ? "" : inkOn(def.colors[c]);
    text.textContent = c === "." ? "" : def.colorNames[c][0];
  }

  function show() {
    const check = about.check(cube);
    const wrong = new Set([...unsure, ...check.problems.flatMap((p) => p.cells)]);

    for (const { c, b, left } of swatches) {
      b.setAttribute("aria-checked", c === brush);
      b.tabIndex = c === brush ? 0 : -1;
      if (c === ".") continue;
      const n = each - check.counts[c];
      left.textContent = n < 0 ? `${-n} too many` : n ? `${n} left` : "done";
      left.classList.toggle("over", n < 0);
    }

    $("side-name").textContent = `${NAMES[side]} side`;
    $("side-hold").textContent = HOLD[side];
    strips.forEach((s, i) => s.style.setProperty("--c", def.colors[AROUND[side][i]]));
    for (const { f, svg, own, shapes } of sheets) {
      svg.toggleAttribute("hidden", f !== side);
      svg.setAttribute("aria-label", `${NAMES[f]} side`);
      own.forEach((i, k) => {
        dress(shapes[i], cube[i], wrong.has(i));
        shapes[i].cell.setAttribute("aria-label",
          `Sticker ${k + 1} of ${own.length}: ${colorName(cube[i])}${fixed.has(i) ? ", fixed centre" : ""}${wrong.has(i) ? ", check this one" : ""}`);
      });
    }
    for (const { f, b, own, shapes } of minis) {
      own.forEach((i) => dress(shapes[i], cube[i], wrong.has(i)));
      const empty = own.filter((i) => cube[i] === ".").length;
      b.setAttribute("aria-label", `${NAMES[f]} side, ${empty ? `${empty} empty` : "filled in"}`);
      b.setAttribute("aria-current", f === side);
    }

    $("undo").disabled = !past.length;
    $("clear").disabled = cube === EMPTY;
    if (!stroke) showResult(check);
  }

  function showResult(check) {
    const box = $("result");
    box.replaceChildren();
    box.className = "result " + (check.problems.length ? "bad" : check.valid ? "good" : "");
    const line = make("p", "result-title", box);
    if (note) make("p", "note", box).textContent = note;

    if (check.valid) {
      const solved = sheets.every(({ own }) => own.every((i) => cube[i] === cube[own[0]]));
      line.textContent = solved ? "This one is already solved." : "All good. This can be solved.";
      if (!solved) {
        const go = make("button", "main", box);
        go.textContent = "Show me how";
        go.addEventListener("click", () => openGuide());
      }
      return;
    }
    if (!check.problems.length) {
      line.textContent = `${check.empty} ${check.empty === 1 ? "sticker" : "stickers"} to go`;
      return;
    }
    line.textContent = `Something does not match a real ${def.name}`;
    const list = make("ul", "", box);
    const SHOWN = 4;
    for (const p of check.problems.slice(0, SHOWN)) {
      const li = make("li", "", list);
      make("span", "", li).textContent = p.text;
      if (!p.cells.length) continue;
      const sides = [...new Set(p.cells.map(faceOf))];
      const links = make("span", "where", li);
      for (const f of sides) {
        const b = make("button", "", links);
        b.textContent = NAMES[f];
        b.setAttribute("aria-label", `Show the ${NAMES[f].toLowerCase()} side`);
        b.addEventListener("click", () => goTo(f));
      }
    }
    const more = check.problems.length - SHOWN;
    if (more > 0) make("p", "note", box).textContent = `And ${more} more. Fix these first.`;
  }

  try {
    view = new View($("stage"), puzzle, {
      onTap(face) {
        if (!face.color || guide.open || scan.open) return;
        const i = def.cellAt(face.n, V.mean(face.pts));
        side = faceOf(i);
        paintCell(i, true);
        show();
      },
    });
    const [yaw, pitch] = lookAt("F");
    view.look = { yaw, pitch };
  } catch (e) {
    console.error(e); // entering colours still works without the 3D view
    $("stage").textContent = "The 3D view needs WebGL, which is turned off or missing in this browser.";
  }

  // ---- Switching between entering colours and following the solve ----

  function openGuide(focus = true) {
    setMode("guide");
    guide.start(cube);
    view?.resetLook();
    scrollTo(0, 0);
    if (focus) $("g-heading").focus({ preventScroll: true });
  }

  function setMode(mode) {
    const guiding = mode === "guide", scanning = mode === "scan";
    for (const id of ["entry", "scan", "guide"]) $(id).hidden = id !== mode;
    document.body.classList.toggle("guiding", guiding);
    document.body.classList.toggle("scanning", scanning);
    $("stage").classList.toggle("no-letters", !guiding);
    $("hint").textContent = guiding
      ? "Ringed stickers belong to the piece this step is about. Drag to look around."
      : scanning ? "The colours of the sides taken so far. They are sorted again when all sides are in."
      : "Drag to look around. You can also tap stickers here to colour them.";
  }

  $("g-edit").addEventListener("click", () => {
    guide.close();
    backToEntry();
  });

  function backToEntry() {
    setMode("entry");
    def.paint(puzzle, cube);
    view?.repaint();
    goTo(side);
  }

  // ---- Entering the colours with the camera ----

  scan = new RC.Scan({
    about, order: ORDER, names: NAMES, hold: holdForCamera, draw,
    onSide(face, state) {
      def.paint(puzzle, state);
      view?.repaint();
      view?.lookFrom(...lookAt(face));
    },
    onDone(result) {
      const { state, turned } = result;
      change(state);
      unsure.clear();
      result.unsure.forEach((i) => unsure.add(i));
      side = ORDER.find((f) => result.unsure.some((i) => faceOf(i) === f)) || ORDER[0];
      const names = turned.map((f) => NAMES[f].toLowerCase());
      note = (names.length ? `Held turned while scanning, and set right here: ${names.join(", ")}. ` : "") + (unsure.size ? "The ringed stickers were hard to see. Check those first: a tap changes a colour." : "Compare every side with your cube. A tap changes a colour.");
      backToEntry();
      $("result").scrollIntoView({ block: "center" });
    },
    onClose() {
      backToEntry();
      $("scan-open").focus();
    },
  });
  $("scan-open").addEventListener("click", () => {
    setMode("scan");
    scan.begin();
    scrollTo(0, 0);
    $("s-heading").focus({ preventScroll: true });
  });

  guide = new Guide(about, puzzle, view);
  setMode("entry");
  show();
  if (guide.isUnderWay(cube)) openGuide(false);
})();
