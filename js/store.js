// Opslag en statistieken. Alles blijft lokaal op het apparaat (localStorage).
const KEY = "tafels_v1";

export const LEVELS = {
  starter:   { id: "starter",   name: "Starter",   tables: 10, mult: 10, desc: "Tafels 1 t/m 10, tot ×10", hint: "Voor kinderen en beginners" },
  gevorderd: { id: "gevorderd", name: "Gevorderd", tables: 20, mult: 20, desc: "Tafels 1 t/m 20, tot ×20", hint: "Voor wie de basis al kent" },
  expert:    { id: "expert",    name: "Expert",    tables: 40, mult: 20, desc: "Tafels 1 t/m 40, tot ×20", hint: "Stevige hoofdrekentraining" }
};

const DEFAULTS = {
  facts: {}, sel: [], mode: "toets", count: 25, sound: true, goal: 50,
  days: {}, records: {}, bestCombo: 0, level: null, onboarded: false
};

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}

export const store = load();
for (const k in DEFAULTS) {
  if (store[k] === undefined) store[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
}
// Bestaande gebruikers van de eerste versie: niveau Expert, geen introductie.
if (!store.level && Object.keys(store.facts).length) { store.level = "expert"; store.onboarded = true; }

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
}

export function level() { return LEVELS[store.level] || LEVELS.expert; }

export function resetAll() {
  Object.assign(store, { facts: {}, days: {}, records: {}, bestCombo: 0 });
  save();
}

/* ---------- datums ---------- */
export function dayKey(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function parseKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }

export function today() { return store.days[dayKey()] || { n: 0, ok: 0, met: false }; }

export function streaks() {
  const met = k => store.days[k] && store.days[k].met;
  let current = 0;
  const d = new Date();
  if (!met(dayKey(d))) d.setDate(d.getDate() - 1);   // vandaag nog niet gehaald: reeks loopt nog
  while (met(dayKey(d))) { current++; d.setDate(d.getDate() - 1); }

  const keys = Object.keys(store.days).filter(met).sort();
  let longest = 0, run = 0, prev = null;
  for (const k of keys) {
    const dt = parseKey(k);
    run = prev && Math.round((dt - prev) / 864e5) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = dt;
  }
  return { current, longest: Math.max(longest, current), todayMet: met(dayKey()) };
}

/* ---------- sommen ---------- */
export function getFact(t, m) { return store.facts[t + "x" + m]; }

function fact(t, m) {
  const k = t + "x" + m;
  if (!store.facts[k]) store.facts[k] = { w: 1, n: 0, ok: 0, t: 0 };
  return store.facts[k];
}

// Weging: fout = zwaarder (komt vaker terug), goed en snel = lichter. Bereik 1–12.
export function recordAnswer(t, m, correct, secs) {
  const f = fact(t, m);
  f.n++; if (correct) f.ok++;
  f.t = f.n === 1 ? secs : f.t * 0.7 + secs * 0.3;
  if (!correct) f.w = Math.min(12, f.w + 3);
  else {
    const factor = secs > 6 ? 1.0 : secs > 3.5 ? 0.85 : 0.65;
    f.w = Math.max(1, f.w * factor);
    if (secs > 8) f.w = Math.min(12, f.w + 0.5);
  }

  const k = dayKey();
  const day = store.days[k] || (store.days[k] = { n: 0, ok: 0, met: false });
  day.n++; if (correct) day.ok++;
  let goalJustMet = false;
  if (!day.met && day.n >= store.goal) { day.met = true; goalJustMet = true; }

  save();
  return { goalJustMet };
}

function mastered(f) { return f && f.n >= 2 && f.w <= 1.35 && f.t <= 5; }

// 0–3 sterren per tafel, binnen het bereik van het gekozen niveau.
export function tableStars(t) {
  const L = level();
  let mast = 0, seen = 0, time = 0;
  for (let m = 1; m <= L.mult; m++) {
    const f = getFact(t, m);
    if (mastered(f)) mast++;
    if (f && f.n) { seen++; time += f.t; }
  }
  const frac = mast / L.mult;
  if (frac >= 1 && time / seen <= 3) return 3;
  if (frac >= 0.85) return 2;
  if (frac >= 0.5) return 1;
  return 0;
}

// Gemiddelde weging van een tafel; null als er nog niet op geoefend is.
export function tableDifficulty(t) {
  const L = level();
  let sum = 0, seen = 0;
  for (let m = 1; m <= L.mult; m++) {
    const f = getFact(t, m);
    if (f && f.n) { seen++; sum += f.w; }
  }
  return seen ? sum / seen : null;
}
