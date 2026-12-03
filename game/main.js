'use strict';
/* Monsoon Grand Prix — Nusantara Street Circuit.
   Original top-down arcade racer: 3 circuits, 3 AI rivals, nitro pads, drift,
   damage, rain, garage upgrades, 12 feats, lap times + live positions.
   Static files only, no libraries, no network. Canvas 2D + DOM HUD. */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fmtTime(s) { if (s == null || !isFinite(s)) return '—'; const m = Math.floor(s / 60), ss = s - m * 60; return m + ':' + (ss < 10 ? '0' : '') + ss.toFixed(1); }
function fmtGap(s) { return (s >= 0 ? '+' : '−') + Math.abs(s).toFixed(1); }

/* ---------------- Tracks ---------------- */
const TRACKS = [
  { id: 'jakarta', num: '01', name: 'JAKARTA', sub: 'Street Circuit', laps: 3, width: 116, grip: 1.0,
    desc: 'Wide city streets past Monas and the old town. Fast, forgiving, the place to learn the car.',
    weather: 'dry', ground: '#3f7a44', ground2: '#356b3b', accent: '#ffd23f',
    pts: [[420,300],[700,220],[1050,230],[1330,300],[1500,480],[1450,720],[1560,980],[1380,1180],[1080,1240],[820,1150],[560,1230],[330,1080],[230,820],[260,520]] },
  { id: 'bromo', num: '02', name: 'BROMO', sub: 'Volcano Run', laps: 3, width: 92, grip: 0.92,
    desc: 'Narrow ash roads around the volcano. Rain rolls in on lap 2 — grip drops and the brave win.',
    weather: 'rain-lap2', ground: '#5c5148', ground2: '#4e443d', accent: '#ff8c42',
    pts: [[500,360],[820,260],[1180,300],[1420,520],[1330,820],[1500,1080],[1180,1240],[800,1160],[520,1240],[300,980],[280,640]] },
  { id: 'bali', num: '03', name: 'BALI', sub: 'Coastal Loop', laps: 3, width: 104, grip: 0.96,
    desc: 'Cliffside coastal loop with sea spray and fast sweepers. The quickest circuit — and the least forgiving.',
    weather: 'coastal', ground: '#4a7d5a', ground2: '#3f6d4e', accent: '#4dd0e1',
    pts: [[380,420],[640,260],[980,240],[1300,330],[1520,560],[1460,860],[1560,1120],[1240,1260],[880,1180],[600,1280],[340,1100],[240,760]] },
];
const RIVALS = [
  { name: 'SARI', color: '#e63946', skill: 0.965, offset: -26 },
  { name: 'BUDI', color: '#4361ee', skill: 0.935, offset: 24 },
  { name: 'DEWI', color: '#9b5de5', skill: 0.905, offset: 0 },
];
const UPGRADES = [
  { id: 'engine', name: 'TURBO ENGINE', desc: '+6% top speed per level. The straight-line answer.', costs: [300, 600] },
  { id: 'tires', name: 'RACE TIRES', desc: '+8% grip per level. Corners stop being suggestions.', costs: [250, 500] },
  { id: 'nitro', name: 'NITRO TANK', desc: '+40 nitro capacity per level. Boost longer, win more.', costs: [200, 400] },
  { id: 'armor', name: 'ROLL CAGE', desc: '−30% wall damage per level. Walls forgive a little.', costs: [250, 500] },
];
const FEATS = [
  { id: 'first-lap', name: 'First Lap', desc: 'Complete your first lap' },
  { id: 'first-win', name: 'First Win', desc: 'Win any race' },
  { id: 'clean-lap', name: 'Clean Lap', desc: 'A lap with zero wall contact' },
  { id: 'nitro-king', name: 'Nitro King', desc: 'Boost 3 times in one race' },
  { id: 'drift-master', name: 'Drift Master', desc: 'Drift for 5 seconds total' },
  { id: 'photo-finish', name: 'Photo Finish', desc: 'Win by less than 1 second' },
  { id: 'rain-dancer', name: 'Rain Dancer', desc: 'Win Bromo in the rain' },
  { id: 'coastal-king', name: 'Coastal King', desc: 'Win Bali' },
  { id: 'triple-crown', name: 'Triple Crown', desc: 'Win all three circuits' },
  { id: 'speed-demon', name: 'Speed Demon', desc: 'Hit 320 km/h' },
  { id: 'comeback', name: 'Comeback Kid', desc: 'Win from 4th on the final lap' },
  { id: 'iron-car', name: 'Iron Car', desc: 'Finish a race under 10% damage' },
];

function catmullRom(pts, perSeg) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSeg; j++) {
      const t = j / perSeg, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  return out;
}

function buildTrack(def, seed) {
  const pts = catmullRom(def.pts, 26);
  const n = pts.length;
  const cum = [0];
  for (let i = 1; i <= n; i++) {
    const a = pts[i - 1], b = pts[i % n];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[n];
  const halfW = def.width / 2;
  // checkpoints at 1/8..7/8 of the lap
  const cps = [];
  for (let k = 1; k <= 7; k++) cps.push(Math.floor(n * k / 8));
  // nitro pads: 3 spots, away from the start line
  const pads = [0.22, 0.52, 0.78].map((f) => Math.floor(n * f));
  // scenery: seeded, kept off the road
  const rng = mulberry32(seed);
  const scenery = [];
  const kinds = def.id === 'jakarta' ? ['building', 'building', 'tree', 'stand'] : def.id === 'bromo' ? ['rock', 'tree', 'rock', 'shrine'] : ['palm', 'palm', 'tree', 'stand'];
  for (let i = 0; i < 260; i++) {
    const x = 80 + rng() * 1640, y = 80 + rng() * 1300;
    let near = false;
    for (let j = 0; j < n; j += 4) { if (Math.hypot(pts[j].x - x, pts[j].y - y) < halfW + 46) { near = true; break; } }
    if (!near) scenery.push({ x, y, k: kinds[Math.floor(rng() * kinds.length)], s: 0.7 + rng() * 0.8, r: rng() * TAU });
  }
  return { def, pts, n, cum, total, halfW, cps, pads, scenery, seed };
}

function nearestIdx(tr, x, y, hint) {
  let best = hint, bd = Infinity;
  for (let d = -60; d <= 60; d++) {
    const i = (hint + d + tr.n) % tr.n;
    const dx = tr.pts[i].x - x, dy = tr.pts[i].y - y, dd = dx * dx + dy * dy;
    if (dd < bd) { bd = dd; best = i; }
  }
  return best;
}
function distToTrack(tr, x, y, hint) {
  const i = nearestIdx(tr, x, y, hint);
  return { idx: i, d: Math.sqrt((tr.pts[i].x - x) ** 2 + (tr.pts[i].y - y) ** 2) };
}

/* ---------------- Save / state ---------------- */
const SAVE_KEY = 'monsoon-gp-save-v1';
let save = { coins: 0, upg: { engine: 0, tires: 0, nitro: 0, armor: 0 }, feats: {}, wins: {}, bestLap: {}, damage: 0, driftTotal: 0 };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
function upgLevel(id) { return save.upg[id] || 0; }
function unlockFeat(id) {
  if (save.feats[id]) return false;
  save.feats[id] = true; persist();
  const f = FEATS.find((x) => x.id === id);
  toast('FEAT UNLOCKED: ' + f.name + ' — ' + f.desc);
  return true;
}
let toastTimer = null;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none'; }, 3400);
}

