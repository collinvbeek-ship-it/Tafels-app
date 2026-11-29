// Inhoud: onderdelen met sommengeneratoren, winkelartikelen en voorbeeldtoetsen.

export let R = Math.random;
export const setRng = f => { R = f || Math.random; };
export const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
export const pick = arr => arr[Math.floor(R() * arr.length)];
export const range = n => Array.from({ length: n }, (_, i) => i + 1);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// Voorspelbare random op basis van tekst (voor de dagelijkse uitdaging).
export function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let s = h >>> 0;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Getal in Nederlandse notatie: komma als decimaalteken, echt minteken.
export function fmt(n) {
  const r = Math.round(n * 1000) / 1000;
  return (r < 0 ? "−" : "") + String(Math.abs(r)).replace(".", ",");
}
const par = n => (n < 0 ? `(${fmt(n)})` : fmt(n));
const round6 = v => Math.round(v * 1e6) / 1e6;
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;

export const DIFFS = ["Makkelijk", "Gemiddeld", "Moeilijk"];
export const TBL = [{ tables: 10, mult: 10 }, { tables: 20, mult: 20 }, { tables: 40, mult: 20 }];
const SQN = [10, 20, 30];

function Q(cat, q, a, hint, extra = {}) {
  const t = extra.t || q;
  return { cat, q, t, a, hint: hint || "", key: cat + ":" + t, ...extra };
}

// Uitleg bij keersommen: splits het grootste getal in tientallen en eenheden.
function mulHint(a, b) {
  const big = Math.max(a, b), small = Math.min(a, b);
  const tens = big - (big % 10), ones = big % 10;
  if (big < 11 || ones === 0) return "";
  return `${small} × ${tens} + ${small} × ${ones} = ${small * tens} + ${small * ones}`;
}
function splitHint(a, b, op) {
  const unit = b >= 100 ? 100 : 10, big = b - (b % unit);
  if (!big || big === b) return "";
  const mid = op === "+" ? a + big : a - big, end = op === "+" ? a + b : a - b;
  return `${a} ${op} ${big} = ${mid}, dan ${op} ${b - big} = ${end}`;
}

const tafelItem = (t, m) => Q("tafels", `${m} × ${t}`, t * m, mulHint(m, t), { fk: `${t}x${m}` });
const delenItem = (t, m) => Q("delen", `${t * m} : ${t}`, m, `want ${m} × ${t} = ${t * m}`, { fk: `d${t}x${m}` });
const sqItem = n => Q("kwadraten", `${n}²`, n * n, `${n} × ${n} = ${n * n}`, { fk: "sq" + n });
const rtItem = n => Q("wortels", `√${n * n}`, n, `want ${n} × ${n} = ${n * n}`, { fk: "rt" + n });

function tableItems(make) {
  return (d, tables) => {
    const T = TBL[d], ts = tables && tables.length ? tables : range(T.tables);
    return ts.flatMap(t => range(T.mult).map(m => make(t, m)));
  };
}
function tableGen(make) {
  return (d, tables) => {
    const T = TBL[d];
    return make(tables && tables.length ? pick(tables) : ri(1, T.tables), ri(1, T.mult));
  };
}
const nz = (a, b) => { let v; do { v = ri(a, b); } while (v === 0); return v; };

