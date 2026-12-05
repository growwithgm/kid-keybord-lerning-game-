/* ============================================================
   mode-paint.js — "Paint"

   Arrow keys walk a brush across the paper and it draws as it
   goes; letter keys change the colour — R for Red, B for Blue.
   A finger on the trackpad works too, but it is not needed.

   The arrows are the real practice here: holding one and
   steering is the longest, most patient use of those keys in
   the whole game.
   ============================================================ */
(function (KB) {
  "use strict";

  const SIZES = [8, 16, 26, 38];
  const SPEED = 150;             /* pixels per second */

  let cv = null, ctx = null, dom = null;
  let x = 0, y = 0, colourKey = "R", sizeIdx = 1;
  let held = {}, raf = null, last = 0, drawing = false;

  function colour() { return KB.PAINTS[colourKey][0]; }
  function size() { return SIZES[sizeIdx]; }

  function fit() {
    const w = Math.max(dom.wrap.clientWidth, 1);
    const h = Math.max(dom.wrap.clientHeight, 1);
    if (cv.width === w && cv.height === h) return;
    let keep = null;
    if (cv.width && cv.height) {
      keep = document.createElement("canvas");
      keep.width = cv.width; keep.height = cv.height;
      keep.getContext("2d").drawImage(cv, 0, 0);
    }
    cv.width = w; cv.height = h;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    if (keep) ctx.drawImage(keep, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    x = Math.min(x || w / 2, w);
    y = Math.min(y || h / 2, h);
    moveDot();
  }

  function moveDot() {
    dom.dot.style.left = x + "px";
    dom.dot.style.top = y + "px";
    dom.dot.style.width = size() + "px";
    dom.dot.style.height = size() + "px";
    dom.dot.style.background = colour() + "66";
    dom.dot.style.borderColor = colour();
  }

  function lineTo(nx, ny) {
    ctx.strokeStyle = colour();
    ctx.lineWidth = size();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    x = nx; y = ny;
    moveDot();
  }

  function blob(nx, ny) {
    ctx.fillStyle = colour();
    ctx.beginPath();
    ctx.arc(nx, ny, size() / 2, 0, Math.PI * 2);
    ctx.fill();
    x = nx; y = ny;
    moveDot();
  }

  /* ---- walking the brush with the arrows ---- */

  function step(now) {
    if (KB.ui.currentId() !== "paint") { raf = null; return; }
    const any = held.LEFT || held.RIGHT || held.UP || held.DOWN;
    if (!any) { raf = null; last = 0; return; }
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const d = SPEED * dt;
    let nx = x, ny = y;
    if (held.LEFT)  nx -= d;
    if (held.RIGHT) nx += d;
    if (held.UP)    ny -= d;
    if (held.DOWN)  ny += d;
    nx = Math.max(0, Math.min(nx, cv.width));
    ny = Math.max(0, Math.min(ny, cv.height));
    lineTo(nx, ny);
    raf = requestAnimationFrame(step);
  }

  function startWalk(k) {
    if (held[k]) return;
    held[k] = true;
    if (raf === null) { last = 0; raf = requestAnimationFrame(step); }
  }

  function stopAll() {
    held = {};
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    last = 0;
  }

  function pickColour(k) {
    colourKey = k;
    moveDot();
    dom.swatches.querySelectorAll(".swatch").forEach(s => {
      s.classList.toggle("on", s.dataset.k === k);
    });
    dom.note.textContent = k + " for " + KB.PAINTS[k][1];
    KB.sfx.pop();
    KB.speak(k + " for " + KB.PAINTS[k][1] + "!");
  }

  function stamp() {
    const e = KB.pick(KB.STAMPS);
    ctx.font = Math.max(size() * 2.4, 40) + "px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(e, x, y);
    dom.note.textContent = e + " a sticker!";
    KB.sfx.good();
  }

  function clearPage() {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cv.width, cv.height);
    x = cv.width / 2; y = cv.height / 2;
    moveDot();
    dom.note.textContent = "A clean page!";
    KB.sfx.pop();
    KB.speak("A clean page!");
  }

  KB.ui.register({
    id: "paint",
    icon: "🎨",
    label: "Paint",
    color: "#ef476f",

    start(stage) {
      stopAll();
      KB.ui.hideHands();
      KB.ui.backButton(null);
      stage.innerHTML = "";

      cv = document.createElement("canvas");
      cv.id = "paper";
      ctx = cv.getContext("2d");

      dom = {
        wrap:     KB.el("div", "paper-wrap"),
        dot:      KB.el("div", "brush-dot"),
        swatches: KB.el("div", "swatches"),
        note:     KB.el("div", "note"),
        keys:     KB.el("div", "cmd-help",
                        '<span class="cmd"><b>◀ ▲ ▼ ▶</b> draw</span>' +
                        '<span class="cmd"><b>1-4</b> brush size</span>' +
                        '<span class="cmd"><b>Space</b> sticker</span>' +
                        '<span class="cmd"><b>Enter</b> clean page</span>')
      };
      dom.wrap.appendChild(cv);
      dom.wrap.appendChild(dom.dot);

      Object.keys(KB.PAINTS).forEach(k => {
        const s = KB.el("button", "swatch" + (k === colourKey ? " on" : ""), k);
        s.dataset.k = k;
        s.style.background = KB.PAINTS[k][0];
        s.title = KB.PAINTS[k][1];
        s.addEventListener("click", () => pickColour(k));
        dom.swatches.appendChild(s);
      });

      stage.append(dom.wrap, dom.swatches, dom.note, dom.keys);

      /* drawing with a finger or the trackpad as well */
      dom.wrap.addEventListener("pointerdown", e => {
        drawing = true;
        dom.wrap.setPointerCapture(e.pointerId);
        const r = cv.getBoundingClientRect();
        blob(e.clientX - r.left, e.clientY - r.top);
      });
      dom.wrap.addEventListener("pointermove", e => {
        if (!drawing) return;
        const r = cv.getBoundingClientRect();
        lineTo(e.clientX - r.left, e.clientY - r.top);
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach(ev =>
        dom.wrap.addEventListener(ev, () => { drawing = false; }));

      requestAnimationFrame(() => {
        fit();
        if (!cv.dataset.ready) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, cv.width, cv.height);
          x = cv.width / 2; y = cv.height / 2;
          cv.dataset.ready = "1";
          moveDot();
        }
      });

      dom.note.textContent = "Hold an arrow key to draw!";
      KB.speak("Hold an arrow key to draw. Press R for red, B for blue!");
    },

    stop() { stopAll(); drawing = false; },
    onBlur() { stopAll(); },

    onKey(k) {
      if (k === "LEFT" || k === "RIGHT" || k === "UP" || k === "DOWN") { startWalk(k); return; }
      if (k === "SPACE") { stamp(); return; }
      if (k === "ENTER") { clearPage(); return; }
      if (/^[1-4]$/.test(k)) {
        sizeIdx = parseInt(k, 10) - 1;
        moveDot();
        dom.note.textContent = "🖌️ brush " + k;
        KB.sfx.tick();
        return;
      }
      if (KB.PAINTS[k]) { pickColour(k); return; }
      if (/^[A-Z]$/.test(k)) {
        dom.note.textContent = "No colour on " + k + " — try R O Y G B P!";
        KB.sfx.tick();
      }
    },

    onKeyUp(k) {
      if (held[k]) {
        delete held[k];
        if (!held.LEFT && !held.RIGHT && !held.UP && !held.DOWN) stopAll();
      }
    }
  });

  window.addEventListener("resize", () => {
    if (KB.ui.currentId() === "paint" && cv) fit();
  });

})(window.KB);