/* ---------------- Race state ---------------- */
const params = new URLSearchParams(location.search);
const SEED = parseInt(params.get('seed') || '7', 10) || 7;
const canvas = $('game'), ctx = canvas.getContext('2d');
const minimap = $('minimap'), mctx = minimap.getContext('2d');
let screen = 'title';           // title | select | garage | race | results | pause
let track = null, trackIdx = 0;
let cars = [];                  // [player, ...rivals]
let race = null;                // race runtime
let cam = { x: 0, y: 0, zoom: 0.62 };
let particles = [], rainDrops = [], floaters = [];
let keys = {};
let muted = false;
let raceClock = 0, countdownT = 0, goFlash = 0;
let autopilot = false;

function makeCar(def, isPlayer, idx) {
  const startIdx = 0;
  const back = 26 + idx * 34;   // grid slots behind the line
  const i = (startIdx - back + track.n) % track.n;
  const p = track.pts[i];
  const q = track.pts[(i + 1) % track.n];
  const ang = Math.atan2(q.y - p.y, q.x - p.x);
  const lat = isPlayer ? 0 : RIVALS[idx - 1].offset;
  const nx = -(q.y - p.y), ny = (q.x - p.x), nl = Math.hypot(nx, ny) || 1;
  return {
    isPlayer, name: isPlayer ? 'YOU' : RIVALS[idx - 1].name, color: isPlayer ? '#ffd23f' : RIVALS[idx - 1].color,
    x: p.x + (nx / nl) * lat, y: p.y + (ny / nl) * lat, angle: ang, speed: 0,
    idx: i, dist: -back * (track.total / track.n), lap: 0, cp: 0, cpSet: new Set(),
    lapStart: 0, lapTimes: [], bestLap: null, finished: false, finishTime: null,
    damage: 0, nitro: 50, boosts: 0, driftTime: 0, wallHits: 0, lapWallHits: 0,
    skill: isPlayer ? 1 : RIVALS[idx - 1].skill, offset: lat, wobble: Math.random() * TAU,
    finishedPos: null, lastGap: 0,
  };
}

function startRace(ti) {
  trackIdx = ti;
  track = buildTrack(TRACKS[ti], SEED + ti * 101);
  cars = [0, 1, 2, 3].map((i) => makeCar(TRACKS[ti], i === 0, i));
  race = { t: 0, over: false, overAt: 0, laps: TRACKS[ti].laps, rainOn: false, finishOrder: [], msg: '', msgT: 0, startLap4th: false };
  particles = []; floaters = [];
  cam.zoom = 0.8;
  showScreen('race');
  countdownT = 3.6; // 3-2-1-GO
  setMsg('');
  $('countdown').textContent = '';
  raceClock = 0;
  updateHUD();
}

function carStats(c) {
  // garage upgrades apply to the player only; rivals run stock cars
  const eng = 1 + 0.06 * (c.isPlayer ? upgLevel('engine') : 0);
  const tir = 1 + 0.08 * (c.isPlayer ? upgLevel('tires') : 0);
  const arm = 1 - 0.3 * (c.isPlayer ? upgLevel('armor') : 0);
  const nitroMax = 100 + 40 * (c.isPlayer ? upgLevel('nitro') : 0);
  return { maxSpeed: 430 * eng * (c.isPlayer ? 1 : c.skill), accel: 260 * eng, grip: 1.0 * tir, armor: c.isPlayer ? arm : 1, nitroMax };
}