export const CATS = [
  {
    id: "tafels", name: "Tafels", sym: "×", color: "#3b7cff", tables: true,
    desc: "Keersommen per tafel. Kies zelf welke tafels je wilt oefenen.",
    levels: ["Tafels 1 t/m 10, tot ×10", "Tafels 1 t/m 20, tot ×20", "Tafels 1 t/m 40, tot ×20"],
    items: tableItems(tafelItem), gen: tableGen(tafelItem)
  },
  {
    id: "delen", name: "Delen", sym: "÷", color: "#12b886", tables: true,
    desc: "Deelsommen, de omgekeerde tafels. Kies zelf welke tafels.",
    levels: ["Tafels 1 t/m 10", "Tafels 1 t/m 20", "Tafels 1 t/m 40"],
    items: tableItems(delenItem), gen: tableGen(delenItem)
  },
  {
    id: "optellen", name: "Optellen", sym: "+", color: "#74b816",
    desc: "Plussommen, van klein tot groot.",
    levels: ["Tot 20", "Getallen tot 100", "Getallen tot 1000"],
    gen(d) {
      const [lo, hi] = [[1, 10], [10, 99], [100, 999]][d];
      const a = ri(lo, hi), b = ri(lo, hi);
      return Q("optellen", `${a} + ${b}`, a + b, splitHint(a, b, "+"));
    }
  },
  {
    id: "aftrekken", name: "Aftrekken", sym: "−", color: "#f76707",
    desc: "Minsommen zonder negatieve uitkomsten.",
    levels: ["Tot 20", "Tot 100", "Tot 1000"],
    gen(d) {
      let a, b;
      if (d === 0) { a = ri(2, 20); b = ri(1, a); }
      else if (d === 1) { a = ri(20, 100); b = ri(5, a - 5); }
      else { a = ri(100, 1000); b = ri(11, a - 1); }
      return Q("aftrekken", `${a} − ${b}`, a - b, splitHint(a, b, "−"));
    }
  },
  {
    id: "hoofdrekenen", name: "Hoofdrekenen", sym: "24×3", color: "#e64980",
    desc: "Grotere keersommen uit je hoofd, met slimme tussenstappen.",
    levels: ["Keer 10, 100 en tot 30 × 9", "Tot 99 × 9", "Twee cijfers × twee cijfers"],
    gen(d) {
      if (d === 0 && R() < 0.3) {
        const a = ri(2, 99), f = pick([10, 100]);
        return Q("hoofdrekenen", `${a} × ${f}`, a * f, `× ${f}: zet er ${f === 10 ? "een nul" : "twee nullen"} achter`);
      }
      let a, b;
      if (d === 0) { a = ri(11, 30); b = ri(2, 9); }
      else if (d === 1) { a = ri(11, 99); b = ri(2, 9); }
      else { a = ri(11, 50); b = ri(11, 25); }
      let hint;
      if (b < 10) hint = mulHint(a, b);
      else { const tb = b - (b % 10), ob = b % 10; hint = ob ? `${a} × ${tb} + ${a} × ${ob} = ${a * tb} + ${a * ob}` : ""; }
      return Q("hoofdrekenen", `${a} × ${b}`, a * b, hint);
    }
  },
  {
    id: "kwadraten", name: "Kwadraten", sym: "x²", color: "#7950f2",
    desc: "Een getal keer zichzelf. Handig om uit je hoofd te kennen.",
    levels: ["1² t/m 10²", "1² t/m 20²", "1² t/m 30²"],
    items: d => range(SQN[d]).map(sqItem), gen: d => sqItem(ri(1, SQN[d]))
  },
  {
    id: "wortels", name: "Wortels", sym: "√", color: "#15aabf",
    desc: "Welk getal keer zichzelf geeft dit getal?",
    levels: ["Tot √100", "Tot √400", "Tot √900"],
    items: d => range(SQN[d]).map(rtItem), gen: d => rtItem(ri(1, SQN[d]))
  },
  {
    id: "procenten", name: "Procenten", sym: "%", color: "#fa5252",
    desc: "Bereken een percentage van een getal.",
    levels: ["10%, 25%, 50% en 100%", "1% t/m 75%", "Alle percentages, ook boven 100%"],
    gen(d) {
      const P = [[10, 25, 50, 100], [1, 5, 10, 20, 25, 50, 75], [15, 30, 35, 40, 60, 70, 80, 90, 120, 150]][d];
      const max = [200, 500, 1000][d];
      const p = pick(P), unit = 100 / gcd(p, 100);
      const base = unit * ri(1, Math.max(1, Math.floor(max / unit)));
      const ans = (p * base) / 100;
      let hint;
      if (p === 50) hint = `50% is de helft: ${base} : 2 = ${ans}`;
      else if (p === 25) hint = `25% is een kwart: ${base} : 4 = ${ans}`;
      else if (p === 100) hint = "100% is het hele getal";
      else if (p === 10) hint = `10% is ${base} : 10 = ${ans}`;
      else if (p === 1) hint = `1% is ${base} : 100 = ${ans}`;
      else if (p === 75) hint = `25% is ${base / 4}, dus 75% is 3 × ${base / 4} = ${ans}`;
      else if (p % 10 === 0) hint = `10% van ${base} is ${fmt(base / 10)}, dus ${p}% is ${p / 10} × ${fmt(base / 10)} = ${ans}`;
      else hint = `1% van ${base} is ${fmt(base / 100)}, dus ${p}% is ${p} × ${fmt(base / 100)} = ${ans}`;
      return Q("procenten", `${p}% van ${base}`, ans, hint);
    }
  },
  {
    id: "breuken", name: "Breuken", sym: "½", color: "#f59f00",
    desc: "Bereken een deel van een getal, zoals ¾ van 20.",
    levels: ["Halven, derden, kwarten, vijfden", "Alle breuken tot tienden", "Lastige breuken tot twaalfden"],
    gen(d) {
      let a, b, k;
      if (d === 0) { b = pick([2, 3, 4, 5, 10]); a = 1; k = ri(1, 10); }
      else if (d === 1) { b = ri(2, 10); a = ri(1, b - 1); k = ri(1, 12); }
      else { b = ri(3, 12); a = ri(2, b - 1); k = ri(4, 20); }
      const g = gcd(a, b); a /= g; b /= g;
      const N = b * k, ans = a * k;
      return Q("breuken", `${frac(a, b)} van ${N}`, ans, `${N} : ${b} = ${k}` + (a > 1 ? `, en ${k} × ${a} = ${ans}` : ""), { t: `${a}/${b} van ${N}` });
    }
  },
  {
    id: "komma", name: "Kommagetallen", sym: "0,5", color: "#ae3ec9", keys: [","],
    desc: "Rekenen met kommagetallen. Je toetsenbord krijgt een kommatoets.",
    levels: ["Optellen met één decimaal", "Plus en min tot 100", "Keer en gedeeld door 10, 100 en 1000"],
    gen(d) {
      if (d === 0) {
        const a = ri(1, 50), b = ri(1, 50);
        return Q("komma", `${fmt(a / 10)} + ${fmt(b / 10)}`, (a + b) / 10, `${a} tienden + ${b} tienden = ${a + b} tienden`);
      }
      if (d === 1) {
        let a = ri(10, 999), b = ri(10, 999);
        if (R() < 0.5) { if (a < b) [a, b] = [b, a]; return Q("komma", `${fmt(a / 10)} − ${fmt(b / 10)}`, (a - b) / 10, `${a} tienden − ${b} tienden = ${a - b} tienden`); }
        return Q("komma", `${fmt(a / 10)} + ${fmt(b / 10)}`, (a + b) / 10, `${a} tienden + ${b} tienden = ${a + b} tienden`);
      }
      const f = pick([10, 100, 1000]), z = String(f).length - 1, pl = z === 1 ? "plaats" : "plaatsen";
      if (R() < 0.5) {
        const x = ri(1, 9999) / 100;
        return Q("komma", `${fmt(x)} × ${f}`, round6(x * f), `× ${f}: de komma gaat ${z} ${pl} naar rechts`);
      }
      const x = ri(1, 9999) / pick([1, 10]);
      return Q("komma", `${fmt(x)} : ${f}`, round6(x / f), `: ${f}: de komma gaat ${z} ${pl} naar links`);
    }
  },
  {
    id: "negatief", name: "Negatieve getallen", sym: "−3", color: "#868e96", keys: ["−"],
    desc: "Rekenen onder nul. Je toetsenbord krijgt een mintoets.",
    levels: ["Plus en min tussen −10 en 15", "Plus en min tot ±20", "Keer en gedeeld door"],
    gen(d) {
      const line = "Denk aan een getallenlijn: plus gaat naar rechts, min naar links.";
      if (d === 0) {
        if (R() < 0.5) { const a = ri(-10, -1), b = ri(1, 15); return Q("negatief", `${fmt(a)} + ${b}`, a + b, line); }
        const a = ri(0, 10), b = ri(a + 1, 15); return Q("negatief", `${a} − ${b}`, a - b, line);
      }
      if (d === 1) {
        const a = ri(-20, 20), b = nz(-20, 20), plus = R() < 0.5;
        const hint = b < 0 ? (plus ? "Plus een negatief getal is hetzelfde als min." : "Min een negatief getal is hetzelfde als plus.") : line;
        return Q("negatief", `${fmt(a)} ${plus ? "+" : "−"} ${par(b)}`, plus ? a + b : a - b, hint);
      }
      let a = nz(-12, 12), b = nz(-12, 12);
      if (a > 0 && b > 0) { if (R() < 0.5) a = -a; else b = -b; }
      const rule = "Twee mintekens geven plus, één minteken geeft min.";
      if (R() < 0.5) return Q("negatief", `${fmt(a)} × ${par(b)}`, a * b, rule);
      return Q("negatief", `${fmt(a * b)} : ${par(b)}`, a, rule);
    }
  },
  {
    id: "volgorde", name: "Bewerkingen", sym: "( )", color: "#4c6ef5",
    desc: "Volgorde van bewerkingen: haakjes, machten, keer en delen, plus en min.",
    levels: ["Eerst keer, dan plus", "Met haakjes", "Haakjes, machten en meer"],
    gen(d) {
      for (let i = 0; i < 50; i++) {
        const a = ri(1, 20), b = ri(2, 9), c = ri(2, 9), e = ri(2, 9);
        let q, ans, hint;
        if (d === 0) {
          hint = "Eerst × en :, daarna + en −.";
          const v = ri(0, 2);
          if (v === 0) { q = `${a} + ${b} × ${c}`; ans = a + b * c; }
          else if (v === 1) { q = `${b} × ${c} − ${a}`; ans = b * c - a; }
          else { q = `${a} + ${b * c} : ${c}`; ans = a + b; }
        } else if (d === 1) {
          hint = "Eerst uitrekenen wat tussen haakjes staat.";
          const v = ri(0, 2);
          if (v === 0) { q = `(${a} + ${b}) × ${c}`; ans = (a + b) * c; }
          else if (v === 1) { q = `${b} × ${c} + ${e} × ${a}`; ans = b * c + e * a; hint = "Eerst beide keersommen, dan optellen."; }
          else { const x = a + c; q = `(${x} − ${c}) × ${b}`; ans = a * b; }
        } else {
          hint = "Volgorde: haakjes, machten, × en :, dan + en −.";
          const v = ri(0, 2);
          if (v === 0) { q = `${b + 3}² − ${a} × ${c}`; ans = (b + 3) ** 2 - a * c; }
          else if (v === 1) { q = `${a} + ${b} × (${c} + ${e})`; ans = a + b * (c + e); }
          else { q = `(${a + c} − ${a})² + ${b}`; ans = c * c + b; }
        }
        if (ans >= 0) return Q("volgorde", q, ans, hint);
      }
      return Q("volgorde", "2 + 3 × 4", 14, "Eerst × en :, daarna + en −.");
    }
  },
  {
    id: "mix", name: "Alles door elkaar", sym: "?", color: "#fab005", keys: [",", "−"], wide: true,
    desc: "Sommen uit alle onderdelen door elkaar. De ultieme test.",
    levels: ["Makkelijke sommen", "Gemiddelde sommen", "Moeilijke sommen"],
    gen(d) { return CAT[pick(MIXABLE)].gen(d); }
  }
];
export const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
export const MIXABLE = CATS.filter(c => c.id !== "mix").map(c => c.id);

