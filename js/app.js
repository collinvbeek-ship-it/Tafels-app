import { store, save, LEVELS, level, resetAll, recordAnswer, getFact, today, streaks, tableStars, tableDifficulty, dayKey } from "./store.js";
import { sfx, confetti, toast } from "./fx.js";

const $ = id => document.getElementById(id);
const RACE_SECONDS = 60;

const ICON = {
  soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5-1.5 5.5-1.5 8 0 1.3.8 2.2 1.8 2.2 1.3 0 2-1.1 1.7-3 2.6 1.7 4 4.3 4 7A6 6 0 0 1 12 22a6 6 0 0 1-6-5.8C6 11 12 8.5 12 2z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>'
};
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
function starsHtml(n) {
  let h = '<span class="stars">';
  for (let i = 0; i < 3; i++) h += i < n ? STAR.replace("<svg", '<svg class="on"') : STAR;
  return h + "</span>";
}

const PRAISE = ["Goed!", "Top!", "Prima!", "Knap!", "Lekker bezig!", "Super!"];
const rnd = a => a[Math.random() * a.length | 0];
const fmtSec = s => s.toFixed(1).replace(".", ",") + "s";
const fmtClock = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const range = n => Array.from({ length: n }, (_, i) => i + 1);
const uniq = a => [...new Set(a)];

// "1,2,3,4,7,9,10" -> "1–4, 7, 9–10"
function tablesLabel(arr) {
  const a = [...arr].sort((x, y) => x - y), out = [];
  for (let i = 0; i < a.length; i++) {
    let j = i;
    while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
    out.push(j > i ? a[i] + "–" + a[j] : String(a[i]));
    i = j;
  }
  return out.join(", ");
}

function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("hidden", s.id !== id));
  window.scrollTo(0, 0);
}

function bindSeg(id, onPick) {
  const seg = $(id);
  seg.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    onPick(b.dataset.v);
  });
}
function setSeg(id, value) {
  [...$(id).children].forEach(b => b.classList.toggle("on", b.dataset.v === String(value)));
}

/* ================= niveau ================= */
function levelCards(containerId, onPick) {
  const el = $(containerId);
  el.innerHTML = Object.values(LEVELS).map(l =>
    `<button class="lvl${store.level === l.id ? " on" : ""}" data-l="${l.id}"><b>${l.name}</b><span>${l.desc}</span><small>${l.hint}</small></button>`
  ).join("");
  el.onclick = e => { const b = e.target.closest(".lvl"); if (b) onPick(b.dataset.l); };
}
function setLevel(id) {
  store.level = id;
  store.sel = store.sel.filter(t => t <= LEVELS[id].tables);
  save();
}

/* ================= start ================= */
const grid = $("grid");

function recordKey(tables) { return store.level + "|" + tablesLabel(tables); }

function renderHome() {
  const L = level();
  $("levelBadge").textContent = L.name;
  $("soundBtn").innerHTML = store.sound ? ICON.soundOn : ICON.soundOff;

  // dagdoel en reeks
  const d = today(), s = streaks(), g = store.goal;
  $("streakWrap").className = "streak" + (s.current ? "" : " off");
  $("streakWrap").innerHTML = ICON.flame + "<b>" + s.current + (s.current === 1 ? " dag" : " dagen") + "</b>";
  $("dayCount").textContent = d.n + " / " + g + " vandaag";
  $("dayBar").style.width = Math.min(100, d.n / g * 100) + "%";
  $("dayBarWrap").classList.toggle("done", d.n >= g);
  $("dayText").textContent = d.n >= g
    ? "Dagdoel gehaald. Morgen weer, dan groeit je reeks."
    : s.current && !s.todayMet ? `Nog ${g - d.n} sommen om je reeks van ${s.current} ${s.current === 1 ? "dag" : "dagen"} vast te houden.`
    : `Nog ${g - d.n} sommen voor je dagdoel.`;

  // modus
  setSeg("modeSeg", store.mode);
  setSeg("countSeg", store.count);
  $("countRow").classList.toggle("hidden", store.mode !== "toets");
  if (store.mode === "race") {
    const rec = store.sel.length ? store.records[recordKey(store.sel)] : null;
    $("modeInfo").textContent = `Zoveel mogelijk goed in ${RACE_SECONDS} seconden. ` + (rec ? `Jouw record met deze tafels: ${rec.n}.` : "Zet je eerste record neer.");
  } else if (store.mode === "oefen") {
    $("modeInfo").textContent = "Oefen zo lang je wilt. Je stopt zelf.";
  } else {
    $("modeInfo").textContent = "Kies hieronder de tafels voor je toets.";
  }

  // tafels
  grid.classList.toggle("big", L.tables <= 20);
  grid.style.gridTemplateColumns = `repeat(${L.tables <= 20 ? 5 : 8},1fr)`;
  grid.innerHTML = range(L.tables).map(t => {
    const diff = tableDifficulty(t);
    const hard = diff !== null && diff >= 3.5;
    return `<button class="t${store.sel.includes(t) ? " sel" : ""}" data-t="${t}" aria-label="Tafel van ${t}">
      <span class="n">${t}</span>${starsHtml(tableStars(t))}${hard ? '<i class="dot"></i>' : ""}</button>`;
  }).join("");
  $("legend").innerHTML = `<span>${starsHtml(3)} beheersing</span><span><i></i>lastige tafel</span>`;

  const n = store.sel.length, btn = $("startBtn");
  btn.disabled = n === 0;
  const verb = { toets: "Start toets", oefen: "Start oefenen", race: "Start race" }[store.mode];
  btn.textContent = n === 0 ? "Kies een of meer tafels" : `${verb} (${n} ${n === 1 ? "tafel" : "tafels"})`;
}

