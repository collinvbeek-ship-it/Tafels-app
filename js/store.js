// Opslag per profiel. Alles blijft lokaal op het apparaat (localStorage).
const META = "rekenapp_meta", PFX = "rekenapp_p_", OLD = "tafels_v1";
const FREE = ["fox", "panda", "frog", "cat"];

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const newId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function defaults() {
  return {
    name: "", avatar: "fox", onboarded: false, migrated: false,
    diff: 1, catDiff: {}, sel: { tafels: [], delen: [] }, mode: "toets", count: 25,
    facts: {}, days: {}, records: {}, best: {}, bestCombo: 0,
    coins: 0, xp: 0,
    owned: { theme: ["blauw"], avatar: FREE.slice(), frame: ["none"] },
    inv: { joker: 1, time: 1, freeze: 0, boost: 0 },
    theme: "blauw", frame: "none", badges: {},
    stats: { correct: 0, total: 0, cats: {}, perfect: 0, daily: 0, coinsEarned: 0 },
    tests: [], mistakes: {}, daily: {},
    settings: { sound: true, vibrate: true, dark: "auto", goal: 50, keypad: "phone" }
  };
}
const NESTED = ["sel", "owned", "inv", "stats", "settings", "catDiff"];
function hydrate(d) {
  const def = defaults();
  if (!d || typeof d !== "object") return def;
  for (const k in def) {
    if (d[k] === undefined || d[k] === null) d[k] = def[k];
    else if (NESTED.includes(k)) for (const kk in def[k]) if (d[k][kk] === undefined) d[k][kk] = def[k][kk];
  }
  return d;
}

// Voortgang uit de eerste versie (alleen tafels) overzetten.
function migrateOld(old) {
  const d = defaults(), map = { starter: 0, gevorderd: 1, expert: 2 };
  const diff = map[old.level] ?? 2, names = ["Makkelijk", "Gemiddeld", "Moeilijk"];
  d.diff = diff; d.catDiff = { tafels: diff, delen: diff };
  d.facts = old.facts || {}; d.days = old.days || {};
  d.bestCombo = old.bestCombo || 0;
  d.settings.goal = old.goal || 50; d.settings.sound = old.sound !== false;
  d.sel.tafels = old.sel || []; d.mode = old.mode || "toets"; d.count = old.count || 25;
  for (const k in old.records || {}) {
    const r = old.records[k], lv = map[r.level] ?? diff;
    d.records[`tafels|${lv}|${r.tables}`] = { n: r.n, d: r.d, label: `Tafels · ${names[lv]} · tafels ${r.tables}` };
  }
  let n = 0, ok = 0;
  Object.values(d.days).forEach(x => { n += x.n || 0; ok += x.ok || 0; });
  d.stats.total = n; d.stats.correct = ok; d.stats.cats.tafels = { n, ok };
  d.xp = ok * 5 + (n - ok); d.coins = Math.floor(ok / 5); d.stats.coinsEarned = d.coins;
  d.migrated = true;
  return d;
}

export const meta = read(META) || { profiles: [], active: null };
if (!meta.profiles.length) {
  const id = newId(), old = read(OLD);
  write(PFX + id, old ? migrateOld(old) : defaults());
  meta.profiles.push({ id, name: "", avatar: "fox", xp: 0 });
  meta.active = id;
  write(META, meta);
}
if (!meta.profiles.find(p => p.id === meta.active)) meta.active = meta.profiles[0].id;

export const D = hydrate(read(PFX + meta.active));

export function save() {
  write(PFX + meta.active, D);
  const p = meta.profiles.find(p => p.id === meta.active);
  if (p) { p.name = D.name; p.avatar = D.avatar; p.xp = D.xp; }
  write(META, meta);
}
export function switchProfile(id) { save(); meta.active = id; write(META, meta); location.reload(); }
export function createProfile() {
  save();
  const id = newId();
  write(PFX + id, defaults());
  meta.profiles.push({ id, name: "", avatar: "fox", xp: 0 });
  meta.active = id; write(META, meta); location.reload();
}
export function deleteProfile(id) {
  meta.profiles = meta.profiles.filter(p => p.id !== id);
  try { localStorage.removeItem(PFX + id); } catch (e) {}
  if (!meta.profiles.length) {
    const nid = newId(); write(PFX + nid, defaults());
    meta.profiles.push({ id: nid, name: "", avatar: "fox", xp: 0 });
  }
  meta.active = meta.profiles[0].id; write(META, meta); location.reload();
}
export function resetProfile() {
  const fresh = defaults();
  Object.assign(fresh, { name: D.name, avatar: FREE.includes(D.avatar) ? D.avatar : "fox", onboarded: true, diff: D.diff, settings: D.settings });
  write(PFX + meta.active, fresh); location.reload();
}
export function exportData() { save(); return JSON.stringify({ app: "rekenmeester", v: 2, data: D }); }
export function importData(obj) {
  if (!obj || obj.app !== "rekenmeester" || !obj.data) return false;
  const d = hydrate(obj.data); d.onboarded = true;
  write(PFX + meta.active, d); location.reload(); return true;
}

/* ---------- datums en reeksen ---------- */
export function dayKey(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
export function today() { return D.days[dayKey()] || { n: 0, ok: 0, met: false }; }

export function streaks() {
  const met = k => D.days[k] && D.days[k].met;
  let current = 0;
  const d = new Date();
  if (!met(dayKey(d))) d.setDate(d.getDate() - 1);
  while (met(dayKey(d))) { current++; d.setDate(d.getDate() - 1); }
  let longest = 0, run = 0, prev = null;
  Object.keys(D.days).filter(met).sort().forEach(k => {
    const dt = parseKey(k);
    run = prev && Math.round((dt - prev) / 864e5) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run); prev = dt;
  });
  return { current, longest: Math.max(longest, current), todayMet: !!met(dayKey()) };
}

/* ---------- levels ---------- */
const need = L => Math.round(150 * Math.pow(L - 1, 1.6));
const TITLES = [[1, "Rekenrookie"], [5, "Sommenspeurder"], [10, "Cijferkanon"], [15, "Rekenridder"], [20, "Tafelkampioen"], [30, "Wiskundewizard"], [40, "Rekenlegende"]];
export function levelInfo(xp) {
  let L = 1;
  while (xp >= need(L + 1)) L++;
  const base = need(L), nx = need(L + 1);
  return { L, pct: (xp - base) / (nx - base), toNext: nx - xp, title: TITLES.filter(t => L >= t[0]).pop()[1] };
}