/* ---------- winkel ---------- */
// Binnen elke categorie kost elk volgend item 50 munten meer.
const step = (list, from) => list.map((x, i) => ({ ...x, price: x.free ? 0 : from + 50 * (i - list.filter(y => y.free).length) }));

export const THEMES = step([
  { id: "blauw", name: "Blauw", l: "#1f6feb", d: "#4c8dff", free: true },
  { id: "oceaan", name: "Oceaan", l: "#0a7c86", d: "#2cc5d1" },
  { id: "bos", name: "Bos", l: "#2b7a3d", d: "#5cc46f" },
  { id: "kers", name: "Kers", l: "#c92a2a", d: "#ff6b6b" },
  { id: "zonsondergang", name: "Zonsondergang", l: "#c2410c", d: "#ff8a4c" },
  { id: "framboos", name: "Framboos", l: "#c2255c", d: "#ff6b9a" },
  { id: "munt", name: "Munt", l: "#087f5b", d: "#38d9a9" },
  { id: "paars", name: "Paars", l: "#6741d9", d: "#9b7bff" },
  { id: "koffie", name: "Koffie", l: "#7c4a1e", d: "#d9a066" },
  { id: "leisteen", name: "Leisteen", l: "#475569", d: "#94a3b8" },
  { id: "goud", name: "Goud", l: "#a15c00", d: "#ffc233" },
  { id: "olijf", name: "Olijf", l: "#5c6b0a", d: "#b5cf3a" },
  { id: "middernacht", name: "Middernacht", l: "#2f3b8f", d: "#8c9cff" },
  { id: "aubergine", name: "Aubergine", l: "#862e9c", d: "#e599f7" },
  { id: "robijn", name: "Robijn", l: "#a61e4d", d: "#f06595" },
  { id: "grafiet", name: "Grafiet", l: "#343a40", d: "#ced4da" }
], 150);