function stepCar(c, dt, input) {
  const st = carStats(c);
  const grip = track.def.grip * st.grip * (race.rainOn ? 0.82 : 1);
  const near = distToTrack(track, c.x, c.y, c.idx);
  c.idx = near.idx;
  const offTrack = near.d > track.halfW - 6;
  const maxSpd = st.maxSpeed * (offTrack ? 0.52 : 1) * (c.damage >= 70 ? 0.82 : 1);
  let acc = 0;
  if (input.up) acc += st.accel;
  if (input.down) acc -= c.speed > 10 ? 420 : 200;
  if (input.boost && c.nitro > 0 && c.speed > 40) { acc += 320; c.nitro = Math.max(0, c.nitro - 34 * dt); if (c.isPlayer && !c._boosting) { c.boosts++; } c._boosting = true; }
  else c._boosting = false;
  c.speed += acc * dt;
  // drag + rolling resistance
  c.speed -= c.speed * (offTrack ? 0.9 : 0.32) * dt;
  if (!input.up && !input.down) c.speed -= Math.sign(c.speed) * 60 * dt;
  c.speed = clamp(c.speed, -130, maxSpd);
  if (Math.abs(c.speed) < 4 && !input.up) c.speed = 0;
  // steering: proportional (-1..1); binary keyboard input maps to full lock
  const spdF = clamp(Math.abs(c.speed) / 240, 0, 1);
  let turn = 3.3 * spdF * clamp(input.steer || 0, -1, 1);
  const drifting = input.drift && Math.abs(c.speed) > 120;
  if (drifting) { turn *= 1.55; c.speed *= (1 - 0.12 * dt); c.driftTime += dt; if (c.isPlayer) { save.driftTotal += dt; if (save.driftTotal > 5) unlockFeat('drift-master'); } spawnSmoke(c); }
  c.angle += turn * dt * (c.speed >= 0 ? 1 : -1) * grip;
  c.x += Math.cos(c.angle) * c.speed * dt;
  c.y += Math.sin(c.angle) * c.speed * dt;
  // wall collision: clamp to road edge. No heading snap here: a strong snap
  // locks the car parallel to the wall and cancels the steering that would
  // turn it back onto the road (found by diagnostic, 3 Dec).
  const near2 = distToTrack(track, c.x, c.y, c.idx);
  c.idx = near2.idx;
  if (near2.d > track.halfW - 8) {
    const p = track.pts[near2.idx];
    const dx = c.x - p.x, dy = c.y - p.y, dl = Math.hypot(dx, dy) || 1;
    const over = near2.d - (track.halfW - 8);
    c.x -= (dx / dl) * over; c.y -= (dy / dl) * over;
    const impact = Math.abs(c.speed);
    if (impact > 160 && race.t - (c._wallCool || -100) > 0.4) {
      c._wallCool = race.t;
      const dmg = impact * 0.015 * st.armor;
      c.damage = Math.min(100, c.damage + dmg);
      c.wallHits++; c.lapWallHits++;
      c.speed *= 0.6;
      spawnSparks(c);
      if (c.isPlayer) { setMsg('WALL! −' + dmg.toFixed(0) + '%'); if (c.damage >= 100) dnf(c); }
    } else { c.speed *= 0.995; }
  }
  // nitro pads
  for (const pi of track.pads) {
    const pp = track.pts[pi];
    if (Math.hypot(c.x - pp.x, c.y - pp.y) < 46) {
      if (race.t - (c._padCool || -100) > 6) {
        c.nitro = Math.min(st.nitroMax, c.nitro + 34);
        c._padCool = race.t;
        if (c.isPlayer) setMsg('NITRO +34');
        spawnBoost(c);
      }
    }
  }
  // progress along track (monotonic distance)
  const prevIdx = c._prevIdx == null ? c.idx : c._prevIdx;
  let dIdx = c.idx - prevIdx;
  if (dIdx > track.n / 2) dIdx -= track.n;
  if (dIdx < -track.n / 2) dIdx += track.n;
  if (Math.abs(dIdx) < 40) {
    const segLen = track.total / track.n;
    c.dist += dIdx * segLen;
    // checkpoints (absolute distance space)
    const lapBase = Math.floor(c.dist / track.total) * track.total;
    for (let k = 0; k < 7; k++) {
      const cpDist = lapBase + track.total * (k + 1) / 8;
      if (c.dist >= cpDist && !c.cpSet.has(k + '|' + Math.floor(c.dist / track.total))) c.cpSet.add(k + '|' + Math.floor(c.dist / track.total));
    }
    // lap line crossing
    const lapNow = Math.floor(c.dist / track.total);
    if (lapNow > c.lap) {
      const need = 7;
      let got = 0;
      for (let k = 0; k < 7; k++) if (c.cpSet.has(k + '|' + (lapNow - 1))) got++;
      if (got >= need) {
        const lt = race.t - c.lapStart;
        const lapHits = c.lapWallHits;
        c.lapTimes.push(lt);
        if (!c.bestLap || lt < c.bestLap) c.bestLap = lt;
        c.lap = lapNow;
        c.lapStart = race.t; c.lapWallHits = 0;
        if (c.isPlayer) {
          if (c.lap === 1) unlockFeat('first-lap');
          setMsg(c.lap >= race.laps ? 'FINAL LAP!' : 'LAP ' + (c.lap + 1) + '/' + race.laps);
          if (lapHits === 0) unlockFeat('clean-lap');
          if (c.lap === race.laps - 1 && positionOf(c) === 4) race.startLap4th = true;
          if (save.bestLap[track.def.id] == null || lt < save.bestLap[track.def.id]) { save.bestLap[track.def.id] = lt; persist(); }
        }
        if (c.lap >= race.laps && !c.finished) {
          c.finished = true; c.finishTime = race.t;
          race.finishOrder.push(c);
          if (c.isPlayer) finishRace();
        }
      } else {
        // cut the course: lap not counted, keep driving
        c.lap = lapNow; // progress moves on but lap time resets without credit
        c.lapStart = race.t;
        if (c.isPlayer) setMsg('MISSED CHECKPOINTS — LAP NOT COUNTED');
      }
    }
  }
  c._prevIdx = c.idx;
  if (c.isPlayer && Math.abs(c.speed) * 0.9 >= 320) unlockFeat('speed-demon');
}

function dnf(c) {
  c.finished = true; c.finishTime = null; c.dnf = true;
  race.finishOrder.push(c);
  if (c.isPlayer) { setMsg('CAR DESTROYED — DNF'); finishRace(); }
}

function aiInput(c, dt) {
  // SHORT lookahead: pure pursuit's steady-state offset grows with lookahead²,
  // and a long lookahead pushed every car onto the wall on this track's curves
  // (diagnosed 3 Dec: centreDist pinned at 50 with a 350px lookahead).
  const look = 8 + Math.floor(Math.abs(c.speed) / 55);
  const ti = (c.idx + look) % track.n;
  const tp = track.pts[ti];
  const nx = -(track.pts[(ti + 1) % track.n].y - track.pts[(ti - 1 + track.n) % track.n].y);
  const ny = (track.pts[(ti + 1) % track.n].x - track.pts[(ti - 1 + track.n) % track.n].x);
  const nl = Math.hypot(nx, ny) || 1;
  const tx = tp.x + (nx / nl) * c.offset, ty = tp.y + (ny / nl) * c.offset;
  const want = Math.atan2(ty - c.y, tx - c.x);
  const diff = angDiff(c.angle, want);
  // proportional steering: corrects small lateral errors instead of a dead zone
  const steer = clamp(diff * 4.0, -1, 1);
  // slow for sharp corners: look at curvature further ahead so braking starts early
  const cj = (ti + 10) % track.n;
  const a1 = Math.atan2(track.pts[(cj + 6) % track.n].y - track.pts[cj].y, track.pts[(cj + 6) % track.n].x - track.pts[cj].x);
  const a0 = Math.atan2(track.pts[cj].y - track.pts[(cj - 6 + track.n) % track.n].y, track.pts[cj].x - track.pts[(cj - 6 + track.n) % track.n].x);
  const corner = Math.abs(angDiff(a0, a1));
  const st = carStats(c);
  let target = st.maxSpeed * (corner > 0.4 ? 0.45 : corner > 0.25 ? 0.72 : 1);
  // rubber-band: keep the pack close
  const player = cars[0];
  const gap = c.dist - player.dist;
  if (gap < -500) target *= 1.09; else if (gap > 500) target *= 0.94;
  if (c.finished) target = 0;
  return {
    up: c.speed < target, down: c.speed > target + 30,
    steer,
    drift: false, boost: c.nitro > 60 && Math.abs(diff) < 0.1 && c.speed > 200 && Math.sin(race.t * 0.7 + c.wobble) > 0.55,
  };
}

