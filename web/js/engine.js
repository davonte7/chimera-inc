/* Game rules. No drawing and no page access in here, so it can run in tests. */
(function (G) {
'use strict';
const D = G.DATA, B = D.B, I = D.items, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const E = { S: null, on: {}, rnd: Math.random };
E.listen = (t, f) => (E.on[t] = E.on[t] || []).push(f);
const emit = (t, d) => (E.on[t] || []).forEach(f => f(d));
const R = () => E.rnd(), pick = a => a[Math.floor(R() * a.length)], ri = (a, b) => a + Math.floor(R() * (b - a + 1));
E.seed = n => { let s = n >>> 0; E.rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const log = (m, k, act) => { const S = E.S; S.log.unshift({ m, k: k || 'info', t: Math.floor(S.time) }); if (S.log.length > 90) S.log.length = 90; emit('toast', { m, k: k || 'info', act }); };
E.log = log;

/* ---------- creatures ---------- */
E.spawn = (lvl, types, name) => {
  const S = E.S, tot = lvl + 2, w = [R() + .5, R() + .5, R() + .5], sw = w[0] + w[1] + w[2], prim = w.map(x => Math.max(1, Math.round(tot * x / sw)));
  return { id: S ? ++S.uid : 0, name: name || pick(D.RATN), lvl, mut: 0, xp: 0, prim, parts: D.PARTS.map(() => ({ g: clamp(Math.round(lvl / 5 * (.6 + R() * .8)) + 1, 1, 99), t: pick(types), c: null })), hp: 100, en: 100, food: 100, waste: 0, rads: 0, tox: 0, pain: 0, wounds: 0, imp: [null, null, null, null, null, null], fus: 1, form: 'normal', focus: -1, buff: null, meta: null, fav: false, dead: false, rev: 0, like: pick(['kibble', 'pudding', 'pellets']) };
};
const newMines = () => { const m = {}; Object.keys(D.MINES).forEach(k => m[k] = { open: false, crew: [], mat: D.MINES[k].mats[0], acc: 0 }); return m; };
E.newCrew = role => ({ id: ++E.S.uid, role, name: pick(D.NAMES), trait: pick(Object.keys(D.TRAITS)), lvl: 1, xp: 0, job: null, hurt: 0 });
E.newGame = () => {
  const S = E.S = { v: 1, uid: 0, credits: B.startCredits, time: 480, speed: 1, rats: [], active: 0, inv: { mutagen: 5, mender: 6, sedative: 2, antitox: 5, radflush: 2, kibble: 12 }, crew: [], mines: newMines(), region: 1, seen: [1], roads: {}, queue: [], bench: { lead: 0, help: 0, t: 0 }, champ: 0, elite: 0, endless: 0, aw: {}, goal: 0, tech: {}, st: { fed: 0, crafted: 0, implants: 0, fused: 0, captured: 0, revived: 0, wins: 0, losses: 0, upset: 0, green: 0, eaten: 0, eatenV: 0, paint: 0, form: 0, six: 0, set6: 0, earned: 0 }, best: 10, log: [], pity: {}, auto: { on: false, food: 40, tox: 45, waste: 60 }, raid: null, room: 0, elite_t: 0, saved: Date.now() };
  const r = E.spawn(10, [1], 'Nibbles'); r.prim = [4, 4, 4]; r.like = 'kibble'; r.food = 60; r.parts.forEach(p => p.g = 1); S.rats.push(r); S.active = r.id;
  ['scientist', 'engineer', 'miner', 'miner', 'miner', 'miner'].forEach(k => S.crew.push(E.newCrew(k))); S.bench.lead = S.crew[1].id;
  return S;
};
E.rat = id => E.S.rats.find(r => r.id === (id === undefined ? E.S.active : id));
E.need = L => B.costBase + B.costPer * L + B.costSq * L * L;
E.setCount = r => r.imp.filter(x => x && I[x.id].look >= 3).length;
E.stats = r => {
  const m = [0, 0, 0], o = { en: 0, hp: 0, tox: 0, rad: 0, acc: 0, dodge: 0 };
  r.imp.forEach(x => { if (!x) return; const f = I[x.id].imp, k = (x.cond || 100) / 100; m[0] += (f.s || 0) * k; m[1] += (f.c || 0) * k; m[2] += (f.a || 0) * k; for (const q in o) o[q] += (f[q] || 0) * (q === 'rad' ? 1 : k); });
  const set = E.setCount(r); if (set >= 6) { m[0] += 20; m[1] += 20; m[2] += 20; } else if (set >= 3) { m[0] += 8; m[1] += 8; m[2] += 8; }
  const b = r.buff ? r.buff.v : [0, 0, 0], p = r.prim.map((v, i) => v * (1 + m[i] / 100) * (1 + b[i])), bz = r.form === 'berserker', gs = r.parts.reduce((s, x) => s + x.g * (x.t === 5 ? 1.35 : 1), 0) / 7;
  return { p, mods: m, atk: p[0], def: p[2] / 2, hp: p[1] * 15, dmg: p[0] * 1.5 * (bz ? 1.15 : 1), arm: Math.max(0, (gs - 2)) * 1.4 * (bz ? .9 : 1), acc: o.acc, dodge: o.dodge, auto: o, set };
};
E.power = r => { const s = E.stats(r); return Math.round(Math.sqrt(s.hp * s.dmg) * (1 + (s.acc + s.dodge) / 250)); };
E.typeMul = (a, d) => { const k = (d - a + 7) % 7; return k === 1 || k === 2 ? B.strong : k === 5 || k === 6 ? B.weak : 1; };
function levelUp(r) {
  r.lvl++; const f = r.focus >= 0 && R() < B.focus ? r.focus : ri(0, 2); r.prim[f] += 1; let i = ri(0, 6); if (r.parts[i].g > r.lvl / 5 + 9) i = r.parts.reduce((b, p, k) => p.g < r.parts[b].g ? k : b, 0); const p = r.parts[i], o = p.g; p.g = clamp(p.g + (R() < .4 ? 2 : 1), 1, 99);
  if (E.S && E.S.rats.includes(r)) { const S = E.S; if (r.lvl > S.best) S.best = r.lvl; const st = g => Math.floor(g / 5); if (st(p.g) > st(o) || r.lvl % 10 === 0) emit('mutate', { r, part: i, what: st(p.g) > st(o) ? 'grew larger' : 'hardened' }); emit('level', r); }
}
E.levelUp = levelUp;
E.cap = () => E.S.champ >= 8 ? 999 : B.levelCap;
E.loseLevels = (r, f) => { const n = Math.min(r.lvl - 1, Math.max(1, Math.round(r.lvl * f))), t = r.prim[0] + r.prim[1] + r.prim[2]; for (let i = 0; i < n && r.prim[0] + r.prim[1] + r.prim[2] > 3; i++) { const k = r.prim.indexOf(Math.max(...r.prim)); r.prim[k]--; } r.lvl -= n; return n; };
E.kill = (r, why) => { if (r.dead) return; r.dead = true; r.hp = 0; r.rads = 0; r.mut *= .5; r.rev = 0; log(`${r.name} went into stasis: ${why}.`, 'bad'); emit('death', r); };

/* ---------- applying things ---------- */
const V = ['hp', 'en', 'food', 'rads', 'tox', 'pain', 'wounds', 'waste'];
E.preview = (r, id) => { const f = I[id].fx || {}, o = []; V.forEach(k => { if (f[k]) o.push([k, Math.round(r[k]), Math.round(clamp(r[k] + f[k] * (id === r.like && k === 'food' ? 1.25 : 1), 0, k === 'hp' ? 100 - r.wounds * .5 : 100))]); }); if (f.mut) o.push(['mut', Math.round(r.mut), Math.round(r.mut + f.mut * (id === r.like ? 1.25 : 1))]); return o; };
E.unstable = r => clamp((r.tox - 60) / 100, 0, .4);
E.use = (id, r, part) => {
  const S = E.S, it = I[id]; if (!(S.inv[id] > 0)) return { ok: 0, m: `No ${it.name} in stock.` }; if (r.dead) return { ok: 0, m: `${r.name} is in stasis. Revive it first.` };
  const f = it.fx || {}, like = id === r.like ? 1.25 : 1; if (it.cat === 'food' && r.food > 95) return { ok: 0, m: `${r.name} is full.` };
  take(id, 1); const un = f.mut && it.cat === 'chem' ? E.unstable(r) : 0;
  V.forEach(k => { if (f[k]) r[k] = clamp(r[k] + f[k] * (it.cat === 'food' && f[k] > 0 ? like : 1), 0, 100); }); r.hp = Math.min(r.hp, 100 - r.wounds * .5);
  if (f.mut) r.mut += f.mut * like; if (f.buff) { r.buff = { v: f.buff, n: 3 }; } if (it.focus !== undefined) r.focus = it.focus; if (f.meta !== undefined) r.meta = { k: f.meta, t: 180 };
  if (it.pig) { (part === undefined || part < 0 ? r.parts : [r.parts[part]]).forEach(p => p.c = it.pig); S.st.paint++; } if (it.form) { r.form = it.form; S.st.form++; }
  if (it.cat === 'food') { S.st.fed++; r.waste = clamp(r.waste + (id === 'pudding' ? 4 : 9), 0, 100); }
  if (un && R() < un) { const i = ri(0, 6), p = r.parts[i]; if (R() < .5) { p.g = clamp(p.g + 8, 1, 99); r.prim[ri(0, 2)] += 2; p.t = ri(1, 7); emit('mutate', { r, part: i, what: 'twisted into something new', type: p.t }); log(`Unstable dose: ${r.name}'s ${D.PARTS[i].toLowerCase()} changed type and grew.`, 'good'); } else { p.g = clamp(p.g - 5, 1, 99); r.pain = clamp(r.pain + 25, 0, 100); r.hp = clamp(r.hp - 15, 5, 100); log(`Unstable dose: ${r.name}'s ${D.PARTS[i].toLowerCase()} withered.`, 'bad'); } }
  return { ok: 1, m: `${it.name} used.` };
};
E.irradiate = (r, power, sec) => { if (r.dead) return; const g = B.radGain * power * sec; const o = r.rads; r.rads = clamp(r.rads + g, 0, 100); r.mut += (r.rads - o) * B.radMut; r.tox = clamp(r.tox + g * B.doseTox, 0, 100); };
E.clean = r => { if (r.waste < 1) return { ok: 0, m: 'Already clean.' }; r.waste = 0; return { ok: 1, m: 'Cage cleaned.' }; };
const take = (id, n) => { const S = E.S; S.inv[id] = (S.inv[id] || 0) - n; if (S.inv[id] <= 0) delete S.inv[id]; };
const give = (id, n) => { const S = E.S; S.inv[id] = (S.inv[id] || 0) + n; };
E.give = give; E.take = take; E.has = id => E.S.inv[id] || 0;
const pay = n => { if (E.S.credits < n) return false; E.S.credits -= n; return true; }, earn = n => { E.S.credits += n; E.S.st.earned += n; }; E.earn = earn;

/* ---------- time ---------- */
function tickRat(r, m, active) {
  if (r.dead) { if (r.rev > 0) { r.rev -= m; if (r.rev <= 0) { r.dead = false; r.hp = 50; r.en = 50; r.food = 50; r.tox = Math.max(45, Math.min(r.tox, 55)); r.rev = 0; E.S.st.revived++; log(`${r.name} woke up.`, 'good'); } } return; }
  if (!active) { r.en = Math.min(100, r.en + 6 * m / 60); if (r.hp < 100 - r.wounds * .5) r.hp = Math.min(100, r.hp + 2 * m / 60); r.wounds = Math.max(0, r.wounds - 2 * m / 60); return; }
  let k = 1; if (r.meta) { k = r.meta.k; r.meta.t -= m; if (r.meta.t <= 0) r.meta = null; } const h = m / 60 * k, S = E.S, a = E.stats(r).auto, H = m / 60;
  r.food = clamp(r.food - 4 * h, 0, 100); r.waste = clamp(r.waste + 3 * h, 0, 100); if (r.food > 30) r.en = Math.min(100, r.en + (8 * k + a.en) * H); r.wounds = Math.max(0, r.wounds - 3 * h); r.pain = Math.max(0, r.pain - 6 * h);
  if (r.rads > 0 && k > 0) { const gl = Math.min(r.rads, B.red); r.mut += gl * B.glow * m * k; if (r.rads <= B.green && r.rads > 3) S.st.green += m; }
  // every rad in the body makes toxin; past the green line it climbs four times as fast
  const hot = r.rads > 0; r.tox = clamp(r.tox + (r.rads * B.radTox + Math.max(0, r.rads - B.green) * 3.6 + a.rad * .1) * h, 0, 100); if (r.rads > B.red) r.pain = clamp(r.pain + 10 * h, 0, 100);
  r.rads = clamp(r.rads - 40 * h * (r.rads > B.green ? 1.4 : 1) * .5 + a.rad * h, 0, 100);
  if (r.waste > 80) r.tox = clamp(r.tox + 2 * h, 0, 100); if (!hot) r.tox = clamp(r.tox - (a.tox + 6 * (S.tech.scrub || 0) + B.clear) * H, 0, 100); // the body only cleans itself once the rads are gone
  let d = 0, why = ''; if (r.tox > 60) { d += (r.tox - 60) * .9 * H; why = 'toxin poisoning'; } if (r.food <= 0) { d += 8 * H * k; why = 'starvation'; }
  if (d) r.hp -= d; else if (r.food > 50 && r.tox < 40) r.hp += (4 * k + a.hp) * H; else r.hp += a.hp * H; r.hp = Math.min(r.hp, 100 - r.wounds * .5); if (r.hp <= 0) return E.kill(r, why);
  if (r.mut > 0 && k > 0 && r.lvl < E.cap()) { let q = Math.min(r.mut, (5 + r.mut * .035 + r.lvl * .08) * m * k); r.mut -= q; r.xp += q; let n = 0; while (r.xp >= E.need(r.lvl) && r.lvl < E.cap() && n++ < 60) { r.xp -= E.need(r.lvl); levelUp(r); } }
  if (S.tech.care && S.auto.on) { if (r.food < S.auto.food) { const f = [r.like, 'kibble', 'pudding', 'pellets'].find(x => S.inv[x]); if (f) E.use(f, r); } if (r.tox > S.auto.tox && S.inv.antitox) E.use('antitox', r); if (r.waste > S.auto.waste) r.waste = 0; }
}
E.crewStat = (c, i) => { const b = D.ROLES[c.role].s[i], main = Math.max(...D.ROLES[c.role].s) === b, t = { strong: 2, tinker: 1, bookish: 0 }[c.trait]; return b * (1 + (main ? .25 : .08) * (c.lvl - 1)) + (t === i ? 2 : 0); };
E.crewXp = (c, n) => { if (c.lvl >= 10) return; c.xp += n * (c.trait === 'keen' ? 1.5 : 1); const q = 14 * Math.pow(c.lvl, 1.55); if (c.xp >= q) { c.xp -= q; c.lvl++; log(`${c.name} is now a level ${c.lvl} ${D.ROLES[c.role].name.toLowerCase()}.`, 'good'); } };
const crewBy = id => E.S.crew.find(c => c.id === id); E.crewBy = crewBy;
E.mineOut = k => { const M = E.S.mines[k], m = M.crew.map(crewBy).filter(c => c && !c.hurt).reduce((s, c) => s + E.crewStat(c, 2), 0), v = I[M.mat].v, w = Math.max(1, Math.sqrt(v / 104)); return m / D.MINES[k].D / w * B.mineRate; };
function tickMines(m, off) {
  const S = E.S, h = m / 60; for (const k in S.mines) { const M = S.mines[k]; if (!M.open || !M.crew.length) continue; M.acc += E.mineOut(k) * h; const n = Math.floor(M.acc); if (n > 0) { M.acc -= n; give(M.mat, n); S.st.mined = (S.st.mined || 0) + n; emit('mined', { k, id: M.mat, n }); }
    if (off) continue; M.crew.slice().forEach(id => { const c = crewBy(id); if (!c || c.hurt) return; E.crewXp(c, 1.1 * h); const p = B.accident * h * (c.trait === 'careful' ? .5 : 1) * Math.pow(.65, S.tech.safe || 0) * (1 - (c.lvl - 1) * .06); if (R() < p) { if (D.MINES[k].lethal && R() < .15) { S.crew = S.crew.filter(x => x !== c); M.crew = M.crew.filter(x => x !== id); log(`${c.name} was lost at ${D.MINES[k].name}.`, 'bad', { go: 'crew' }); } else { c.hurt = B.hurtHours * 60; log(`Accident at ${D.MINES[k].name}. ${c.name} is hurt for ${B.hurtHours} hours.`, 'bad', { go: 'crew' }); } } }); }
  S.crew.forEach(c => { if (c.hurt > 0) { c.hurt = Math.max(0, c.hurt - m); if (!c.hurt) log(`${c.name} is fit for work again.`, 'good'); } });
}
/* ---------- crafting ---------- */
E.eng = () => { const S = E.S, a = crewBy(S.bench.lead), b = crewBy(S.bench.help), e = c => c && !c.hurt ? E.crewStat(c, 1) : 0; return { v: e(a) + e(b) / 2 + 3 * (S.tech.bench || 0), lucky: (a && a.trait === 'lucky' ? 4 : 0) + (b && b.trait === 'lucky' ? 4 : 0), any: !!(a && !a.hurt) }; };
E.chance = id => { const e = E.eng(); if (!e.any) return 0; return Math.round(clamp(100 * e.v / D.rec[id].D + e.lucky + (E.S.pity[id] || 0), B.minCraft, B.maxCraft)); };
E.craftTime = id => (2 + D.rec[id].D * .28) * Math.pow(.6, E.S.tech.bench || 0);
E.canMake = id => { const g = D.rec[id].ing; return Math.min(...Object.keys(g).map(k => Math.floor((E.S.inv[k] || 0) / g[k]))); };
E.plan = (id, n) => { // full shopping and crafting list, using stock first
  const st = Object.assign({}, E.S.inv), steps = [], miss = {}; const go = (x, k, top) => { if (!top) { const h = Math.min(st[x] || 0, k); st[x] = (st[x] || 0) - h; k -= h; if (!k) return; } if (!D.rec[x]) { miss[x] = (miss[x] || 0) + k; return; } const g = D.rec[x].ing; for (const y in g) go(y, g[y] * k); const e = steps.find(s => s.id === x); if (e) e.n += k; else steps.push({ id: x, n: k }); }; go(id, n, true); return { steps, miss };
};
E.queue = (id, n) => { const q = E.S.queue, l = q[q.length - 1]; if (l && l.id === id) l.n += n; else { if (q.length >= 14) return { ok: 0, m: 'The queue is full.' }; q.push({ id, n, d: 0, f: 0 }); } return { ok: 1, m: `Queued ${n} ${I[id].name}.` }; };
function tickCraft(m) {
  const S = E.S; let guard = 0; while (m > 0 && S.queue.length && guard++ < 60) { const q = S.queue[0], g = D.rec[q.id].ing;
    if (!S.bench.t) { if (!E.eng().any) return; if (!Object.keys(g).every(k => (S.inv[k] || 0) >= g[k])) { S.queue.shift(); if (q.d + q.f) emit('crafted', q); log(`Stopped making ${I[q.id].name}: out of materials.`, 'warn', { go: 'craft' }); continue; } for (const k in g) take(k, g[k]); S.bench.t = E.craftTime(q.id); }
    const s = Math.min(m, S.bench.t); S.bench.t -= s; m -= s; if (S.bench.t > 1e-6) return; S.bench.t = 0; const ok = R() * 100 < E.chance(q.id), a = crewBy(S.bench.lead), b = crewBy(S.bench.help), xp = .5 + D.rec[q.id].D * .09;
    if (ok) { give(q.id, 1); q.d++; S.st.crafted++; delete S.pity[q.id]; } else { q.f++; S.pity[q.id] = Math.min(60, (S.pity[q.id] || 0) + B.pity); for (const k in g) { const n = g[k] === 1 ? (R() < B.refund ? 1 : 0) : Math.ceil(g[k] * B.refund); if (n) give(k, n); } }
    if (a) E.crewXp(a, xp); if (b) E.crewXp(b, xp * .6); emit('craft1', { id: q.id, ok }); q.n--; if (q.n <= 0) { S.queue.shift(); emit('crafted', q); log(q.f ? `${I[q.id].name}: ${q.d} made, ${q.f} failed.` : `${I[q.id].name}: ${q.d} made.`, q.d ? 'good' : 'bad'); } }
}
E.tick = m => {
  const S = E.S, d0 = Math.floor(S.time / 60); S.time += m; S.rats.forEach(r => tickRat(r, m, r.id === S.active)); tickMines(m); tickCraft(m);
  if (Math.floor(S.time / 60) !== d0) { if (!S.raid && S.seen.length > 1 && R() < .06) { const g = pick(S.seen); S.raid = { reg: g, lvl: Math.round(clamp(Math.max(E.rat() ? E.rat().lvl * 1.12 : 20, D.REG[g].lv[0]), 12, 900)), t: S.time + 360 }; log(`Attack site spotted in ${D.REG[g].name}: level ${S.raid.lvl}, big payout.`, 'warn', { go: 'world' }); } if (S.raid && S.time > S.raid.t) { S.raid = null; } }
  E.check();
};
E.check = () => {
  const S = E.S; for (let n = 0; n < 4 && S.goal < D.GOALS.length && D.GOALS[S.goal][3](S); n++) { const g = D.GOALS[S.goal++]; earn(g[4]); emit('goal', g); log(`Goal done: ${g[1]}. +${g[4].toLocaleString('en-US')} credits.`, 'gold'); }
  D.AW.forEach(a => { if (!S.aw[a[0]] && a[3](S) >= 1) { S.aw[a[0]] = 1; earn(a[4]); emit('award', a); } });
};
E.offline = ms => { const m = Math.min(ms / 1000, 4 * 3600) * .5, S = E.S, b = Object.assign({}, S.inv); if (m < 60) return null; tickMines(m, true); const o = Object.keys(S.inv).filter(k => S.inv[k] > (b[k] || 0)).map(k => [k, S.inv[k] - (b[k] || 0)]); return o.length ? { min: ms / 60000, got: o } : null; };

/* ---------- shops, crew, bay ---------- */
E.buy = (id, n) => { const c = D.buy(id) * n; if (!pay(c)) return { ok: 0, m: `You need ${c.toLocaleString('en-US')} credits.` }; give(id, n); return { ok: 1, m: `Bought ${n} ${I[id].name}.` }; };
E.courierPrice = id => Math.ceil(D.buy(id) * 1.25 / 5) * 5;
E.stocked = id => E.S.seen.some(q => D.REG[q].sites.some(x => Array.isArray(x[2]) && x[0] !== 'hire' && x[2].includes(id)));
E.courier = (id, n) => { const c = E.courierPrice(id) * n; if (!E.stocked(id)) return { ok: 0, m: `No shop you know sells ${I[id].name}.` }; if (!pay(c)) return { ok: 0, m: `You need ${c.toLocaleString('en-US')} credits.` }; give(id, n); return { ok: 1, m: `Courier brought ${n} ${I[id].name}.` }; };
E.sell = (id, n) => { n = Math.min(n, E.has(id)); if (!n) return { ok: 0, m: 'Nothing to sell.' }; take(id, n); const c = D.sell(id) * n; earn(c); return { ok: 1, m: `Sold ${n} ${I[id].name} for ${c.toLocaleString('en-US')}.` }; };
E.crewMax = () => B.crewMax + 4 * (E.S.tech.bunk || 0); E.bays = () => B.bays + 3 * (E.S.tech.bay || 0);
E.hire = role => { const r = D.ROLES[role], S = E.S; if (S.crew.length >= E.crewMax()) return { ok: 0, m: 'No beds left. Buy crew bunks at the Breach.' }; if (!pay(r.cost)) return { ok: 0, m: `You need ${r.cost.toLocaleString('en-US')} credits.` }; const c = E.newCrew(role); S.crew.push(c); return { ok: 1, m: `${c.name} joined.`, c }; };
E.unjob = c => { const S = E.S; for (const k in S.mines) S.mines[k].crew = S.mines[k].crew.filter(x => x !== c.id); if (S.bench.lead === c.id) S.bench.lead = 0; if (S.bench.help === c.id) S.bench.help = 0; };
E.assign = (c, job) => { const S = E.S; if (job && S.mines[job] && !S.mines[job].crew.includes(c.id) && S.mines[job].crew.length >= 4) return { ok: 0, m: 'That mine already has 4 crew.' }; E.unjob(c); if (!job) return { ok: 1, m: `${c.name} is on standby.` }; if (job === 'lead' || job === 'help') { S.bench[job] = c.id; return { ok: 1, m: `${c.name} is at the bench.` }; } S.mines[job].crew.push(c.id); return { ok: 1, m: `${c.name} went to ${D.MINES[job].name}.` }; };
E.jobOf = c => { const S = E.S; if (S.bench.lead === c.id) return 'lead'; if (S.bench.help === c.id) return 'help'; for (const k in S.mines) if (S.mines[k].crew.includes(c.id)) return k; return null; };
E.eat = (c, r) => { const S = E.S; if (r.dead) return { ok: 0, m: `${r.name} is in stasis.` }; E.unjob(c); S.crew = S.crew.filter(x => x !== c); r.food = 100; r.mut += 200 + r.lvl * 6; r.hp = 100 - r.wounds * .5; r.waste = Math.min(100, r.waste + 30); S.st.eaten++; if (c.role === 'volunteer') S.st.eatenV++; log(`${c.name} resigned, briefly.`, 'warn'); return { ok: 1, m: `${r.name} looks very pleased.` }; };
E.scrapVal = r => Math.round(20 + r.lvl * 9);
E.scrap = r => { const S = E.S; if (r.id === S.active) return { ok: 0, m: 'You cannot scrap your active creature.' }; if (r.fav) return { ok: 0, m: 'Remove the favourite lock first.' }; r.imp.forEach(x => x && give(x.id, 1)); S.rats = S.rats.filter(x => x !== r); earn(E.scrapVal(r)); return { ok: 1, m: `Scrapped for ${E.scrapVal(r)} credits.` }; };
E.revive = (r, free) => { if (!r.dead) return { ok: 0, m: 'Already awake.' }; if (free) { r.rev = B.freeRevive; return { ok: 1, m: `${r.name} will wake in 2 hours.` }; } const c = B.reviveCost * r.lvl; if (!pay(c)) return { ok: 0, m: `You need ${c.toLocaleString('en-US')} credits. The slow revive is free.` }; const n = E.loseLevels(r, B.reviveLoss); Object.assign(r, { dead: false, hp: 60, en: 60, food: Math.max(40, r.food), tox: Math.min(r.tox, 25), rads: 0, rev: 0 }); E.S.st.revived++; return { ok: 1, m: `${r.name} is back. Lost ${n} ${n === 1 ? 'level' : 'levels'}.` }; };
E.setActive = r => { E.S.active = r.id; };
E.research = () => E.S.crew.filter(c => !c.hurt).sort((a, b) => E.crewStat(b, 0) - E.crewStat(a, 0))[0];
E.fuseChance = (a, d) => { const c = E.research(); return c ? Math.round(clamp(10 * E.crewStat(c, 0) / Math.max(a.fus, d.fus), 10, 97)) : 0; };
E.fuse = (a, d, keep, force) => {
  const S = E.S, c = E.research(); if (!c) return { ok: 0, m: 'You need a researcher.' }; if (a.dead || d.dead) return { ok: 0, m: 'Both creatures must be awake.' }; if (d.fav) return { ok: 0, m: 'The donor is a favourite.' };
  const p = E.fuseChance(a, d); E.crewXp(c, 8); if (R() * 100 >= p) { const n = E.loseLevels(a, B.fuseLoss); a.tox = clamp(a.tox + 35, 0, 90); d.hp = 20; d.wounds = 40; log(`Fusion failed. ${a.name} lost ${n} levels.`, 'bad'); return { ok: 1, win: 0, m: `It rejected the donor. Lost ${n} levels.` }; }
  const got = []; a.parts.forEach((q, i) => { const o = d.parts[i]; if (i === force || (!(keep || []).includes(i) && R() < .5)) { if (o.t !== q.t || o.c !== q.c) got.push(i); q.t = o.t; q.c = o.c; q.g = Math.max(q.g, Math.round((q.g + o.g) / 2)); } }); const add = d.prim.map(v => Math.round(v * B.fuseBonus)); add.forEach((v, i) => a.prim[i] += v);
  d.imp.forEach(x => x && give(x.id, 1)); a.fus = Math.max(a.fus, d.fus) + 1; S.rats = S.rats.filter(x => x !== d); S.st.fused++; log(`${a.name} absorbed ${d.name}: +${add[0]} STR, +${add[1]} CON, +${add[2]} AGI.`, 'good'); return { ok: 1, win: 1, got, add, m: `${a.name} absorbed ${d.name}.` };
};
/* ---------- implants ---------- */
E.impChance = (r, id) => { const e = E.eng(); return e.any ? Math.round(clamp(100 * e.v / (I[id].D * .5) + e.lucky - r.pain / 4, 25, 98)) : 0; };
E.implant = (r, slot, id) => { const S = E.S; if (r.dead) return { ok: 0, m: `${r.name} is in stasis.` }; if (I[id].slot !== D.SLOTS[slot]) return { ok: 0, m: 'Wrong slot.' }; if (!E.has(id)) return { ok: 0, m: 'None in stock.' }; const p = E.impChance(r, id); if (!p) return { ok: 0, m: 'You need an engineer at the bench.' }; take(id, 1); if (r.imp[slot]) give(r.imp[slot].id, 1); r.imp[slot] = null; const ok = R() * 100 < p; r.pain = clamp(r.pain + 25, 0, 100); if (!ok) { r.hp = clamp(r.hp - 25, 5, 100); r.wounds = clamp(r.wounds + 15, 0, 100); } r.imp[slot] = { id, cond: ok ? 100 : 50 }; S.st.implants++; if (r.imp.every(Boolean)) S.st.six = 1; if (E.setCount(r) >= 6) S.st.set6 = 1; emit('implant', r); return { ok: 1, win: ok, m: ok ? `${I[id].name} fitted.` : `Fitted badly: ${I[id].name} runs at 50% until repaired.` }; };
E.extract = (r, slot) => { const x = r.imp[slot]; if (!x) return { ok: 0, m: 'Empty slot.' }; give(x.id, 1); r.imp[slot] = null; r.pain = clamp(r.pain + 15, 0, 100); emit('implant', r); return { ok: 1, m: `${I[x.id].name} removed.` }; };
E.repairCost = x => Math.round(I[x.id].v * .25); E.repair = (r, slot) => { const x = r.imp[slot]; if (!x || x.cond >= 100) return { ok: 0, m: 'Nothing to repair.' }; if (!pay(E.repairCost(x))) return { ok: 0, m: `You need ${E.repairCost(x)} credits.` }; x.cond = 100; return { ok: 1, m: 'Repaired.' }; };
E.tech = k => { const t = D.TECH[k], n = E.S.tech[k] || 0; if (n >= t.max) return { ok: 0, m: 'Fully upgraded.' }; const c = Math.round(t.cost(n)); if (!pay(c)) return { ok: 0, m: `You need ${c.toLocaleString('en-US')} credits.` }; E.S.tech[k] = n + 1; if (k === 'care') E.S.auto.on = true; return { ok: 1, m: `${t.name} installed.` }; };

/* ---------- world ---------- */
E.near = r => D.EDGES.filter(e => e.includes(r)).map(e => e[0] === r ? e[1] : e[0]);
E.encChance = to => { const S = E.S, w = S.roads[to] || 0; return clamp(B.encounter * Math.pow(.86, w) * Math.pow(.7, S.tech.repel || 0), .08, .6); };
E.wild = (reg, t) => { const g = D.REG[reg], l = Math.max(2, Math.round(g.lv[0] + (g.lv[1] - g.lv[0]) * clamp((t === undefined ? R() * .55 : t * .7 + R() * .3), 0, 1))); return E.spawn(l, g.ty); };
E.travel = to => { const S = E.S, r = E.rat(); if (!E.near(S.region).includes(to)) return { ok: 0, m: 'No road from here.' }; if (!r || r.dead) return { ok: 0, m: 'You need an awake creature to travel.' }; if (r.en < 30) return { ok: 0, m: `${r.name} needs 30 Energy to travel.` }; r.en -= 10; if (R() < E.encChance(to)) return { ok: 1, foe: E.wild(to), to }; E.arrive(to); return { ok: 1, to }; };
E.fastCost = to => 150 + Math.round(D.REG[to].lv[0] * 6); E.fast = to => { const S = E.S; if (!S.seen.includes(to)) return { ok: 0, m: 'Visit it on foot first.' }; if (!pay(E.fastCost(to))) return { ok: 0, m: `You need ${E.fastCost(to)} credits.` }; E.arrive(to); return { ok: 1, m: `Arrived at ${D.REG[to].name}.` }; };
E.arrive = to => { const S = E.S; S.region = to; if (!S.seen.includes(to)) { S.seen.push(to); log(`Discovered ${D.REG[to].name}.`, 'gold'); } };
E.champRat = i => { const c = i < 8 ? D.CH[i] : i < 11 ? D.ELITE[i - 8] : null, n = E.S.endless, L = c ? c.lvl : 520 + n * 25, r = E.spawn(L, [c ? c.ty : ri(1, 7)], c ? c.rat : 'Contender ' + (n + 1)); if (c && c.st) r.prim = c.st.slice(); else { const k = (c ? c.k : 1.1 + n * .05) * L / 3; r.prim = [k, k, k].map(Math.round); } r.parts.forEach((p, q) => { p.g = clamp(Math.round(L / 5 + ((q * 37) % 9) - 4), 2, 99); if (c && c.mix && q % 2) p.t = c.mix; }); const im = c && c.imp ? c.imp : L >= 500 ? ['xbrain', 'xbody', 'climb', 'climb', 'climb', 'climb'] : []; r.imp = [0, 1, 2, 3, 4, 5].map(q => im[q] ? { id: im[q], cond: 100 } : null); if (c && c.form) r.form = c.form; return r; };
E.reward = i => i < 8 ? D.CH[i].lvl * 20 : i < 11 ? D.ELITE[i - 8].lvl * 60 : (520 + E.S.endless * 25) * 25;

/* ---------- combat ---------- */
E.Battle = function (a, b, q) {
  const mk = r => { const s = E.stats(r); return { r, s, max: s.hp, hp: s.hp * (r.hp / 100), en: r.en, cmd: null, rage: 1, guard: 1, tox: 0 }; }; this.a = mk(a); this.b = mk(b); this.round = 0; this.over = false; this.win = null; this.cmds = { rage: 1, guard: 1, vent: 1, kick: 1 }; this.sim = !!q;
};
E.Battle.prototype.command = function (k) { if (!this.cmds[k] || this.over) return false; this.cmds[k] = 0; const a = this.a; if (k === 'rage') a.rage = 1.5; if (k === 'guard') a.guard = .4; if (k === 'vent') { a.hp = Math.min(a.max, a.hp + a.max * .14); this.b.tox = 3; } if (k === 'kick') a.kick = 1; return true; };
E.Battle.prototype.hit = function (x, y, out) {
  const s = x.s, d = y.s, A = s.atk * (1 + s.acc / 100), Df = d.p[2] * (1 + d.dodge / 100), di = Math.floor(R() * 7), dp = y.r.parts[di], big = x.kick, L = x.r.parts; let by = [0, 0, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6][Math.floor(R() * 12)]; if (big) { x.kick = 0; by = E.typeMul(L[4].t, dp.t) > E.typeMul(L[5].t, dp.t) ? 4 : 5; } const ap = L[by], leg = by === 4 || by === 5; x.en = Math.max(0, x.en - 1.6);
  const p = clamp(.75 + .5 * (A - Df) / (A + Df), .35, .95) - (leg ? .08 : 0); if (!big && R() > p) { if (out) out.push({ who: x, miss: 1, t: ap.t, by }); return; }
  const mu = E.typeMul(ap.t, dp.t), cr = R() < B.crit; let raw = s.dmg * (.85 + R() * .3) * mu * (cr ? 1.5 : 1) * (x.en <= 0 ? .5 : 1) * x.rage * (x.tox > 0 ? .75 : 1) * (big ? 1.6 : leg ? 1.2 : 1); if (big) y.tox = Math.max(y.tox, 2); raw *= (1 - clamp(d.arm / (d.arm + 3 * raw), 0, .6)) * y.guard; y.hp = Math.max(0, y.hp - raw); if (out) out.push({ who: x, dmg: raw, t: ap.t, mu, cr, part: di, by, big });
};
E.Battle.prototype.step = function (log) {
  if (this.over) return []; const out = this.sim ? null : [], a = this.a, b = this.b; this.round++; const av = a.s.p[2], bv = b.s.p[2], o = R() * (av + bv) < av ? [[a, b], [b, a]] : [[b, a], [a, b]];
  for (const [x, y] of o) { const n = 1 + (R() < clamp((x.s.p[2] / y.s.p[2] - 1) * .5, 0, .5) ? 1 : 0); for (let i = 0; i < n && y.hp > 0; i++) this.hit(x, y, out); if (y.hp <= 0) { this.over = true; this.win = x === a; return out; } }
  a.rage = 1; a.guard = 1; if (a.tox) a.tox--; if (b.tox) b.tox--; if (this.round >= B.rounds) { this.over = true; this.win = a.hp / a.max >= b.hp / b.max; } return out;
};
E.forecast = (a, b, n) => { let w = 0, rn = 0; n = n || 200; for (let i = 0; i < n; i++) { const f = new E.Battle(a, b, true); while (!f.over) f.step(); if (f.win) w++; rn += f.round; } const m = (x, y) => { let s = 0; [0, 2, 3, 4, 5, 6].forEach(i => y.parts.forEach(q => s += E.typeMul(x.parts[i].t, q.t))); return s / 42; }, t = m(a, b) - m(b, a), A = E.stats(a), Q = E.stats(b), why = []; if (t > .05) why.push('Your types beat theirs'); if (t < -.05) why.push('Their types beat yours'); if (A.p[2] > Q.p[2] * 1.25) why.push('You are faster'); if (Q.p[2] > A.p[2] * 1.25) why.push('They are faster'); if (A.dmg > Q.dmg * 1.25) why.push('You hit harder'); if (Q.dmg > A.dmg * 1.25) why.push('They hit harder'); if (Q.hp > A.hp * 1.25) why.push('They are tougher'); if (a.hp < 70) why.push('You are already hurt'); return { p: w / n, rounds: rn / n, why }; };
/* settle a finished fight. ctx: {kind:'wild'|'guard'|'arena'|'raid', mine, champ, to, p} */
E.settle = (f, ctx) => {
  const S = E.S, r = f.a.r, e = f.b.r, o = { win: f.win, credits: 0, loot: [] }; r.en = clamp(f.a.en - 8, 0, 100); r.hp = clamp(f.a.hp / f.a.max * 100, 0, 100); r.wounds = clamp(r.wounds + (1 - r.hp / 100) * 16, 0, 80); if (r.buff && --r.buff.n <= 0) r.buff = null;
  if (!f.win) { S.st.losses++; E.kill(r, `beaten by ${e.name}`); return o; } r.hp = Math.max(r.hp, 6);
  S.st.wins++; if (ctx.p !== undefined && ctx.p < .4) S.st.upset = 1; o.credits = Math.round((30 + e.lvl * B.winCredits) * (ctx.kind === 'raid' ? 7 : 1)); if (ctx.kind === 'arena') { const i = ctx.champ, first = i < 8 ? i >= S.champ : i < 11 ? i - 8 >= S.elite : true; o.credits = Math.round(E.reward(i) * (first ? 1 : .25)); if (first) { if (i < 8) S.champ = i + 1; else if (i < 11) S.elite = i - 7; else S.endless++; o.first = 1; } }
  else { const g = D.REG[ctx.to || S.region], M = Object.values(D.MINES).filter(m => m.reg === (ctx.to || S.region)).flatMap(m => m.mats), pool = M.length ? M : ['ore', 'alloy', 'crystal', 'synth']; for (let i = 0, n = 1 + (R() < .5) + (ctx.kind === 'raid' ? 5 : 0); i < n; i++) { const id = pick(pool), k = ri(1, 2); give(id, k); o.loot.push([id, k]); } if (ctx.kind === 'raid') S.raid = null; S.roads[ctx.to || S.region] = (S.roads[ctx.to || S.region] || 0) + 1; }
  if (ctx.kind === 'guard') { S.mines[ctx.mine].open = true; log(`${D.MINES[ctx.mine].name} is open.`, 'gold', { go: 'mine:' + ctx.mine }); } if (ctx.kind !== 'arena') o.catch = S.rats.length < E.bays(); earn(o.credits); E.crewXp(E.S.crew[0] || { lvl: 10 }, 2); return o;
};
E.capture = e => { const S = E.S; if (S.rats.length >= E.bays()) return { ok: 0, m: 'No free bay.' }; Object.assign(e, { hp: 40, en: 60, dead: false }); S.rats.push(e); S.st.captured++; return { ok: 1, m: `${e.name} moved to the bay.` }; };
E.harvest = e => { const n = clamp(1 + Math.round(e.lvl / 40), 1, 8); give('bio', n + 1); give('flesh', n); if (e.lvl > 60) give('synth', Math.ceil(n / 2)); return { ok: 1, m: `Harvested ${n + 1} Biomatter and ${n} Flesh.` }; };

/* ---------- saving ---------- */
const sum = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
E.pack = () => { E.S.saved = Date.now(); const s = JSON.stringify(E.S); return sum(s) + '|' + s; };
E.unpack = t => { const i = String(t || '').indexOf('|'); if (i < 1) return null; const s = t.slice(i + 1); if (sum(s) !== t.slice(0, i)) return null; try { return E.migrate(JSON.parse(s)); } catch (e) { return null; } };
E.migrate = S => { if (!S || !S.rats || !S.v) return null; const o = E.S, d = E.newGame(); E.S = o; for (const k in d) if (S[k] === undefined) S[k] = d[k]; for (const k in d.st) if (S.st[k] === undefined) S.st[k] = 0; for (const k in d.mines) if (!S.mines[k]) S.mines[k] = d.mines[k]; S.v = 1; return S; };
G.Engine = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
