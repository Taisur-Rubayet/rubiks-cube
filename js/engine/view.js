// Draws a Puzzle with WebGL, animates its turns and handles dragging.
// Drag a sticker to turn a layer; drag anywhere else to look around.
// Turns animate even with reduced motion on: seeing which layer moves is the point.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { V, M } = RC;

  const HOME = { yaw: -0.62, pitch: 0.5 };
  const FOV = 0.38;
  const PLASTIC = "#17181b";

  const VERTEX = `
    attribute vec3 position, normal, color;
    uniform mat3 piece, look;
    uniform vec3 lens, shift, away; // away: how far this piece is from its place. lens: x scale, y scale, distance
    varying vec3 vNormal, vColor, vEye;
    void main() {
      vec3 p = look * (piece * position + away) - shift;
      p.z -= lens.z;
      vNormal = look * (piece * normal);
      vColor = color;
      vEye = -p;
      float near = 1.0, far = 60.0;
      gl_Position = vec4(p.x * lens.x, p.y * lens.y,
        (p.z * (far + near) + 2.0 * far * near) / (near - far), -p.z);
    }`;
  const FRAGMENT = `
    precision mediump float;
    varying vec3 vNormal, vColor, vEye;
    void main() {
      vec3 n = normalize(vNormal), eye = normalize(vEye), light = normalize(vec3(-0.35, 0.8, 0.75));
      float lit = 0.8 + 0.24 * max(dot(n, light), 0.0);
      // A wide lamp and a small one, seen in the glossy plastic.
      vec3 r = reflect(-eye, n);
      float lamp = smoothstep(0.1, 0.0, abs(r.y - 0.62) - 0.1) * smoothstep(0.35, 0.0, abs(r.x + 0.15) - 0.35);
      float spark = pow(max(dot(r, light), 0.0), 60.0);
      float rim = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
      gl_FragColor = vec4(vColor * lit + 0.13 * lamp + 0.22 * spark + 0.1 * rim, 1.0);
    }`;

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

  class View {
    // stage: an element holding the <canvas>. onTurn(move) runs when a turn lands,
    // onDrag(move, slide) when the user has turned a layer by hand: pass both on to turn(), which
    // finishes the turn from where the finger let go. Without onDrag every drag looks around.
    // canTurn(name) can refuse a turn by hand. onTap(face) gets the face that was tapped.
    // onDraw runs after every picture.
    constructor(stage, puzzle, { onTurn = () => {}, onDrag = null, canTurn = () => true, onTap = null, onDraw = () => {}, letters = true } = {}) {
      this.stage = stage;
      this.canvas = stage.querySelector("canvas");
      this.puzzle = puzzle;
      this.onTurn = onTurn;
      this.onDrag = onDrag;
      this.canTurn = canTurn;
      this.onTap = onTap;
      this.onDraw = onDraw;
      this.held = null; // the layer under the finger: { name, angle, pieces, pull, stuck }
      this.apart = 0;   // how far the pieces are pulled apart
      this.queue = [];
      this.current = null;
      this.look = { ...HOME, ...puzzle.def.look };

      const gl = (this.gl = this.canvas.getContext("webgl", { antialias: true, alpha: true }));
      if (!gl) throw new Error("WebGL is not available");
      this.setUp();
      this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
      this.canvas.addEventListener("webglcontextrestored", () => { this.setUp(); this.redraw(); });

      this.labels = (letters ? puzzle.def.labels : []).map((label) => {
        const el = document.createElement("span");
        el.className = "face-letter" + (puzzle.def.pill ? " pill" : "");
        el.textContent = label.text;
        el.setAttribute("aria-hidden", "true");
        stage.append(el);
        return { ...label, el };
      });

      this.listen();
      new ResizeObserver(() => this.redraw()).observe(stage);
      this.redraw();
    }

    setUp() {
      const gl = this.gl;
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
        throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.enable(gl.DEPTH_TEST);

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      this.fillBuffer();
      ["position", "normal", "color"].forEach((name, i) => {
        const at = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 36, i * 12);
      });
      this.uniform = Object.fromEntries(["piece", "look", "lens", "shift", "away"].map((n) => [n, gl.getUniformLocation(program, n)]));
    }

    // All pieces share one buffer; each remembers its own range.
    fillBuffer() {
      const gl = this.gl;
      const data = [];
      const fan = (pts, n, color) => {
        for (let i = 1; i + 1 < pts.length; i++)
          for (const p of [pts[0], pts[i], pts[i + 1]]) data.push(...p, ...n, ...color);
      };
      // A sticker bulges a little, so that light runs over it.
      const bulge = (pts, n, color) => {
        const heart = V.mean(pts), far = Math.max(...pts.map((p) => V.len(V.sub(p, heart))));
        const lean = pts.map((p) => V.norm(V.add(n, V.scale(V.sub(p, heart), 0.16 / far))));
        pts.forEach((p, i) => {
          const k = (i + 1) % pts.length;
          data.push(...heart, ...n, ...color, ...p, ...lean[i], ...color, ...pts[k], ...lean[k], ...color);
        });
      };
      this.ranges = new Map();
      for (const piece of this.puzzle.pieces) {
        const start = data.length / 9;
        for (const f of piece.faces) {
          fan(f.pts, f.n, rgb(PLASTIC));
          if (!f.color) continue;
          if (f.sticker) { // a piece that brings its own outline
            const shrunk = (k, lift) => f.sticker.map((p) => V.add(V.lerp(f.heart, p, k), V.scale(f.n, lift)));
            bulge(f.sticker, f.n, rgb(f.color));
            if (!f.mark) continue;
            fan(shrunk(0.84, 0.008), f.n, rgb(PLASTIC));
            fan(shrunk(0.75, 0.016), f.n, [1, 1, 1]);
            fan(shrunk(0.6, 0.024), f.n, rgb(f.color));
            continue;
          }
          bulge(RC.sticker(f, 0.055, 0.13, 0.012), f.n, rgb(f.color));
          if (f.mark) { // a dark and a white ring, visible on every colour
            fan(RC.sticker(f, 0.13, 0.12, 0.02), f.n, rgb(PLASTIC));
            fan(RC.sticker(f, 0.18, 0.11, 0.028), f.n, [1, 1, 1]);
            fan(RC.sticker(f, 0.25, 0.09, 0.036), f.n, rgb(f.color));
          }
        }
        this.ranges.set(piece, [start, data.length / 9 - start]);
      }
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    }

    // Call after changing the colours or marks of the puzzle's faces.
    repaint() {
      this.fillBuffer();
      this.redraw();
    }

    // ---- Turning ----

    // slide: { from, to }, the angles to start and end at, if not from rest.
    turn(move, ms = 230, slide = { from: 0, to: this.puzzle.angleOf(move) }) {
      this.queue.push({ move, ms, slide });
      this.redraw();
    }

    get busy() {
      return Boolean(this.current || this.queue.length || this.held);
    }

    // Drop every waiting turn, including one that is halfway.
    stop() {
      this.queue = [];
      this.current = this.held = null;
      this.redraw();
    }

    // Every piece flies out a little and comes back.
    cheer() {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      this.cheering = performance.now();
      this.redraw();
    }

    advance(now) {
      let start = now;
      for (;;) {
        if (!this.current) {
          if (!this.queue.length || this.held) return;
          const { move, ms, slide } = this.queue.shift();
          this.current = {
            move, start, slide,
            ms: ms * (Math.abs(move.count) > 1 ? 1.4 : 1),
            pieces: new Set(this.puzzle.piecesIn(move.name)),
          };
        }
        const { move, ms } = this.current;
        const end = this.current.start + ms;
        if (now < end) return;
        this.current = null;
        if (move.count) { // 0: a layer that was let go too early falls back
          this.puzzle.apply(move);
          this.onTurn(move);
        }
        start = end; // the next turn picks up exactly where this one ended
      }
    }

    // ---- Camera ----

    camera() {
      const { width, height } = this.stage.getBoundingClientRect();
      const lookAt = M.mul(M.rotation([1, 0, 0], this.look.pitch), M.rotation([0, 1, 0], this.look.yaw));
      const zoom = 1 / Math.tan(FOV / 2);
      const aspect = width / height || 1;
      const { focus = [0, 0, 0], radius } = this.puzzle.def.mixed || this.puzzle.def; // what to keep in the picture
      return {
        width, height, look: lookAt,
        shift: M.apply(lookAt, focus),
        distance: (radius * 1.03 * (1 + 0.8 * this.apart)) / Math.sin(FOV / 2),
        sx: aspect > 1 ? zoom / aspect : zoom,
        sy: aspect > 1 ? zoom : zoom * aspect,
      };
    }

    project(p, cam = this.camera()) {
      const q = V.sub(M.apply(cam.look, p), cam.shift), depth = cam.distance - q[2];
      return [
        ((q[0] * cam.sx) / depth + 1) * cam.width / 2,
        (1 - (q[1] * cam.sy) / depth) * cam.height / 2,
      ];
    }

    resetLook() {
      const { yaw, pitch } = { ...HOME, ...this.puzzle.def.look };
      this.lookFrom(yaw, pitch);
    }

    // Swing the camera round, the short way.
    lookFrom(yaw, pitch) {
      const full = 2 * Math.PI, { look } = this;
      const turn = ((((yaw - look.yaw) % full) + full * 1.5) % full) - Math.PI;
      const to = { yaw: look.yaw + turn, pitch };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) this.look = to;
      else this.swing = { from: { ...look }, to, start: performance.now() };
      this.redraw();
    }

    moveCamera(now) {
      if (!this.swing) return;
      const { from, to, start } = this.swing;
      const t = Math.min(1, Math.max(0, now - start) / 350), k = ease(t);
      this.look = { yaw: from.yaw + (to.yaw - from.yaw) * k, pitch: from.pitch + (to.pitch - from.pitch) * k };
      if (t === 1) this.swing = null;
    }

    // ---- Drawing ----

    redraw() {
      if (this.frame) return;
      this.frame = requestAnimationFrame((now) => {
        this.frame = 0;
        this.advance(now);
        this.moveCamera(now);
        this.draw(now);
        this.onDraw();
        if (this.current || (this.queue.length && !this.held) || this.swing || this.cheering) this.redraw();
      });
    }

    draw(now) {
      const gl = this.gl, cam = this.camera();
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(cam.width * ratio), h = Math.round(cam.height * ratio);
      if (!w || !h) return;
      if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(this.uniform.look, false, M.transpose(cam.look));
      gl.uniform3f(this.uniform.shift, ...cam.shift);
      gl.uniform3f(this.uniform.lens, cam.sx, cam.sy, cam.distance);

      const c = this.current || this.held;
      const angle = this.current
        ? c.slide.from + (c.slide.to - c.slide.from) * ease(Math.min(1, Math.max(0, now - c.start) / (c.ms || 1)))
        : c?.angle;
      const partial = c && M.rotation(this.puzzle.def.turns[c.name || c.move.name].axis, angle);
      let out = this.apart;
      if (this.cheering) {
        const t = (now - this.cheering) / 750;
        if (t < 1) out += 0.3 * Math.sin(Math.PI * Math.max(0, t)); else this.cheering = 0;
      }
      for (const piece of this.puzzle.pieces) {
        const m = c && c.pieces.has(piece) ? M.mul(partial, piece.rot) : piece.rot;
        gl.uniformMatrix3fv(this.uniform.piece, false, M.transpose(m));
        gl.uniform3f(this.uniform.away, ...V.scale(M.apply(m, piece.home), out));
        gl.drawArrays(gl.TRIANGLES, ...this.ranges.get(piece));
      }

      const eye = M.apply(M.transpose(cam.look), V.add(cam.shift, [0, 0, cam.distance]));
      for (const label of this.labels) {
        const toEye = V.norm(V.sub(eye, label.at));
        const [x, y] = this.project(label.at, cam);
        label.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        label.el.style.opacity = out ? 0 : Math.min(1, Math.max(0, (V.dot(label.n, toEye) - 0.1) * 6));
      }
    }

    // ---- Pointer ----

    // The nearest point of the puzzle under a pixel, or null.
    pick(x, y) {
      const cam = this.camera(), back = M.transpose(cam.look);
      const eye = M.apply(back, V.add(cam.shift, [0, 0, cam.distance]));
      const dir = V.norm(M.apply(back, [((2 * x) / cam.width - 1) / cam.sx, (1 - (2 * y) / cam.height) / cam.sy, -1]));
      let best = null;
      for (const piece of this.puzzle.pieces) {
        const inv = M.transpose(piece.rot), out = V.scale(piece.home, this.apart);
        const o = V.sub(M.apply(inv, eye), out), d = M.apply(inv, dir);
        for (const f of piece.faces) {
          const facing = V.dot(f.n, d);
          if (facing >= 0) continue;
          const t = V.dot(f.n, V.sub(f.pts[0], o)) / facing;
          if (best && t >= best.t) continue;
          const p = V.add(o, V.scale(d, t));
          // Angles from the point to the outline add up to a full turn only from inside.
          const round = f.pts.reduce((sum, a, i) => {
            const u = V.sub(a, p), w = V.sub(f.pts[(i + 1) % f.pts.length], p);
            return sum + Math.atan2(V.dot(f.n, V.cross(u, w)), V.dot(u, w));
          }, 0);
          if (Math.abs(round) > Math.PI)
            best = { t, piece, face: f, point: M.apply(piece.rot, V.add(p, out)), normal: M.apply(piece.rot, f.n) };
        }
      }
      return best;
    }

    // The layer that carries the picked point most nearly along the drag, with its pull: how the
    // point moves on the screen, in pixels for each radian.
    turnFor(hit, dx, dy) {
      const from = this.project(hit.point), drag = Math.hypot(dx, dy);
      let best = null;
      // Turning a side by its own face only counts if no other layer goes along with the drag.
      for (const flat of [false, true]) for (const name of this.puzzle.def.dragTurns) {
        if (flat && best?.match > 0.5) break;
        const t = this.puzzle.def.turns[name];
        if (Math.abs(V.dot(t.axis, hit.normal)) > 0.7 !== flat || !this.puzzle.isInTurn(hit.piece, name)) continue;
        const to = this.project(V.add(hit.point, V.scale(V.cross(t.axis, hit.point), 0.01)));
        const sx = to[0] - from[0], sy = to[1] - from[1];
        if (Math.hypot(sx, sy) < 0.2) continue; // too near the axis to pull on
        const match = Math.abs(sx * dx + sy * dy) / ((Math.hypot(sx, sy) || 1) * drag);
        if (!best || match > best.match + 1e-6) best = { name, match, pull: [sx * 100, sy * 100] };
      }
      return best;
    }

    // The layer follows the finger, dx and dy pixels from where it was taken.
    pullTo(dx, dy) {
      const { held } = this, [px, py] = held.pull;
      const angle = (dx * px + dy * py) / Math.max(px * px + py * py, 3600);
      held.angle = held.stuck ? 0.09 * Math.tanh(4 * angle) : angle;
      this.redraw();
    }

    // The finger is gone: on to the nearest place the layer fits, at least one step if it was
    // clearly meant.
    letGo(cancel) {
      const { name, angle, stuck } = this.held, one = this.puzzle.def.turns[name].angle, round = Math.round((2 * Math.PI) / Math.abs(one));
      let steps = Math.round(angle / one);
      if (!steps && Math.abs(angle) > 0.2 * Math.abs(one)) steps = Math.sign(angle / one);
      if (stuck || cancel) steps = 0;
      const slide = { from: angle, to: steps * one };
      let count = ((steps % round) + round) % round;
      if (count > round / 2) count -= round;
      this.held = null;
      const ms = 60 + 110 * Math.min(1, Math.abs(slide.to - angle));
      if (count) this.onDrag({ name, count }, slide, ms);
      else this.turn({ name, count: 0 }, ms, slide);
    }

    listen() {
      let grab = null;
      const at = (e) => {
        const r = this.stage.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (grab || e.button !== 0) return;
        const [x, y] = at(e);
        // A drag that starts mid-turn would aim at a layer that is still moving.
        const hit = this.pick(x, y);
        grab = { id: e.pointerId, x, y, hit: this.onDrag && hit, tap: hit, stale: this.busy };
        this.canvas.setPointerCapture(e.pointerId);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        const [x, y] = at(e);
        if (!grab) {
          if (e.pointerType === "mouse") this.canvas.style.cursor = this.pick(x, y) ? "pointer" : "grab";
          return;
        }
        if (e.pointerId !== grab.id) return;
        const dx = x - grab.x, dy = y - grab.y;
        if (grab.hit) {
          if (grab.held) return this.held === grab.held && this.pullTo(dx, dy);
          if (grab.stale || this.busy || Math.hypot(dx, dy) < 8) return;
          const layer = this.turnFor(grab.hit, dx, dy);
          if (!layer) { grab.hit = grab.tap = null; return; } // look around instead
          this.held = grab.held = { name: layer.name, pull: layer.pull, angle: 0, pieces: new Set(this.puzzle.piecesIn(layer.name)), stuck: !this.canTurn(layer.name) };
          Object.assign(grab, { x, y }); // starts here, without a jump
          return;
        }
        if (grab.tap && Math.hypot(dx, dy) < 6) return; // still a tap
        grab.tap = null;
        this.swing = null;
        this.look.yaw += dx * 0.009;
        this.look.pitch = Math.min(1.45, Math.max(-1.45, this.look.pitch + dy * 0.009));
        grab.x = x;
        grab.y = y;
        this.redraw();
      });
      const release = (e) => {
        if (!grab || e.pointerId !== grab.id) return;
        if (grab.held && this.held === grab.held) this.letGo(e.type === "pointercancel");
        grab = null;
      };
      this.canvas.addEventListener("pointerup", (e) => {
        if (grab && e.pointerId === grab.id && grab.tap && this.onTap) this.onTap(grab.tap.face);
        release(e);
      });
      this.canvas.addEventListener("pointercancel", release);
    }
  }

  RC.View = View;
})(globalThis);
