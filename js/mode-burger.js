/* ============================================================
   mode-burger.js — "Burger"

   She makes the burger. There is no order to follow and nothing
   to get wrong: press a letter and that layer drops on the pile.
   B for Bun, C for Cheese, A for Avocado.

   Press Enter and somebody hungry turns up and eats it, which
   is the whole reward. Counting the layers out loud on the way
   is a small bonus.
   ============================================================ */
(function (KB) {
  "use strict";

  const MAX_LAYERS = 12;
  const EATERS = ["🧒", "👧", "👦", "🧑", "👩", "👨", "🐻", "🦊", "🐵", "🐼", "🦁", "🐸"];

  let stack = [], dom = null, busy = false;

  function served() { return (KB.state.burger && KB.state.burger.served) || 0; }

  function tally() {
    const n = served();
    return n ? "⭐ " + n + (n === 1 ? " burger made" : " burgers made") : "";
  }

  function renderStack() {
    dom.stack.innerHTML = "";
    /* newest on top, so the pile grows upwards as she builds */
    for (let i = stack.length - 1; i >= 0; i--) {
      dom.stack.appendChild(KB.el("div", "layer", KB.BURGER[stack[i]][0]));
    }
    dom.count.textContent = stack.length
      ? "🍔 " + stack.length + (stack.length === 1 ? " thing" : " things")
      : "";
  }

  function add(k) {
    if (stack.length >= MAX_LAYERS) {
      dom.note.textContent = "That is a tall one! Press Enter to serve it.";
      KB.speak("That is a very tall burger! Press enter to serve it.");
      return;
    }
    stack.push(k);
    const [pic, name] = KB.BURGER[k];
    renderStack();
    dom.note.textContent = pic + "  " + k + " for " + name;
    KB.sfx.pop();
    KB.speak(k + " for " + name + "!");
  }

  function takeOff() {
    if (!stack.length) return;
    stack.pop();
    renderStack();
    dom.note.textContent = "";
    KB.sfx.tick();
  }

  function serve() {
    if (!stack.length) {
      dom.note.textContent = "Put something in it first!";
      KB.speak("Put something in your burger first!");
      return;
    }
    busy = true;
    const n = stack.length;
    dom.who.textContent = KB.pick(EATERS);
    dom.who.classList.add("eating");
    KB.sfx.great();
    KB.cheer(true);
    dom.note.textContent = "Yum! A " + n + "-thing burger!";
    KB.speak("Yum! A " + KB.NUMBER_WORDS[Math.min(n, 9)] + " thing burger! Thank you!");

    KB.state.burger = { served: served() + 1 };
    KB.save();

    setTimeout(() => {
      if (KB.ui.currentId() !== "burger") return;
      stack = [];
      busy = false;
      dom.who.textContent = "";
      dom.who.classList.remove("eating");
      renderStack();
      dom.note.textContent = "Make another one!";
      dom.tally.textContent = tally();
    }, 2600);
  }

  KB.ui.register({
    id: "burger",
    icon: "🍔",
    label: "Burger",
    color: "#f77f00",

    start(stage) {
      stack = [];
      busy = false;
      KB.ui.hideHands();
      KB.ui.backButton(null);
      stage.innerHTML = "";

      dom = {
        who:   KB.el("div", "burger-who"),
        stack: KB.el("div", "burger-stack"),
        count: KB.el("div", "dots"),
        note:  KB.el("div", "note"),
        tally: KB.el("div", "write-found"),
        keys:  KB.el("div", "cmd-help")
      };

      let html = "";
      Object.keys(KB.BURGER).forEach(k => {
        html += '<span class="cmd"><b>' + k + "</b> " + KB.BURGER[k][0] + "</span>";
      });
      html += '<span class="cmd"><b>⌫</b> take off</span>' +
              '<span class="cmd go"><b>Enter</b> serve it!</span>';
      dom.keys.innerHTML = html;

      dom.tally.textContent = tally();
      stage.append(dom.who, dom.stack, dom.count, dom.note, dom.tally, dom.keys);
      renderStack();
      dom.note.textContent = "Press a letter to put something in!";
      KB.speak("Make your own burger! Press B for bun, C for cheese. " +
               "Then press enter and somebody will eat it.");
    },

    stop() { stack = []; busy = false; },

    onKey(k) {
      if (busy) return;
      if (k === "ENTER") { serve(); return; }
      if (k === "BACK")  { takeOff(); return; }
      if (KB.BURGER[k])  { add(k); return; }
      if (/^[A-Z]$/.test(k)) {
        dom.note.textContent = "Nothing on " + k + " — try another letter!";
        KB.sfx.tick();
      }
    },

    onRepeat(k) { if (k === "BACK" && !busy) takeOff(); }
  });

})(window.KB);
