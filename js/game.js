// Spelregels: weging van sommen, sterren, munten, XP en badges.
import { D, save, dayKey, streaks, levelInfo } from "./store.js";
import { TBL } from "./content.js";

export function addCoins(n) { D.coins += n; D.stats.coinsEarned = (D.stats.coinsEarned || 0) + n; }
export const catDiff = id => D.catDiff[id] ?? D.diff;

/* ---------- weging per som ---------- */
export function factWeight(fk) { const f = D.facts[fk]; return f ? f.w : 1.5; }
function updateFact(fk, ok, secs) {
  const f = D.facts[fk] || (D.facts[fk] = { w: 1, n: 0, ok: 0, t: 0 });
  f.n++; if (ok) f.ok++;
  f.t = f.n === 1 ? secs : f.t * 0.7 + secs * 0.3;
  if (!ok) f.w = Math.min(12, f.w + 3);
  else {
    f.w = Math.max(1, f.w * (secs > 6 ? 1 : secs > 3.5 ? 0.85 : 0.65));
    if (secs > 8) f.w = Math.min(12, f.w + 0.5);
  }
}

/* ---------- sterren ---------- */
const mastered = f => f && f.n >= 2 && f.w <= 1.35 && f.t <= 5;
const pf = cat => (cat === "delen" ? "d" : "");
export function tableStars(cat, t, d) {
  const mult = TBL[d].mult;
  let mast = 0, seen = 0, time = 0;
  for (let m = 1; m <= mult; m++) {
    const f = D.facts[`${pf(cat)}${t}x${m}`];
    if (mastered(f)) mast++;
    if (f && f.n) { seen++; time += f.t; }
  }
  const frac = mast / mult;
  if (frac >= 1 && time / seen <= 3) return 3;
  if (frac >= 0.85) return 2;
  if (frac >= 0.5) return 1;
  return 0;
}
export function tableDiff(cat, t, d) {
  let sum = 0, seen = 0;
  for (let m = 1; m <= TBL[d].mult; m++) { const f = D.facts[`${pf(cat)}${t}x${m}`]; if (f && f.n) { seen++; sum += f.w; } }
  return seen ? sum / seen : null;
}
export const catStars = (cat, d) => (D.best[`${cat}|${d}`] || {}).stars || 0;
export function totalStars() {
  let s = 0;
  ["tafels", "delen"].forEach(c => { const d = catDiff(c); for (let t = 1; t <= TBL[d].tables; t++) s += tableStars(c, t, d); });
  Object.values(D.best).forEach(b => { s += b.stars || 0; });
  return s;
}
function anyThree() {
  if (Object.values(D.best).some(b => b.stars >= 3)) return true;
  for (const c of ["tafels", "delen"]) for (let d = 0; d < 3; d++) for (let t = 1; t <= TBL[d].tables; t++) if (tableStars(c, t, d) === 3) return true;
  return false;
}

