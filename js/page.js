// Reads which puzzle the page is about from the address (?puzzle=ivy) and fills in the menus.
(function (root) {
  const RC = (root.RC = root.RC || {});

  // needs is what a puzzle must have to be offered: "lesson" or "solve".
  RC.page = function (here, needs) {
    const key = new URLSearchParams(location.search).get("puzzle");
    const about = RC.puzzles.find((p) => p.def.key === key && p[needs]) || RC.puzzles[0];

    RC.bigName(about.def.name);
    const list = document.getElementById("puzzles");
    for (const { def } of RC.puzzles.filter((p) => p[needs])) {
      const a = document.createElement("a");
      a.href = `${here}?puzzle=${def.key}`;
      if (RC.picture) a.innerHTML = RC.picture(new RC.Puzzle(def));
      a.append(def.name);
      if (def === about.def) a.setAttribute("aria-current", "page");
      list.append(a);
    }
    // On a phone the menu is one row to swipe. Start it at this puzzle.
    const current = list.querySelector("[aria-current]");
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.clientWidth) / 2;
    // The other pages keep the puzzle, unless it has no solver.
    for (const a of document.querySelectorAll("a[data-keep]")) if (a.dataset.keep !== "solve.html" || about.solve) a.href = `${a.dataset.keep}?puzzle=${about.def.key}`;
    return about;
  };
})(globalThis);