// Avatars worden op volgorde vrijgespeeld: van gewone dieren naar magische figuren.
export const AVATARS = step([
  { id: "fox", e: "🦊", free: true }, { id: "panda", e: "🐼", free: true }, { id: "frog", e: "🐸", free: true }, { id: "cat", e: "🐱", free: true },
  { id: "dog", e: "🐶" }, { id: "hamster", e: "🐹" }, { id: "rabbit", e: "🐰" }, { id: "chick", e: "🐥" },
  { id: "pig", e: "🐷" }, { id: "cow", e: "🐮" }, { id: "bear", e: "🐻" }, { id: "koala", e: "🐨" },
  { id: "hedgehog", e: "🦔" }, { id: "owl", e: "🦉" }, { id: "penguin", e: "🐧" }, { id: "turtle", e: "🐢" },
  { id: "monkey", e: "🐵" }, { id: "sloth", e: "🦥" }, { id: "giraffe", e: "🦒" }, { id: "zebra", e: "🦓" },
  { id: "elephant", e: "🐘" }, { id: "flamingo", e: "🦩" }, { id: "parrot", e: "🦜" }, { id: "bee", e: "🐝" },
  { id: "butterfly", e: "🦋" }, { id: "lion", e: "🦁" }, { id: "tiger", e: "🐯" }, { id: "wolf", e: "🐺" },
  { id: "dolphin", e: "🐬" }, { id: "whale", e: "🐳" }, { id: "octopus", e: "🐙" }, { id: "shark", e: "🦈" },
  { id: "unicorn", e: "🦄" }, { id: "dino", e: "🦖" }, { id: "dragon", e: "🐲" }, { id: "robot", e: "🤖" },
  { id: "ghost", e: "👻" }, { id: "alien", e: "👽" }, { id: "pumpkin", e: "🎃" }, { id: "cowboy", e: "🤠" },
  { id: "ninja", e: "🥷" }, { id: "wizard", e: "🧙" }, { id: "fairy", e: "🧚" }, { id: "mermaid", e: "🧜" },
  { id: "vampire", e: "🧛" }, { id: "hero", e: "🦸" }, { id: "crown", e: "👑" }
], 100);
export const FREE_AVATARS = AVATARS.filter(a => !a.price).map(a => a.id);

