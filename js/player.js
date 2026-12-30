// Plays one short sequence on the 3D cube, with back, play and next.
(function (root) {
  const RC = (root.RC = root.RC || {});
  const $ = (id) => document.getElementById(id);
  const TURN = 420, PAUSE = 220; // ms

  class Player {
    // view may be null when there is no WebGL: the turns can still be read.
    constructor(puzzle, view) {
      Object.assign(this, { puzzle, view, moves: [], before: [], at: 0, playing: false });
      if (view) view.onTurn = () => this.landed();
      $("p-back").addEventListener("click", () => { this.pause(); this.back(); });
      $("p-next").addEventListener("click", () => { this.pause(); this.forward(); });
      $("p-play").addEventListener("click", () => (this.playing ? this.pause() : this.play()));
    }

    load({ name, cube, before, moves }, autoplay) {
      Object.assign(this, { cube, before, moves });
      $("p-name").textContent = name;
      this.rewind();
      if (autoplay && moves.length && this.view) this.timer = setTimeout(() => this.play(), 450);
    }

    rewind() {
      this.pause();
      this.view?.stop();
      this.puzzle.def.paint(this.puzzle, this.cube);
      this.before.forEach((m) => this.puzzle.apply(m));
      this.at = 0;
      this.view?.repaint();
      this.show();
    }

    forward() {
      if (this.at >= this.moves.length) return;
      this.view?.turn(this.moves[this.at++], TURN);
      this.show();
    }

    back() {
      if (!this.at) return;
      this.view?.turn(RC.invert(this.moves[--this.at]), TURN * 0.7);
      this.show();
    }

    play() {
      if (this.at >= this.moves.length) this.rewind();
      this.playing = true;
      if (!this.view.busy) this.forward();
      this.show();
    }

    pause() {
      clearTimeout(this.timer);
      this.playing = false;
      this.show();
    }

    landed() {
      if (!this.playing || this.view.busy) return;
      if (this.at >= this.moves.length) return this.pause();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.forward(), PAUSE);
    }

    show() {
      const { at, moves } = this, over = at >= moves.length;
      $("p-controls").hidden = !moves.length;
      $("p-back").disabled = !at;
      $("p-next").disabled = over;
      $("p-play").disabled = !this.view;
      $("p-play").textContent = this.playing ? "Pause" : over ? "Play again" : "Play";
      $("p-moves").replaceChildren(...RC.moveChips(this.puzzle.def, moves, at));
      $("p-now").textContent = !moves.length ? "" : over ? "Done" : `Turn ${RC.inWords(moves[at], this.puzzle.def)}.`;
      // On a phone the turns are one line that scrolls: keep the next one in view.
      const row = $("p-moves"), chip = row.children[Math.min(at, moves.length - 1)];
      if (chip) row.scrollLeft = chip.offsetLeft - row.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
    }
  }

  RC.Player = Player;
})(globalThis);
