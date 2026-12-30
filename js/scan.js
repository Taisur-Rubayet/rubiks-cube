// Enters the colours of a puzzle with the camera, one side after the other. The user holds
// each side in the drawn outline. Pictures are read here in the browser and never leave it.
(function () {
  const RC = globalThis.RC;
  const $ = (id) => document.getElementById(id);
  const SIZE = 480; // the picture is read at this many pixels each way

  const TROUBLE = {
    NotAllowedError: "The camera is blocked. Allow it for this page in your browser, then try again.",
    NotFoundError: "No camera was found. You can still tap the colours in.",
    NotReadableError: "Another app is using the camera. Close it, then try again.",
  };

  // page: { about, order, names, hold, draw,
  //   onSide(face, state), onDone(result), onClose() }
  RC.Scan = class {
    constructor(page) {
      this.page = page;
      this.open = false;
      this.video = $("s-video");
      this.canvas = document.createElement("canvas");
      this.canvas.width = this.canvas.height = SIZE;
      this.sheets = Object.fromEntries(page.order.map((f) => {
        const sheet = page.draw(f, $("s-frame"), false), { x, y, width: w, height: h } = sheet.svg.viewBox.baseVal;
        const side = Math.max(w, h) * 1.22; // some room around the puzzle
        sheet.box = [x + w / 2 - side / 2, y + h / 2 - side / 2, side];
        sheet.svg.setAttribute("viewBox", [sheet.box[0], sheet.box[1], side, side].join(" "));
        sheet.svg.setAttribute("aria-hidden", "true");
        const share = (p) => p.map((v, k) => (v - sheet.box[k]) / side);
        sheet.stickers = sheet.own.map((i) => {
          const s = sheet.shapes[i];
          s.dot = document.createElementNS(sheet.svg.namespaceURI, "circle");
          for (const [k, v] of [["class", "dot"], ["cx", s.heart[0]], ["cy", s.heart[1]], ["r", s.room * 0.42]]) s.dot.setAttribute(k, v);
          s.g.append(s.dot);
          return { pts: s.pts.map(share), heart: share(s.heart), room: s.room / side };
        });
        return [f, sheet];
      }));
      $("s-take").addEventListener("click", () => this.take());
      $("s-back").addEventListener("click", () => this.go(this.at - 1));
      $("s-cancel").addEventListener("click", () => this.close());
      $("s-retry").addEventListener("click", () => this.start(this.camera));
      $("s-switch").addEventListener("click", () => {
        const now = this.cameras.indexOf(this.camera);
        this.start(this.cameras[(now + 1) % this.cameras.length]);
      });
      this.video.addEventListener("playing", () => { this.show(); this.follow(); });
      // Do not keep the camera on behind the user's back.
      document.addEventListener("visibilitychange", () => {
        if (!this.open) return;
        if (document.hidden) { this.stop(); this.show(); } else this.start(this.camera);
      });
      addEventListener("pagehide", () => this.stop());
    }

    begin() {
      this.open = true;
      this.seen = {}; // by side: { cell number: [r, g, b] }
      this.cameras = [];
      this.go(0);
      this.start();
    }

    async start(camera) {
      this.stop();
      const turn = (this.turn = {}); // tells a late answer from the latest request
      this.trouble("");
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera here");
        const size = { width: { ideal: 1280 }, height: { ideal: 720 } };
        const stream = await navigator.mediaDevices.getUserMedia({ video: camera ? { ...size, deviceId: { exact: camera } } : { ...size, facingMode: "environment" } });
        if (this.turn !== turn || !this.open) return stream.getTracks().forEach((t) => t.stop());
        this.stream = stream;
        const track = stream.getVideoTracks()[0], { deviceId, facingMode } = track.getSettings();
        track.addEventListener("ended", () => { if (this.stream === stream) { this.stop(); this.trouble("The camera stopped."); } });
        this.camera = deviceId;
        // A camera that faces the user works like a mirror, or the cube would seem to move the wrong way.
        this.mirrored = facingMode !== "environment";
        $("s-frame").classList.toggle("mirrored", this.mirrored);
        this.video.srcObject = stream;
        await this.video.play();
        const all = await navigator.mediaDevices.enumerateDevices();
        if (this.turn === turn) this.cameras = all.filter((d) => d.kind === "videoinput" && d.deviceId).map((d) => d.deviceId);
      } catch (e) {
        if (this.turn !== turn || !this.open || e.name === "AbortError") return;
        this.stop();
        this.trouble(TROUBLE[e.name] || (isSecureContext ? "The camera could not be started." : "Browsers only allow the camera on an https address. You can still tap the colours in."));
      }
      this.show();
    }

    stop() {
      this.turn = null;
      clearTimeout(this.timer);
      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = this.video.srcObject = null;
    }

    trouble(text) {
      $("s-trouble").hidden = !text;
      $("s-trouble-text").textContent = text;
      this.show();
    }

    close() {
      this.open = false;
      this.stop();
      this.page.onClose();
    }

    go(at) {
      this.at = at;
      this.last = null;
      this.page.onSide(this.face, this.read().state);
      this.show();
    }

    get face() { return this.page.order[this.at]; }

    read(check) {
      return RC.readColours(this.page.about.def, Object.assign({}, ...Object.values(this.seen)), check);
    }

    show() {
      const { order, names, hold } = this.page, n = order.length;
      for (const f of order) this.sheets[f].svg.toggleAttribute("hidden", f !== this.face);
      $("s-heading").textContent = `${names[this.face]} side`;
      $("s-count").textContent = `Side ${this.at + 1} of ${n}`;
      $("s-hold").textContent = hold(this.face, this.mirrored);
      $("s-take").disabled = !this.stream || !this.video.videoWidth;
      $("s-back").disabled = !this.at;
      $("s-switch").hidden = !(this.cameras?.length > 1);
    }

    take() {
      this.seen[this.face] = this.look().seen;
      if (this.at + 1 < this.page.order.length) return this.go(this.at + 1);
      const result = this.read(this.page.about.check);
      this.open = false;
      this.stop();
      this.page.onDone(result);
    }

    // What the camera sees now: { spot, sure, seen: { cell number: [r, g, b] } }.
    look(last) {
      const { video } = this, { own, stickers } = this.sheets[this.face];
      const w = video.videoWidth, h = video.videoHeight, crop = Math.min(w, h); // like object-fit: cover
      const pen = this.canvas.getContext("2d", { willReadFrequently: true });
      pen.drawImage(video, (w - crop) / 2, (h - crop) / 2, crop, crop, 0, 0, SIZE, SIZE);
      const picture = { data: pen.getImageData(0, 0, SIZE, SIZE).data, size: SIZE };
      // The outline is mirrored together with the picture, so both are read unmirrored.
      const { spot, sure } = RC.findSide(picture, stickers, last);
      const colours = RC.readSide(picture, stickers, spot);
      return { spot, sure, seen: Object.fromEntries(own.map((i, k) => [i, colours[k]])) };
    }

    // Moves the outline onto the puzzle and shows the colours it reads, a few times a second.
    follow() {
      clearTimeout(this.timer);
      if (!this.open || !this.stream) return;
      const began = performance.now();
      if (this.video.videoWidth && !this.video.paused) {
        // Now and then look everywhere again, in case the outline sits a sticker off.
        this.looks = (this.looks || 0) + 1;
        const now = this.look(this.last?.sure && this.looks % 6 ? this.last.spot : null);
        this.last = now;
        const { own, shapes, svg } = this.sheets[this.face], { def } = this.page.about;
        svg.style.transform = now.sure ? `translate(${now.spot.x * 100}%, ${now.spot.y * 100}%) rotate(${now.spot.angle}rad) scale(${now.spot.scale})` : "";
        svg.classList.toggle("found", now.sure);
        if (now.sure) {
          const { state } = RC.readColours(def, Object.assign({}, ...Object.values({ ...this.seen, [this.face]: now.seen })));
          for (const i of own) shapes[i].dot.style.fill = def.colors[state[i]];
        }
        $("s-found").textContent = now.sure ? "Found it. The dots show the colours it reads." : "Not found yet. Fill the outline with one side, held flat to the camera.";
      }
      this.timer = setTimeout(() => this.follow(), Math.max(120, 1.5 * (performance.now() - began))); // leaves a slow phone time to breathe
    }
  };
})();