export const FRAMES = step([
  { id: "none", name: "Standaard", css: "var(--accent)", free: true },
  { id: "brons", name: "Brons", css: "linear-gradient(135deg,#8b4513,#e0a96d,#a0522d)" },
  { id: "zilver", name: "Zilver", css: "linear-gradient(135deg,#868e96,#f1f3f5,#8e9aa6)" },
  { id: "goud", name: "Goud", css: "linear-gradient(135deg,#b8860b,#ffe066,#c99700)" },
  { id: "smaragd", name: "Smaragd", css: "linear-gradient(135deg,#087f5b,#63e6be,#0ca678)" },
  { id: "robijn", name: "Robijn", css: "linear-gradient(135deg,#a61e4d,#ff8787,#c2255c)" },
  { id: "saffier", name: "Saffier", css: "linear-gradient(135deg,#1c3faa,#74c0fc,#364fc7)" },
  { id: "vuur", name: "Vuur", css: "linear-gradient(135deg,#c92a2a,#ffd43b,#e8590c)" },
  { id: "regenboog", name: "Regenboog", css: "conic-gradient(#ff6b6b,#ffd43b,#69db7c,#4dabf7,#9775fa,#ff6b6b)" },
  { id: "galaxy", name: "Galaxy", css: "conic-gradient(#3b2a7a,#b197fc,#1c1452,#e599f7,#3b2a7a)" }
], 300);

export const POWERUPS = step([
  { id: "time", name: "Extra tijd", desc: "+15 seconden tijdens een race." },
  { id: "joker", name: "Joker", desc: "Sla een lastige som over. Je reeks op rij blijft heel." },
  { id: "freeze", name: "Reeksbeschermer", desc: "Mis je een dag? Dan blijft je dagreeks toch staan." },
  { id: "boost", name: "Muntenbooster", desc: "Dubbele munten tijdens je volgende toets, race of uitdaging. Gaat vanzelf." }
], 50);

/* ---------- voorbeeldtoetsen ---------- */
export const PRESETS = [
  { name: "Tafels 1 t/m 10", parts: [{ cat: "tafels", d: 0, tables: range(10) }], count: 25, limit: 0 },
  { name: "Snelle tafels: 5 seconden per som", parts: [{ cat: "tafels", d: 0, tables: range(10) }], count: 20, limit: 5 },
  { name: "Plus en min tot 100", parts: [{ cat: "optellen", d: 1 }, { cat: "aftrekken", d: 1 }], count: 20, limit: 0 },
  { name: "Breuken en procenten", parts: [{ cat: "breuken", d: 1 }, { cat: "procenten", d: 1 }], count: 20, limit: 0 },
  { name: "Negatief en bewerkingen", parts: [{ cat: "negatief", d: 1 }, { cat: "volgorde", d: 1 }], count: 20, limit: 0 },
  { name: "Kwadraten en wortels tot 20", parts: [{ cat: "kwadraten", d: 1 }, { cat: "wortels", d: 1 }], count: 25, limit: 10 }
];