grid.addEventListener("click", e => {
  const b = e.target.closest(".t"); if (!b) return;
  const t = +b.dataset.t, i = store.sel.indexOf(t);
  if (i > -1) store.sel.splice(i, 1); else store.sel.push(t);
  store.sel.sort((a, b) => a - b);
  save(); renderHome();
});
$("selAll").onclick = () => { store.sel = range(level().tables); save(); renderHome(); };
$("selNone").onclick = () => { store.sel = []; save(); renderHome(); };
$("selWeak").onclick = () => {
  const list = range(level().tables).map(t => [t, tableDifficulty(t)]).filter(x => x[1] !== null && x[1] >= 1.6);
  if (!list.length) { toast("Nog geen lastige tafels. Maak eerst een paar toetsen."); return; }
  store.sel = list.sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]).sort((a, b) => a - b);
  save(); renderHome();
};
bindSeg("modeSeg", v => { store.mode = v; save(); renderHome(); });
bindSeg("countSeg", v => { store.count = +v; save(); renderHome(); });
$("soundBtn").onclick = () => { store.sound = !store.sound; save(); sfx.unlock(); if (store.sound) sfx.good(); renderHome(); };
$("progressBtn").innerHTML = ICON.chart;
$("settingsBtn").innerHTML = ICON.gear;
$("progressBtn").onclick = () => { renderProgress(); show("progress"); };
$("settingsBtn").onclick = () => { renderSettings(); show("settings"); };
document.querySelectorAll(".back").forEach(b => { b.innerHTML = ICON.back; b.onclick = goHome; });
$("startBtn").onclick = () => { sfx.unlock(); start({ mode: store.mode, tables: store.sel, count: store.count }); };

function goHome() { renderHome(); show("home"); }

/* ================= sessie ================= */
let S = null;

function buildPool(tables, onlyFacts, mult) {
  if (onlyFacts) return onlyFacts.map(f => ({ t: f.t, m: f.m }));
  const pool = [];
  tables.forEach(t => { for (let m = 1; m <= mult; m++) pool.push({ t, m }); });
  return pool;
}
const weightOf = q => { const f = getFact(q.t, q.m); return f ? f.w : 1.5; };

// Gewogen trekking; recent gestelde sommen worden tijdelijk overgeslagen.
function pick() {
  const key = q => q.t + "x" + q.m;
  const avoid = Math.min(S.recent.length, Math.max(0, S.pool.length - 1), 8);
  const blocked = new Set(S.recent.slice(S.recent.length - avoid));
  let cand = S.pool.filter(q => !blocked.has(key(q)) && (S.mode !== "toets" || S.allowRepeat || !S.asked.has(key(q))));
  if (!cand.length) cand = S.pool.filter(q => !blocked.has(key(q)));
  if (!cand.length) cand = S.pool;
  const ws = cand.map(weightOf), total = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < cand.length; i++) { r -= ws[i]; if (r <= 0) return cand[i]; }
  return cand[cand.length - 1];
}

