/* ============================================================
   mode-house.js — "House"

   Press a letter, and that thing appears where it belongs: D
   puts a door on the house, S puts the sun in the sky, T plants
   a tree on the grass.

   There is nothing to get right here. It is the free, make-
   something half of the game, and every letter she presses is
   still D-for-door practice.
   ============================================================ */
(function (KB) {
  "use strict";

  const MAX_THINGS = 40;

  let dom = null, things = [];

  function spot(where) {
    /* a percentage position inside the scene for each zone */
    if (where === "sky") {
      return { x: 6 + Math.random() * 88, y: 6 + Math.random() * 26 };
    }
    if (where === "house") {
      return { x: 36 + Math.random() * 28, y: 52 + Math.random() * 20 };
    }
    return { x: 4 + Math.random() * 92, y: 78 + Math.random() * 16 };
  }

  function add(k) {
    const [pic, name, where] = KB.HOUSE[k];
    const p = spot(where);
    const el = KB.el("span", "thing", pic);
    el.style.left = p.x + "%";
    el.style.top = p.y + "%";
    dom.scene.appendChild(el);
    things.push(el);
    if (things.length > MAX_THINGS) things.shift().remove();
    dom.note.textContent = pic + "  " + k + " for " + name;
    KB.sfx.pop();
    KB.speak(k + " for " + name + "!");
  }

  function undo() {
    if (!things.length) return;
    things.pop().remove();
    KB.sfx.tick();
    dom.note.textContent = "";
  }

  function clearAll() {
    things.forEach(t => t.remove());
    things = [];
    dom.note.textContent = "A fresh garden!";
    KB.sfx.pop();
    KB.speak("All clear!");
  }

  KB.ui.register({
    id: "house",
    icon: "🏠",
    label: "House",
    color: "#2a9d8f",

    start(stage) {
      things = [];
      KB.ui.hideHands();
      KB.ui.backButton(null);
      stage.innerHTML = "";

      dom = {
        scene: KB.el("div", "scene"),
        note:  KB.el("div", "note"),
        keys:  KB.el("div", "cmd-help")
      };

      /* the house itself is always there; everything else is hers */
      dom.scene.appendChild(KB.el("div", "scene-sky"));
      dom.scene.appendChild(KB.el("div", "scene-grass"));
      dom.scene.appendChild(KB.el("div", "scene-roof"));
      dom.scene.appendChild(KB.el("div", "scene-walls"));

      let html = "";
      Object.keys(KB.HOUSE).forEach(k => {
        html += '<span class="cmd"><b>' + k + "</b> " + KB.HOUSE[k][0] + "</span>";
      });
      html += '<span class="cmd"><b>⌫</b> undo</span>' +
              '<span class="cmd"><b>Enter</b> start again</span>';
      dom.keys.innerHTML = html;

      stage.append(dom.scene, dom.note, dom.keys);
      dom.note.textContent = "Press a letter to put something in!";
      KB.speak("Press a letter to build your garden. D for door, S for sun!");
    },

    stop() { things = []; },

    onKey(k) {
      if (k === "BACK")  { undo(); return; }
      if (k === "ENTER") { clearAll(); return; }
      if (KB.HOUSE[k])   { add(k); return; }
      if (/^[A-Z]$/.test(k)) {
        dom.note.textContent = "Nothing on " + k + " — try another letter!";
        KB.sfx.tick();
      }
    },

    onRepeat(k) { if (k === "BACK") undo(); }
  });

})(window.KB);
