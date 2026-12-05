/* ============================================================
   mode-burger.js — "Burger"

   A customer orders a burger. The order is a row of pictures;
   she presses the letter each one starts with and that layer
   lands on the burger. B for Bun, C for Cheese, T for Tomato.

   So it is first-sounds practice wearing a chef's hat — and it
   has a right answer, unlike House and Paint, which are free.
   ============================================================ */
(function (KB) {
  "use strict";

  const KEYS = Object.keys(KB.BURGER);
  const FACES = ["🧒", "👧", "👦", "🧑", "👩", "👨", "🐻", "🦊", "🐵", "🐼"];

  const LEVELS = [
    { id: "g1", icon: "🍔", name: "2 things", blurb: "a little burger", size: 2, orders: 3 },
    { id: "g2", icon: "🍔", name: "3 things", blurb: "a bigger one",    size: 3, orders: 3 },
    { id: "g3", icon: "🍔", name: "4 things", blurb: "the big one!",    size: 4, orders: 3 }
  ];

  let level = null, orders = null, oi = 0, order = null, made = 0;
  let wrongs = 0, clean = 0, lock = false, dom = null;

  /* ---------------- menu ---------------- */

  function starsFor(id) {
    const n = (KB.state.burger && KB.state.burger[id]) || 0;
    return "⭐".repeat(Math.min(n, 3)) + "☆".repeat(Math.max(3 - n, 0));
  }

  function open(i) {
    if (i === 0) return true;
    return ((KB.state.burger && KB.state.burger[LEVELS[i - 1].id]) || 0) > 0;
  }

  function showMenu(stage) {
    level = null; orders = null; lock = false;
    KB.ui.hideHands();
    KB.ui.backButton(null);
    stage.innerHTML = "";
    stage.appendChild(KB.el("h2", "title", "Burger 🍔"));
    stage.appendChild(KB.el("p", "lead",
      "Someone is hungry! Press the letter each thing starts with."));

    const row = KB.el("div", "card-row");
    const entries = [];
    LEVELS.forEach((lv, i) => {
      const unlocked = open(i);
      const c = KB.el("button", "card" + (unlocked ? "" : " locked"));
      c.innerHTML = '<span class="card-icon">' + (unlocked ? lv.icon : "🔒") + "</span>" +
                    '<span class="card-name">' + lv.name + "</span>" +
                    '<span class="card-blurb">' + (unlocked ? lv.blurb : "") + "</span>" +
                    '<span class="card-stars">' + starsFor(lv.id) + "</span>";
      if (unlocked) {
        c.addEventListener("click", () => startLevel(stage, lv));
        entries.push({ el: c, pick: () => startLevel(stage, lv) });
      }
      row.appendChild(c);
    });
    stage.appendChild(row);
    stage.appendChild(KB.el("p", "pick-hint", KB.ui.pickHint(entries.length)));
    KB.ui.pickable(entries, { onBack: () => KB.ui.home() });
  }

  /* ---------------- play ---------------- */

  function makeOrder(size) {
    /* a bun on the bottom is always nice, then anything else */
    const rest = KB.shuffle(KEYS.filter(k => k !== "B")).slice(0, size - 1);
    return ["B"].concat(rest);
  }

  function startLevel(stage, lv) {
    level = lv;
    orders = [];
    for (let i = 0; i < lv.orders; i++) orders.push(makeOrder(lv.size));
    oi = 0; clean = 0; lock = false;

    stage.innerHTML = "";
    dom = {
      who:   KB.el("div", "burger-who"),
      want:  KB.el("div", "burger-order"),
      stack: KB.el("div", "burger-stack"),
      note:  KB.el("div", "note"),
      dots:  KB.el("div", "dots")
    };
    stage.append(dom.who, dom.want, dom.stack, dom.note, dom.dots);
    KB.ui.backButton("← Back", () => showMenu(stage));
    showOrder(true);
  }

  function showOrder(fresh) {
    order = orders[oi];
    made = 0; wrongs = 0; lock = false;
    dom.who.textContent = KB.pick(FACES);
    renderOrder();
    renderStack();
    dom.note.textContent = "";
    dom.dots.textContent = "🍔 " + (oi + 1) + " / " + orders.length;
    KB.ui.hideHands();
    if (fresh) {
      const names = order.map(k => KB.BURGER[k][1].toLowerCase());
      KB.speak("I would like " + names.join(", then ") + ", please!");
    }
  }

  function renderOrder() {
    dom.want.innerHTML = "";
    order.forEach((k, i) => {
      const cls = i < made ? "got" : (i === made ? "now" : "soon");
      const item = KB.el("span", "order-item " + cls);
      item.appendChild(KB.el("span", "order-pic", KB.BURGER[k][0]));
      item.appendChild(KB.el("span", "order-letter", k));
      dom.want.appendChild(item);
    });
  }

  /* built bottom-up, so the first thing ordered sits at the bottom */
  function renderStack() {
    dom.stack.innerHTML = "";
    for (let i = made - 1; i >= 0; i--) {
      dom.stack.appendChild(KB.el("div", "layer", KB.BURGER[order[i]][0]));
    }
  }

  function orderDone() {
    lock = true;
    if (wrongs === 0) clean++;
    KB.sfx.great();
    KB.cheer(true);
    dom.who.textContent = "😋";
    dom.note.textContent = "Yum! " + KB.pick(KB.PRAISE);
    KB.speak("Yum! Thank you!");
    oi++;
    setTimeout(() => {
      if (!orders) return;
      if (oi >= orders.length) finish();
      else showOrder(true);
    }, 1900);
  }

  function finish() {
    const stage = document.getElementById("stage");
    KB.state.burger = KB.state.burger || {};
    KB.state.burger[level.id] = Math.min((KB.state.burger[level.id] || 0) + 1, 3);
    KB.save();

    KB.sfx.great();
    KB.cheer(true);
    dom.who.textContent = "🏅";
    dom.want.innerHTML = "";
    dom.stack.innerHTML = "";
    dom.note.textContent = clean + " of " + orders.length + " with no mistakes!";
    dom.dots.textContent = "";
    KB.speak("All the burgers are done!");
    orders = null;
    setTimeout(() => { if (KB.ui.currentId() === "burger") showMenu(stage); }, 2800);
  }

  KB.ui.register({
    id: "burger",
    icon: "🍔",
    label: "Burger",
    color: "#f77f00",

    start(stage) { showMenu(stage); },
    stop() { orders = null; level = null; },

    onKey(k) {
      if (!orders || lock) return;
      if (!/^[A-Z]$/.test(k)) return;

      const want = order[made];
      if (k === want) {
        made++;
        KB.sfx.pop();
        renderOrder();
        renderStack();
        dom.note.textContent = "";
        KB.ui.hideHands();
        if (made >= order.length) orderDone();
        return;
      }

      wrongs++;
      KB.sfx.nope();
      dom.stack.classList.remove("shake");
      void dom.stack.offsetWidth;
      dom.stack.classList.add("shake");
      const [pic, name] = KB.BURGER[want];
      if (wrongs >= 2) {
        dom.note.textContent = pic + " " + name + " — press " + want + ".";
        KB.ui.showHands(want);
        KB.speak(name + " starts with " + want + ". " + KB.fingerHint(want));
      } else {
        dom.note.textContent = "Not that one! " + pic + " " + name + " next.";
        KB.speak(name + " next!");
      }
    }
  });

})(window.KB);