function start(o) {
  const tables = o.onlyFacts ? uniq(o.onlyFacts.map(f => f.t)) : o.tables.slice();
  S = {
    mode: o.mode, tables, onlyFacts: o.onlyFacts || null,
    total: o.mode === "toets" ? o.count : Infinity,
    pool: buildPool(tables, o.onlyFacts, level().mult),
    recent: [], asked: new Set(), results: [],
    cur: null, input: "", t0: 0, locked: false, lastOk: true, lockedAt: 0, pending: null,
    combo: 0, maxCombo: 0, goalMet: false, timer: null, endAt: 0, lastSec: null, done: false,
    starsBefore: Object.fromEntries(tables.map(t => [t, tableStars(t)]))
  };
  S.allowRepeat = S.pool.length < S.total;
  $("qtop").classList.toggle("race", S.mode === "race");
  $("qtop").classList.remove("urgent");
  $("barWrap").classList.toggle("hidden", S.mode === "oefen");
  $("combo").innerHTML = "";
  show("quiz");
  if (S.mode === "race") {
    S.endAt = performance.now() + RACE_SECONDS * 1000;
    S.timer = setInterval(tickRace, 100);
  }
  next();
}

function tickRace() {
  if (!S || S.done) return;
  const left = Math.max(0, S.endAt - performance.now()), sec = Math.ceil(left / 1000);
  $("qcount").textContent = fmtClock(sec);
  $("bar").style.width = (left / (RACE_SECONDS * 1000) * 100) + "%";
  $("qtop").classList.toggle("urgent", sec <= 10);
  if (sec <= 5 && sec > 0 && sec !== S.lastSec) sfx.tick();
  S.lastSec = sec;
  if (left <= 0) { sfx.end(); finish(); }
}

function next() {
  if (S.done) return;
  clearTimeout(S.pending); S.pending = null;
  if (S.results.length >= S.total) { finish(); return; }
  const q = pick(), k = q.t + "x" + q.m;
  S.cur = q; S.input = ""; S.locked = false;
  S.recent.push(k); S.asked.add(k);
  $("qtext").textContent = q.m + " × " + q.t + " =";
  $("ans").textContent = "";
  $("fb").className = "fb"; $("fb").innerHTML = "";
  updateTop();
  S.t0 = performance.now();
}

function updateTop() {
  const done = S.results.length, good = S.results.filter(r => r.ok).length;
  if (S.mode === "toets") {
    $("qcount").textContent = "Vraag " + Math.min(done + 1, S.total) + " / " + S.total;
    $("bar").style.width = (done / S.total * 100) + "%";
  } else if (S.mode === "oefen") {
    $("qcount").textContent = done + " gedaan";
  } else tickRace();
  $("qscore").textContent = good + " goed";
}

function showCombo() {
  const el = $("combo");
  if (S.combo >= 3) el.innerHTML = `<span class="${S.combo % 5 === 0 ? "pop" : ""}">${ICON.flame}${S.combo} op rij</span>`;
  else el.innerHTML = "";
}

function submit() {
  if (S.locked || S.input === "" || S.done) return;
  S.locked = true; S.lockedAt = performance.now();
  const q = S.cur, val = parseInt(S.input, 10), good = q.t * q.m;
  const secs = (performance.now() - S.t0) / 1000, ok = val === good;
  const res = recordAnswer(q.t, q.m, ok, secs);
  S.results.push({ t: q.t, m: q.m, given: val, ok, secs });
  S.lastOk = ok;

  const fb = $("fb");
  if (ok) {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo > store.bestCombo) { store.bestCombo = S.combo; save(); }
    fb.className = "fb good"; fb.textContent = rnd(PRAISE);
    if (S.combo >= 5 && S.combo % 5 === 0) sfx.combo(); else sfx.good();
  } else {
    S.combo = 0;
    fb.className = "fb bad";
    fb.innerHTML = `Bijna! ${q.m} × ${q.t} = ${good}<small>Tik om verder te gaan</small>`;
    sfx.bad();
  }
  showCombo();
  if (res.goalJustMet) {
    S.goalMet = true;
    setTimeout(() => { confetti(); sfx.win(); toast("Dagdoel gehaald!"); }, 150);
  }
  updateTop();
  const delay = ok ? (S.mode === "race" ? 250 : 600) : (S.mode === "race" ? 1100 : 2200);
  S.pending = setTimeout(next, delay);
}