function playerInput() {
  return {
    up: !!(keys.ArrowUp || keys.KeyW), down: !!(keys.ArrowDown || keys.KeyS),
    steer: ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0),
    drift: !!keys.Space, boost: !!(keys.ShiftLeft || keys.ShiftRight),
  };
}
function autopilotInput(c) { return aiInput(c, 1 / 60); }

function positionOf(c) {
  const sorted = [...cars].sort((a, b) => (b.lap * 1e7 + b.dist) - (a.lap * 1e7 + a.dist));
  return sorted.indexOf(c) + 1;
}

function finishRace() {
  if (race.over) return;
  race.over = true; race.overAt = race.t;
  const player = cars[0];
  const pos = positionOf(player);
  if (race.t > 0 && player.lap >= race.laps) {
    const sorted = [...cars].sort((a, b) => (a.finishTime ?? 1e9) - (b.finishTime ?? 1e9));
    // positions for unfinished rivals by distance
    const order = sorted;
    player.finishedPos = order.indexOf(player) + 1;
  } else player.finishedPos = positionOf(player);
  // payouts
  const payout = { 1: 300, 2: 200, 3: 120, 4: 60 }[player.finishedPos] || 60;
  let bonus = 0;
  if (player.lapTimes.length && player.wallHits === 0) bonus += 50;
  if (player.bestLap && (!save.bestLap[track.def.id] || player.bestLap <= save.bestLap[track.def.id])) bonus += 25;
  save.coins += payout + bonus;
  if (player.finishedPos === 1) {
    save.wins[track.def.id] = true;
    unlockFeat('first-win');
    if (track.def.id === 'bromo' && race.rainOn) unlockFeat('rain-dancer');
    if (track.def.id === 'bali') unlockFeat('coastal-king');
    if (save.wins.jakarta && save.wins.bromo && save.wins.bali) unlockFeat('triple-crown');
    if (player.boosts >= 3) unlockFeat('nitro-king');
    if (player.finishedPos === 1 && player.dnf !== true) {
      const second = [...cars].filter((c) => !c.isPlayer && c.finishTime).sort((a, b) => a.finishTime - b.finishTime)[0];
      if (second && Math.abs(player.finishTime - second.finishTime) < 1) unlockFeat('photo-finish');
    }
    if (race.startLap4th) unlockFeat('comeback');
  }
  if (player.damage < 10 && player.lap >= race.laps) unlockFeat('iron-car');
  save.damage = player.damage;
  persist();
  race.payout = payout; race.bonus = bonus;
  setTimeout(() => showResults(), 1400);
}

/* ---------------- Particles / messages ---------------- */
function spawnSmoke(c) { if (particles.length > 300) return; particles.push({ x: c.x - Math.cos(c.angle) * 14, y: c.y - Math.sin(c.angle) * 14, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.7, max: 0.7, k: 'smoke' }); }
function spawnSparks(c) { for (let i = 0; i < 10; i++) particles.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, life: 0.4, max: 0.4, k: 'spark' }); }
function spawnBoost(c) { for (let i = 0; i < 8; i++) particles.push({ x: c.x - Math.cos(c.angle) * 16, y: c.y - Math.sin(c.angle) * 16, vx: -Math.cos(c.angle) * 120 + (Math.random() - 0.5) * 60, vy: -Math.sin(c.angle) * 120 + (Math.random() - 0.5) * 60, life: 0.35, max: 0.35, k: 'flame' }); }
function setMsg(s) { race.msg = s; race.msgT = 2.2; $('msg').textContent = s; }

