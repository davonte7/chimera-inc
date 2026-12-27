/* Procedural mutant rat. Every body part is painted once to its own sprite, then animated with cheap transforms. */
(function (G) {
'use strict';
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TYPES = [null,
  { name: 'Bone',  base: '#8a5f3c', dark: '#3f2817', light: '#c79a6a', belly: '#d9b588', spike: '#efe3c4', spikeD: '#8c7750', glow: null, tex: 'fur' },
  { name: 'Ember', base: '#8f3324', dark: '#360d0a', light: '#d9663a', belly: '#c4583a', spike: '#ffb03a', spikeD: '#a5280f', glow: '#ff6a1a', tex: 'crack' },
  { name: 'Venom', base: '#4f7a2b', dark: '#1b3110', light: '#98c248', belly: '#b9c878', spike: '#d6ff4a', spikeD: '#4a7d14', glow: '#a6ff1f', tex: 'scale' },
  { name: 'Frost', base: '#4a6fa3', dark: '#182a4c', light: '#9cc7ea', belly: '#c4dcec', spike: '#e6faff', spikeD: '#5b9bd0', glow: '#9fe6ff', tex: 'fur' },
  { name: 'Iron',  base: '#6b6a68', dark: '#262525', light: '#b4b2ac', belly: '#97928a', spike: '#dcdedd', spikeD: '#5d6062', glow: null, tex: 'plate' },
  { name: 'Tide',  base: '#257a78', dark: '#0a3436', light: '#5fd0bd', belly: '#a4dcc4', spike: '#ff9c7a', spikeD: '#a8433a', glow: '#59ffe0', tex: 'slime' },
  { name: 'Void',  base: '#5c3480', dark: '#200d35', light: '#a56bd6', belly: '#9a72b4', spike: '#d48bff', spikeD: '#5a1c93', glow: '#c25bff', tex: 'crystal' }];
const PIG = { red: '#c22a1d', green: '#4fae1e', blue: '#2b62d0', black: '#15120f', white: '#f1eadb' };
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const toHex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => lerp(v, y[i], t))); };
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const INK = '#0f0b08';
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- shape helpers ---- */
let box; // extents of the sprite being painted
const ext = (x, y, r) => { box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r); };
function cr(p0, p1, p2, p3, t) { const a = t * t, b = a * t; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * a + (-p0 + 3 * p1 - 3 * p2 + p3) * b); }
/* pts: [x, y, radius] -> smooth muscular tube */
function tube(pts, capA, capB) {
  const S = [], n = pts.length, P = i => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 9; k++) { const t = k / 9; S.push([0, 1, 2].map(j => cr(P(i - 1)[j], P(i)[j], P(i + 1)[j], P(i + 2)[j], t))); }
  S.push(P(n - 1).slice());
  const L = [], R = [];
  S.forEach((s, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; s[3] = -dy / d; s[4] = dx / d; s[2] = Math.max(1, s[2]); L.push([s[0] + s[3] * s[2], s[1] + s[4] * s[2]]); R.push([s[0] - s[3] * s[2], s[1] - s[4] * s[2]]); ext(s[0], s[1], s[2] + 8); });
  const p = new Path2D(); p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < L.length; i++) p.lineTo(L[i][0], L[i][1]);
  const e = S[S.length - 1], q = S[0], ang = Math.atan2(e[4], e[3]), ang2 = Math.atan2(q[4], q[3]);
  if (capB !== false) p.arc(e[0], e[1], e[2], ang, ang - Math.PI, true);
  for (let i = R.length - 1; i >= 0; i--) p.lineTo(R[i][0], R[i][1]);
  if (capA !== false) p.arc(q[0], q[1], q[2], ang2 + Math.PI, ang2, true);
  p.closePath(); return { p, S, L, R };
}
function blob(pts) { // closed smooth curve
  const p = new Path2D(), n = pts.length, P = i => pts[(i + n) % n];
  p.moveTo(P(0)[0], P(0)[1]);
  for (let i = 0; i < n; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); ext(b[0], b[1], 14); }
  p.closePath(); return p;
}
const ink = (c, p, w) => { c.lineWidth = w || 5; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
function clipTo(c, p, f) { c.save(); c.clip(p); f(); c.restore(); }
function muscle(c, x, y, rx, ry, rot, pal, k) { // rounded, lit from upper left
  k = k === undefined ? 1 : k; c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  let g = c.createRadialGradient(-rx * .3, -rx * .4, rx * .08, 0, 0, rx);
  g.addColorStop(0, rgba(pal.light, .75 * k)); g.addColorStop(.5, rgba(pal.light, .22 * k)); g.addColorStop(.78, rgba(pal.dark, 0)); g.addColorStop(.96, rgba(pal.dark, .3 * k)); g.addColorStop(1, rgba(pal.dark, 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
function crease(c, a, w, col) { c.beginPath(); c.moveTo(a[0], a[1]); a.length === 6 ? c.quadraticCurveTo(a[2], a[3], a[4], a[5]) : c.bezierCurveTo(a[2], a[3], a[4], a[5], a[6], a[7]); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); }

/* ---- surface: base colour, shading, texture ---- */
function skin(c, path, bb, pal, R, dens) {
  const [x, y, w, h] = bb;
  const g = c.createLinearGradient(x, y, x + w, y + h * .55); g.addColorStop(0, mix(pal.base, pal.light, .42)); g.addColorStop(.45, pal.base); g.addColorStop(1, mix(pal.base, pal.dark, .8));
  c.fillStyle = g; c.fill(path);
  clipTo(c, path, () => {
    const n = dens || 1; c.lineCap = 'round';
    if (pal.tex === 'fur') for (let i = 0; i < 150 * n; i++) { const a = x + R() * w, b = y + R() * h, l = 5 + R() * 8; c.strokeStyle = R() < .5 ? rgba(pal.dark, .3) : rgba(pal.light, .26); c.lineWidth = 1.3; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + 2, b + l * .5, a + 3 - R() * 6, b + l); c.stroke(); }
    if (pal.tex === 'scale') for (let j = 0, yy = y; yy < y + h; yy += 9, j++) for (let xx = x + (j % 2) * 6; xx < x + w; xx += 12) { c.strokeStyle = rgba(pal.dark, .42); c.lineWidth = 1.5; c.beginPath(); c.arc(xx, yy, 6.4, .15, Math.PI - .15); c.stroke(); if (R() < .16) { c.fillStyle = rgba(pal.light, .35); c.beginPath(); c.arc(xx, yy + 1, 4.6, 0, TAU); c.fill(); } }
    if (pal.tex === 'crack') for (let i = 0; i < 11 * n; i++) { let a = x + R() * w, b = y + R() * h, d = R() * TAU; c.beginPath(); c.moveTo(a, b); for (let k = 0; k < 5; k++) { d += (R() - .5) * 1.7; a += Math.cos(d) * 11; b += Math.sin(d) * 11; c.lineTo(a, b); } c.strokeStyle = rgba('#1a0503', .75); c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ff7a1e'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,220,120,.8)'; c.lineWidth = .8; c.stroke(); }
    if (pal.tex === 'plate') { for (let i = 0; i < 6 * n; i++) { const yy = y + (i + .5) / (6 * n) * h; c.strokeStyle = rgba('#0c0c0c', .6); c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, yy + 8); c.quadraticCurveTo(x + w / 2, yy - 9, x + w, yy + 8); c.stroke(); c.strokeStyle = rgba('#ffffff', .22); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, yy + 11); c.quadraticCurveTo(x + w / 2, yy - 6, x + w, yy + 11); c.stroke(); } for (let i = 0; i < 16 * n; i++) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x + R() * w, y + R() * h, 5 + R() * 9, 1); } }
    if (pal.tex === 'slime') for (let i = 0; i < 24 * n; i++) { const a = x + R() * w, b = y + R() * h, r = 2 + R() * 6; c.fillStyle = rgba(pal.dark, .28); c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(220,255,245,.5)'; c.beginPath(); c.arc(a - r * .3, b - r * .35, r * .32, 0, TAU); c.fill(); }
    if (pal.tex === 'crystal') for (let i = 0; i < 17 * n; i++) { const a = x + R() * w, b = y + R() * h, r = 6 + R() * 13, d = R() * TAU; c.beginPath(); for (let k = 0; k < 4; k++) { const q = d + k * TAU / 4 + (R() - .5) * .8, m = r * (.5 + R() * .6); c.lineTo(a + Math.cos(q) * m, b + Math.sin(q) * m); } c.closePath(); c.fillStyle = R() < .5 ? rgba(pal.light, .26) : rgba(pal.dark, .34); c.fill(); c.strokeStyle = rgba(pal.spike, .3); c.lineWidth = 1; c.stroke(); }
  });
}
function rim(c, path) { clipTo(c, path, () => { c.save(); c.translate(-5, -3); c.lineWidth = 9; c.strokeStyle = 'rgba(10,6,3,.34)'; c.stroke(path); c.restore(); c.save(); c.translate(-3, 1); c.lineWidth = 6; c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(120,170,20,.13)'; c.stroke(path); c.restore(); }); }
function spike(c, x, y, ang, len, w, pal, bend) {
  ext(x + Math.cos(ang) * len, y + Math.sin(ang) * len, 10);
  c.save(); c.translate(x, y); c.rotate(ang); bend = bend || 0;
  const p = new Path2D();
  if (pal.tex === 'crystal') { p.moveTo(-4, -w * .8); p.lineTo(len * .62, -w * .7); p.lineTo(len, bend * .4); p.lineTo(len * .7, w * .55); p.lineTo(-4, w * .8); }
  else if (pal.tex === 'plate') { p.moveTo(-4, -w); p.lineTo(len * .8, -w * .25); p.lineTo(len, bend); p.lineTo(-4, w); }
  else if (pal.tex === 'slime') { p.moveTo(-3, -w * .8); p.quadraticCurveTo(len * .5, -w * .9, len * .92, bend - 3); p.arc(len * .95, bend, 4, -1.6, 1.6); p.quadraticCurveTo(len * .5, w * .7, -3, w * .8); }
  else { p.moveTo(-4, -w); p.quadraticCurveTo(len * .5, -w * .7 + bend * .3, len, bend); p.quadraticCurveTo(len * .45, w * .8 + bend * .3, -4, w); }
  p.closePath();
  const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, pal.spikeD); g.addColorStop(.55, pal.spike); g.addColorStop(1, mix(pal.spike, '#ffffff', .45));
  c.fillStyle = g; c.fill(p); c.lineWidth = 3.4; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(p);
  c.beginPath(); c.moveTo(2, -w * .25); c.lineTo(len * .72, bend * .6); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.stroke(); c.restore();
}
function claw(c, x, y, ang, len, col) { ext(x, y, len + 6); c.save(); c.translate(x, y); c.rotate(ang); const p = new Path2D(); p.moveTo(0, -len * .26); p.quadraticCurveTo(len * .7, -len * .3, len, len * .22); p.quadraticCurveTo(len * .45, len * .22, 0, len * .26); p.closePath(); c.fillStyle = col || '#d9cbb0'; c.fill(p); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(p); c.restore(); }

/* ---- cybernetics ---- */
function steel(c, p, x, y, w, h, tone) { const g = c.createLinearGradient(x, y, x + w, y + h * .3), T = tone || ['#e2e0d8', '#8d8c86', '#3b3a38']; g.addColorStop(0, T[0]); g.addColorStop(.4, T[1]); g.addColorStop(1, T[2]); c.fillStyle = g; c.fill(p); ink(c, p, 4.4); }
function bolt(c, x, y, r, lit) { ext(x, y, r + 5); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#4b4a46'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.fillStyle = lit || '#a9a69c'; c.fill(); if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, rgba(lit, .34)); g.addColorStop(1, rgba(lit, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill(); c.restore(); } }
function mechSeg(c, a, b, ra, rb, tone, lit) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
  c.save(); c.translate(a[0], a[1]); c.rotate(an); ext(a[0], a[1], ra + 14); ext(b[0], b[1], rb + 14);
  let p = new Path2D(); p.rect(0, -ra * .34, d, ra * .68); steel(c, p, 0, -ra * .34, d * .2, ra * .8, ['#77746c', '#3d3b37', '#1e1d1b']);
  for (let i = .12; i < .95; i += .11) { c.beginPath(); c.moveTo(d * i, -ra * .3); c.lineTo(d * i, ra * .3); c.lineWidth = 1.5; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(); }
  p = new Path2D(); p.moveTo(d * .1, -ra * .94); p.quadraticCurveTo(d * .45, -ra * 1.12, d * .86, -rb * .86); p.lineTo(d * .92, -rb * .1); p.lineTo(d * .16, ra * .08); p.closePath(); steel(c, p, 0, -ra, d * .5, ra * 1.4, tone);
  p = new Path2D(); p.moveTo(d * .18, ra * .3); p.lineTo(d * .84, rb * .24); p.lineTo(d * .8, rb * .86); p.quadraticCurveTo(d * .45, ra * 1.06, d * .14, ra * .84); p.closePath(); steel(c, p, 0, ra * .2, d * .4, ra, tone);
  c.beginPath(); c.moveTo(d * .24, -ra * .56); c.lineTo(d * .68, -rb * .5); c.lineWidth = 3; c.strokeStyle = lit; c.stroke(); c.lineWidth = 1; c.strokeStyle = '#fff'; c.globalAlpha = .6; c.stroke();
  c.restore();
}
const TONES = { 1: ['#e2e0d8', '#8d8c86', '#3b3a38'], 2: ['#d9e2e6', '#6f8390', '#26323b'], 3: ['#e9f08a', '#7f9a22', '#2b3a0a'], 4: ['#ffd27a', '#b8431f', '#3c0d0a'] };
const LIT = { 1: '#a6e01e', 2: '#4fd8ff', 3: '#d6ff3a', 4: '#ffb52a' };

/* ---- geometry from genome ---- */
function build(r) {
  const g = r.parts.map(p => Math.pow(clamp((p.g - 1) / 98, 0, 1), .72)), lv = clamp(r.lvl / 500, 0, 1), B = clamp(g[1] * .6 + (g[2] + g[3]) * .2, 0, 1), z = r.form === 'berserker';
  const k = { g, B, z, s: lerp(.66, 1, Math.pow(lv, .55)) * (z ? 1.05 : 1) };
  k.hunch = lerp(6, 40, B) + (z ? 30 : 0);
  k.hipY = -lerp(158, 176, B) + (z ? 14 : 0); k.hw = lerp(20, 42, B);
  k.shY = k.hipY - lerp(108, 142, B) + (z ? 26 : 0); k.sw = lerp(36, 104, Math.max(g[1], (g[2] + g[3]) / 2)); k.cx = k.hunch;
  k.neck = [k.cx + lerp(4, 16, B) + (z ? 18 : 0), k.shY - lerp(16, 2, B)];
  k.head = [k.neck[0] + lerp(4, 14, B), k.neck[1] - lerp(20, 34, B)];
  return k;
}
function pals(r) { return r.parts.map(p => { const t = TYPES[p.t] || TYPES[1]; if (!p.c) return t; const f = p.c, m = .56; return Object.assign({}, t, { base: mix(t.base, PIG[f], m), light: mix(t.light, mix(PIG[f], '#ffffff', .35), m), dark: mix(t.dark, mix(PIG[f], '#000000', .75), m), belly: mix(t.belly, mix(PIG[f], '#ffffff', .4), m * .7) }); }); }

/* ---- parts. Local origin = joint, so sprites can rotate ---- */
function pTail(c, k, P, R) {
  const g = k.g[6], p = P[6], w = lerp(8, 20, g), n = 13, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([-t * lerp(118, 176, g) - Math.sin(t * 3.4) * 14, 26 + Math.sin(t * Math.PI * 1.08) * 92 - t * t * 118, w * (1 - t * .84)]); }
  const T = tube(pts), base = mix(p.base, '#d08a72', p.tex === 'fur' ? .38 : .08), q = Object.assign({}, p, { base });
  ink(c, T.p, 9); skin(c, T.p, [-210, -70, 220, 190], Object.assign({}, q, { tex: p.tex === 'fur' ? '' : p.tex }), R, 1);
  clipTo(c, T.p, () => { T.S.forEach((s, i) => { if (i % 3) return; c.beginPath(); c.moveTo(s[0] + s[3] * s[2], s[1] + s[4] * s[2]); c.quadraticCurveTo(s[0] - 4, s[1] - 1, s[0] - s[3] * s[2], s[1] - s[4] * s[2]); c.strokeStyle = rgba(p.dark, .55); c.lineWidth = 2; c.stroke(); }); });
  rim(c, T.p); ink(c, T.p, 3.6);
  if (g > .22) { const m = Math.floor(lerp(3, 9, g)); for (let i = 1; i <= m; i++) { const s = T.S[Math.floor(i / (m + 1) * T.S.length)], side = s[4] < 0 ? 1 : -1, a = Math.atan2(s[4] * side, s[3] * side); spike(c, s[0] + s[3] * side * s[2] * .7, s[1] + s[4] * side * s[2] * .7, a, lerp(8, 34, g) * (1.1 - i / m * .5), lerp(4, 8, g), p); } }
  if (g > .6) { const e = T.S[T.S.length - 1], a = Math.atan2(e[1] - T.S[T.S.length - 5][1], e[0] - T.S[T.S.length - 5][0]); [-.55, .55, 0].forEach(d => spike(c, e[0], e[1], a + d, 40 * g, 8, p)); }
}
function pLeg(c, k, P, R, side, imp) {
  const i = side < 0 ? 4 : 5, g = k.g[i], p = P[i], H = -k.hipY, w = lerp(17, 44, g), o = side < 0 ? -lerp(5, 18, k.B) : lerp(6, 16, k.B);
  const knee = [o + lerp(8, 12, g), H * .47], ank = [o - lerp(3, 10, g), H * .85], foot = [ank[0] + 12, H - 7];
  if (imp) {
    const T = TONES[imp], L = LIT[imp], st = tube([[0, -6, w * 1.05], [o * .5 + 4, H * .2, w * 1.02], [knee[0], H * .33, w * .8]]);
    ink(c, st.p, 9); skin(c, st.p, [-w, -w, w * 2.4, H * .5], p, R, .5); rim(c, st.p); ink(c, st.p, 3.6);
    mechSeg(c, [knee[0], H * .36], ank, w * .82 + 4, w * .5 + 5, T, L); bolt(c, knee[0], H * .42, w * .42 + 5, L);
    const f = new Path2D(); f.moveTo(ank[0] - w * .5 - 8, H - 2); f.lineTo(ank[0] - w * .3 - 3, H - 24 - g * 8); f.lineTo(ank[0] + w * .4 + 8, H - 24 - g * 8); f.lineTo(ank[0] + w + 40, H - 10); f.lineTo(ank[0] + w + 42, H); f.closePath(); ext(ank[0] + w + 44, H, 10); steel(c, f, ank[0], H - 30, w + 20, 40, T);
    for (let q = 0; q < 3; q++) claw(c, ank[0] + w * (.5 + q * .25) + 22 + q * 7, H - 5, .15, 13 + g * 10, '#c9c7bf'); return;
  }
  const T = tube([[0, -8, w * 1.02], [o * .55 + 2, H * .2, w * 1.12], [knee[0], knee[1], w * .74], [o + lerp(1, -1, g), H * .62, w * .76], [ank[0], ank[1], w * .42 + 3], [foot[0] - 6, foot[1] - 2, 9 + g * 4]]);
  const F = tube([[ank[0] - 8, H - 11, 9 + g * 5], [ank[0] + 14 + g * 8, H - 11 - g * 2, 11 + g * 6], [ank[0] + 40 + g * 22, H - 7, 7 + g * 4]]);
  [T, F].forEach(q => ink(c, q.p, 9));
  skin(c, F.p, [ank[0] - 20, H - 30, 90, 32], Object.assign({}, p, { base: p.tex === 'fur' ? mix(p.base, '#c98d74', .45) : p.base }), R, .25); rim(c, F.p); ink(c, F.p, 3);
  for (let q = 0; q < 4; q++) { const x = ank[0] + 22 + g * 14 + q * (7 + g * 4), t = tube([[x, H - 8, 5.5 + g * 3], [x + 13 + g * 5, H - 5, 4.5 + g * 2.5]]); c.fillStyle = mix(p.base, p.light, q * .1); ink(c, t.p, 6); c.fill(t.p); claw(c, x + 14 + g * 6, H - 6, .12, lerp(9, 24, g), p.tex === 'fur' ? '#e0d3b8' : p.spike); }
  skin(c, T.p, [-w * 1.4, -w, w * 3, H], p, R, 1);
  clipTo(c, T.p, () => { muscle(c, o * .5 - w * .12, H * .17, w * .92, H * .25, -.08, p); muscle(c, knee[0] + w * .1, H * .45, w * .5, w * .42, 0, p, .7); muscle(c, o - w * .2, H * .62, w * .52, H * .15, .1, p, .9); crease(c, [o * .5 + w * .35, H * .05, knee[0] + w * .4, H * .25, knee[0] + w * .1, H * .38], 2.4, rgba(p.dark, .5)); });
  rim(c, T.p); ink(c, T.p, 3.6);
  if (g > .3) { const m = Math.round(lerp(1, 4, g)); for (let q = 0; q < m; q++) spike(c, knee[0] + w * .6 - q * 3, knee[1] - 10 + q * 17, .25 + q * .18, lerp(12, 38, g) * (1 - q * .14), lerp(5, 10, g), p, -3); }
}
function hand(c, x, y, ang, g, p, z, fist) {
  c.save(); c.translate(x, y); c.rotate(ang); const s = lerp(.72, 1.55, g) * (z ? 1.2 : 1); c.scale(s, s); ext(x, y, 66 * s);
  const fur = p.tex === 'fur', col = fur ? mix(p.base, '#c98d74', .4) : p.base, cl = fur ? '#e6dabf' : p.spike;
  const palm = blob([[-9, -11], [8, -13], [20, -9], [22, 6], [10, 13], [-8, 10]]); ink(c, palm, 7); c.fillStyle = col; c.fill(palm); 
  const F = fist ? [[17, -9, 24, -2], [19, -3, 25, 4], [18, 4, 22, 9], [13, 9, 15, 14]] : [[16, -10, 40, -13], [20, -4, 46, -3], [20, 3, 43, 8], [14, 9, 33, 18]];
  F.forEach((f, i) => { const t = tube([[f[0], f[1], 5.6], [(f[0] + f[2]) / 2 + 2, (f[1] + f[3]) / 2, 5.2], [f[2] - 3, f[3], 4]]); ink(c, t.p, 6); c.fillStyle = mix(col, p.light, .16 - i * .06 < 0 ? 0 : .16 - i * .06); c.fill(t.p); claw(c, f[2] - 2, f[3], Math.atan2(f[3] - f[1], f[2] - f[0]) + .12, (fist ? 9 : 10) + 9 * g, cl); });
  const th = tube([[2, -9, 5.6], [14, -21, 5], [22, -22, 3.8]]); ink(c, th.p, 6); c.fillStyle = mix(col, p.light, .2); c.fill(th.p); claw(c, 22, -22, .15, 9 + 6 * g, cl);
  c.restore();
}
function mechHand(c, x, y, ang, g, T, L) { c.save(); c.translate(x, y); c.rotate(ang); const s = lerp(.78, 1.5, g); c.scale(s, s); ext(x, y, 60 * s); let p = new Path2D(); p.rect(-10, -13, 26, 25); steel(c, p, -10, -13, 24, 30, T); [[-10, 38, -12], [-3, 43, -3], [4, 41, 7], [10, 32, 16]].forEach(f => { mechSeg(c, [14, f[0]], [30, (f[0] + f[2]) / 2], 5.4, 4.6, T, L); mechSeg(c, [29, (f[0] + f[2]) / 2], [f[1], f[2]], 4.6, 3.4, T, L); claw(c, f[1] - 2, f[2], .1, 11, '#dad8cf'); }); bolt(c, 2, 0, 6, L); c.restore(); }
function pArm(c, k, P, R, side, imp, punch) {
  const i = side < 0 ? 2 : 3, g = k.g[i], p = P[i], w = lerp(13, 43, g), len = lerp(68, 98, g) * (k.z ? 1.1 : 1);
  const a1 = punch ? -.05 : side < 0 ? lerp(1.92, 2.16, g) : lerp(1.12, .92, g), a2 = punch ? -.12 : side < 0 ? lerp(1.42, 1.22, g) : lerp(1.02, 1.16, g) + (k.z ? -.35 : 0);
  const el = [Math.cos(a1) * len, Math.sin(a1) * len], wr = [el[0] + Math.cos(a2) * len * .98, el[1] + Math.sin(a2) * len * .98];
  if (imp) {
    const T = TONES[imp], L = LIT[imp]; mechSeg(c, [0, 0], el, w * .86 + 5, w * .62 + 5, T, L); mechSeg(c, el, wr, w * .82 + 6, w * .46 + 5, T, L); mechHand(c, wr[0], wr[1], a2, g, T, L);
    bolt(c, el[0], el[1], w * .44 + 6, L); const sh = blob([[-w * .9 - 8, w * .5], [-w * .85 - 6, -w * .5], [-w * .1, -w * 1.05 - 8], [w * .85 + 6, -w * .5], [w * .9 + 8, w * .5], [w * .1, w * .28]]); steel(c, sh, -w, -w, w * 1.4, w * 1.6, T); bolt(c, 0, -w * .22, w * .22 + 4, L);
    if (g > .3) for (let q = 0; q < 3; q++) spike(c, -w * .5 + q * w * .5, -w * .82 - (q === 1 ? 7 : 0), -Math.PI / 2 + (q - 1) * .4, lerp(10, 34, g), 6 + g * 4, TYPES[5]); return;
  }
  const m = (a, b, t, o) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), o], O = [0, 0];
  const T = tube([[0, 0, w * 1.08], m(O, el, .42, w * 1.04), m(O, el, .86, w * .72), m(el, wr, .28, w * .92), m(el, wr, .68, w * .62), [wr[0], wr[1], w * .4 + 3]]);
  ink(c, T.p, 9); hand(c, wr[0] + Math.cos(a2) * 5, wr[1] + Math.sin(a2) * 5, a2 + (punch ? 0 : .06), g, p, k.z, punch);
  const bx = Math.min(0, el[0], wr[0]) - w * 1.3, by = -w * 1.2, bw = Math.max(0, el[0], wr[0]) + w * 1.3 - bx, bh = Math.max(el[1], wr[1]) + w - by; skin(c, T.p, [bx, by, bw, bh], p, R, 1);
  clipTo(c, T.p, () => { muscle(c, 0, w * .02, w * 1.02, w * 1.04, 0, p); const b = m(O, el, .55, 0); muscle(c, b[0] - w * .08, b[1], len * .36, w * .78, a1, p); const f = m(el, wr, .3, 0); muscle(c, f[0], f[1], len * .4, w * .74, a2, p); crease(c, [w * .75, w * .5, w * .1, w * 1.05, -w * .6, w * .72], 2.4, rgba(p.dark, .55)); });
  rim(c, T.p); ink(c, T.p, 3.6);
  if (g > .15) { const n = Math.round(lerp(1, 5, g)), nx = side < 0 || punch ? 1 : -1; for (let q = 0; q < n; q++) { const t = .06 + q / n * .66, s = m(el, wr, t, 0), a = a2 + (side < 0 ? 1 : -1) * 1.15 * (punch ? -1 : 1); spike(c, s[0] + Math.cos(a) * w * (.72 - t * .3), s[1] + Math.sin(a) * w * (.72 - t * .3), a, lerp(9, 42, g) * (1 - t * .5), lerp(4, 10, g), p, 0); } const q2 = Math.round(lerp(0, 4, g)); for (let q = 0; q < q2; q++) { const a = -Math.PI / 2 + (q - (q2 - 1) / 2) * .5 + side * .35; spike(c, Math.cos(a) * w * .86, Math.sin(a) * w * .86, a, lerp(12, 56, g), lerp(5, 12, g), p, 0); } }
}
function pTorso(c, k, P, R, imp) {
  const g = k.g[1], p = P[1], hy = k.hipY, sy = k.shY, sw = k.sw, hw = k.hw, cx = k.cx, H = hy - sy, B = k.B, wa = lerp(25, 48, B);
  // back spikes sit behind the torso
  if (g > .12) { const n = Math.round(lerp(2, 7, g)); for (let i = 0; i < n; i++) { const t = i / (n - 1 || 1), a = lerp(-2.75, -1.75, t), x = lerp(cx * .3 - sw * .62, cx + sw * .1, t), y = lerp(sy + H * .42, sy - 14, t); spike(c, x, y, a, lerp(20, 104, g) * (1 - Math.abs(t - .55) * .55) * (k.z ? 1.25 : 1), lerp(7, 18, g), p, (R() - .5) * 8); } }
  const T = blob([[-hw - 5, hy - 4], [-wa * .92 + cx * .18, hy - H * .3], [cx * .55 - sw * .72, sy + H * .42], [cx - sw * .94, sy + H * .1], [cx - sw * .56, sy - 13 - B * 8], [cx, sy - 20 - B * 16], [cx + sw * .56, sy - 12 - B * 8], [cx + sw * .94, sy + H * .1], [cx * .75 + sw * .74, sy + H * .42], [wa * .96 + cx * .34, hy - H * .3], [hw + 7, hy - 4], [hw * .5, hy + 18], [2, hy + 33], [-hw * .45, hy + 18]]);
  const upper = f => { c.save(); c.beginPath(); c.rect(-400, sy - 200, 900, H + 196); c.clip(); f(); c.restore(); }; upper(() => ink(c, T, 9)); const bb = [cx - sw - 20, sy - 40, sw * 2 + 40, H + 80]; skin(c, T, bb, p, R, 1.7);
  clipTo(c, T, () => {
    const bel = blob([[cx * .9 - sw * .34, sy + H * .2], [cx + 2, sy + H * .1], [cx + sw * .42, sy + H * .2], [cx * .7 + wa * .66, hy - H * .32], [hw * .5, hy + 10], [2, hy + 22], [-hw * .4, hy + 8], [cx * .4 - wa * .46, hy - H * .32]]);
    c.save(); c.globalAlpha = .62; const bg = c.createLinearGradient(cx - sw * .4, sy, cx + sw * .5, hy); bg.addColorStop(0, p.belly); bg.addColorStop(1, mix(p.belly, p.dark, .45)); c.fillStyle = bg; c.fill(bel); c.restore();
    const px = sw * .42, py = sy + H * .27; muscle(c, cx - px + 1, py, sw * .47, H * .215, -.1, p, 1.1); muscle(c, cx + px * .92, py, sw * .45, H * .21, .1, p, .95);
    muscle(c, cx - sw * .62, sy + 2, sw * .4, H * .15, -.35, p, .8); muscle(c, cx + sw * .6, sy + 2, sw * .4, H * .15, .35, p, .7);
    crease(c, [cx, sy + H * .12, cx + 3, sy + H * .3, cx - 1, sy + H * .46], 3, rgba(p.dark, .6));
    crease(c, [cx - sw * .84, sy + H * .4, cx - px, sy + H * .55, cx - 2, sy + H * .44], 3.2, rgba(p.dark, .62)); crease(c, [cx + sw * .8, sy + H * .4, cx + px, sy + H * .55, cx + 2, sy + H * .44], 3.2, rgba(p.dark, .62));
    for (let i = 0; i < 3; i++) { const y = sy + H * (.55 + i * .13), x = lerp(cx, cx * .25, .35 + i * .22), u = wa * (.43 - i * .04); muscle(c, x - u, y, u * .92, H * .062, -.06, p, .75); muscle(c, x + u, y, u * .92, H * .062, .06, p, .65); }
    crease(c, [cx - 1, sy + H * .46, cx * .55, sy + H * .72, 2, hy + 4], 2.4, rgba(p.dark, .5));
    for (let i = 0; i < 3; i++) { crease(c, [cx * .5 - sw * .62 + i * 5, sy + H * (.5 + i * .09), cx * .5 - sw * .44 + i * 4, sy + H * (.55 + i * .09), cx * .5 - sw * .3 + i * 4, sy + H * (.53 + i * .09)], 2, rgba(p.dark, .4)); }
  });
  rim(c, T); upper(() => ink(c, T, 3.8)); c.lineWidth = 2.4; c.strokeStyle = rgba(p.dark, .6); c.stroke(T);
  if (imp) { // chest rig
    const T2 = TONES[imp], L = LIT[imp], r = lerp(15, 30, B), y = sy + H * .28;
    const pl = blob([[cx - sw * .5, sy + 6], [cx, sy + 2], [cx + sw * .5, sy + 6], [cx + sw * .46, sy + H * .42], [cx + wa * .3, sy + H * .58], [cx, sy + H * .64], [cx - wa * .3, sy + H * .58], [cx - sw * .46, sy + H * .42]]); steel(c, pl, cx - sw * .5, sy, sw * .9, H * .6, T2);
    c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.5)'; [[-.3, .12, -.26, .44], [.3, .12, .26, .44]].forEach(q => { c.beginPath(); c.moveTo(cx + sw * q[0], sy + H * q[1]); c.lineTo(cx + sw * q[2], sy + H * q[3]); c.stroke(); });
    [[-.4, .1], [.4, .1], [-.36, .4], [.36, .4]].forEach(q => bolt(c, cx + sw * q[0], sy + H * q[1], 4)); bolt(c, cx, y, r, L); c.save(); c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(cx, y, 2, cx, y, r * 3); gl.addColorStop(0, rgba(L, .3)); gl.addColorStop(1, rgba(L, 0)); c.fillStyle = gl; c.beginPath(); c.arc(cx, y, r * 3, 0, TAU); c.fill(); c.restore();
  }
}
function pNeck(c, k, P, R) {
  const p = P[0], B = k.B, dx = k.cx - k.head[0], dy = k.shY - k.head[1];
  const nk = tube([[dx * .9, dy + 26, lerp(19, 50, B)], [dx * .4, dy * .5 + 4, lerp(16, 38, B)], [4, -8, lerp(15, 27, B)]], true, true); ink(c, nk.p, 8); skin(c, nk.p, [-90, -40, 160, 130], p, R, .8); clipTo(c, nk.p, () => { crease(c, [dx * .5 + 8, dy + 10, dx * .3 + 16, dy * .4, 14, -6], 3, rgba(p.dark, .5)); crease(c, [dx * .8 - 8, dy + 10, dx * .5 - 6, dy * .4, -4, -6], 3, rgba(p.dark, .4)); }); rim(c, nk.p); ink(c, nk.p, 3.4);
}
function pHead(c, k, P, R, imp, o) {
  const g = k.g[0], p = P[0], s = lerp(.92, 1.2, g) * (k.z ? 1.08 : 1), B = k.B, fur = p.tex === 'fur', mad = o.jaw || 0;
  c.save(); c.scale(s, s); const b0 = box.slice(); ext(130, -130, 30); ext(-90, 30, 20);
  // horns behind
  if (g > .18) { const n = Math.round(lerp(1, 4, g)); for (let i = 0; i < n; i++) spike(c, -12 - i * 10, -47 + i * 9, -2.0 - i * .24, lerp(14, 74, g) * (1 - i * .17), lerp(5, 11, g), p, -8 * g); }
  const ear = (x, y, r, rot, far) => { c.save(); c.translate(x, y); c.rotate(rot); const e = blob([[-r * .35, r * .55], [-r * .98, -r * .1], [-r * .72, -r * .95], [r * .12, -r * 1.16], [r * .82, -r * .6], [r * .7, r * .18], [r * .2, r * .6]]); ink(c, e, 8); c.fillStyle = far ? mix(p.base, p.dark, .5) : p.base; c.fill(e); const q = blob([[-r * .18, r * .4], [-r * .66, -r * .12], [-r * .46, -r * .72], [r * .1, -r * .86], [r * .54, -r * .46], [r * .42, r * .14]]); c.fillStyle = mix(fur ? '#c77d6b' : p.light, p.dark, far ? .55 : .22); c.fill(q); crease(c, [-r * .1, r * .3, -r * .3, -r * .2, 0, -r * .7], 2, rgba(p.dark, .5)); if (g > .45 && !far) { c.beginPath(); c.moveTo(r * .82, -r * .62); c.lineTo(r * .4, -r * .4); c.lineTo(r * .74, -r * .2); c.closePath(); c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(); c.restore(); } ink(c, e, 3.4); c.restore(); };
  ear(22, -56, 21, .34, true);
  // jaw
  const jy = 6 + mad * 12, jaw = blob([[-14, -4], [14, 4 + mad * 5], [44, jy - 6], [62, jy - 9], [58, jy + 2], [34, jy + 10], [6, 13 + mad * 6], [-14, 10]]); ink(c, jaw, 8); c.fillStyle = mix(p.belly, p.dark, .3); c.fill(jaw); ink(c, jaw, 3);
  if (mad > .1) { const m = blob([[8, -4], [40, -7], [66, -10], [58, jy - 6], [34, jy], [10, 4]]); c.fillStyle = '#3a0c0a'; c.fill(m); }
  // skull and snout
  const sk = blob([[-34, -8], [-38, -34], [-20, -58], [8, -62], [30, -50], [52, -37], [78, -27], [84, -17], [74, -8], [46, -5], [20, 1], [-8, 6], [-28, 4]]); ink(c, sk, 8); skin(c, sk, [-42, -66, 130, 76], p, R, .9);
  clipTo(c, sk, () => { c.save(); c.globalAlpha = .66; c.fillStyle = p.belly; c.fill(blob([[12, -10], [40, -24], [80, -22], [80, -2], [40, 0], [10, 6]])); c.restore(); muscle(c, -8, -20, 27, 20, .2, p, .9); muscle(c, 4, -50, 28, 12, .1, p, .8); muscle(c, 50, -26, 26, 9, .34, p, .6); crease(c, [28, -30, 40, -18, 34, -6], 2, rgba(p.dark, .45)); crease(c, [38, -36, 52, -24, 70, -20], 1.8, rgba(p.dark, .35)); });
  rim(c, sk); ink(c, sk, 3.6); ear(-20, -47, 25, -.34, false);
  // teeth
  const tl = lerp(9, 21, g); c.fillStyle = '#efe4b8'; [[63, -8, 1], [70, -9, .92]].forEach(q => { const t = new Path2D(); t.moveTo(q[0] - 3.6, q[1]); t.lineTo(q[0] + 3.6, q[1] - 1); t.lineTo(q[0] + 2.4, q[1] + tl * q[2]); t.lineTo(q[0] - 2.8, q[1] + tl * q[2] - 1); t.closePath(); c.fill(t); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(t); });
  if (g > .25) for (let i = 0; i < Math.round(lerp(2, 6, g)); i++) claw(c, 54 - i * 7.5, -5 + i * .9, Math.PI / 2, lerp(6, 14, g), '#e9ddb4');
  // nose, whiskers
  const ns = blob([[76, -27], [86, -27], [90, -19], [84, -13], [77, -17]]); c.fillStyle = fur ? '#c4483b' : mix(p.dark, p.spike, .3); c.fill(ns); ink(c, ns, 3); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(82, -24, 2.6, 1.6, .3, 0, TAU); c.fill();
  c.lineWidth = 1.5; c.strokeStyle = rgba(p.tex === 'fur' ? '#f0e4cc' : p.light, .75);[[-6, 24, -14], [0, 28, -2], [5, 24, 11]].forEach(q => { c.beginPath(); c.moveTo(66, -14 + q[0] * .5); c.quadraticCurveTo(80, -14 + q[2] * .5, 72 + q[1], -14 + q[2]); c.stroke(); });
  // eye
  const lit = p.glow || (k.z || g > .55 ? '#ff4a22' : null), ex = 24, ey = -35;
  if (imp) { const T = TONES[imp], L = LIT[imp], pl = blob([[-30, -46], [-10, -64], [18, -63], [40, -47], [44, -32], [30, -22], [8, -26], [-12, -20], [-32, -28]]); steel(c, pl, -30, -64, 60, 40, T); c.beginPath(); c.moveTo(-18, -44); c.lineTo(4, -48); c.lineTo(10, -40); c.lineWidth = 2; c.strokeStyle = L; c.stroke(); bolt(c, -16, -34, 4); bolt(c, ex, ey, 10, L === '#a6e01e' ? '#ff3b22' : L); c.beginPath(); c.moveTo(-26, -40); c.lineTo(-36, -66); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); bolt(c, -36, -68, 3.4, L); }
  else { const e = blob([[14, -36], [22, -42], [33, -38], [34, -32], [26, -29], [17, -31]]); c.fillStyle = INK; c.fill(e); ink(c, e, 3); if (lit) { c.fillStyle = lit; c.beginPath(); c.ellipse(25, -35, 6.6, 4.4, .15, 0, TAU); c.fill(); c.fillStyle = '#fff6d0'; c.beginPath(); c.ellipse(26, -35, 2, 3.8, .1, 0, TAU); c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(25, -35, 1, 25, -35, 24); q.addColorStop(0, rgba(lit, .6)); q.addColorStop(1, rgba(lit, 0)); c.fillStyle = q; c.beginPath(); c.arc(25, -35, 24, 0, TAU); c.fill(); c.restore(); } else { c.fillStyle = '#5a2c18'; c.beginPath(); c.ellipse(25, -35.5, 5.4, 4.6, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(23, -38, 1.9, 0, TAU); c.fill(); }
    const brow = blob([[8, -41 - (1 - g) * 3], [22, -48], [38, -40], [38, -36], [24, -42], [12, -37]]); c.fillStyle = mix(p.base, p.dark, .55); c.fill(brow); ink(c, brow, 2.4); }
  c.restore(); box = [Math.min(b0[0], box[0] * s), Math.min(b0[1], box[1] * s), Math.max(b0[2], box[2] * s), Math.max(b0[3], box[3] * s)];
}

