// Interactive Hit Zones demo.
// Uses the same zone cutoffs as the SMT project: left field is 135 to 105 degrees,
// center is 105 to 75, right is 75 to 45. All batted balls here are made up.
(function () {
  const svg = document.getElementById("hz-field");
  if (!svg) return;

  const HOME = { x: 230, y: 358 };
  const FENCE = 285; // fence distance in SVG units
  const ZONES = [
    { name: "Left", from: 135, to: 105 },
    { name: "Center", from: 105, to: 75 },
    { name: "Right", from: 75, to: 45 },
  ];

  // Chance of hitting to [left, center, right]: bases empty, then runners on.
  const HITTERS = {
    pull: { seed: 11, empty: [0.6, 0.27, 0.13], on: [0.44, 0.32, 0.24] },
    spray: { seed: 29, empty: [0.34, 0.36, 0.3], on: [0.26, 0.38, 0.36] },
    oppo: { seed: 47, empty: [0.17, 0.31, 0.52], on: [0.12, 0.25, 0.63] },
  };

  // Seeded random numbers, so each hitter looks the same on every visit.
  function random(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeBalls(hitter) {
    const rand = random(hitter.seed);
    return Array.from({ length: 130 }, function () {
      const runnersOn = rand() < 0.43;
      const inning = 1 + Math.floor(rand() * 9);
      const odds = runnersOn ? hitter.on : hitter.empty;
      const roll = rand();
      const zone = roll < odds[0] ? 0 : roll < odds[0] + odds[1] ? 1 : 2;
      const angle = ZONES[zone].to + 1 + rand() * 28;
      const infield = rand() < 0.4;
      const distance = infield ? 0.28 + rand() * 0.14 : 0.5 + rand() * 0.46;
      return { runnersOn, inning, zone, angle, distance };
    });
  }

  const data = {};
  Object.keys(HITTERS).forEach(function (key) { data[key] = makeBalls(HITTERS[key]); });

  function point(angle, r) {
    const rad = (angle * Math.PI) / 180;
    return [HOME.x + r * Math.cos(rad), HOME.y - r * Math.sin(rad)];
  }

  function add(tag, attrs, parent) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return (parent || svg).appendChild(el);
  }

  // Draw the parts of the field that never change.
  const parts = ZONES.map(function (z) {
    const a = point(z.from, FENCE), b = point(z.to, FENCE);
    const path = add("path", {
      class: "hz-zone",
      d: "M" + HOME.x + " " + HOME.y + "L" + a + "A" + FENCE + " " + FENCE + " 0 0 1 " + b + "Z",
    });
    const label = point((z.from + z.to) / 2, FENCE + 32);
    const pct = add("text", { class: "hz-pct", x: label[0], y: label[1] + 4 });
    const name = add("text", { class: "hz-name", x: label[0], y: label[1] + 20 });
    name.textContent = z.name;
    return { path, pct };
  });
  add("path", { class: "hz-line", d: "M" + point(135, 135) + "A135 135 0 0 1 " + point(45, 135) });
  add("path", { class: "hz-line", d: "M" + [HOME.x, HOME.y] + "L" + point(135, 80) + "L" + point(90, 113) + "L" + point(45, 80) + "Z" });
  const dots = add("g", {});

  const hitterSel = document.getElementById("hz-hitter");
  const runnersSel = document.getElementById("hz-runners");
  const inningSel = document.getElementById("hz-inning");
  const summary = document.getElementById("hz-summary");

  // Round to whole numbers that always add up to 100.
  function percentages(counts, total) {
    const exact = counts.map(function (c) { return (c / total) * 100; });
    const out = exact.map(Math.floor);
    const order = [0, 1, 2].sort(function (i, j) { return (exact[j] % 1) - (exact[i] % 1); });
    for (let i = 0, left = 100 - out[0] - out[1] - out[2]; i < left; i++) out[order[i]]++;
    return out;
  }

  function draw() {
    const balls = data[hitterSel.value].filter(function (b) {
      const r = runnersSel.value, i = inningSel.value;
      return (r === "all" || b.runnersOn === (r === "on")) &&
        (i === "all" || (i === "late") === (b.inning >= 7));
    });
    const counts = [0, 0, 0];
    balls.forEach(function (b) { counts[b.zone]++; });
    const pct = percentages(counts, balls.length);

    parts.forEach(function (p, i) {
      p.pct.textContent = pct[i] + "%";
      p.path.style.fillOpacity = 0.06 + (pct[i] / 100) * 1.1;
    });
    dots.replaceChildren();
    balls.forEach(function (b) {
      const xy = point(b.angle, b.distance * FENCE);
      add("circle", { class: "hz-dot", cx: xy[0], cy: xy[1], r: 4 }, dots);
    });
    summary.textContent = balls.length + " batted balls: " + pct[0] + "% left, " +
      pct[1] + "% center, " + pct[2] + "% right";
  }

  [hitterSel, runnersSel, inningSel].forEach(function (s) { s.addEventListener("change", draw); });
  draw();
})();