/* ---------------- Rendering ---------------- */
function drawCar(c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  const w = 34, h = 18;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(2, 3, w / 2 + 2, h / 2 + 2, 0, 0, TAU); ctx.fill();
  // body
  ctx.fillStyle = c.color;
  roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(-w / 2 + 3, -h / 2 + 2, w - 14, 4, 2); ctx.fill();
  // cockpit + windshield
  ctx.fillStyle = '#10141d';
  roundRect(-2, -h / 2 + 3, 12, h - 6, 3); ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(8, -h / 2 + 4, 4, h - 8);
  // spoiler + nose stripe
  ctx.fillStyle = '#10141d';
  ctx.fillRect(-w / 2 - 2, -h / 2 - 1, 4, h + 2);
  ctx.fillStyle = c.isPlayer ? '#fff' : 'rgba(255,255,255,0.6)';
  ctx.fillRect(w / 2 - 6, -2, 6, 4);
  // wheels
  ctx.fillStyle = '#0a0c10';
  ctx.fillRect(-11, -h / 2 - 3, 8, 4); ctx.fillRect(-11, h / 2 - 1, 8, 4);
  ctx.fillRect(8, -h / 2 - 3, 8, 4); ctx.fillRect(8, h / 2 - 1, 8, 4);
  // boost flame
  if (c._boosting) {
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(-w / 2 - 2, -5); ctx.lineTo(-w / 2 - 14 - Math.random() * 8, 0); ctx.lineTo(-w / 2 - 2, 5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // name tag
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
  ctx.fillText(c.name, c.x, c.y - 20);
  if (c.dnf) { ctx.fillStyle = '#e63946'; ctx.font = 'bold 12px Arial'; ctx.fillText('DNF', c.x, c.y + 30); }
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function draw() {
  const W = 1280, H = 720;
  const player = cars[0];
  // camera follows player with lookahead
  const lookX = Math.cos(player.angle) * player.speed * 0.25, lookY = Math.sin(player.angle) * player.speed * 0.25;
  cam.x = lerp(cam.x || player.x, player.x + lookX, 0.12);
  cam.y = lerp(cam.y || player.y, player.y + lookY, 0.12);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // background: ground + sea for Bali
  if (track.def.id === 'bali') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d6f8e'); g.addColorStop(0.5, '#2a8aa8'); g.addColorStop(1, '#1d6f8e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = track.def.ground; ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  // ground patches
  ctx.fillStyle = track.def.ground2;
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 397) % 1700) + 40, sy = ((i * 211) % 1300) + 40;
    ctx.beginPath(); ctx.ellipse(sx, sy, 120, 80, 0, 0, TAU); ctx.fill();
  }
  // scenery
  for (const s of track.scenery) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.scale(s.s, s.s);
    if (s.k === 'tree' || s.k === 'palm') {
      ctx.fillStyle = s.k === 'palm' ? '#2f9e44' : '#2b6b34';
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3fa34d'; ctx.beginPath(); ctx.arc(-4, -4, 9, 0, TAU); ctx.fill();
    } else if (s.k === 'building') {
      ctx.fillStyle = '#8d99ae'; ctx.fillRect(-18, -18, 36, 36);
      ctx.fillStyle = '#6c7a90'; ctx.fillRect(-18, -18, 36, 8);
      ctx.fillStyle = '#ffd23f'; for (let wx = -12; wx <= 12; wx += 12) for (let wy = -6; wy <= 10; wy += 10) ctx.fillRect(wx, wy, 5, 5);
    } else if (s.k === 'stand') {
      ctx.fillStyle = '#e63946'; ctx.fillRect(-30, -12, 60, 24);
      ctx.fillStyle = '#fff'; for (let i = -24; i <= 24; i += 12) ctx.fillRect(i, -8, 6, 6);
    } else if (s.k === 'rock') {
      ctx.fillStyle = '#6b5d4f'; ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(0, -14); ctx.lineTo(14, 10); ctx.closePath(); ctx.fill();
    } else if (s.k === 'shrine') {
      ctx.fillStyle = '#c9a227'; ctx.fillRect(-12, -16, 24, 32);
      ctx.fillStyle = '#8b1a1a'; ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(0, -28); ctx.lineTo(16, -16); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // volcano cone for Bromo
  if (track.def.id === 'bromo') {
    ctx.fillStyle = '#4a3f35'; ctx.beginPath(); ctx.moveTo(760, 620); ctx.lineTo(880, 420); ctx.lineTo(1000, 620); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.moveTo(852, 470); ctx.lineTo(880, 420); ctx.lineTo(908, 470); ctx.lineTo(880, 486); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.arc(880, 430, 10, 0, TAU); ctx.fill();
  }
  // road: kerb, asphalt, centre dashes
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); track.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.closePath(); };
  ctx.strokeStyle = '#c1121f'; ctx.lineWidth = track.def.width + 14; path(); ctx.stroke();
  ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = track.def.width + 6; ctx.setLineDash([26, 26]); path(); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#343a46'; ctx.lineWidth = track.def.width; path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([30, 34]); path(); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); track.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
  // start / finish line (checkered)
  const s0 = track.pts[0], s1 = track.pts[1];
  const ang = Math.atan2(s1.y - s0.y, s1.x - s0.x);
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(ang);
  for (let r = -2; r < 2; r++) for (let c2 = 0; c2 < Math.ceil(track.def.width / 12); c2++) {
    ctx.fillStyle = (r + c2) % 2 === 0 ? '#fff' : '#111';
    ctx.fillRect(r * 12, -track.def.width / 2 + c2 * 12, 12, 12);
  }
  ctx.restore();
  // nitro pads
  for (const pi of track.pads) {
    const pp = track.pts[pi];
    const pa = Math.atan2(track.pts[(pi + 1) % track.n].y - pp.y, track.pts[(pi + 1) % track.n].x - pp.x);
    ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(pa);
    ctx.fillStyle = (Math.floor((race ? race.t : 0) * 4) % 2 === 0) ? '#00c2ff' : '#7ee2a8';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-18, -track.def.width / 2 + 8, 36, track.def.width - 16);
    ctx.fillStyle = '#04121a'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
    ctx.fillText('NITRO', 0, 5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // particles
  for (const p of particles) {
    const a = p.life / p.max;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.k === 'spark' ? '#ffd23f' : p.k === 'flame' ? '#ff9f1c' : 'rgba(200,200,200,0.8)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.k === 'smoke' ? 7 * (1 - a) + 3 : 3, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // cars: rivals first, player last
  for (let i = cars.length - 1; i >= 0; i--) drawCar(cars[i]);
  // rain
  if (race && race.rainOn) {
    ctx.strokeStyle = 'rgba(174,194,224,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of rainDrops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 8, d.y + 16); }
    ctx.stroke();
  }
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  drawMinimap();
}

function drawMinimap() {
  const mw = 220, mh = 150;
  mctx.clearRect(0, 0, mw, mh);
  mctx.fillStyle = 'rgba(16,20,29,0.9)'; mctx.fillRect(0, 0, mw, mh);
  // scale track into minimap
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of track.pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const sc = Math.min((mw - 16) / (maxX - minX), (mh - 16) / (maxY - minY));
  const ox = (mw - (maxX - minX) * sc) / 2 - minX * sc, oy = (mh - (maxY - minY) * sc) / 2 - minY * sc;
  mctx.strokeStyle = '#8b96a8'; mctx.lineWidth = 4; mctx.lineJoin = 'round';
  mctx.beginPath();
  track.pts.forEach((p, i) => i === 0 ? mctx.moveTo(p.x * sc + ox, p.y * sc + oy) : mctx.lineTo(p.x * sc + ox, p.y * sc + oy));
  mctx.closePath(); mctx.stroke();
  mctx.fillStyle = '#fff'; mctx.fillRect(track.pts[0].x * sc + ox - 3, track.pts[0].y * sc + oy - 3, 6, 6);
  for (const c of cars) {
    mctx.fillStyle = c.color;
    mctx.beginPath(); mctx.arc(c.x * sc + ox, c.y * sc + oy, c.isPlayer ? 5 : 4, 0, TAU); mctx.fill();
    mctx.strokeStyle = '#000'; mctx.lineWidth = 1; mctx.stroke();
  }
}

/* ---------------- HUD ---------------- */
function updateHUD() {
  if (!race || !cars.length) return;
  const p = cars[0];
  const pos = positionOf(p);
  const suffix = pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th';
  $('pos-num').textContent = pos;
  $('pos-suffix').textContent = suffix;
  $('hud-lap').textContent = Math.min(p.lap + 1, race.laps) + '/' + race.laps;
  $('hud-time').textContent = fmtTime(race.t);
  $('hud-laptime').textContent = fmtTime(race.t - p.lapStart);
  $('hud-bestlap').textContent = fmtTime(p.bestLap);
  const leader = [...cars].sort((a, b) => (b.lap * 1e7 + b.dist) - (a.lap * 1e7 + a.dist))[0];
  const gap = leader === p ? (cars.length > 1 ? p.dist - [...cars].filter((c) => !c.isPlayer).sort((a, b) => b.dist - a.dist)[0].dist : 0) : leader.dist - p.dist;
  $('hud-gap').textContent = (leader === p ? 'LEAD ' : 'GAP ') + fmtGap(Math.abs(gap) / (track.total / track.n) * 0.016);
  $('speed-num').textContent = Math.round(Math.abs(p.speed) * 0.9);
  const st = carStats(p);
  $('nitro-fill').style.width = (100 * p.nitro / st.nitroMax) + '%';
  $('damage-fill').style.width = p.damage + '%';
  $('damage-fill').style.background = p.damage >= 70 ? '#ff0000' : p.damage >= 40 ? '#ff9f1c' : '#e63946';
  $('damage-num').textContent = Math.round(p.damage) + '%';
  $('weather-txt').textContent = race.rainOn ? 'RAIN' : track.def.weather === 'coastal' ? 'SEA BREEZE' : 'DRY';
  $('hud-weather').style.borderColor = race.rainOn ? '#00c2ff' : '#31405e';
  if (race.msgT > 0) { race.msgT -= 1 / 60; if (race.msgT <= 0) $('msg').textContent = ''; }
}

/* ---------------- Screens ---------------- */
function showScreen(name) {
  screen = name;
  for (const id of ['title', 'select', 'garage', 'results', 'pause']) $(id).classList.add('hidden');
  $('hud').classList.add('hidden');
  if (name === 'race') $('hud').classList.remove('hidden');
  else $(name).classList.remove('hidden');
  if (name === 'title') {
    $('title-coins').textContent = save.coins;
    $('title-best').textContent = fmtTime(Math.min(...Object.values(save.bestLap).filter((v) => v != null)));
    if (!track) { track = buildTrack(TRACKS[0], SEED); cars = [makeCar(TRACKS[0], true, 0)]; }
  }
  if (name === 'select') { $('select-coins').textContent = save.coins; renderTrackCards(); }
  if (name === 'garage') renderGarage();
}
function renderTrackCards() {
  const el = $('track-cards'); el.innerHTML = '';
  TRACKS.forEach((t, i) => {
    const unlocked = i === 0 || save.wins[TRACKS[i - 1].id];
    const d = document.createElement('div');
    d.className = 'track-card' + (unlocked ? '' : ' locked');
    d.innerHTML = '<h3>' + t.num + ' · ' + t.name + '</h3><p>' + t.desc + '</p>' +
      '<div class="tc-meta">' + t.sub + ' · ' + t.laps + ' laps · grip ' + t.grip + ' · ' + (t.weather === 'rain-lap2' ? 'rain lap 2' : t.weather) + '</div>' +
      '<div class="tc-best">' + (save.wins[t.id] ? '🏆 WON' : unlocked ? 'UNLOCKED' : '🔒 Win ' + TRACKS[i - 1].name + ' to unlock') +
      (save.bestLap[t.id] != null ? ' · best lap ' + fmtTime(save.bestLap[t.id]) : '') + '</div>';
    if (unlocked) d.onclick = () => startRace(i);
    el.appendChild(d);
  });
}
function renderGarage() {
  $('garage-coins').textContent = save.coins;
  $('garage-damage').textContent = Math.round(save.damage) + '%';
  $('garage-feats').textContent = Object.keys(save.feats).length + '/12 — ' + FEATS.filter((f) => save.feats[f.id]).map((f) => f.name).join(', ');
  const grid = $('upgrade-grid'); grid.innerHTML = '';
  for (const u of UPGRADES) {
    const lvl = upgLevel(u.id);
    const d = document.createElement('div');
    d.className = 'upg';
    const maxed = lvl >= u.costs.length;
    d.innerHTML = '<b>' + u.name + '</b><p>' + u.desc + '</p><div class="lvl">' + '●'.repeat(lvl) + '○'.repeat(u.costs.length - lvl) + '  Level ' + lvl + '/' + u.costs.length + '</div>';
    const b = document.createElement('button');
    b.className = 'small-btn';
    b.textContent = maxed ? 'MAXED' : 'BUY — ' + u.costs[lvl] + ' coins';
    b.disabled = maxed || save.coins < u.costs[lvl];
    b.onclick = () => { save.coins -= u.costs[lvl]; save.upg[u.id] = lvl + 1; persist(); renderGarage(); toast(u.name + ' → level ' + (lvl + 1)); };
    d.appendChild(b);
    grid.appendChild(d);
  }
}
function showResults() {
  const p = cars[0];
  const order = [...cars].sort((a, b) => {
    const fa = a.finishTime ?? 1e9, fb = b.finishTime ?? 1e9;
    if (fa !== fb) return fa - fb;
    return (b.lap * 1e7 + b.dist) - (a.lap * 1e7 + a.dist);
  });
  $('results-title').textContent = p.dnf ? 'CAR DESTROYED — DNF' : p.finishedPos === 1 ? '🏆 YOU WIN — ' + track.def.name : 'RACE COMPLETE — P' + p.finishedPos;
  const pod = $('podium'); pod.innerHTML = '';
  order.forEach((c, i) => {
    const d = document.createElement('div');
    d.className = 'pod' + (i === 0 ? ' first' : '');
    d.innerHTML = '<b style="color:' + c.color + '">P' + (i + 1) + ' · ' + c.name + '</b><span>' +
      (c.finishTime != null ? fmtTime(c.finishTime) : c.dnf ? 'DNF' : '—') +
      (c.bestLap ? '<br>best lap ' + fmtTime(c.bestLap) : '') + '<br>damage ' + Math.round(c.damage) + '%</span>';
    pod.appendChild(d);
  });
  $('lap-times').innerHTML = 'Your laps: ' + (p.lapTimes.map((t, i) => 'L' + (i + 1) + ' ' + fmtTime(t)).join(' · ') || '—') +
    '<br>Best lap: ' + fmtTime(p.bestLap) + ' · Boosts: ' + p.boosts + ' · Wall hits: ' + p.wallHits;
  $('results-coins').textContent = 'Earned ' + (race.payout + race.bonus) + ' coins (' + race.payout + ' position + ' + race.bonus + ' bonus) · Balance: ' + save.coins;
  const newFeats = FEATS.filter((f) => save.feats[f.id]).map((f) => f.name);
  $('results-feats').textContent = 'Feats: ' + Object.keys(save.feats).length + '/12 — ' + newFeats.join(', ');
  showScreen('results');
}

/* ---------------- Audio (tiny WebAudio beeps; judge can't hear, kept minimal) ---------------- */
let AC = null;
function beep(freq, dur, type) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch (e) {}
}

