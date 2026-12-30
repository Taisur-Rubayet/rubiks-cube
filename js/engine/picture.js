// A still picture of a puzzle as SVG, for pages that need many small ones.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M } = RC;
  const HOME = { yaw: -0.66, pitch: 0.55 }; // front, right and top

  // The pieces from back to front. No two solids overlap, so a face of one has the other wholly
  // on its far side, and that tells which of them is in front. Two such faces that disagree
  // mean that neither covers the other.
  function backToFront(solids) {
    const behind = solids.map(() => []);
    const beyond = (a, b) => a.faces.filter((f) => b.pts.every((p) => V.dot(f.n, V.sub(p, f.pts[0])) > -1e-3)).map((f) => f.n[2]);
    solids.forEach((a, i) => solids.forEach((b, k) => {
      if (k <= i) return;
      const nearer = [...beyond(a, b), ...beyond(b, a).map((z) => -z)]; // above 0: b is nearer than a
      if (!nearer.length) return;
      if (nearer.every((z) => z > 1e-6)) behind[k].push(i);
      if (nearer.every((z) => z < -1e-6)) behind[i].push(k);
    }));
    const order = [], done = new Set();
    const visit = (i) => {
      if (done.has(i)) return;
      done.add(i);
      behind[i].forEach(visit);
      order.push(i);
    };
    solids.forEach((_, i) => visit(i));
    return order;
  }

  RC.picture = function (puzzle) {
    const { radius: r, focus = [0, 0, 0], look } = puzzle.def, { yaw, pitch } = { ...HOME, ...look };
    const turn = M.mul(M.rotation([1, 0, 0], pitch), M.rotation([0, 1, 0], yaw)), shift = M.apply(turn, focus);
    const path = (pts) => "M" + pts.map((q) => `${(((q[0] - shift[0]) / r) * 50 + 50).toFixed(1)} ${(50 - ((q[1] - shift[1]) / r) * 50).toFixed(1)}`).join("L") + "Z";

    const solids = puzzle.pieces.filter((p) => p.faces.some((f) => f.color)).map((piece) => { // not the core
      const at = (p) => M.apply(turn, M.apply(piece.rot, p));
      const faces = piece.faces.map((f) => ({ n: at(f.n), pts: f.pts.map(at), color: f.color, sticker: f.color && (f.sticker || RC.sticker(f, 0.055, 0.1, 0)).map(at) }));
      return { faces, pts: faces.flatMap((f) => f.pts) };
    });
    let out = "";
    for (const i of backToFront(solids)) {
      const seen = solids[i].faces.filter((f) => f.n[2] > 0.01);
      out += `<path fill="#17181b" stroke="#17181b" d="${seen.map((f) => path(f.pts)).join("")}"/>`;
      for (const f of seen) if (f.color) out += `<path fill="${f.color}" d="${path(f.sticker)}"/>`;
    }
    return `<svg viewBox="5 5 90 90" aria-hidden="true">${out}</svg>`;
  };
})(globalThis);