/* ---- sprites ---- */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let scratch;
function sprite(fn, q) { // paint big, then keep only the used rectangle
  const S = 720; if (!scratch) scratch = mk(1, 1); const n = Math.ceil(S * q); if (scratch.width !== n) { scratch.width = scratch.height = n; } const c = scratch.getContext('2d', { willReadFrequently: false }); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.setTransform(q, 0, 0, q, n / 2, n / 2); box = [1e3, 1e3, -1e3, -1e3]; fn(c);
  const L = S / 2 - 1, x0 = clamp(Math.floor(box[0] - 6), -L, L), y0 = clamp(Math.floor(box[1] - 6), -L, L), x1 = clamp(Math.ceil(box[2] + 6), -L, L), y1 = clamp(Math.ceil(box[3] + 6), -L, L), w = Math.max(2, x1 - x0), h = Math.max(2, y1 - y0), o = mk(Math.ceil(w * q), Math.ceil(h * q)); o.getContext('2d').drawImage(scratch, (x0 + S / 2) * q, (y0 + S / 2) * q, w * q, h * q, 0, 0, w * q, h * q);
  return { o, x: x0, y: y0, w, h };
}
const tier = im => im ? (G.DATA && G.DATA.items[im.id] ? G.DATA.items[im.id].look : 1) || 1 : 0;
const key = r => JSON.stringify([r.parts.map(p => [Math.round(p.g / 3), p.t, p.c || 0]), Math.round(Math.pow(r.lvl, .5)), r.form || 0, (r.imp || []).map(tier)]);
const cache = new Map();
function get(r, q) {
  q = q || 1; const id = q + key(r); let m = cache.get(id); if (m) { cache.delete(id); cache.set(id, m); return m; }
  const k = build(r), P = pals(r), im = (r.imp || []).map(tier), sd = 7; m = { k };
  m.tail = sprite(c => pTail(c, k, P, rng(sd)), q); m.legL = sprite(c => pLeg(c, k, P, rng(sd + 1), -1, im[4]), q); m.legR = sprite(c => pLeg(c, k, P, rng(sd + 2), 1, im[5]), q);
  m.armL = sprite(c => pArm(c, k, P, rng(sd + 3), -1, im[2]), q); m.armR = sprite(c => pArm(c, k, P, rng(sd + 4), 1, im[3]), q); m.fist = sprite(c => pArm(c, k, P, rng(sd + 4), 1, im[3], true), q);
  m.torso = sprite(c => { c.translate(-k.cx * .5, -k.hipY - 70); const f = [k.cx * .5, k.hipY + 70]; pTorso(c, k, P, rng(sd + 5), im[1]); box = [box[0] - f[0], box[1] - f[1], box[2] - f[0], box[3] - f[1]]; }, q);
  m.neck = sprite(c => pNeck(c, k, P, rng(sd + 7)), q); m.head = sprite(c => pHead(c, k, P, rng(sd + 6), im[0], {}), q); m.roar = sprite(c => pHead(c, k, P, rng(sd + 6), im[0], { jaw: 1 }), q);
  cache.set(id, m); while (cache.size > 14) cache.delete(cache.keys().next().value); return m;
}
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
/* draw with feet at (x, y). a: {t, scale, flip, pose, p (0..1 pose progress), flash, dead, alpha} */
function draw(c, r, x, y, a) {
  a = a || {}; const m = get(r, a.q || 1), k = m.k, s = (a.scale || 1) * k.s, t = a.t || 0, D = !!a.dead, br = D ? 0 : Math.sin(t * 1.9) , sway = D ? 0 : Math.sin(t * .95);
  const p = a.p || 0, hit = a.pose === 'hit' ? Math.sin(p * Math.PI) : 0, atk = a.pose === 'attack' ? Math.sin(Math.min(1, p) * Math.PI) : 0, roar = a.pose === 'roar' ? Math.sin(p * Math.PI) : 0, shake = a.shake ? (Math.sin(t * 71) * 4 * a.shake) : 0;
  c.save(); c.translate(x + shake, y); if (a.shadow !== false) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(k.cx * .3 * s * (a.flip ? -1 : 1), 2, (72 + 78 * k.B) * s, 13 * s, 0, 0, TAU); c.fill(); }
  c.scale((a.flip ? -1 : 1) * s, s); if (a.alpha !== undefined) c.globalAlpha = a.alpha; if (D) { c.rotate(-Math.PI / 2 * (a.fall === undefined ? 1 : a.fall)); c.translate(-20 * (a.fall === undefined ? 1 : a.fall), 60 * (a.fall === undefined ? 1 : a.fall)); }
  const kick = a.pose === 'kick' ? (p < .24 ? -p / .24 * .3 : p < .4 ? -.3 + (p - .24) / .16 * 1.3 : p < .62 ? 1 : 1 - (p - .62) / .38) : 0, ke = Math.max(0, kick);
  /* the other moves: e runs 0 to 1 at the blow (p = .42) and back */
  const mv = a.pose, wind = Math.min(1, p / .26), go = clamp01((p - .26) / .16), out = clamp01((p - .6) / .4), e = go * (1 - out), w0 = wind * (1 - go), fly = mv === 'fly', slam = mv === 'slam', spin = mv === 'tail', bite = mv === 'bite', butt = mv === 'butt', claw = mv === 'claw', upper = mv === 'upper', air = fly ? Math.sin(clamp01((p - .1) / .8) * Math.PI) : slam ? Math.sin(clamp01((p - .06) / .36) * Math.PI) : 0;
  if (air) c.translate(0, -air * (fly ? 62 : 120)); if (upper) c.translate(e * 12, w0 * 0 - e * 16); if (bite || butt) c.translate(-w0 * 16 + e * 30, 0); const bend = bite ? -w0 * .12 + e * .3 : butt ? -w0 * .3 + e * .55 : claw ? -w0 * .12 + e * .2 : slam ? (p < .3 ? -.16 * wind : .34 * e) : 0, lean = f => { if (!bend) return f(); c.save(); c.translate(0, k.hipY); c.rotate(bend); c.translate(0, -k.hipY); f(); c.restore(); }; if (fly) c.rotate(-.34 * e - .1 * w0); if (upper) c.rotate(w0 * .12 - e * .1);
  if (spin && p > .2 && p < .74) { const q = p < .32 ? 1 - (p - .2) / .06 : p > .64 ? -1 + (p - .64) / .05 : -1; c.scale(Math.abs(q) < .15 ? .15 : Math.max(-1, Math.min(1, q)), 1); }
  c.rotate(-hit * .13 + atk * .06 - kick * .2); c.translate(-hit * 16 + atk * 20, 0);
  const put = (q, jx, jy, rot, sx, sy) => { c.save(); c.translate(jx, jy); if (rot) c.rotate(rot); if (sx) c.scale(sx, sy); c.drawImage(q.o, q.x, q.y, q.w, q.h); c.restore(); }, bob = br * 1.7 - roar * 6;
  put(m.tail, -k.hw * .6, k.hipY + 4, sway * .07 - atk * .1 - (spin ? e * .82 : 0) + (fly ? e * .5 : 0), spin ? 1 + e * .45 : 0, spin ? 1 + e * .45 : 0); lean(() => put(m.armL, k.cx - k.sw * .8, k.shY + 12 + bob, sway * .035 + hit * .3 + ke * .6 + (fly ? e * 1.1 : 0) - (slam ? (p < .3 ? wind * 2.5 : 2.5 - Math.min(1, (p - .3) / .12) * 1.5) * (1 - out) : 0) + (claw || upper ? e * .5 : 0) - roar * .55 - atk * .25));
  const kl = a.leg === 4; if (!ke || !kl) put(m.legL, -k.hw * .62, k.hipY + 2, fly ? e * .75 : slam ? air * .4 : 0); if ((!ke || kl) && !(fly && e > .05)) put(m.legR, k.hw * .66, k.hipY + 2, slam ? -air * .45 : fly ? -w0 * .5 : 0);
  lean(() => {
  put(m.neck, k.head[0], k.head[1] + bob, 0); put(m.torso, k.cx * .5, k.hipY + 70, 0, 1 + br * .006, 1 + br * .01);
  if (fly && e > .05) put(m.legR, k.hw * .5, k.hipY - 4, -.5 - e * .85, 1 + e * .16, 1 + e * .16);
  if (kick) { if (ke) put(kl ? m.legL : m.legR, k.hw * .5, k.hipY - 4, -kick * 1.5, 1 + ke * .1, 1 + ke * .1); }
  const punch = a.pose === 'attack' && p > .22 && p < .72; if (!punch) put(roar > .3 || ke > .5 || (bite && p > .08 && p < .44) || ((slam || fly || claw) && p > .2 && p < .7) ? m.roar : m.head, k.head[0] + atk * 6 + (bite ? e * 46 - w0 * 8 : butt ? e * 26 - w0 * 10 : 0), k.head[1] + bob * 1.25, sway * .025 - roar * .24 - hit * .2 + (butt ? e * .34 - w0 * .3 : bite ? e * .12 - w0 * .25 : 0));
  put(punch ? m.fist : m.armR, k.cx + k.sw * .82, k.shY + 13 + bob, punch ? 0 : -sway * .03 - hit * .25 + roar * .5 + ke * .7 + (claw ? (p < .26 ? -wind * 2.75 : -2.75 + go * 2.0) * (1 - out) : upper ? (p < .26 ? wind * .75 : .75 - go * 3.1) * (1 - out) : slam ? (p < .3 ? -wind * 2.9 : -2.9 + Math.min(1, (p - .3) / .12) * 2.1) * (1 - out) : fly ? e * .9 : 0) + (a.pose === 'attack' ? (p <= .22 ? p / .22 * .7 : (1 - p) / .28 * -.6) : 0));
  if (punch) put(m.roar, k.head[0] + 12, k.head[1] + bob, -.05);
  });
  c.restore();
}
function silhouetteH(r) { const k = build(r); return -(k.head[1] - 78 * (1 + k.g[0] * .3)) * k.s; }
G.Creature = { draw, get, TYPES, PIG, height: silhouetteH, mix, rgba, clear: () => cache.clear(), build };
})(typeof window !== 'undefined' ? window : globalThis);