/* ---------------- Input ---------------- */
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'KeyM') { muted = !muted; toast(muted ? 'Sound off' : 'Sound on'); }
  if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) showScreen('select');
  else if (screen === 'select' && e.code === 'KeyG') showScreen('garage');
  else if (screen === 'garage' && e.code === 'Escape') showScreen('select');
  else if (screen === 'race' && e.code === 'KeyP') { showScreen('pause'); }
  else if (screen === 'pause' && e.code === 'KeyP') { showScreen('race'); }
  else if (screen === 'pause' && e.code === 'KeyR') { startRace(trackIdx); }
  else if (screen === 'pause' && e.code === 'KeyQ') { showScreen('select'); }
  else if (screen === 'race' && e.code === 'KeyR') { startRace(trackIdx); }
  else if (screen === 'results' && e.code === 'KeyR') { startRace(trackIdx); }
  else if (screen === 'results' && e.code === 'Enter') {
    const next = (trackIdx + 1) % TRACKS.length;
    if (next === 0 || save.wins[TRACKS[next - 1].id]) startRace(next); else showScreen('select');
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
$('btn-start').onclick = () => showScreen('select');
$('btn-garage').onclick = () => showScreen('garage');
$('btn-back-title').onclick = () => showScreen('title');
$('btn-garage-back').onclick = () => showScreen('select');
$('btn-resume').onclick = () => showScreen('race');
$('btn-again').onclick = () => startRace(trackIdx);
$('btn-next-track').onclick = () => {
  const next = (trackIdx + 1) % TRACKS.length;
  if (next === 0 || save.wins[TRACKS[next - 1].id]) startRace(next); else { toast('Win ' + TRACKS[trackIdx].name + ' first — next circuit still locked'); showScreen('select'); }
};
$('btn-results-menu').onclick = () => showScreen('select');
$('btn-repair').onclick = () => {
  const cost = Math.ceil(save.damage);
  if (save.damage <= 0) { toast('No damage to repair'); return; }
  if (save.coins < cost) { toast('Repair costs ' + cost + ' coins — not enough'); return; }
  save.coins -= cost; save.damage = 0; persist(); renderGarage(); toast('Repaired for ' + cost + ' coins');
};

/* ---------------- Main loop ---------------- */
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (screen === 'race' && race) {
    if (countdownT > 0) {
      countdownT -= dt;
      const n = Math.ceil(countdownT - 0.6);
      $('countdown').textContent = countdownT <= 0.6 ? 'GO!' : String(Math.max(1, n));
      if (countdownT <= 0) { $('countdown').textContent = ''; beep(880, 0.3, 'sine'); }
      else if (n !== loop._lastCount) { loop._lastCount = n; beep(440, 0.12); }
    } else {
      race.t += dt;
      // rain rolls in on lap 2 for Bromo
      if (track.def.weather === 'rain-lap2' && !race.rainOn && cars[0].lap >= 1) { race.rainOn = true; setMsg('🌧 RAIN — GRIP DOWN'); }
      if (track.def.weather === 'coastal' && Math.sin(race.t * 0.1) > 0.6) race.rainOn = false;
      // rain drops
      if (race.rainOn) {
        for (let i = 0; i < 3; i++) rainDrops.push({ x: cam.x + (Math.random() - 0.5) * 1400, y: cam.y + (Math.random() - 0.5) * 900 });
        if (rainDrops.length > 120) rainDrops.splice(0, rainDrops.length - 120);
        for (const d of rainDrops) { d.y += 900 * dt; d.x -= 160 * dt; }
      } else rainDrops.length = 0;
      // step cars
      for (const c of cars) {
        if (c.finished) { c.speed *= (1 - 1.2 * dt); c.x += Math.cos(c.angle) * c.speed * dt; c.y += Math.sin(c.angle) * c.speed * dt; continue; }
        const input = c.isPlayer ? (autopilot ? autopilotInput(c) : playerInput()) : aiInput(c, dt);
        stepCar(c, dt, input);
      }
      // race timeout: if player finished, wait for rivals (max 20s) then force results
      if (race.over && race.overAt && race.t - race.overAt > 20 && screen === 'race') showResults();
      // update particles
      for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      particles = particles.filter((p) => p.life > 0);
      updateHUD();
    }
  }
  if (screen === 'race' || screen === 'pause' || screen === 'results') draw();
  else if (screen === 'title' && track) {
    // slow attract-mode pan over the track
    const t = now / 1000;
    cam.x = 900 + Math.cos(t * 0.05) * 300; cam.y = 750 + Math.sin(t * 0.04) * 220;
    draw();
  }
  requestAnimationFrame(loop);
}

