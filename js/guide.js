// Walks the user through a solution, one turn at a time.
// The position is a number of turns made, from 0 to the length of the whole solve.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const { invert, inWords, pretty, primes, moveChips } = RC;
  const $ = (id) => document.getElementById(id);

  const PAUSE = 260; // between turns while playing

  class Guide {
    // view may be null when there is no WebGL: the written steps still work.
    // about is the puzzle's entry in RC.puzzles.
    constructor(about, puzzle, view) {
      Object.assign(this, { about, def: about.def, store: `${about.def.key}-place` });
      this.puzzle = puzzle;
      this.view = view;
      this.at = 0;
      this.playing = false;
      this.open = false;
      if (view) view.onTurn = () => this.landed();
      else $("g-play").disabled = true;

      $("g-next").addEventListener("click", () => { this.pause(); this.forward(); });
      $("g-back").addEventListener("click", () => { this.pause(); this.back(); });
      $("g-play").addEventListener("click", () => (this.playing ? this.pause() : this.play()));
      addEventListener("keydown", (e) => {
        if (!this.open || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === "ArrowRight") $("g-next").click();
        else if (e.key === "ArrowLeft") $("g-back").click();
        else return;
        e.preventDefault();
      });
    }

    start(cube) {
      this.cube = cube;
      this.stages = this.about.solve(cube);
      this.steps = [];
      let from = 0;
      this.stages.forEach((stage, i) => {
        stage.from = from;
        for (const step of stage.steps) {
          this.steps.push({ ...step, stage: i, from });
          from += step.moves.length;
        }
      });
      this.moves = this.steps.flatMap((s) => s.moves);
      this.open = true;
      this.buildStages();
      this.jump(this.remembered());
    }

    close() {
      this.pause();
      this.open = false;
      this.view?.stop();
      this.mark([]);
    }

    // A reload in the middle of a solve must not lose the place: the real cube is half turned.
    remembered() {
      try {
        const saved = JSON.parse(localStorage.getItem(this.store));
        if (saved.cube === this.cube && saved.at >= 0 && saved.at <= this.moves.length) return saved.at;
      } catch { /* nothing saved */ }
      return 0;
    }
    remember() {
      try {
        if (!this.step) localStorage.removeItem(this.store); // solved: next time starts from the top
        else localStorage.setItem(this.store, JSON.stringify({ cube: this.cube, at: this.at }));
      } catch { /* not saved */ }
    }

    // The step that holds the next turn, or undefined when solved.
    get step() {
      return this.steps.find((s) => this.at < s.from + s.moves.length);
    }

    // Was the user part way through solving this very cube when the page closed?
    isUnderWay(cube) {
      this.cube = cube;
      this.moves = { length: Infinity };
      return this.about.check(cube).valid && this.remembered() > 0;
    }

    // ---- Moving ----

    forward() {
      if (this.at >= this.moves.length) return;
      this.view?.turn(this.moves[this.at], 380);
      this.at++;
      this.show();
    }

    back() {
      if (!this.at) return;
      this.at--;
      this.view?.turn(invert(this.moves[this.at]), 260);
      this.show();
    }

    // Straight to a place, without animation.
    jump(at) {
      this.pause();
      this.view?.stop();
      this.def.paint(this.puzzle, this.cube);
      this.moves.slice(0, at).forEach((m) => this.puzzle.apply(m));
      this.at = at;
      this.marked = null;
      this.show();
    }

    // Plays to the end of the step, then waits so the next one can be read.
    play() {
      if (!this.step) return;
      this.playing = this.step;
      if (!this.view.busy) this.forward();
      this.show();
    }

    pause() {
      clearTimeout(this.timer);
      this.playing = false;
      if (this.open) this.show();
    }

    landed() {
      if (!this.playing || this.view.busy) return;
      if (this.step !== this.playing) return this.pause();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.forward(), PAUSE);
    }

    // ---- Showing ----

    buildStages() {
      $("g-stages").replaceChildren(...this.stages.map((stage) => {
        const li = document.createElement("li"), b = document.createElement("button");
        b.type = "button";
        b.textContent = stage.title;
        b.addEventListener("click", () => this.jump(stage.from));
        li.append(b);
        return li;
      }));
    }

    mark(focus) {
      const key = focus.join();
      if (key === this.marked) return;
      this.marked = key;
      const wanted = new Set(focus.map((piece) => [...piece].map((c) => this.def.colors[c]).sort().join()));
      for (const piece of this.puzzle.pieces) {
        const faces = piece.faces.filter((f) => f.color);
        const on = wanted.has(faces.map((f) => f.color).sort().join());
        for (const f of faces) f.mark = on;
      }
      this.view?.repaint();
    }

    show() {
      const step = this.step, total = this.moves.length;
      const now = step ? step.stage : this.stages.length;
      $("g-count").textContent = step ? `Turn ${this.at + 1} of ${total}` : `Solved in ${total} turns`;
      $("g-back").disabled = !this.at;
      $("g-next").disabled = !step;
      $("g-play").disabled = !step || !this.view;
      $("g-play").textContent = this.playing ? "Pause" : "Play step";

      [...$("g-stages").children].forEach((li, i) => {
        const empty = !this.stages[i].steps.length;
        li.className = empty ? "skipped" : i < now ? "done" : i === now ? "now" : "";
        const b = li.firstChild;
        b.disabled = empty;
        b.toggleAttribute("aria-current", i === now);
        li.dataset.note = empty ? "already right" : i < now ? "done" : "";
      });

      $("g-hold").hidden = this.at > 0;
      $("g-step").hidden = !step;
      $("g-end").hidden = Boolean(step);
      this.mark(step ? step.focus : []);
      this.remember();
      if (!step) return;

      const stage = this.stages[step.stage];
      const mates = this.steps.filter((s) => s.stage === step.stage);
      $("g-title").textContent = stage.title;
      $("g-goal").textContent = stage.goal;
      $("g-learn").href = `learn.html?puzzle=${this.def.key}#${stage.id}`;
      $("g-part").textContent = mates.length > 1 ? `Step ${mates.indexOf(step) + 1} of ${mates.length}` : "";
      $("g-text").textContent = primes(step.text);

      const next = this.at - step.from;
      $("g-moves").replaceChildren(...moveChips(this.def, step.moves, next, step.setup));
      const move = step.moves[next];
      $("g-now").replaceChildren(
        Object.assign(document.createElement("b"), { textContent: pretty(move) }),
        ` Turn ${inWords(move, this.def)}.`
      );
    }
  }

  RC.Guide = Guide;
})(globalThis);