/* ---------- toetsenbord ---------- */
const pad = $("pad");
["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"].forEach(k => {
  const b = document.createElement("button");
  b.dataset.k = k;
  b.textContent = k === "del" ? "⌫" : k === "ok" ? "OK" : k;
  if (k === "ok") b.className = "ok";
  if (k === "del") b.className = "del";
  b.setAttribute("aria-label", k === "del" ? "Wissen" : k === "ok" ? "Bevestigen" : k);
  pad.appendChild(b);
});

function press(k) {
  if (!S || S.done) return;
  if (S.locked) {
    if (!S.pending) return;
    // Na een fout: tik om door te gaan (na een korte pauze, zodat je het antwoord ziet).
    if (!S.lastOk) { if (performance.now() - S.lockedAt > 500) next(); return; }
    // Na een goed antwoord: direct door, en het getypte cijfer telt mee voor de volgende som.
    next();
    if (k === "ok" || k === "del") return;
  }
  if (k === "ok") return submit();
  if (k === "del") S.input = S.input.slice(0, -1);
  else if (S.input.length < 4) S.input += k;
  $("ans").textContent = S.input;
}
pad.addEventListener("pointerdown", e => {
  const b = e.target.closest("button"); if (!b) return;
  e.preventDefault(); press(b.dataset.k);
});
$("fb").addEventListener("pointerdown", () => { if (S && S.locked && !S.lastOk) press("ok"); });
document.addEventListener("keydown", e => {
  if ($("quiz").classList.contains("hidden")) return;
  if (/^[0-9]$/.test(e.key)) press(e.key);
  else if (e.key === "Backspace") press("del");
  else if (e.key === "Enter") press("ok");
});

$("stopBtn").onclick = () => {
  if (S.mode === "toets" && S.results.length < S.total && !confirm("Toets stoppen? Je ziet dan het resultaat tot nu toe.")) return;
  if (S.mode === "race" && !confirm("Race stoppen? Dit telt niet als record.")) return;
  S.aborted = S.mode === "race";
  finish();
};

/* ================= resultaat ================= */
let lastOpts = null;

function finish() {
  if (S.done) return;
  S.done = true;
  clearInterval(S.timer); clearTimeout(S.pending);
  const r = S.results, good = r.filter(x => x.ok).length, bad = r.length - good;
  const avg = r.length ? r.reduce((s, x) => s + x.secs, 0) / r.length : 0;

  $("resTitle").textContent = { toets: "Toets klaar", oefen: "Goed geoefend", race: "Tijd is om!" }[S.mode];
  if (S.mode === "race") {
    $("resScore").textContent = good;
    $("resScoreSub").textContent = `goed in ${RACE_SECONDS} seconden`;
  } else {
    $("resScore").textContent = r.length ? Math.round(good / r.length * 100) + "%" : "–";
    $("resScoreSub").textContent = r.length ? `${good} van de ${r.length} goed` : "";
  }
  $("resGood").textContent = good;
  $("resBad").textContent = bad;
  $("resTime").textContent = fmtSec(avg);

  // hoogtepunten
  const hl = [];
  let party = false;
  if (S.mode === "race" && !S.aborted && good > 0) {
    const key = recordKey(S.tables), prev = store.records[key];
    if (!prev || good > prev.n) {
      store.records[key] = { n: good, d: dayKey(), level: store.level, tables: tablesLabel(S.tables) };
      save();
      hl.push(`<div class="hl gold">${ICON.trophy}${prev ? `Nieuw record! Vorige was ${prev.n}.` : "Eerste record neergezet!"}</div>`);
      party = !!prev;
    } else {
      hl.push(`<div class="hl">${ICON.trophy}Record met deze tafels: ${prev.n}. Nog ${prev.n - good + 1} voor een nieuw record.</div>`);
    }
  }
  S.tables.forEach(t => {
    const before = S.starsBefore[t] || 0, after = tableStars(t);
    if (after > before) {
      hl.push(`<div class="hl gold">Tafel van ${t}: ${after === 1 ? "eerste ster" : after + " sterren"}!${starsHtml(after)}</div>`);
      party = true;
    }
  });
  if (S.goalMet) {
    const s = streaks();
    hl.push(`<div class="hl green">${ICON.check}Dagdoel gehaald. Reeks: ${s.current} ${s.current === 1 ? "dag" : "dagen"}.</div>`);
  }
  if (S.maxCombo >= 5) hl.push(`<div class="hl">${ICON.flame.replace("<svg", '<svg style="color:var(--flame)"')}${S.maxCombo} op rij goed${S.maxCombo >= store.bestCombo ? ", je beste ooit" : ""}.</div>`);
  $("resHighlights").innerHTML = hl.join("");

  // fouten
  const wrong = r.filter(x => !x.ok);
  $("resWrongWrap").classList.toggle("hidden", !wrong.length);
  $("resWrong").innerHTML = wrong.map(x =>
    `<div class="li"><span>${x.m} × ${x.t}</span><span><span class="x">${x.given}</span> &nbsp;→&nbsp; <span class="c">${x.t * x.m}</span></span></div>`
  ).join("");

  // lastigste sommen binnen deze tafels
  const mult = level().mult, weak = [];
  S.tables.forEach(t => { for (let m = 1; m <= mult; m++) { const f = getFact(t, m); if (f && f.n && f.w >= 3) weak.push({ t, m, w: f.w }); } });
  weak.sort((a, b) => b.w - a.w);
  const weakTop = weak.slice(0, 12);
  $("resWeakWrap").classList.toggle("hidden", !weakTop.length);
  $("resWeak").innerHTML = weakTop.map(x => `<span class="chip">${x.m} × ${x.t}</span>`).join("");

  const seen = new Set(), retry = [];
  wrong.concat(weakTop).forEach(f => { const k = f.t + "x" + f.m; if (!seen.has(k)) { seen.add(k); retry.push({ t: f.t, m: f.m }); } });
  $("retryWrong").classList.toggle("hidden", !retry.length);
  $("retryWrong").onclick = () => start({ mode: "toets", onlyFacts: retry, count: Math.max(10, Math.min(25, retry.length * 2)) });

  lastOpts = { mode: S.mode, tables: S.tables, onlyFacts: S.onlyFacts, count: S.total === Infinity ? store.count : S.total };
  $("again").textContent = { toets: "Zelfde toets opnieuw", oefen: "Verder oefenen", race: "Nog een race" }[S.mode];

  show("result");
  if (party && !S.goalMet) setTimeout(() => { confetti(); sfx.win(); }, 200);
}
$("again").onclick = () => start(lastOpts);
$("resHome").onclick = goHome;

