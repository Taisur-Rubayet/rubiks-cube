// How the page looks around the puzzle: its name in big letters behind it, and the colours.
//
// The page takes the colour of the side that faces you, as strong as that side is solved.
(function (root) {
  const RC = (root.RC = root.RC || {});

  // ---- The letters ----

  // Our own lettering, drawn as thick lines so that a name can fill any space without its lines
  // getting thinner. Corners of a letter are at 0 and 1; an r rounds the bend at that point.
  const LETTERS = {
    A: ["0,1 r0,0 r1,0 1,1", "0,.6 1,.6"], B: ["0,.5 0,0 r1,0 r1,.5 0,.5 0,1 r1,1 r1,.5 0,.5"],
    C: ["1,.25 r1,0 r0,0 r0,1 r1,1 1,.75"], E: ["1,0 0,0 0,1 1,1", "0,.5 .85,.5"], F: ["1,0 0,0 0,1", "0,.5 .85,.5"],
    G: ["1,.22 r1,0 r0,0 r0,1 r1,1 1,.55 .6,.55"], H: ["0,0 0,1", "1,0 1,1", "0,.5 1,.5"], I: ["0,0 0,1"],
    K: ["0,0 0,1", "1.1,-.1 .1,.5 1.1,1.1"], M: ["0,1 r0,0 r1,0 1,1", ".5,0 .5,1"], N: ["0,1 r0,0 r1,0 1,1"],
    O: ["0,.5 r0,0 r1,0 r1,1 r0,1 0,.5"], P: ["0,1 0,0 r1,0 r1,.55 0,.55"], Q: ["0,.5 r0,0 r1,0 r1,1 r0,1 0,.5", ".5,.7 1.1,1.1"],
    R: ["0,1 0,0 r1,0 r1,.5 0,.5", ".4,.5 r1,.5 1,1"], S: ["1,.22 r1,0 r0,0 r0,.5 r1,.5 r1,1 r0,1 0,.78"],
    U: ["0,0 r0,1 r1,1 1,0"], V: ["-.05,-.1 .5,1 1.05,-.1"], W: ["0,0 r0,1 r1,1 1,0", ".5,0 .5,1"],
    X: ["-.1,-.1 1.1,1.1", "1.1,-.1 -.1,1.1"], Y: ["0,0 r0,.55 r1,.55 1,0", ".5,.55 .5,1"],
    1: ["0,0 1,0 1,1"], 2: ["0,.22 r0,0 r1,0 r1,.5 r0,.5 0,1 1,1"], 3: ["0,0 r1,0 r1,.5 .35,.5", ".35,.5 r1,.5 r1,1 0,1"],
    4: ["0,0 0,.6 1,.6", "1,0 1,1"], 5: ["1,0 0,0 0,.45 r1,.45 r1,1 0,1"], "-": ["0,.5 1,.5"], " ": [],
  };
  // The room a letter takes, where most take 1.
  const WIDTH = { I: 0.34, 1: 0.66, "-": 0.6, " ": 0.3, M: 1.35, W: 1.35 };

  // The name as a path with lines of the given thickness, filling w by h.
  RC.nameLines = function (name, w, h) {
    const chars = [...name.toUpperCase()], GAP = 0.13;
    const unit = w / (chars.reduce((sum, c) => sum + (WIDTH[c] || 1), 0) + GAP * (chars.length - 1));
    const thick = Math.min(0.32 * unit, h / 5.5);
    let left = 0, d = "";
    for (const c of chars) {
      if (!LETTERS[c]) throw new Error(`No letter drawn for ${c}`);
      const wide = (WIDTH[c] || 1) * unit, across = Math.max(0, wide - thick), down = h - thick;
      for (const line of LETTERS[c]) {
        const pts = line.split(" ").map((p) => {
          const [x, y] = p.replace("r", "").split(",").map(Number);
          return { round: p[0] === "r", x: left + (across ? thick / 2 + x * across : wide / 2), y: thick / 2 + y * down };
        });
        pts.forEach((p, i) => {
          const at = (q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
          if (!p.round) { d += `${i ? "L" : "M"}${at(p)}`; return; }
          const toward = (q) => {
            const long = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = Math.min(across / (WIDTH[c] > 1 ? 4 : 2), down * 0.2, long) / long;
            return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
          };
          d += `L${at(toward(pts[i - 1]))}Q${at(p)} ${at(toward(pts[i + 1]))}`;
        });
      }
      left += wide + GAP * unit;
    }
    return { d, thick };
  };

  // Puts the name behind the puzzle. The page's heading says it to screen readers.
  RC.bigName = function (name) {
    const box = document.createElement("div");
    box.className = "big-name";
    box.setAttribute("aria-hidden", "true");
    document.querySelector(".stage-area").prepend(box);
    new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w || !h) return;
      const { d, thick } = RC.nameLines(name, w, h);
      box.innerHTML = `<svg width="${w}" height="${h}"><path d="${d}" stroke-width="${thick.toFixed(1)}"/></svg>`;
    }).observe(box);
  };

  // ---- The colours ----

  const PAPER = [223, 229, 232], PANEL = [247, 249, 249], SLATE = [70, 80, 87], WHITE = [255, 255, 255];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const css = (c) => `rgb(${c.map(Math.round).join()})`;
  const light = (c) => c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  RC.contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

  // All colours of the page for a side of this colour (r, g, b) that is this far together, 0 to 1.
  RC.pageColours = function (side, whole) {
    const room = mix(PAPER, side, 0.66 * whole);
    let act = mix(SLATE, side, whole);
    while (RC.contrast(act, WHITE) < 5.2) act = act.map((v) => v * 0.96); // white words go on it
    return { room, name: room.map((v) => v * 0.83), panel: mix(PANEL, side, 0.09 * whole), line: mix([188, 198, 203], side, 0.3 * whole), act };
  };

  // Call after every picture of the puzzle. Without sides it goes by how the puzzle is now.
  RC.colourPage = function (view, sides = RC.sidesNow(view.puzzle)) {
    const { V, M } = RC, eye = M.apply(M.transpose(view.camera().look), [0, 0, 1]);
    let sum = 0, whole = 0, side = [0, 0, 0];
    for (const s of sides) {
      const w = Math.max(0, V.dot(s.n, eye)) ** 10;
      sum += w;
      whole += w * s.whole;
      side = side.map((v, i) => v + w * s.whole * rgb(s.color)[i]);
    }
    side = whole > 0 ? side.map((v) => v / whole) : PAPER;
    const now = RC.pageColours(side, whole / sum), key = Object.values(now).map(css).join();
    if (key === view.pageKey) return;
    view.pageKey = key;
    for (const [name, c] of Object.entries(now)) document.documentElement.style.setProperty(`--${name}`, css(c));
  };
})(globalThis);
