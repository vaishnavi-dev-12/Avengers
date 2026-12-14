/* Shared hero data: used by the site (main.js) and the montage renderer (montage.html). */
(() => {
  /* ─────────── HERO DATA (original emblems, fan descriptions) ─────────── */
  const EMBLEMS = {
    shield: `<svg viewBox="0 0 200 200"><circle class="em em-draw" cx="100" cy="100" r="90"/><circle class="em em-draw" cx="100" cy="100" r="68"/><circle class="em em-draw" cx="100" cy="100" r="46"/><path class="em-fill" d="M100 66 L108 92 L135 92 L113 108 L121 134 L100 118 L79 134 L87 108 L65 92 L92 92 Z"/></svg>`,
    reactor: `<svg viewBox="0 0 200 200"><circle class="em em-draw" cx="100" cy="100" r="88"/><path class="em em-draw" d="M100 40 L152 130 L48 130 Z"/><circle class="em em-draw" cx="100" cy="100" r="30"/><circle class="em-fill" cx="100" cy="100" r="14" opacity=".9"/>${Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<line class="em" x1="${100 + 60 * Math.cos(a)}" y1="${100 + 60 * Math.sin(a)}" x2="${100 + 80 * Math.cos(a)}" y2="${100 + 80 * Math.sin(a)}"/>`; }).join("")}</svg>`,
    storm: `<svg viewBox="0 0 200 200"><circle class="em em-draw" cx="100" cy="100" r="90"/><path class="em em-draw" d="M112 20 L70 108 L100 108 L82 180 L138 86 L106 86 Z"/><path class="em" d="M30 70 Q55 60 60 40 M170 130 Q145 140 140 160" opacity=".6"/></svg>`,
    hourglass: `<svg viewBox="0 0 200 200"><circle class="em em-draw" cx="100" cy="100" r="90"/><path class="em-fill" d="M62 48 H138 L104 98 H96 Z M62 152 H138 L104 102 H96 Z"/></svg>`,
    fist: `<svg viewBox="0 0 200 200"><path class="em em-draw" d="M100 12 L176 56 L176 144 L100 188 L24 144 L24 56 Z"/><path class="em em-draw" d="M60 80 L100 56 L140 80 L140 120 L100 144 L60 120 Z"/><path class="em" d="M100 56 V144 M60 80 L140 120 M140 80 L60 120"/></svg>`,
    arrow: `<svg viewBox="0 0 200 200"><circle class="em em-draw" cx="100" cy="100" r="90"/><circle class="em em-draw" cx="100" cy="100" r="56"/><circle class="em em-draw" cx="100" cy="100" r="22"/><path class="em em-draw" d="M30 170 L100 100 M100 100 L84 102 M100 100 L98 116 M30 170 L22 158 M30 170 L42 178"/></svg>`,
  };
  const HEROES = [
    { code: "A-01", name: "Captain America", alias: "The First Avenger", color: "#2f6bff", emblem: "shield",
      bio: "A soldier out of time who never stopped believing in the people around him. His shield is a promise: stand behind me.",
      stats: { Strength: 78, Agility: 82, Tactics: 96, Leadership: 99 } },
    { code: "A-02", name: "Iron Man", alias: "Genius · Billionaire", color: "#ff3b30", emblem: "reactor",
      bio: "Built his first suit in a cave with a box of scraps. Every version since has been an argument with his own past.",
      stats: { Strength: 85, Agility: 70, Tactics: 88, Intellect: 99 } },
    { code: "A-03", name: "Thor", alias: "God of Thunder", color: "#3be8ff", emblem: "storm",
      bio: "A prince of a faraway realm who learned that worthiness isn't about the hammer. Brings the lightning, literally.",
      stats: { Strength: 98, Agility: 75, Tactics: 66, Power: 100 } },
    { code: "A-04", name: "Black Widow", alias: "The Spy", color: "#ff2d55", emblem: "hourglass",
      bio: "Ledger dripping red, spent a lifetime wiping it clean. The glue that kept a family of gods and monsters together.",
      stats: { Strength: 55, Agility: 97, Tactics: 94, Stealth: 100 } },
    { code: "A-05", name: "Hulk", alias: "The Strongest One There Is", color: "#38d96b", emblem: "fist",
      bio: "Seven PhDs and one very big problem. Learned, eventually, that the monster and the man could share the same smile.",
      stats: { Strength: 100, Agility: 60, Tactics: 52, Intellect: 95 } },
    { code: "A-06", name: "Hawkeye", alias: "Never Misses", color: "#b26bff", emblem: "arrow",
      bio: "A guy with a bow on a team with a god. Somehow always the one who makes the shot that matters.",
      stats: { Strength: 60, Agility: 90, Tactics: 88, Accuracy: 100 } },
  ];

  window.ASSEMBLE_DATA = { EMBLEMS, HEROES };
})();