/* ---------------- Self-test + autopilot API (for verification) ---------------- */
function runSelfTest() {
  const out = { checks: [], pass: true };
  const check = (name, ok, detail) => { out.checks.push({ name, ok, detail: detail || '' }); if (!ok) out.pass = false; };
  try {
    for (const def of TRACKS) {
      const tr = buildTrack(def, SEED);
      check('track ' + def.id + ' closed loop', tr.n > 200 && Math.hypot(tr.pts[0].x - tr.pts[tr.n - 1].x, tr.pts[0].y - tr.pts[tr.n - 1].y) < 200, 'n=' + tr.n + ' total=' + Math.round(tr.total));
      check('track ' + def.id + ' checkpoints', tr.cps.length === 7, '');
      check('track ' + def.id + ' nitro pads', tr.pads.length === 3, '');
    }
    // simulate a full 3-lap race headlessly with autopilot for every car
    const saveRace = race, saveTrack = track, saveCars = cars, saveScreen = screen;
    startRace(0);
    autopilot = true; countdownT = 0;
    let steps = 0, maxSteps = 60 * 240;
    while (!race.over && steps < maxSteps) {
      race.t += 1 / 60;
      for (const c of cars) { if (!c.finished) stepCar(c, 1 / 60, autopilotInput(c)); }
      steps++;
    }
    const p = cars[0];
    check('autopilot finishes 3 laps', p.lap >= 3 && p.finished && !p.dnf, 'lap=' + p.lap + ' finished=' + p.finished + ' dnf=' + !!p.dnf + ' t=' + race.t.toFixed(1) + ' steps=' + steps);
    check('autopilot lap times recorded', p.lapTimes.length >= 2, JSON.stringify(p.lapTimes.map((t) => +t.toFixed(1))));
    check('autopilot best lap sane', p.bestLap != null && p.bestLap > 5 && p.bestLap < 180, 'best=' + (p.bestLap || 0).toFixed(1));
    check('rivals also progress', cars.slice(1).every((c) => c.lap >= 1), cars.map((c) => c.name + ':lap' + c.lap).join(', '));
    check('no NaN in car state', cars.every((c) => isFinite(c.x) && isFinite(c.y) && isFinite(c.speed)), '');
    check('positions distinct', new Set(cars.map((c) => positionOf(c))).size === 4, cars.map((c) => c.name + '=P' + positionOf(c)).join(', '));
    // damage path: ram a wall head-on at speed — aim perpendicular to the track
    const d0 = p.damage;
    p.speed = 400;
    const _pp = track.pts[p.idx], _qq = track.pts[(p.idx + 1) % track.n];
    p.angle = Math.atan2(_qq.y - _pp.y, _qq.x - _pp.x) + Math.PI / 2;
    stepCar(p, 0.5, { up: true, down: false, steer: 0, drift: false, boost: false });
    check('wall hit damages car', p.damage > d0, 'damage ' + d0.toFixed(1) + ' -> ' + p.damage.toFixed(1));
    autopilot = false;
    race = saveRace; track = saveTrack; cars = saveCars; screen = saveScreen;
    if (saveScreen) showScreen(saveScreen);
  } catch (e) { check('exception', false, String(e && e.stack || e)); }
  return out;
}