/* ---------- badges ---------- */
const hour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
export const BADGES = [
  { id: "first", ic: "🎯", name: "Eerste stap", desc: "Je eerste som goed", reward: 20, test: () => D.stats.correct >= 1 },
  { id: "c100", ic: "💯", name: "Honderd!", desc: "100 sommen goed", reward: 30, test: () => D.stats.correct >= 100 },
  { id: "c1000", ic: "🐛", name: "Duizendpoot", desc: "1000 sommen goed", reward: 100, test: () => D.stats.correct >= 1000 },
  { id: "c5000", ic: "🧮", name: "Rekenmachine", desc: "5000 sommen goed", reward: 250, test: () => D.stats.correct >= 5000 },
  { id: "combo10", ic: "🔥", name: "Op dreef", desc: "10 op rij goed", reward: 25, test: () => D.bestCombo >= 10 },
  { id: "combo25", ic: "⚡", name: "Niet te stoppen", desc: "25 op rij goed", reward: 50, test: () => D.bestCombo >= 25 },
  { id: "combo50", ic: "🌋", name: "Onverslaanbaar", desc: "50 op rij goed", reward: 100, test: () => D.bestCombo >= 50 },
  { id: "streak3", ic: "📅", name: "Volhouder", desc: "3 dagen op rij je dagdoel", reward: 30, test: () => streaks().current >= 3 },
  { id: "streak7", ic: "🗓️", name: "Weekstrijder", desc: "7 dagen op rij je dagdoel", reward: 70, test: () => streaks().current >= 7 },
  { id: "streak30", ic: "🏅", name: "Maandmeester", desc: "30 dagen op rij je dagdoel", reward: 300, test: () => streaks().current >= 30 },
  { id: "perfect", ic: "✨", name: "Foutloos", desc: "Toets van 10+ vragen zonder fouten", reward: 40, test: x => x.fin && x.mode === "toets" && x.n >= 10 && x.good === x.n },
  { id: "speed", ic: "🚀", name: "Bliksem", desc: "Toets van 10+ vragen, gemiddeld onder 2,5 s en 90% goed", reward: 50, test: x => x.fin && x.mode === "toets" && x.n >= 10 && x.avg < 2.5 && x.good / x.n >= 0.9 },
  { id: "race20", ic: "🏎️", name: "Racer", desc: "20 goed in één race", reward: 30, test: x => x.fin && x.mode === "race" && x.good >= 20 },
  { id: "race35", ic: "🛸", name: "Raket", desc: "35 goed in één race", reward: 75, test: x => x.fin && x.mode === "race" && x.good >= 35 },
  { id: "star1", ic: "⭐", name: "Eerste ster", desc: "Verdien je eerste ster", reward: 15, test: () => totalStars() >= 1 },
  { id: "three", ic: "🌟", name: "Drie sterren", desc: "3 sterren voor een tafel of onderdeel", reward: 40, test: anyThree },
  { id: "stars25", ic: "💫", name: "Sterrenverzamelaar", desc: "25 sterren in totaal", reward: 80, test: () => totalStars() >= 25 },
  { id: "allcats", ic: "🧭", name: "Alleskunner", desc: "Sommen goed in 8 verschillende onderdelen", reward: 60, test: () => Object.keys(D.stats.cats).filter(c => D.stats.cats[c].ok > 0).length >= 8 },
  { id: "daily1", ic: "☀️", name: "Uitdager", desc: "Voltooi een dagelijkse uitdaging", reward: 20, test: () => D.stats.daily >= 1 },
  { id: "daily7", ic: "🏆", name: "Uitdager pro", desc: "Voltooi 7 dagelijkse uitdagingen", reward: 70, test: () => D.stats.daily >= 7 },
  { id: "maker", ic: "📝", name: "Toetsmaker", desc: "Maak je eigen toets", reward: 20, test: () => D.tests.length >= 1 },
  { id: "night", ic: "🦉", name: "Nachtuil", desc: "Oefen na 22:00 uur", reward: 15, test: x => x.answered && hour() >= 22 },
  { id: "early", ic: "🐦", name: "Vroege vogel", desc: "Oefen voor 7:30 uur", reward: 15, test: x => x.answered && hour() < 7.5 },
  { id: "shop", ic: "🛍️", name: "Shopper", desc: "Koop iets in de winkel", reward: 15, test: x => !!x.bought },
  { id: "lvl10", ic: "🎖️", name: "Level 10", desc: "Bereik level 10", reward: 50, test: () => levelInfo(D.xp).L >= 10 },
  { id: "lvl25", ic: "👑", name: "Level 25", desc: "Bereik level 25", reward: 150, test: () => levelInfo(D.xp).L >= 25 }
];

export function checkBadges(x = {}) {
  const ev = [];
  for (const b of BADGES) {
    if (D.badges[b.id]) continue;
    let ok = false;
    try { ok = b.test(x); } catch (e) {}
    if (ok) { D.badges[b.id] = dayKey(); addCoins(b.reward); ev.push({ type: "badge", b, coins: b.reward }); }
  }
  return ev;
}

/* ---------- antwoord verwerken ---------- */
export function recordAnswer(q, ok, secs) {
  const ev = [], L0 = levelInfo(D.xp).L;
  if (q.fk) updateFact(q.fk, ok, secs);

  const k = dayKey();
  const day = D.days[k] || (D.days[k] = { n: 0, ok: 0, met: false });
  day.n++; if (ok) day.ok++;
  D.stats.total++; if (ok) D.stats.correct++;
  const cs = D.stats.cats[q.cat] || (D.stats.cats[q.cat] = { n: 0, ok: 0 });
  cs.n++; if (ok) cs.ok++;

  if (ok) { addCoins(1); D.xp += 10; } else D.xp += 2;

  // Foutenbak: fout erin, twee keer goed eruit.
  if (!ok) {
    delete D.mistakes[q.key];
    D.mistakes[q.key] = { q: q.q, t: q.t, a: q.a, cat: q.cat, hint: q.hint, fk: q.fk, key: q.key, n: 0 };
    const keys = Object.keys(D.mistakes);
    if (keys.length > 60) delete D.mistakes[keys[0]];
  } else if (D.mistakes[q.key] && ++D.mistakes[q.key].n >= 2) delete D.mistakes[q.key];

  if (!day.met && day.n >= D.settings.goal) { day.met = true; addCoins(20); ev.push({ type: "goal", coins: 20 }); }
  const L1 = levelInfo(D.xp).L;
  if (L1 > L0) { const c = L1 * 10; addCoins(c); ev.push({ type: "level", L: L1, coins: c }); }
  ev.push(...checkBadges({ answered: true }));
  save();
  return ev;
}

// Reeksbeschermer: vul gemiste dagen op als er genoeg beschermers zijn.
export function applyFreezes() {
  const met = k => D.days[k] && D.days[k].met;
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (met(dayKey(y)) || !D.inv.freeze) return 0;
  const gap = [], d = new Date(y);
  for (let i = 0; i < 7 && !met(dayKey(d)); i++) { gap.push(dayKey(d)); d.setDate(d.getDate() - 1); }
  if (!met(dayKey(d)) || gap.length > D.inv.freeze) return 0;
  gap.forEach(k => { D.days[k] = { ...(D.days[k] || { n: 0, ok: 0 }), met: true, frozen: true }; });
  D.inv.freeze -= gap.length;
  save();
  return gap.length;
}