/* ================= voortgang ================= */
function renderProgress() {
  const L = level(), s = streaks();
  let n = 0, ok = 0;
  Object.values(store.days).forEach(d => { n += d.n; ok += d.ok; });
  const stars = range(L.tables).reduce((a, t) => a + tableStars(t), 0);
  const tiles = [
    [s.current, "reeks nu"], [s.longest, "langste reeks"], [store.bestCombo, "meeste op rij"],
    [n, "sommen totaal"], [n ? Math.round(ok / n * 100) + "%" : "–", "goed"], [stars + "/" + L.tables * 3, "sterren"]
  ];
  $("progTiles").innerHTML = tiles.map(([v, l]) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`).join("");

  renderChart();

  const recs = Object.values(store.records).sort((a, b) => b.n - a.n).slice(0, 5);
  $("records").innerHTML = recs.length
    ? recs.map(r => `<div class="li"><span>${(LEVELS[r.level] || L).name} · tafels ${r.tables}</span><b>${r.n}</b></div>`).join("")
    : '<div class="empty">Nog geen records. Probeer de Race-modus.</div>';

  const sg = $("starGrid");
  sg.classList.toggle("big", L.tables <= 20);
  sg.style.gridTemplateColumns = `repeat(${L.tables <= 20 ? 5 : 8},1fr)`;
  sg.innerHTML = range(L.tables).map(t => `<div class="t" style="cursor:default"><span class="n">${t}</span>${starsHtml(tableStars(t))}</div>`).join("");
}

function renderChart() {
  const DAYS = 14, WD = ["zo", "ma", "di", "wo", "do", "vr", "za"];
  const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
  const data = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const v = store.days[dayKey(d)] || { n: 0, ok: 0 };
    data.push({ d, n: v.n, ok: v.ok, today: i === 0 });
  }
  const W = 340, H = 180, pl = 30, pr = 6, pt = 12, pb = 24, pw = W - pl - pr, ph = H - pt - pb;
  const max = Math.max(store.goal, ...data.map(x => x.n));
  const step = max <= 50 ? 10 : max <= 120 ? 25 : max <= 300 ? 50 : 100;
  const yMax = Math.ceil(max * 1.1 / step) * step;
  const y = v => pt + ph - v / yMax * ph, base = pt + ph;
  const bw = pw / DAYS, barW = Math.min(14, bw * 0.55);

  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Aantal sommen per dag, laatste 14 dagen">`;
  [0, yMax / 2, yMax].forEach(v => {
    svg += `<line class="gridl" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/>`;
    svg += `<text x="${pl - 6}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`;
  });
  data.forEach((p, i) => {
    const cx = pl + i * bw + bw / 2;
    svg += `<rect class="hit" data-i="${i}" x="${pl + i * bw}" y="${pt}" width="${bw}" height="${ph}" rx="4"/>`;
    if (p.n > 0) {
      const top = y(p.n), h = base - top, r = Math.min(4, h, barW / 2), x = cx - barW / 2;
      svg += `<path class="bar-r" pointer-events="none" d="M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${base} Z"/>`;
    }
    if (i % 2 === (DAYS - 1) % 2) svg += `<text x="${cx}" y="${H - 6}" text-anchor="middle" class="${p.today ? "today" : ""}">${p.today ? "vandaag" : p.d.getDate()}</text>`;
  });
  svg += `<line class="goal" pointer-events="none" x1="${pl}" x2="${W - pr}" y1="${y(store.goal)}" y2="${y(store.goal)}"/>`;
  svg += `<text x="${pl + 4}" y="${y(store.goal) - 5}" text-anchor="start">dagdoel ${store.goal}</text>`;
  svg += "</svg>";
  $("chart").innerHTML = svg;

  const label = p => `${WD[p.d.getDay()]} ${p.d.getDate()} ${MONTHS[p.d.getMonth()]}`;
  const tip = $("tip"), card = $("chartCard");
  const showTip = i => {
    const p = data[i], hit = card.querySelector(`.hit[data-i="${i}"]`);
    card.querySelectorAll(".hit").forEach(h => h.classList.toggle("active", h === hit));
    tip.textContent = `${label(p)} · ${p.n} ${p.n === 1 ? "som" : "sommen"}` + (p.n ? ` · ${Math.round(p.ok / p.n * 100)}% goed` : "");
    const hb = hit.getBoundingClientRect(), cb = card.getBoundingClientRect();
    tip.classList.remove("hidden");
    const half = tip.offsetWidth / 2;
    const left = Math.max(half + 4, Math.min(cb.width - half - 4, hb.left - cb.left + hb.width / 2));
    tip.style.left = left + "px";
    tip.style.top = (hb.top - cb.top + 4) + "px";
  };
  card.querySelectorAll(".hit").forEach(h => {
    h.addEventListener("pointerenter", () => showTip(+h.dataset.i));
    h.addEventListener("pointerdown", () => showTip(+h.dataset.i));
  });
  $("chart").onpointerleave = () => { tip.classList.add("hidden"); card.querySelectorAll(".hit").forEach(h => h.classList.remove("active")); };

  $("chartTable").innerHTML = "<table><tr><th>Dag</th><th class='num'>Sommen</th><th class='num'>Goed</th></tr>" +
    data.slice().reverse().map(p => `<tr><td>${label(p)}</td><td class="num">${p.n}</td><td class="num">${p.n ? Math.round(p.ok / p.n * 100) + "%" : "–"}</td></tr>`).join("") +
    "</table>";
}

/* ================= instellingen ================= */
function renderSettings() {
  levelCards("setLevels", id => { setLevel(id); renderSettings(); toast("Niveau: " + LEVELS[id].name); });
  setSeg("goalSeg", store.goal);
  setSeg("soundSeg", store.sound ? 1 : 0);
}
bindSeg("goalSeg", v => { store.goal = +v; save(); renderSettings(); });
bindSeg("soundSeg", v => { store.sound = v === "1"; save(); sfx.unlock(); if (store.sound) sfx.good(); renderSettings(); });
$("resetBtn").onclick = () => {
  if (confirm("Weet je het zeker? Alle sterren, records, reeksen en statistieken worden gewist.")) { resetAll(); toast("Voortgang gewist"); goHome(); }
};

/* ================= opstarten ================= */
if (!store.onboarded) {
  levelCards("onbLevels", id => {
    setLevel(id); store.onboarded = true; save();
    sfx.unlock(); goHome();
  });
  show("onboard");
} else goHome();

if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
