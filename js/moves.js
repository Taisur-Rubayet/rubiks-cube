// Turns as the user reads them: "R′" and "the right side downwards".
(function (root) {
  const RC = (root.RC = root.RC || {});

  // As seen from where the user is sitting: [clockwise, anticlockwise, half].
  const IN_WORDS = {
    U: ["the top layer to the left", "the top layer to the right", "the top layer half way round"],
    D: ["the bottom layer to the right", "the bottom layer to the left", "the bottom layer half way round"],
    R: ["the right side upwards", "the right side downwards", "the right side half way round"],
    L: ["the left side downwards", "the left side upwards", "the left side half way round"],
    F: ["the front clockwise", "the front anticlockwise", "the front half way round"],
    B: ["the back so its top goes left", "the back so its top goes right", "the back half way round"],
    M: ["the middle slice downwards", "the middle slice upwards", "the middle slice half way round"],
    E: ["the middle layer to the right", "the middle layer to the left", "the middle layer half way round"],
    S: ["the slice behind the front clockwise", "the slice behind the front anticlockwise", "the slice behind the front half way round"],
    r: ["the right side and the slice next to it upwards", "the right side and the slice next to it downwards", "the right side and the slice next to it half way round"],
    x: ["the whole cube upwards", "the whole cube downwards", "the whole cube over, so the back comes to the front"],
    y: ["the whole cube to the left", "the whole cube to the right", "the whole cube half way round, same side on top"],
    z: ["the whole cube onto its right side", "the whole cube onto its left side", "the whole cube upside down, same side in front"],
  };

  // A puzzle can bring its own words for its turns, as a list like those above or a function.
  RC.inWords = (m, def) => {
    const words = def?.words?.[m.name] || IN_WORDS[m.name];
    if (!words) return ""; // a turn nobody has described
    return typeof words === "function" ? words(m.count) : words[Math.abs(m.count) === 2 ? 2 : m.count > 0 ? 0 : 1];
  };
  RC.primes = (text) => text.replace(/([A-Za-z])'(?!\w)/g, "$1′");
  RC.pretty = (m, def) => RC.primes((def?.format || RC.format)(m));

  // The row of turns, with the made ones faded and the next one picked out.
  RC.moveChips = (def, moves, next, gapAt = 0) => moves.map((m, i) => {
    const li = document.createElement("li");
    li.textContent = RC.pretty(m, def);
    li.className = i < next ? "made" : i === next ? "next" : "";
    if (i && i === gapAt) li.classList.add("alg");
    li.setAttribute("aria-label", `${RC.pretty(m, def)}, ${RC.inWords(m, def)}${i < next ? ", done" : i === next ? ", next" : ""}`);
    return li;
  });
})(globalThis);
