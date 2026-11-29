// Geluid, confetti en meldingen.
import { store } from "./store.js";

let ctx = null;
function audio() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = "sine", vol = 0.14) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  const t = c.currentTime + start;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.03);
}

export const sfx = {
  unlock() { if (store.sound) audio(); },
  good()  { if (store.sound) { tone(660, 0, 0.1); tone(990, 0.07, 0.15); } },
  bad()   {
    if (store.sound) tone(196, 0, 0.28, "triangle", 0.22);
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
  },
  combo() { if (store.sound) [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.13)); },
  win()   { if (store.sound) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.25, "sine", 0.16)); },
  tick()  { if (store.sound) tone(1300, 0, 0.04, "square", 0.04); },
  end()   { if (store.sound) { tone(880, 0, 0.15); tone(587, 0.15, 0.3); } }
};

export function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas");
  c.className = "confetti";
  document.body.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext("2d"); x.scale(dpr, dpr);
  const cols = ["#1f6feb", "#1a8f4c", "#f2b705", "#f06a1d", "#8a5cf6", "#14b8a6", "#e5487a"];
  const P = Array.from({ length: 150 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * 80, y: H * 0.38,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4,
    r: Math.random() * 6 + 5, c: cols[Math.random() * cols.length | 0],
    a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3
  }));
  const t0 = performance.now(), life = 2300;
  (function frame(now) {
    const el = now - t0;
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += 0.33; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a);
      x.globalAlpha = Math.max(0, 1 - el / life);
      x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      x.restore();
    }
    if (el < life) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

let toastTimer = null;
export function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
  el.textContent = msg;
  requestAnimationFrame(() => el.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}
