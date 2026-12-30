// Reads which puzzle the page is about from the address (?puzzle=ivy) and fills in the menus.
(function (root) {
  const RC = (root.RC = root.RC || {});

  // needs is what a puzzle must have to be offered: "lesson" or "solve".
  RC.page = function (here, needs) {
    const key = new URLSearchParams(location.search).get("puzzle");
    const about = RC.puzzles.find((p) => p.def.key === key && p[needs]) || RC.puzzles[0];

    const list = document.getElementById("puzzles");
    for (const { def } of RC.puzzles.filter((p) => p[needs])) {
      const a = document.createElement("a");
      a.href = `${here}?puzzle=${def.key}`;
      a.textContent = def.name;
      if (def === about.def) a.setAttribute("aria-current", "page");
      list.append(a);
    }
    // Learn and Solve keep the puzzle, unless it has no solver.
    if (about.solve) for (const a of document.querySelectorAll("nav a[data-keep]")) a.href = `${a.dataset.keep}?puzzle=${about.def.key}`;
    return about;
  };
})(globalThis);
