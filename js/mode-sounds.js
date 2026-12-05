/* ============================================================
   mode-sounds.js — "Two Letters"

   sh, ch, th and ng: two letters that make one sound. In the
   usual phonics order these come straight after three-letter
   words, so they are the next thing worth typing.
   ============================================================ */
(function (KB) {
  "use strict";

  KB.makeDrill({
    id: "sounds",
    icon: "🚢",
    label: "Letter Teams",
    color: "#118ab2",
    title: "Letter Teams 🚢",
    lead: "Two letters that work together.",

    levels: KB.DIGRAPHS.map(d => ({
      id: "dig" + d.pair,
      icon: d.words[0][1],
      name: d.pair,
      blurb: 'says "' + d.says + '"',
      banner: "<b>" + d.pair + "</b> says &ldquo;" + d.says + "&rdquo;",
      need: 3,
      dot: "🔊",
      pair: d.pair,
      says: d.says,
      items: () => d.words
    })).concat(KB.BLENDS.map(d => ({
      /* blends: both letters are still heard, which is the rung
         after the digraphs above */
      id: "bl" + d.pair,
      icon: d.words[0][1],
      name: d.pair,
      blurb: "hear them both",
      banner: "<b>" + d.pair + "</b> — you can hear <b>" +
              d.pair[0] + "</b> and <b>" + d.pair[1] + "</b>",
      need: 3,
      dot: "🔊",
      pair: d.pair,
      blend: true,
      items: () => d.words
    }))),

    say(word, level) {
      if (level.blend) {
        return word.toLowerCase() + ". Listen: " +
               level.pair[0] + ", " + level.pair[1] + ", " + word.toLowerCase() + ".";
      }
      return word.toLowerCase() + ". " +
             level.pair.split("").join(" ") + " says " + level.says + ".";
    },

    cheer(word) { return word.toLowerCase() + "!"; }
  });

})(window.KB);