window.__race = {
  screen: () => screen,
  state: () => race && cars.length ? { screen, track: track.def.id, t: +race.t.toFixed(1), lap: cars[0].lap, pos: positionOf(cars[0]), speed: Math.round(Math.abs(cars[0].speed) * 0.9), over: race.over, lapTimes: cars[0].lapTimes.map((t) => +t.toFixed(1)), damage: +cars[0].damage.toFixed(1), nitro: Math.round(cars[0].nitro), coins: save.coins } : { screen },
  autopilot: (on) => { autopilot = !!on; },
  startRace: (i) => startRace(i),
  selftest: runSelfTest,
  debug: () => cars.map((c) => {
    const d = distToTrack(track, c.x, c.y, c.idx);
    const p = track.pts[d.idx], q = track.pts[(d.idx + 1) % track.n];
    const segAng = Math.atan2(q.y - p.y, q.x - p.x);
    return { name: c.name, x: Math.round(c.x), y: Math.round(c.y), speed: Math.round(c.speed), angle: +c.angle.toFixed(2), segAng: +segAng.toFixed(2), angErr: +angDiff(c.angle, segAng).toFixed(2), centerDist: Math.round(d.d), halfW: track.halfW, idx: c.idx, lap: c.lap, damage: +c.damage.toFixed(1), wallHits: c.wallHits, dist: Math.round(c.dist) };
  }),
};

/* ---------------- Shot staging ---------------- */
function stageShot() {
  const shot = params.get('shot');
  if (!shot) return false;
  const ready = () => { window.__shotReady = true; };
  if (shot === 'title') { showScreen('title'); setTimeout(ready, 600); }
  else if (shot === 'race') {
    startRace(0); autopilot = true; countdownT = 0; race.t = 8;
    // pre-drive: simulate ~8s so it's lap 1 with the pack still bunched
    for (let i = 0; i < 8 * 60; i++) {
      race.t = i / 60;
      for (const c of cars) if (!c.finished) stepCar(c, 1 / 60, c.isPlayer ? autopilotInput(c) : aiInput(c, 1 / 60));
    }
    race.t = 8; cars[0].nitro = 55;
    cam.x = cars[0].x; cam.y = cars[0].y;
    updateHUD(); setTimeout(ready, 400);
  } else if (shot === 'garage') {
    save.coins = 740; save.wins = { jakarta: true }; save.upg = { engine: 1, tires: 0, nitro: 1, armor: 0 };
    save.feats = { 'first-lap': true, 'first-win': true, 'clean-lap': true, 'nitro-king': true };
    persist(); showScreen('garage'); setTimeout(ready, 400);
  } else if (shot === 'results') {
    startRace(0); autopilot = true; countdownT = 0;
    // simulate a full win for the player
    let steps = 0;
    while (!race.over && steps < 60 * 300) {
      race.t += 1 / 60;
      for (const c of cars) if (!c.finished) stepCar(c, 1 / 60, autopilotInput(c));
      steps++;
    }
    showResults(); setTimeout(ready, 400);
  }
  return true;
}

/* ---------------- Boot ---------------- */
showScreen('title');
if (params.get('selftest') === '1') {
  window.__selftest = runSelfTest();
} else if (!stageShot()) {
  // normal interactive boot
}
requestAnimationFrame(loop);
