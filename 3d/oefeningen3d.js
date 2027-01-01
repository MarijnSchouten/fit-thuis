// Zelfgemaakte 3D-bewegingen voor oefeningen die Mixamo niet heeft.
// Hoeken in graden (zie pose3d.js). Vuistregels:
//  - bot dat omlaag wijst (been, arm): x negatief = naar voren; x positief = naar achter
//  - bot dat omhoog wijst (romp, nek): x positief = naar voren buigen
//  - knie/elleboog buigen: kuit x positief, onderarm (hangend) x negatief
//  - z bij links: positief = naar buiten (zijwaarts heffen); rechts wordt gespiegeld
//  - root x -90 = op de rug liggen, +90 = op de buik
import { pose } from './pose3d.js';

const P = pose;
const sym = (o, s) => Object.assign({}, o, { sym: Object.assign({}, o.sym || {}, s) });
// herhaling: a -> b -> a
const rep = (a, b, hold = 0.12) => [[0, a], [hold, a], [0.45, b], [0.45 + hold, b], [0.95, a], [1, a]];
// afwisselend: a -> b -> a -> c -> a
const alt = (a, b, c) => [[0, a], [0.08, a], [0.25, b], [0.33, b], [0.5, a], [0.58, a], [0.75, c], [0.83, c], [1, a]];
// rondgang door een lijst houdingen
const loop = (...ps) => ps.map((p, i) => [i / ps.length, p]).concat([[1, ps[0]]]);

// --- veelgebruikte delen
const ARMS_FWD = { Arm: [-90, 0, 0], Fore: [0, 0, 0] };           // armen gestrekt naar voren
const COUNTER = { Arm: [-52, 0, 6], Fore: [-16, 0, 0], Hand: [20, 0, 0] };          // handen op aanrecht
const HIPS = { Arm: [10, 0, 30], Fore: [-60, 0, -110], Hand: [0, 0, 0] }; // handen in de zij
const CHEST = { Arm: [-25, 0, 15], Fore: [-110, 0, -40] };           // handen voor de borst
const HEAD = { Arm: [0, 0, 100], Fore: [0, 0, 150] };              // handen achter het hoofd
const BACK = { root: [-90, 0, 0] };                                  // op de rug
const KNEES_UP = { Thigh: [-55, 0, 4], Calf: [105, 0, 0], Foot: [-45, 0, 0] };
const FOURS = o => Object.assign({ root: [82, 0, 0], neck: [-25, 0, 0], head: [-10, 0, 0] }, o, {
  sym: Object.assign({ Thigh: [-90, 0, 3], Calf: [90, 0, 0], Foot: [40, 0, 0], Arm: [-86, 0, 4], Fore: [0, 0, 0], Hand: [-75, 0, 0] }, (o || {}).sym || {}) });

// voeten vast op de vloer (w = halve spreiding in m), bekken verschuift/kantelt; de knieën lossen het op (pose3d legIK)
const stance = ({ dx = 0, dz = 0, rx = 0, rz = 0, w = 0.03, low = 0.03 } = {}) =>
  ({ root: [rx, 0, rz], pos: [dx, -low, dz], feet: { l: [w, 0], r: [-w, 0] } });
// voeten op één lijn (midden), hiel tegen tenen: lijn(voorvoet-positie links, rechts) in m vooruit
const HW = 0.096, FL = 0.125;
const line = (lz, rz, ly = 0, ry = 0) => ({ feet: { l: [-HW, lz, ly], r: [HW, rz, ry] } });
// over een lijn lopen: voeten om en om, hiel tegen tenen; 3 passen vooruit (met heen-en-weer afspelen ook terug)
const lineWalk = A => {
  const off = -0.375, keys = []; let l = 0.125, r = -0.125;
  const at = (lz, rz, ly = 0, ry = 0, lean = 0) => mk(s(A), line(lz + off, rz + off, ly, ry),
    { pos: [0, -0.02, Math.max(lz, rz) - 0.1 + off], root: [0, 0, lean] });
  keys.push([0, at(l, r)]);
  for (let k = 0; k < 3; k++) {
    const t0 = 0.04 + k / 3 * 0.92, right = k % 2 === 0, from = right ? r : l, to = from + 0.5;
    keys.push([t0 + 0.04, at(l, r, 0, 0, right ? 2 : -2)]);
    if (right) { keys.push([t0 + 0.17, at(l, (from + to) / 2, 0, 0.09, 2)]); r = to; }
    else { keys.push([t0 + 0.17, at((from + to) / 2, r, 0.09, 0, -2)]); l = to; }
    keys.push([t0 + 0.3, at(l, r)]);
  }
  keys.push([1, at(l, r)]);
  return keys;
};
// koorddansen: alleen vooruit over de lijn (hiel steeds direct voor de tenen), aan het eind omdraaien en weer vooruit terug
// voeten in vloercoördinaten: [x, z] (x + = links, z + = voor), kijkrichting h in graden (+ = naar links draaien)
const lineWalkTurn = (A, steps = 4) => {
  const S = 0.25, z0 = -0.45, LAT = 0.085, FX = HW + 0.032; // FX: enkel zo dat de voeten echt op de lijn staan
  const rad = h => h * Math.PI / 180, fw = h => [Math.sin(rad(h)), Math.cos(rad(h))], lf = h => [Math.cos(rad(h)), -Math.sin(rad(h))];
  // l, r: [x, z, y, kanteling]; w: 0 = gewicht op rechts, 1 = op links
  // hiel omhoog (kanteling): enkel zo ver optillen dat de tenen op de vloer blijven en niet erdoor zakken
  const lift = f => (f[2] || 0) + 0.1 * Math.sin((f[3] || 0) * Math.PI / 180);
  const at = (l, r, h, w, lean = 0) => {
    const px = r[0] + (l[0] - r[0]) * w, pz = r[1] + (l[1] - r[1]) * w, f = fw(h);
    return mk(s(A), { root: [0, h, lean], pos: [px + 0.03 * f[0], -0.03, pz + 0.03 * f[1]],
      feet: { l: [l[0] - FX, l[1], lift(l), l[3] || 0, h], r: [r[0] + FX, r[1], lift(r), r[3] || 0, h] } });
  };
  const P = (c, h, side, along = 0) => { const f = fw(h), q = lf(h); return [c[0] + q[0] * side + f[0] * along, c[1] + q[1] * side + f[1] * along]; };
  const mid = (a, b, y, tilt = 0) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y, tilt];
  // één heen-tocht in richting h vanaf punt c: begint met voeten achter elkaar (links voor), eindigt met de voeten naast elkaar
  const leg = (c, h, t0, t1, out) => {
    let l = P(c, h, 0, S), r = P(c, h, 0, 0), sL = S, sR = 0; const dt = (t1 - t0) / (steps + 1.4);
    let t = t0;
    for (let k = 0; k < steps; k++) {
      const right = k % 2 === 0;
      if (right) { const to = sL + S, a = r; r = P(c, h, 0, to); sR = to;
        out.push([t + 0.25 * dt, at(l, a.concat(0, 25), h, 0.7, 2)]);
        out.push([t + 0.6 * dt, at(l, mid(a, r, 0.09, 10), h, 1, 2)]);
        out.push([t + dt, at(l, r, h, 0.35)]); }
      else { const to = sR + S, a = l; l = P(c, h, 0, to); sL = to;
        out.push([t + 0.25 * dt, at(a.concat(0, 25), r, h, 0.3, -2)]);
        out.push([t + 0.6 * dt, at(mid(a, l, 0.09, 10), r, h, 0, -2)]);
        out.push([t + dt, at(l, r, h, 0.65)]); }
      t += dt;
    }
    // achterste voet naast de voorste: klaar om te draaien
    const front = Math.max(sL, sR), C = P(c, h, 0, front), backIsR = sR < sL;
    const L2 = P(C, h, LAT, 0), R2 = P(C, h, -LAT, 0);
    if (backIsR) { out.push([t + 0.4 * dt, at(l, mid(r, R2, 0.07), h, 1)]); out.push([t + 0.7 * dt, at(l, R2, h, 0.6)]); out.push([t + 0.9 * dt, at(L2, R2, h, 0.5)]); }
    else { out.push([t + 0.4 * dt, at(mid(l, L2, 0.07), r, h, 0)]); out.push([t + 0.7 * dt, at(L2, r, h, 0.4)]); out.push([t + 0.9 * dt, at(L2, R2, h, 0.5)]); }
    return C;
  };
  // omdraaien op de plaats (180 graden) in kleine stapjes, eindigt met de linkervoet een halve stap voor in de nieuwe richting
  const turn = (C, h0, dir, t0, t1, out) => {
    const n = 4, dt = (t1 - t0) / (n + 1);
    for (let k = 1; k <= n; k++) {
      const h = h0 + dir * 180 * k / n, hp = h0 + dir * 180 * (k - 1) / n, liftL = (k % 2 === 1) === (dir > 0);
      const Lp = P(C, hp, LAT, 0), Rp = P(C, hp, -LAT, 0), L = P(C, h, LAT, 0), R = P(C, h, -LAT, 0), hm = (h + hp) / 2;
      const t = t0 + (k - 1) * dt;
      if (liftL) { out.push([t + 0.5 * dt, at(mid(Lp, L, 0.06), Rp.concat(0, 0), hm, 0.1)]); }
      else { out.push([t + 0.5 * dt, at(Lp.concat(0, 0), mid(Rp, R, 0.06), hm, 0.9)]); }
      out.push([t + dt, at(L, R, h, 0.5)]);
    }
    return h0 + dir * 180;
  };
  const out = [], c0 = [0, z0];
  out.push([0, at(P(c0, 0, 0, S), P(c0, 0, 0, 0), 0, 0.65)]);
  const C1 = leg(c0, 0, 0.02, 0.38, out);
  turn(C1, 0, 1, 0.38, 0.5, out);
  // terug: start met de voeten naast elkaar; linkervoet zet de eerste stap op de lijn
  const c1 = P(C1, 180, 0, 0);
  const back = [], C2s = leg(c1, 180, 0.52, 0.88, back);
  // overgang van naast elkaar naar achter elkaar (linkervoet voor) in de nieuwe richting
  const L0 = P(C1, 180, LAT, 0), R0 = P(C1, 180, -LAT, 0), Lf = P(c1, 180, 0, S), Rf = P(c1, 180, 0, 0);
  out.push([0.505, at(mid(L0, Lf, 0.07), R0, 180, 0)]); out.push([0.52, at(Lf, mid(R0, Rf, 0.05), 180, 0.7)]);
  out.push(...back);
  turn(C2s, 180, -1, 0.88, 0.97, out);
  const Le = P(C2s, 0, LAT, 0), Re = P(C2s, 0, -LAT, 0), Ls = P(c0, 0, 0, S), Rs = P(c0, 0, 0, 0);
  out.push([0.978, at(mid(Le, Ls, 0.07), Re, 0, 0)]); out.push([0.986, at(Ls, Re, 0, 0.6)]); out.push([0.993, at(Ls, mid(Re, Rs, 0.05), 0, 1)]);
  out.push([1, at(Ls, Rs, 0, 0.65)]);
  return out;
};
// gesloten kromme (Catmull-Rom) door punten, n stappen: voor ronde, vloeiende cirkelbewegingen
const ring = (pts, n) => [...Array(n).keys()].map(i => {
  const u = i / n * pts.length, k = Math.floor(u), t = u - k, P = j => pts[(j + pts.length) % pts.length];
  const [p0, p1, p2, p3] = [P(k - 1), P(k), P(k + 1), P(k + 2)];
  return p1.map((_, d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t * t * t));
});
const s = (...parts) => { const o = { sym: {} }; for (const p of parts) for (const k in p) o.sym[k] = p[k]; return o; };
const L = (o, side) => { const r = {}; for (const k in o) r[(side || 'l') + k] = o[k]; return r; };
const mir = v => [v[0], -v[1], -v[2]];
const R = o => { const r = {}; for (const k in o) r['r' + k] = mir(o[k]); return r; };
const mk = (...objs) => P(Object.assign({}, ...objs));
// armen gekruist voor de borst: onderarmen over elkaar tegen de borst, handen bij de andere schouder (rechterarm iets voor de linker)
const CROSS = { lArm: [-40, 0, -12], lFore: [-135, 0, -75], rArm: [-36, 0, 12], rFore: [-135, 0, 75], lHand: [0, 0, 0], rHand: [0, 0, 0] };
const sp = (x, y = 0, z = 0) => ({ spine: [x, y, z], spine1: [x, y, z], spine2: [x, y, z] });

// spiegel een pose-specificatie links <-> rechts (voor zijwaartse oefeningen)
const flip = o => {
  const r = {};
  for (const k in o) {
    const v = o[k];
    if (k === 'pos') r.pos = [-v[0], v[1], v[2]];
    else if (k === 'feet' || k === 'hands') {
      const f = x => x && [-x[0], ...x.slice(1)], q = {}; if (v.l) q.r = f(v.l); if (v.r) q.l = f(v.r); if (v.pole) q.pole = v.pole; r[k] = q;
      if (k === 'feet') { for (const sd of ['l', 'r']) if (q[sd] && q[sd][4]) q[sd][4] = -q[sd][4]; }
    } else if (k === 'sym' || k === 'palmDown' || k === 'g') r[k] = v;
    else if (/^[lr][A-Z]/.test(k)) r[(k[0] === 'l' ? 'r' : 'l') + k.slice(1)] = mir(v);
    else r[k] = mir(v);
  }
  return r;
};

// ---- lopen met voeten op vaste plekken (ook trap op en af, omdraaien)
// voet = { x, z, y, yaw } in m/graden in modelruimte (x = links, z = voor, y = hoogte boven de vloer); 0-stand: voeten op x = ±F0X
const F0X = 0.117, F0Z = -0.015, R0Y = 0.895;
const rad = d => d * Math.PI / 180;
const fwdOf = yaw => [Math.sin(rad(yaw)), Math.cos(rad(yaw))], latOf = yaw => [Math.cos(rad(yaw)), -Math.sin(rad(yaw))];
// houding uit de stand van beide voeten; o: { lift: {l,r}, pitch: {l,r}, lean, low, rail: { x, y(z), side, w } }
function walkPose(F, o = {}) {
  const yaw = (F.l.yaw + F.r.yaw) / 2, [fx, fz] = fwdOf(yaw), [lx, lz] = latOf(yaw);
  const px = (F.l.x + F.r.x) / 2, pz = (F.l.z + F.r.z) / 2 - 0.02 * fz, ground = (F.l.y + F.r.y) / 2;
  const foot = sd => { const f = F[sd], lift = (o.lift || {})[sd] || 0; return [f.x - (sd === 'l' ? F0X : -F0X), f.z - F0Z, f.y + lift, (o.pitch || {})[sd] || 0, f.yaw]; };
  // armzwaai: tegengesteld aan het been dat voor staat
  const lead = ((F.l.x - F.r.x) * fx + (F.l.z - F.r.z) * fz);
  const hand = (sd, sg) => {
    const sw = -sg * lead * (o.swing || 0.35), side = sg * 0.25;
    let t = [px + side * lx + (0.04 + sw) * fx, R0Y + ground - 0.03 - (o.low || 0) - 0.02 + (o.swing ? 0.03 + 0.5 * Math.max(0, sw) + 0.25 * Math.max(0, -sw) : 0), pz + side * lz + (0.04 + sw) * fz];
    const r = o.rail;
    if (r && r.side === sd && r.w > 0) {
      const hz = pz + 0.18 * fz, rt = [r.x, r.y(hz) + 0.02, hz];
      t = t.map((v, i) => v + (rt[i] - v) * r.w);
    }
    // naar de hand-IK-ruimte: t.o.v. de vloer tussen de voeten in rust
    return [t[0], t[1], t[2] - F0Z];
  };
  // ellebogen wijzen naar achter en iets naar buiten, ook als het lichaam gedraaid staat (pole draait mee met de looprichting)
  const elb = sg => [sg * 0.3 * lx - fx, 0, sg * 0.3 * lz - fz];
  // bekken zakt zoveel als de paslengte vraagt (benen bijna gestrekt)
  // bekken zo hoog als beide (niet-zwaaiende) benen toelaten: heup binnen beenlengte van elke enkel
  const Lg = 0.775, lifted = o.lift || {};
  let py = R0Y + ground - 0.012;
  for (const sd of ['l', 'r']) {
    if (lifted[sd]) continue;
    const f = F[sd], hx = px + (sd === 'l' ? 0.09 : -0.09) * lx, hz = pz + (sd === 'l' ? 0.09 : -0.09) * lz, h2 = (f.x - hx) ** 2 + (f.z - hz) ** 2;
    py = Math.min(py, f.y + 0.1 + Math.sqrt(Math.max(0, Lg * Lg - h2)));
  }
  return mk({ root: [o.lean || 3, yaw, 0], neck: [-(o.lean || 3) * 0.6, 0, 0], pos: [px, py - R0Y - (o.low || 0), pz],
    feet: { l: foot('l'), r: foot('r') }, hands: { l: hand('l', 1), r: hand('r', -1), pole: elb(1), poleR: elb(-1) } });
}
// een reeks passen: ops = [{ step: 'l'|'r', to: {x,z,y,yaw}, t }, { wait: t }]; geeft [tijd, pose]-paren in seconden
function walkSeq(F0, ops, o = {}) {
  let F = { l: { ...F0.l }, r: { ...F0.r } }, t = 0; const out = [[0, walkPose(F, o.at ? o.at(F) : o)]];
  const opt = FF => (o.at ? o.at(FF) : o);
  for (const op of ops) {
    if (op.wait) { t += op.wait; out.push([t, walkPose(F, opt(F))]); continue; }
    const sd = op.step, a = F[sd], b = { ...a, ...op.to }, up = Math.max(0, b.y - a.y), dur = op.t || 0.6;
    // omhoog: eerst de voet optillen, dan pas naar voren (niet door de tree); omlaag: eerst naar voren, dan zakken
    const down = Math.max(0, a.y - b.y);
    const hor = u => (up ? u * u : down ? 1 - (1 - u) ** 2 : u), ver = u => (up ? Math.min(1, u * 1.6) : down ? Math.max(0, (u - 0.375) / 0.625) : u);
    const at = u => { const h = hor(u), v = ver(u); return { x: a.x + (b.x - a.x) * h, z: a.z + (b.z - a.z) * h, y: a.y + (b.y - a.y) * v, yaw: a.yaw + (b.yaw - a.yaw) * h }; };
    for (const [u, lift, pitch] of [[0.15, 0.03, 18], [0.4, 0.09 + up * 0.25, 10], [0.7, 0.07 + up * 0.15, -4], [1, 0, 0]]) {
      const G = { ...F, [sd]: at(u) };
      out.push([t + dur * u, walkPose(G, { ...opt(G), lift: { [sd]: lift }, pitch: { [sd]: pitch } })]);
    }
    F = { ...F, [sd]: b }; t += dur;
  }
  return { keys: out, F, t };
}

export const EX3D = {
  // armen ontspannen langs het lichaam; hielen omhoog, de tenen blijven op hun plek (voet draait om de bal van de voet)
  kuit: { dur: 3.2, view: 'side', floor: false, keys: (() => {
    const A = s({ Arm: [0, 0, 5], Fore: [-6, 0, 0] });
    const down = mk(A, { pos: [0, -0.008, 0], feet: { l: [0, 0], r: [0, 0] } });
    const up = mk(A, { pos: [0, 0.058, 0.035], feet: { l: [0, 0.086, 0.066, 38], r: [0, 0.086, 0.066, 38] }, sym: { Arm: [0, 0, 5], Fore: [-6, 0, 0], Toe: [-38, 0, 0] } });
    return rep(down, up);
  })() },

  zijbeen: { dur: 3.6, view: 'front', keys: rep(
    mk(s(HIPS)),
    mk(s(HIPS), { pos: [-0.06, 0, 0], root: [0, 0, 6], spine: [0, 0, 5], spine1: [0, 0, 4], neck: [0, 0, -7], head: [0, 0, -4], lThigh: [0, 0, 32], rThigh: [0, 0, -6], rFoot: [0, 0, 6], lFoot: [0, 0, -10] })) },

  // been naar achter; handen houden de leuning van een stoel vast, het staande been blijft op zijn plek
  achterbeen: { dur: 3.6, props: ['chairback-front'], view: 'side', floor: false, keys: (() => {
    const H = { hands: { l: [0.19, 1.0, 0.25], r: [-0.19, 1.0, 0.25], pole: [0.5, -0.3, -1] } };
    return rep(mk(H, { pos: [0, -0.012, 0], feet: { l: [0, 0], r: [0, 0] } }),
      mk(H, { pos: [0, -0.02, -0.05], root: [12, 0, 0], spine: [-4, 0, 0], neck: [-6, 0, 0], feet: { r: [0, 0] }, lThigh: [38, 0, 0], lCalf: [8, 0, 0], lFoot: [20, 0, 0] }));
  })() },

  // uitvalspas: stap naar voren, achterste knie zakt (hiel van de achterste voet omhoog, bal blijft staan), terugstappen; daarna het andere been.
  // de voeten staan vast waar ze neerkomen
  uitval: { dur: 10, view: 'side', floor: false, keys: (() => {
    const H = { sym: { Arm: [0, 0, 6], Fore: [-10, 0, 0] } }, Z = 0.8;
    const stand = Object.assign({}, H, { pos: [0, -0.012, 0], feet: { l: [0, 0], r: [0, 0] } });
    const lift = Object.assign({}, H, { pos: [0, -0.025, 0.13], feet: { l: [0, 0.4, 0.09, 12], r: [0, 0] } });
    const plant = Object.assign({}, H, { pos: [0, -0.08, 0.38], feet: { l: [0, Z, 0], r: [0, 0.078, 0.063, 35] }, rToe: [-35, 0, 0] });
    const low = Object.assign({}, H, { pos: [0, -0.33, 0.4], root: [4, 0, 0], neck: [-4, 0, 0], feet: { l: [0, Z, 0], r: [0, 0.149, 0.074, 60] }, rToe: [-60, 0, 0] });
    const seq = [stand, lift, plant, low, low, plant, lift, stand];
    const T = [0, 0.05, 0.11, 0.2, 0.26, 0.35, 0.41, 0.47];
    const keys = [];
    T.forEach((t, i) => keys.push([t, mk(seq[i])]));
    T.forEach((t, i) => keys.push([t + 0.5, mk(flip(seq[i]))]));
    keys.push([1, mk(stand)]);
    return keys;
  })() },

  // stappen vooruit en achteruit (vervangt snelwandelen in huis): links, rechts, bijsluiten naar voren; rechts, links, bijsluiten terug.
  // stevig tempo met armzwaai; de voeten staan vast waar ze neerkomen
  wandelen: { smooth: true, view: 'side', floor: false, ...(() => {
    const W = 0.1, ft = (x, z) => ({ x, z, y: 0, yaw: 0 }), Z0 = -0.04, P = 0.34, t = 0.55;
    const w = walkSeq({ l: ft(W, Z0), r: ft(-W, Z0) }, [{ wait: 0.15 },
      { step: 'l', to: ft(W, Z0 + P), t }, { step: 'r', to: ft(-W, Z0 + 2 * P), t }, { step: 'l', to: ft(W, Z0 + 2 * P), t }, { wait: 0.15 },
      { step: 'r', to: ft(-W, Z0 + P), t }, { step: 'l', to: ft(W, Z0), t }, { step: 'r', to: ft(-W, Z0), t }, { wait: 0.15 }], { lean: 4, swing: 0.95 });
    return { dur: w.t, keys: w.keys.map(([tt, p]) => [tt / w.t, p]) };
  })() },

  // step-up op een traptree (18 cm): links op, rechts bij, rechts terug, links terug; elke voet staat vast waar hij neerkomt
  step: { smooth: true, props: ['step'], view: 'side', floor: false, ...(() => {
    const W = 0.1, ft = (x, z, y = 0) => ({ x, z, y, yaw: 0 }), Z0 = -0.04, Z1 = 0.36, H = 0.18;
    const w = walkSeq({ l: ft(W, Z0), r: ft(-W, Z0) }, [{ wait: 0.25 },
      { step: 'l', to: ft(W, Z1, H), t: 0.9 }, { step: 'r', to: ft(-W, Z1, H), t: 0.9 }, { wait: 0.3 },
      { step: 'r', to: ft(-W, Z0, 0), t: 0.9 }, { step: 'l', to: ft(W, Z0, 0), t: 0.9 }, { wait: 0.25 }], { at: F => ({ lean: F.l.y !== F.r.y ? 7 : 3 }) });
    return { dur: w.t, keys: w.keys.map(([t, p]) => [t / w.t, p]) };
  })() },

  // bruggetje: schouders en voeten blijven op de mat (voeten plat, hakken op de mat), het bekken gaat omhoog
  brug: { dur: 4, props: ['mat'], view: 'side', floor: false, keys: (() => {
    const F = { feet: { l: [-0.005, 0.47, 0.014], r: [0.005, 0.47, 0.014] } }, A = s({ Arm: [0, 0, 12] });
    return rep(mk(BACK, A, F, { pos: [0, -0.737, 0] }),
      mk({ root: [-125, 0, 0], spine: [10, 0, 0], spine1: [10, 0, 0], spine2: [10, 0, 0], pos: [0, -0.571, -0.03] }, A, F));
  })() },

  druk: { dur: 3.6, view: 'front', bottles: true, keys: rep(
    mk(s({ Arm: [0, 0, 80], Fore: [0, 0, 95], Hand: [0, 0, 0], Clav: [0, 0, 6] })),
    mk(s({ Arm: [0, 0, 150], Fore: [0, 0, 12], Clav: [0, 0, 22] }))) },

  // rechtop; handen draaien een ronde cirkel naast het lichaam (zijaanzicht, kijkend naar rechts: tegen de klok in):
  // onder -> van je af naar voren -> omhoog -> naar je toe -> omlaag (Marijn 5-12); flessen met de dop naar boven
  roei: { smooth: true, dur: 3.6, view: 'side', bottles: true, bottleUp: true, keys: loop(...ring([[12, -45], [-25, -15], [-60, -10], [-80, -45], [-30, -130], [20, -100]], 24)
    .map(([a, f]) => mk(s({ Arm: [a, 0, 10], Fore: [f, 0, 0] })))) },

  // stoel op zithoogte; handen op de voorrand, voeten vast; armen strekken duwt het lichaam omhoog
  dip: { dur: 3.6, props: ['chair-behind'], view: 'side', keys: rep(
    mk(s({ Arm: [15, 0, -6], Fore: [-5, 0, 0], Hand: [-80, 0, 0] }), { pos: [0, -0.39, 0], palmDown: 1, feet: { l: [0, 0.5], r: [0, 0.5] } }),
    mk(s({ Arm: [55, 0, -10], Fore: [-80, 0, 0], Hand: [-80, 0, 0] }), { root: [20, 0, 0], neck: [-12, 0, 0], head: [-6, 0, 0], pos: [0, -0.57, -0.05], palmDown: 1, feet: { l: [0, 0.5], r: [0, 0.5] } })) },

  schouderblad: { dur: 3, view: 'quarter', keys: rep(
    mk(s({ Arm: [-10, 0, 10], Fore: [-90, 0, 0] })),
    mk(s({ Arm: [30, 0, 14], Fore: [-90, 0, 0], Clav: [0, 14, 0] }), { spine2: [-4, 0, 0] })) },

  knieheffen: { dur: 3.2, view: 'side', keys: alt(
    mk(s(HIPS)),
    mk(s(HIPS), { lThigh: [-92, 0, 2], lCalf: [92, 0, 0], lFoot: [10, 0, 0] }),
    mk(s(HIPS), { rThigh: [-92, 0, -2], rCalf: [92, 0, 0], rFoot: [10, 0, 0] })) },

  nek: { dur: 6, view: 'front', keys: alt(
    mk(),
    mk({ neck: [0, 18, 0], head: [0, 22, 0] }),
    mk({ neck: [0, -18, 0], head: [0, -22, 0] })) },

  jack: { dur: 2.4, view: 'front', keys: [
    [0, mk()], [0.12, mk(s({ Thigh: [-8, 0, 0], Calf: [16, 0, 0], Foot: [-8, 0, 0] }))],
    [0.27, mk(s({ Arm: [0, 0, 90], Fore: [0, 0, 0], Thigh: [0, 0, 8], Foot: [0, 0, -8] }), { g: 0.07 })],
    [0.42, mk(s({ Arm: [0, 0, 165], Fore: [0, 0, 5], Thigh: [-8, 0, 14], Calf: [16, 0, 0], Foot: [-8, 0, -14] }))],
    [0.55, mk(s({ Arm: [0, 0, 165], Fore: [0, 0, 5], Thigh: [0, 0, 14], Foot: [0, 0, -14] }))],
    [0.7, mk(s({ Arm: [0, 0, 90], Fore: [0, 0, 0], Thigh: [0, 0, 8], Foot: [0, 0, -8] }), { g: 0.07 })],
    [0.85, mk(s({ Thigh: [-8, 0, 0], Calf: [16, 0, 0], Foot: [-8, 0, 0] }))], [1, mk()]] },

  // vloeiend draaien vanuit de romp, bekken en voeten stil, handen dicht tegen de borst
  draaien: { smooth: true, dur: 5, view: 'front', keys: loop(...[...Array(16).keys()].map(i => {
    const r = Math.sin(i * Math.PI / 8);
    return mk(s({ Arm: [-80, 0, 14], Fore: [0, 0, -95], Hand: [0, 0, 0] }), sp(0, 16 * r, 0), { neck: [0, 6 * r, 0], feet: { l: [0.03, 0], r: [-0.03, 0] } });
  })) },

  // op één been staan: gewicht verplaatsen, knie omhoog, rustig balanceren; standvoet plat
  // één kant (staan op rechts); halverwege de oefening spiegelt de app de figuur naar de andere kant
  eenbeen: { smooth: true, dur: 5, view: 'front', keys: (() => {
    const A = s({ Arm: [0, 0, 18], Fore: [-15, 0, 0] });
    const st = (dx, lf, rf, sw = 0) => mk(A, { pos: [dx, -0.02, 0], root: [0, 0, sw], spine: [0, 0, -sw], feet: { l: lf, r: rf } });
    const UP = [-0.05, 0.2, 0.38], up = sw => st(-0.08, UP, [-0.02, 0, 0], sw); // de voet blijft de hele tijd van de grond
    return [[0, up(0)], [0.25, up(1.5)], [0.5, up(0)], [0.75, up(-1.5)], [1, up(0)]];
  })() },

  kever: { dur: 4.4, props: ['mat'], view: 'side', keys: alt(
    mk(BACK, s({ Thigh: [-90, 0, 4], Calf: [90, 0, 0], Foot: [-10, 0, 0], Arm: [-90, 0, 4], Fore: [0, 0, 0] })),
    mk(BACK, s({ Thigh: [-90, 0, 4], Calf: [90, 0, 0], Foot: [-10, 0, 0], Arm: [-90, 0, 4], Fore: [0, 0, 0] }),
      { lArm: [-175, 0, 4], rThigh: [-18, 0, -4], rCalf: [6, 0, 0] }),
    mk(BACK, s({ Thigh: [-90, 0, 4], Calf: [90, 0, 0], Foot: [-10, 0, 0], Arm: [-90, 0, 4], Fore: [0, 0, 0] }),
      { rArm: [-175, 0, -4], lThigh: [-18, 0, 4], lCalf: [6, 0, 0] })) },

  vogelhond: { dur: 4.4, props: ['mat'], view: 'side', keys: alt(
    mk(FOURS()),
    mk(FOURS(), { lArm: [-175, 0, 4], lHand: [0, 0, 0], rThigh: [0, 0, -3], rCalf: [6, 0, 0], neck: [-30, 0, 0] }),
    mk(FOURS(), { rArm: [-175, 0, -4], rHand: [0, 0, 0], lThigh: [0, 0, 3], lCalf: [6, 0, 0], neck: [-30, 0, 0] })) },

  // rustig naar links en rechts buigen; hand glijdt langs het been, voeten blijven staan
  zijbuig: { smooth: true, dur: 7, view: 'front', keys: loop(...[...Array(16).keys()].map(i => {
    const r = Math.sin(i * Math.PI / 8);
    return mk(sp(0, 0, 9 * r), { neck: [0, 0, 3 * r], root: [0, 0, 2 * r], pos: [-0.03 * r, -0.01, 0],
      lArm: [0, 0, 4 - 14 * r], rArm: [0, 0, -4 - 14 * r], lFore: [-10, 0, 0], rFore: [-10, 0, 0],
      feet: { l: [0.05, 0], r: [-0.05, 0] } });
  })) },

  beenheffen: { dur: 4, props: ['mat'], view: 'side', keys: rep(
    mk(BACK, s({ Arm: [0, 0, 12], Foot: [10, 0, 0] })),
    mk(BACK, s({ Arm: [0, 0, 12], Thigh: [-72, 0, 2], Foot: [10, 0, 0] }))) },

  // hielen naar billen: afwisselend de hiel helemaal naar de bil
  hielen: { smooth: true, dur: 2.6, view: 'side', keys: loop(...[...Array(16).keys()].map(i => {
    const r = Math.sin(i * Math.PI / 8), L = Math.max(0, r), R = Math.max(0, -r);
    return mk(s({ Fore: [-80, 0, 0] }), {
      // knie blijft onder de heup (bovenbeen recht omlaag), het onderbeen klapt helemaal dicht: hiel tikt tegen de bil
      lThigh: [-8 * L, 0, 0], lCalf: [148 * L, 0, 0], lFoot: [30 * L, 0, 0],
      rThigh: [-8 * R, 0, 0], rCalf: [148 * R, 0, 0], rFoot: [30 * R, 0, 0],
      lArm: [-10 + 28 * r, 0, 4], rArm: [-10 - 28 * r, 0, -4] });
  })) },

  knieelleboog: { dur: 2.4, view: 'quarter', keys: alt(
    mk(s(HEAD)),
    // kruislings: linkerknie naar rechterelleboog en andersom (romp draait en buigt naar de knie)
    mk(s(HEAD), sp(13, 15, 6), { neck: [-12, -14, 0], lThigh: [-95, 0, -20], lCalf: [100, 0, 0] }),
    mk(s(HEAD), sp(13, -15, -6), { neck: [-12, 14, 0], rThigh: [-95, 0, 20], rCalf: [100, 0, 0] })) },

  // handen en de voet van het gestrekte been blijven op de grond; de knie komt naar de borst zonder de vloer te raken
  mountain: { smooth: true, dur: 2.6, props: ['mat'], view: 'side', floor: false, keys: (() => {
    // plankhouding met het bekken iets hoger (ruimte voor de knie): handen en voeten met IK op de mat; de knie komt naar de borst en de voet blijft boven de mat
    const pole = [0.6, 0, -1], HD = { l: [0.25, 0.042, 0.4], r: [-0.25, 0.042, 0.4], pole };
    const ZB = -0.84, back = sd => [sd === 'l' ? -0.02 : 0.02, ZB, 0.0, 110];
    const B = (l, r) => mk({ root: [82, 0, 0], neck: [-28, 0, 0], pos: [0, -0.4, -0.125], kneeMin: 0.075, palmDown: 1, hands: HD, feet: { l, r } }, s({ Toe: [-50, 0, 0] }));
    const swing = (sd, u) => { // u: 0 achter -> 1 knie bij de borst
      const z = ZB + 0.76 * u, y = 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 0.09 * u, pt = 110 - 80 * u;
      return [sd === 'l' ? -0.02 : 0.02, z, y, pt];
    };
    const keys = [], N = 6;
    for (let k = 0; k <= N; k++) { const u = Math.sin(Math.PI * k / N); keys.push([0.5 * k / N, B(swing('l', u), back('r'))]); }
    for (let k = 1; k <= N; k++) { const u = Math.sin(Math.PI * k / N); keys.push([0.5 + 0.5 * k / N, B(back('l'), swing('r', u))]); }
    return keys;
  })() },

  koord: { smooth: true, dur: 11, zoom: 1.2, props: ['line'], view: 'quarter', keys: lineWalkTurn({ Arm: [0, 0, 70] }) },

  // tandemlopen: hiel steeds tegen de punt van de andere schoen, armen iets uit voor de balans
  // tandemstand: voeten precies achter elkaar en stilstaan (alleen klein balanceren); linkervoet voor.
  // halverwege de oefening spiegelt de app de figuur: dan staat de rechtervoet voor
  tandem: { smooth: true, dur: 5, view: 'quarter', keys: (() => {
    const A = s({ Arm: [0, 0, 22], Fore: [-15, 0, 0] }), lz = 0.125;
    const at = (rz, ry = 0, sway = 0) => mk(A, line(lz, rz, 0, ry),
      { pos: [0.012 * sway, -0.02, (lz + rz) / 2 + 0.02], root: [0, 0, -1.5 * sway] });
    const hold = (t0, t1, rz, out) => { for (let k = 0; k <= 4; k++) out.push([t0 + (t1 - t0) * k / 4, at(rz, 0, [0, 1, 0, -1, 0][k])]); };
    const out = [];
    hold(0, 1, -lz, out);
    return out;
  })() },

  // gewicht verplaatsen: eerst van voet naar voet (links, rechts), daarna met één voet voor: naar de voorste voet en terug
  verplaatsen: { smooth: true, dur: 11, view: 'quarter', keys: (() => {
    const W = 0.13, Z = 0.3, h = s(HIPS);
    const C = mk(h, stance({ w: W, low: 0.03 }));
    const Lft = mk(h, stance({ dx: 0.15, rz: -3, w: W, low: 0.06 }), { spine: [0, 0, -4] });
    const Rgt = mk(h, stance({ dx: -0.15, rz: 3, w: W, low: 0.06 }), { spine: [0, 0, 4] });
    // linkervoet voor: gewicht naar de voorste en weer naar de achterste voet
    const split = (z, y, pz, px = 0, rx = 0, hiel = 0) => mk(h, { pos: [px, -0.06, pz], root: [rx, 0, 0], feet: { l: [W, z, y], r: [-W, 0.07 * Math.sin(hiel * Math.PI / 180), 0.13 * Math.sin(hiel * Math.PI / 180), hiel] } });
    const stap = split(Z / 2, 0.06, 0.03, -0.08), mid = split(Z, 0, 0.13), Fwd = split(Z, 0, 0.24, 0.02, 2, 14), Bck = split(Z, 0, 0.03, -0.02, -1);
    return [[0, C], [0.03, C], [0.1, Lft], [0.14, Lft], [0.2, C], [0.26, Rgt], [0.3, Rgt], [0.36, mk(h, stance({ dx: -0.08, w: W, low: 0.05 }))], [0.4, stap], [0.45, mid],
      [0.52, Fwd], [0.57, Fwd], [0.65, Bck], [0.69, Bck], [0.77, Fwd], [0.82, Fwd], [0.89, Bck], [0.94, stap], [1, C]];
  })() },

  // klok-reiken: staan op één been (licht gebogen), handen in de zij; de andere voet tikt met de tenen de grond aan
  // op de cijfers van een klok rond het midden tussen de voeten (12 voor, 9 opzij, 6 achter) en zweeft tussen de tikken net boven de vloer
  klok: { smooth: true, dur: 9, view: 'quarter', keys: (() => {
    const R = 0.4, GAP = HW, TOE = 0.008;
    // tikplek (graden vanaf voren, naar links) -> linkervoet t.o.v. ruststand; kanteling: hiel omhoog zodat alleen de tenen tikken
    const spot = a => { const t = a * Math.PI / 180; return [R * Math.sin(t) - GAP, R * Math.cos(t)]; };
    const tilt = a => 12 + 30 * (1 - Math.cos(a * Math.PI / 180)) / 2, yaw = a => 18 * Math.sin(a * Math.PI / 180);
    const reach = a => 0.5 + 0.5 * Math.abs(Math.cos(a * Math.PI / 180)); // voor/achter verder door de knie dan opzij
    const at = (lf, a, deep) => mk(flip(Object.assign(s(HIPS), {
      pos: [-0.075, -0.03 - 0.05 * deep, -0.03 * Math.cos(a * Math.PI / 180) * deep],
      root: [10 * deep * Math.max(0, -Math.cos(a * Math.PI / 180)) - 3 * deep * Math.max(0, Math.cos(a * Math.PI / 180)), 0, -3 * deep],
      spine: [6 * deep * Math.max(0, -Math.cos(a * Math.PI / 180)) - 4 * deep * Math.max(0, Math.cos(a * Math.PI / 180)), 0, 2], neck: [-4 * deep * Math.max(0, -Math.cos(a * Math.PI / 180)), 0, 0],
      feet: { l: lf, r: [0, 0] } }))); // gespiegeld: staan op links, de rechtervoet tikt (aan de kant van de camera)
    const home = [-0.03, 0.02, 0.1, 10, 0];
    const tap = a => { const [x, z] = spot(a); return [x, z, TOE + 0.24 * (1 - Math.cos(tilt(a) * Math.PI / 180)) + 0.02 * Math.sin(a * Math.PI / 180) + 0.006 * Math.max(0, Math.cos(a * Math.PI / 180)), tilt(a), yaw(a)]; };
    const hover = (a, b) => { // tussen twee tikken: voet iets naar binnen en omhoog
      const p = tap(a), q = tap(b), m = (a + b) / 2, [x, z] = spot(m);
      return [0.7 * x + 0.3 * home[0], 0.7 * z + 0.3 * home[1], 0.12, (p[3] + q[3]) / 2, (p[4] + q[4]) / 2];
    };
    const order = [0, 45, 90, 135, 180], keys = [], n = order.length, T = 0.86 / n;
    keys.push([0, at(home, 0, 0)]);
    let prev = null;
    order.forEach((a, i) => {
      const t0 = 0.06 + i * T;
      if (prev === null) keys.push([t0, at([...tap(a).slice(0, 2), 0.06, tilt(a), yaw(a)].map((v, k) => k < 2 ? (v + home[k]) / 2 : v), a, 0.5)]);
      else keys.push([t0, at(hover(prev, a), (prev + a) / 2, 0.45)]);
      keys.push([t0 + 0.42 * T, at(tap(a), a, reach(a))]);
      keys.push([t0 + 0.62 * T, at(tap(a), a, reach(a))]);
      keys.push([t0 + 0.82 * T, at([...tap(a).slice(0, 2), 0.06, tilt(a), yaw(a)], a, 0.8 * reach(a))]);
      prev = a;
    });
    keys.push([0.95, at(home, 0, 0)]);
    keys.push([1, at(home, 0, 0)]);
    return keys;
  })() },

  schouderrol: { dur: 2.6, view: 'quarter', keys: loop(
    mk(),
    mk(s({ Clav: [0, -14, 4] })),
    mk(s({ Clav: [0, 0, 22] })),
    mk(s({ Clav: [0, 16, 6] }))) },

  // armcirkels: armen gestrekt zijwaarts op schouderhoogte, kleine cirkels vanuit de schouders (naar voren, omhoog, terug, omlaag)
  // twee rondjes naar voren, dan twee rondjes naar achteren
  armcirkel: { smooth: true, dur: 9.6, view: 'quarter', keys: loop(...[...Array(64).keys()].map(i => {
    const t = (i < 32 ? i : 64 - i) * Math.PI / 8;
    return mk(s({ Arm: [0, -14 * Math.cos(t), 86 + 14 * Math.sin(t)], Fore: [0, 0, 0], Hand: [0, 0, 0] }));
  })) },

  heup: { smooth: true, dur: 4.8, view: 'quarter', keys: loop(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const t = i * Math.PI / 4, c = Math.cos(t), n = Math.sin(t);
    // handen op de heupen: ze gaan mee met het bekken
    const dx = 0.2 * c, dz = 0.15 * n, hy = 0.93;
    return mk(stance({ dx, dz, rx: -16 * n, rz: 16 * c, w: 0.08, low: 0.075 }), { spine: [10 * n, 0, -12 * c], spine1: [6 * n, 0, -8 * c],
      hands: { l: [0.2 + dx * 0.9, hy - 0.012 * c, -0.01 + dz * 0.9], r: [-0.2 + dx * 0.9, hy + 0.012 * c, -0.01 + dz * 0.9], pole: [1, 0, -0.7] } });
  })) },

  // hamstringrek zittend: één been gestrekt met de hiel op de grond (tenen omhoog), met rechte rug voorover
  // (linkerbeen; halverwege de oefening spiegelt de app de figuur naar het andere been)
  hamstring: { dur: 6, props: ['chair-seat'], view: 'side', floor: false, keys: (() => {
    const seat = { pos: [0, -0.385, 0] }, bent = [0.02, 0.4];
    const both = { ...seat, feet: { l: bent, r: [-0.02, 0.4] }, sym: { Arm: [-30, 0, 6], Fore: [-30, 0, 0] } };
    const half = { ...seat, feet: { l: [0.0, 0.58, 0.06, -10], r: [-0.02, 0.4] }, sym: { Arm: [-30, 0, 6], Fore: [-30, 0, 0] } };
    const out = { ...seat, feet: { l: [0.0, 0.64, -0.012, -32], r: [-0.02, 0.4] }, sym: { Arm: [-32, 0, 6], Fore: [-30, 0, 0] } };
    const lean = { ...out, ...sp(14, 0, 0), neck: [-14, 0, 0], sym: { Arm: [-62, 0, 6], Fore: [-10, 0, 0] } };
    const seq = [both, half, out, lean, lean, out, half];
    const T = [0, 0.04, 0.08, 0.16, 0.36, 0.42, 0.46];
    const keys = [];
    T.forEach((t, i) => keys.push([t * 2, mk(seq[i])]));
    keys.push([1, mk(both)]);
    return keys;
  })() },

  // voorste been gebogen, achterste been gestrekt; beide voeten blijven plat op de grond, handen tegen de muur
  kuitrek: { dur: 5, props: ['wall'], view: 'side', keys: (KH => rep(
    // handen staan vast tegen de muur (hand-IK), alleen de ellebogen buigen als het lichaam naar de muur leunt
    mk({ root: [8, 0, 0], pos: [0, -0.03, 0.02], feet: { l: [0, 0.3], r: [0, -0.32] }, hands: KH }, s({ Hand: [-70, 0, 0] })),
    mk({ root: [14, 0, 0], pos: [0, -0.07, 0.1], feet: { l: [0, 0.3], r: [0, -0.32] }, hands: KH }, s({ Hand: [-70, 0, 0] })), 0.08))({ l: [0.21, 1.3, 0.56], r: [-0.21, 1.3, 0.56], pole: [0.7, -0.4, -1] }) },

  // linkerbeen (halverwege de oefening spiegelt de app de figuur naar het rechterbeen); staand been en bekken staan stil,
  // de knie buigt eerst (voet recht omhoog), dan pakt de hand de enkel
  bovenbeen: { dur: 5.5, view: 'side', floor: false, keys: (() => {
    const B = { pos: [0, -0.005, 0], feet: { r: [0, 0] } }, PO = [0.4, 0, -1];
    // de hand pakt het onderbeen aan de buitenkant, net boven de enkel (hand-IK)
    const HG = { hands: { l: [0.168, 0.8, -0.13], r: [-0.576, 1.028, 0.118], pole: PO } };
    const b = { ...B, ...HG, rArm: [-10, 0, -35], rFore: [-10, 0, 0], lThigh: [6, 0, 0], lCalf: [150, 0, 0], lFoot: [40, 0, 0], lArm: [18, 0, -20], lFore: [-5, 0, 0] };
    // rekken is vasthouden: de figuur blijft staan en ademt rustig
    const adem = { ...b, spine2: [-2, 0, 0], neck: [1, 0, 0] };
    return [[0, mk(b)], [0.45, mk(adem)], [0.55, mk(adem)], [1, mk(b)]];
  })() },

  borst: { dur: 4.4, view: 'side', keys: rep( // handen gevouwen achter de rug, borst naar voren en handen iets omhoog
    mk({ hands: { l: [0.035, 0.84, -0.2], r: [-0.035, 0.84, -0.2], pole: [1, 0, -0.6] } }),
    mk(s({ Clav: [0, 14, 0] }), { hands: { l: [0.035, 0.9, -0.33], r: [-0.035, 0.9, -0.33], pole: [1, 0, -0.6] }, spine2: [-8, 0, 0], neck: [-6, 0, 0] }), 0.1) },

  katkoe: { dur: 5, props: ['mat'], view: 'side', keys: rep(
    mk(FOURS({ sym: { Thigh: [-104, 0, 3] }, root: [96, 0, 0], spine: [-9, 0, 0], spine1: [-9, 0, 0], spine2: [4, 0, 0], neck: [-40, 0, 0] })),
    mk(FOURS({ sym: { Thigh: [-78, 0, 3] }, root: [70, 0, 0], spine: [9, 0, 0], spine1: [9, 0, 0], spine2: [-6, 0, 0], neck: [10, 0, 0], head: [10, 0, 0] })), 0.12) },

  // ---- nieuwe oefeningen (dec 2026)
  // bicepscurl: ellebogen blijven langs het lichaam, flessen naar de schouders
  curl: { dur: 3.4, view: 'side', bottles: true, keys: rep(
    mk(s({ Arm: [-4, 0, 6], Fore: [-8, 0, 0] }), stance()),
    mk(s({ Arm: [-10, 0, 6], Fore: [-125, 0, 0], Hand: [-10, 0, 0] }), stance())) },

  // armen gestrekt naar voren tot schouderhoogte
  armheffen: { dur: 3.6, view: 'side', bottles: true, keys: rep(
    mk(s({ Arm: [-4, 0, 6], Fore: [-6, 0, 0] }), stance()),
    mk(s({ Arm: [-88, 0, 8], Fore: [-4, 0, 0], Clav: [0, 0, 4] }), stance())) },

  // rug tegen de muur, voeten vast; zakken tot de knieën haaks staan, blijven zitten, weer omhoog
  // muurzit: rug tegen de muur, knieën haaks, en blijven zitten; alleen rustig doorademen (borst zakt en rijst iets)
  muurzit: { smooth: true, dur: 5, props: ['wall-back'], view: 'side', floor: false, keys: (() => {
    const A = s({ Arm: [-6, 0, 8], Fore: [-12, 0, 0] }), F = { feet: { l: [0.02, 0.46], r: [-0.02, 0.46] } };
    const sit = mk(A, F, { pos: [0, -0.40, 0] }), inhale = mk(A, F, { pos: [0, -0.40, 0], spine2: [-2, 0, 0], neck: [1, 0, 0], sym: { Arm: [-6, 0, 9], Fore: [-12, 0, 0], Clav: [0, 0, 1.5] } });
    return [[0, sit], [0.45, inhale], [0.55, inhale], [1, sit]];
  })() },

  // onderarmplank: ellebogen onder de schouders, lichaam in één lijn; rustig doorademen
  plank: { dur: 4, props: ['mat'], view: 'side', keys: (() => {
    const B = a => ({ level: 1, root: [80, 0, 0], neck: [-25, 0, 0], palmDown: 1, spine2: [a, 0, 0], sym: { Arm: [-80, 0, 6], Fore: [-90, 0, 0], Foot: [40, 0, 0], Toe: [-60, 0, 0] } });
    return [[0, mk(B(0))], [0.45, mk(B(-2))], [1, mk(B(0))]];
  })() },

  // push-up: handen iets breder dan de schouders blijven op hun plek, tenen ook; het lichaam draait om de tenen
  pushup: { dur: 3, props: ['mat'], view: 'side', floor: false, keys: (() => {
    const S = { neck: [-20, 0, 0], palmDown: 1, hands: { l: [0.35, 0.042, 0.525], r: [-0.35, 0.042, 0.525], pole: [0.6, 0, -1] },
      feet: { l: [0, -0.87, 0.03, 110], r: [0, -0.87, 0.03, 110] }, sym: { Hand: [-70, 0, 0], Toe: [-60, 0, 0] } };
    return rep(mk(S, { root: [70, 0, 0], pos: [0, -0.5, 0] }), mk(S, { root: [84, 0, 0], pos: [0, -0.725, 0.062] }), 0.1);
  })() },

  // burpee: hurken met handen op de grond, terugspringen naar een plank, terug naar hurken, opspringen met armen omhoog.
  // handen en voeten worden op hun plek gezet (IK), dus ze glijden niet
  burpee: { dur: 5.2, props: ['mat'], view: 'side', floor: false, keys: (() => {
    const pole = [0.6, 0, -1], HD = { l: [0.25, 0.042, 0.4], r: [-0.25, 0.042, 0.4], pole };
    const stand = mk({ pos: [0, -0.02, 0], feet: { l: [0, 0], r: [0, 0] }, hands: { l: [0.29, 0.87, 0.05], r: [-0.29, 0.87, 0.05], pole } });
    const squat = mk({ root: [58, 0, 0], neck: [-34, 0, 0], head: [-10, 0, 0], pos: [0, -0.6, -0.12], palmDown: 1, hands: HD, feet: { l: [0, 0], r: [0, 0] } }, s({ Toe: [0, 0, 0] }));
    const hop = mk({ root: [72, 0, 0], neck: [-24, 0, 0], pos: [0, -0.46, -0.13], palmDown: 1, hands: HD, feet: { l: [-0.01, -0.8, 0.2, 95], r: [0.01, -0.8, 0.2, 95] } }, s({ Toe: [-30, 0, 0] }));
    const plank = mk({ root: [70, 0, 0], neck: [-20, 0, 0], pos: [0, -0.5, -0.125], palmDown: 1, hands: HD, feet: { l: [-0.02, -0.86, 0.03, 110], r: [0.02, -0.86, 0.03, 110] } }, s({ Toe: [-60, 0, 0] }));
    const jump = mk({ pos: [0, 0.07, 0], feet: { l: [0, 0, 0.09, 12], r: [0, 0, 0.09, 12] }, hands: { l: [0.2, 1.96, 0.1], r: [-0.2, 1.96, 0.1], pole } });
    const tuck = mk({ root: [80, 0, 0], neck: [-24, 0, 0], pos: [0, -0.37, -0.16], palmDown: 1, hands: HD, feet: { l: [-0.01, -0.3, 0.16, 50], r: [0.01, -0.3, 0.16, 50] } }, s({ Toe: [-15, 0, 0] }));
    return [[0, stand], [0.06, stand], [0.2, squat], [0.25, tuck], [0.3, hop], [0.37, plank], [0.5, plank], [0.57, hop], [0.62, tuck], [0.68, squat], [0.84, jump], [0.92, stand], [1, stand]];
  })() },

  // schaatssprong: zijwaarts afzetten en op één been landen, het andere been kruist erachter; licht voorovergebogen, armen zwaaien mee
  schaats: { dur: 2.6, view: 'quarter', floor: false, keys: (() => {
    const W = 0.36;
    // op het linkerbeen geland, rechtervoet achter-links, armen zwaaien naar links
    const landL = { root: [26, 0, 6], spine: [6, -6, 0], neck: [-22, 0, -4], head: [-6, 0, 0], pos: [W, -0.16, 0],
      feet: { l: [W - 0.02, 0, 0], r: [W + HW + 0.02, -0.34, 0.12, 40] },
      rArm: [-55, 20, -15], rFore: [-30, 0, 0], lArm: [30, 0, 30], lFore: [-20, 0, 0] };
    const air = { root: [22, 0, 0], spine: [6, 0, 0], neck: [-18, 0, 0], head: [-4, 0, 0], pos: [0, -0.04, 0],
      feet: { l: [0.02, -0.04, 0.1, 15], r: [-0.02, -0.04, 0.1, 15] }, sym: { Arm: [-10, 0, 25], Fore: [-30, 0, 0] } };
    const push = { ...landL, pos: [W - 0.04, -0.12, 0], root: [24, 0, 4] };
    const landR = flip(landL), pushR = flip(push);
    return [[0, mk(landL)], [0.14, mk(landL)], [0.2, mk(push)], [0.25, mk(air)], [0.32, mk(landR)], [0.36, mk({ ...landR, pos: [-W, -0.2, 0] })], [0.42, mk(landR)],
      [0.64, mk(landR)], [0.7, mk(pushR)], [0.75, mk(air)], [0.82, mk(landL)], [0.86, mk({ ...landL, pos: [W, -0.2, 0] })], [0.92, mk(landL)], [1, mk(landL)]];
  })() },

  // stap-tik opzij: linkervoet stapt opzij, rechtervoet tikt bij; daarna terug naar rechts
  staptik: { smooth: true, dur: 3.2, view: 'front', floor: false, keys: (() => {
    const X = 0.36, c = 0.045;
    const lf = (x, dy = 0) => [x + c - HW, 0, dy], rf = (x, dy = 0) => [x - c + HW, 0, dy];
    const at = (px, l, r, sw) => mk({ pos: [px, -0.05 - 0.015 * Math.abs(Math.sin(sw * Math.PI)), 0], root: [0, 0, 0],
      feet: { l, r }, sym: { Arm: [-12, 0, 10], Fore: [-70, 0, 0] }, lArm: [-12 - 18 * sw, 0, 10], rArm: [-12 + 18 * sw, 0, -10] });
    // links opzij
    const keys = [[0, at(0, lf(0), rf(0), 0)],
      [0.08, at(0.03, lf(0.13, 0.06), rf(0), 0.4)], [0.17, at(0.16, lf(X, 0.02), rf(0), 0.8)], [0.22, at(0.28, lf(X), rf(0), 1)],
      [0.3, at(X - 0.04, lf(X), rf(X / 2, 0.07), 0.6)], [0.38, at(X, lf(X), rf(X - 0.02, 0.01), 0.1)], [0.46, at(X, lf(X), rf(X - 0.02, 0.04), 0)],
      // rechts terug
      [0.54, at(X - 0.03, lf(X), rf(X - 0.13, 0.06), -0.4)], [0.63, at(X - 0.16, lf(X), rf(0, 0.02), -0.8)], [0.68, at(X - 0.28, lf(X), rf(0), -1)],
      [0.76, at(0.04, lf(X / 2, 0.07), rf(0), -0.6)], [0.84, at(0, lf(0.02, 0.01), rf(0), -0.1)], [0.92, at(0, lf(0.02, 0.04), rf(0), 0)], [1, at(0, lf(0), rf(0), 0)]];
    return keys;
  })() },

  // opstaan en lopen: opstaan uit de stoel, een paar meter lopen, omdraaien, teruglopen, omdraaien en weer gaan zitten
  opstalopen: { smooth: true, zoom: 1.6, props: ['chair-seat'], view: 'side', floor: false, ...(() => {
    const W = 0.12, FZ = 0.385, ft = (x, z, yaw = 0) => ({ x, z, y: 0, yaw });
    const seatFeet = { l: [0.139 - F0X, FZ - F0Z], r: [-0.139 + F0X, FZ - F0Z] };
    const thighs = (dz = 0) => ({ l: [0.16, 0.6, 0.25 + dz], r: [-0.16, 0.6, 0.25 + dz], pole: [0.6, 0, -1] });
    const sit = mk({ pos: [0, -0.385, 0], feet: seatFeet, hands: thighs(), sym: { Arm: [-30, 0, 10] } });
    const lean = mk({ root: [34, 0, 0], neck: [-24, 0, 0], pos: [0, -0.37, 0.06], feet: seatFeet, hands: thighs(0.1) });
    const rise = mk({ root: [26, 0, 0], neck: [-18, 0, 0], pos: [0, -0.2, 0.22], feet: seatFeet, hands: { l: [0.2, 0.7, 0.42], r: [-0.2, 0.7, 0.42], pole: [0.6, 0, -1] } });
    const F0 = { l: ft(0.139, FZ), r: ft(-0.139, FZ) };
    const w = walkSeq(F0, [{ wait: 0.3 },
      { step: 'l', to: ft(W, 0.95) }, { step: 'r', to: ft(-W, 1.5) }, { step: 'l', to: ft(W, 2.05) }, { step: 'r', to: ft(-W, 2.3), t: 0.5 },
      { step: 'l', to: ft(0.04, 2.12, 90), t: 0.55 }, { step: 'r', to: ft(W, 2.26, 180), t: 0.55 }, { step: 'l', to: ft(-W, 2.26, 180), t: 0.5 },
      { step: 'r', to: ft(W, 1.7, 180) }, { step: 'l', to: ft(-W, 1.15, 180) }, { step: 'r', to: ft(W, 0.62, 180) }, { step: 'l', to: ft(-W, 0.45, 180), t: 0.5 },
      { step: 'r', to: ft(0.04, 0.5, 90), t: 0.55 }, { step: 'l', to: ft(0.139, FZ, 0), t: 0.55 }, { step: 'r', to: ft(-0.139, FZ, 0), t: 0.5 }, { wait: 0.3 }]);
    const T0 = 2.2, T = T0 + w.t + 2.4;
    const keys = [[0, sit], [0.5, sit], [1.2, lean], [1.7, rise], ...w.keys.map(([t, p]) => [T0 + t, p]), [T0 + w.t + 0.7, rise], [T0 + w.t + 1.4, lean], [T0 + w.t + 2.0, sit], [T, sit]];
    return { dur: T, keys: keys.map(([t, p]) => [t / T, p]) };
  })() },

  // traplopen: drie treden op met de hand aan de leuning, omdraaien op het bordes, weer naar beneden en onderaan omdraaien
  trap: { smooth: true, zoom: 1.3, props: ['stairs'], view: 'side', floor: false, ...(() => {
    const W = 0.1, ft = (x, z, y = 0, yaw = 0) => ({ x, z, y, yaw }), RX = 0.55;
    const railY = z => 0.9 + Math.min(0.51, Math.max(0, (z - 0.02) * 0.607));
    const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
    const at = F => {
      const pz = (F.l.z + F.r.z) / 2, yaw = (F.l.yaw + F.r.yaw) / 2, up = yaw < 90, h = (F.l.y + F.r.y) / 2;
      const w = up ? ramp(pz, -0.25, 0.05) * (1 - ramp(pz, 1.0, 1.2)) : ramp(pz, -0.05, 0.25) * (1 - ramp(pz, 1.05, 1.25));
      return { lean: up && h < 0.5 ? 7 : 2, rail: { x: RX, y: railY, side: up ? 'l' : 'r', w } };
    };
    const F0 = { l: ft(W, -0.2), r: ft(-W, -0.2) };
    const w = walkSeq(F0, [{ wait: 0.2 },
      { step: 'r', to: ft(-W, 0.37, 0.17), t: 0.75 }, { step: 'l', to: ft(W, 0.65, 0.34), t: 0.75 }, { step: 'r', to: ft(-W, 0.94, 0.51), t: 0.75 }, { step: 'l', to: ft(W, 1.2, 0.51), t: 0.6 },
      { step: 'r', to: ft(0.0, 1.38, 0.51, 90), t: 0.55 }, { step: 'l', to: ft(-W, 1.32, 0.51, 180), t: 0.55 }, { step: 'r', to: ft(W, 1.3, 0.51, 180), t: 0.5 },
      { step: 'l', to: ft(-W, 1.07, 0.51, 180), t: 0.55 }, { step: 'r', to: ft(W, 0.78, 0.34, 180), t: 0.7 }, { step: 'l', to: ft(-W, 0.5, 0.17, 180), t: 0.7 },
      { step: 'r', to: ft(W, 0.17, 0, 180), t: 0.7 }, { step: 'l', to: ft(-W, -0.12, 0, 180), t: 0.6 },
      { step: 'r', to: ft(0.0, -0.26, 0, 90), t: 0.55 }, { step: 'l', to: ft(W, -0.2, 0, 0), t: 0.55 }, { step: 'r', to: ft(-W, -0.2, 0, 0), t: 0.5 }, { wait: 0.2 }], { at });
    return { dur: w.t, keys: w.keys.map(([t, p]) => [t / w.t, p]) };
  })() },

  // rustige buikademhaling, zittend: handen op de buik; 4 tellen in (buik naar voren, borst iets open), 6 tellen uit
  adem: { dur: 10, props: ['chair-seat'], view: 'side', floor: false, keys: (() => {
    const seat = { pos: [0, -0.385, 0], feet: { l: [0.02, 0.4], r: [-0.02, 0.4] } };
    const out = mk(seat, { hands: { l: [0.085, 0.66, 0.165], r: [-0.085, 0.66, 0.165], pole: [1, -0.3, -0.6] }, head: [-2, 0, 0] });
    const inn = mk(seat, { hands: { l: [0.09, 0.665, 0.2], r: [-0.09, 0.665, 0.2], pole: [1, -0.3, -0.6] }, spine1: [-2, 0, 0], spine2: [-3, 0, 0], neck: [2, 0, 0], head: [-1, 0, 0], sym: { Clav: [0, 0, 2] } });
    return [[0, out], [0.4, inn], [1, out]];
  })() },

  // opstaan uit de stoel: armen gekruist, voeten blijven op hun plek; voorover leunen, omhoog duwen, rechtop staan (heen en terug)
  stoel: { pingpong: true, dur: 2.6, props: ['chair-seat'], view: 'side', floor: false, keys: (() => {
    const FZ = 0.36, F = { feet: { l: [0.13 - F0X + 0.01, FZ - F0Z], r: [-0.13 + F0X - 0.01, FZ - F0Z] } };
    const A = CROSS;
    const sit = mk(A, F, { pos: [0, -0.385, 0] });
    const lean = mk(A, F, { root: [36, 0, 0], neck: [-26, 0, 0], head: [-6, 0, 0], pos: [0, -0.37, 0.07] });
    const lift = mk(A, F, { root: [32, 0, 0], neck: [-22, 0, 0], head: [-6, 0, 0], pos: [0, -0.26, 0.2] });
    const stand = mk(A, F, { root: [2, 0, 0], pos: [0, -0.012, FZ - 0.02] });
    return [[0, sit], [0.1, sit], [0.38, lean], [0.6, lift], [0.88, stand], [1, stand]];
  })() },

  // marcheren op de plaats: rustig tempo, knieën matig omhoog; de voet rolt af (hiel eerst los, landen op de voorvoet, dan plat); armen zwaaien licht mee
  marcheren: { smooth: true, dur: 1.8, view: 'quarter', floor: false, keys: (() => {
    const tbl = [[0, 0, 0], [0.06, 26, 0], [0.14, 20, 0.06], [0.25, 12, 0.105], [0.36, 14, 0.055], [0.44, 12, 0], [0.52, 0, 0], [1, 0, 0]];
    const at = u => { u = ((u % 1) + 1) % 1; let i = 0; while (tbl[i + 1][0] < u) i++; const [u0, p0, a0] = tbl[i], [u1, p1, a1] = tbl[i + 1], t = (u - u0) / (u1 - u0); return [p0 + (p1 - p0) * t, a0 + (a1 - a0) * t]; };
    // enkel t.o.v. de ruststand als de voet om de tenen kantelt (hiel omhoog), plus de hoogte in de lucht
    const foot = (u, sx) => { const [p, air] = at(u), r = p * Math.PI / 180; return [sx * 0.01, 0.092 * Math.sin(r) - 0.139 * Math.cos(r) + 0.139, 0.092 * Math.cos(r) + 0.139 * Math.sin(r) - 0.092 + air, p, 0]; };
    return [...Array(26).keys()].map(i => {
      const u = i / 26, w = Math.sin(2 * Math.PI * u);
      return [u, mk({ pos: [-0.012 * w, -0.012 - 0.006 * Math.abs(Math.cos(2 * Math.PI * u)), 0], root: [2, 0, -1.5 * w],
        feet: { l: foot(u, -1), r: foot(u + 0.5, 1) }, lArm: [16 * w, 0, 8], rArm: [-16 * w, 0, -8], lFore: [-68 + 6 * w, 0, 0], rFore: [-68 - 6 * w, 0, 0] })];
    }).concat([[1, null]]).map(([u, p], i, arr) => [u, p || arr[0][1]]);
  })() },
  // ---- aanvulling spiergroepen (dec 2026)
  // zijplank op de rechteronderarm (elleboog onder de schouder), voeten op elkaar op de grond; stil vasthouden, alleen rustig ademen
  zijplank: { dur: 4, zoom: 1.2, props: ['mat-side'], view: 'front', keys: (() => {
    const B = br => mk({ root: [0, 0, 74.5], neck: [0, 0, -12], head: [0, 0, -6], spine2: [-br, 0, 0],
      rArm: [0, 0, -74.5], rFore: [-90, 0, 0], rHand: [0, 0, 0], lArm: [10, 0, 30], lFore: [-60, 0, -110], lHand: [0, 0, 0],
      sym: { Thigh: [0, 0, -4], Foot: [10, 0, 0] } });
    return [[0, B(0)], [0.45, B(1)], [1, B(0)]];
  })() },
  // rugstrekken op de buik: armen gestrekt boven het hoofd; borst, armen en benen komen tegelijk een stukje los van de mat
  rugstrek: { dur: 4, props: ['mat'], view: 'side', keys: (() => {
    const A = (lift, leg) => mk({ root: [90, 0, 0], spine: [-lift * 0.4, 0, 0], spine1: [-lift * 0.4, 0, 0], spine2: [-lift * 0.3, 0, 0], neck: [-14 - lift * 0.2, 0, 0], head: [-6, 0, 0],
      sym: { Arm: [-172 + lift * 0.4, 0, 14], Fore: [-4, 0, 0], Hand: [0, 0, 0], Thigh: [leg, 0, 4], Calf: [3, 0, 0], Foot: [50, 0, 0] } });
    return rep(A(0, 0), A(34, 18), 0.15);
  })() },
  // op de rechterzij liggen, hoofd op de gestrekte arm (arm ligt op de mat); het bovenste been staat gebogen voor het lichaam, het onderste gestrekte been gaat omhoog
  binnenbeen: { dur: 3.6, props: ['mat-side'], view: 'high', keys: (() => {
    const B = up => mk({ root: [0, 0, 90], spine: [0, 0, -6], spine1: [0, 0, -6], neck: [0, 0, 14], head: [0, 0, 12], rArm: [0, 0, -140], rFore: [0, 0, 0],
      lArm: [-70, 0, -10], lFore: [-20, 0, 0], lHand: [-60, 0, 0], lThigh: [-75, 0, 0], lCalf: [80, 0, 0], rThigh: [0, 0, up], rCalf: [2, 0, 0], rFoot: [10, 0, 0] });
    return rep(B(0), B(24));
  })() },
  // heupbuigerrek staand: grote pas, achterste hiel los; bekken kantelt en schuift naar voren, arm aan de kant van het achterste been omhoog
  heupbuiger: { dur: 5, view: 'side', floor: false, keys: (() => {
    const F = { feet: { l: [0, 0.36], r: [0, -0.42, 0.05, 32] } };
    const a = mk(F, s(HIPS), { pos: [0, -0.06, 0], root: [-2, 0, 0] });
    const b = mk(F, { pos: [0, -0.12, 0.06], root: [-9, 0, 0], spine: [4, 0, -3], spine1: [2, 0, -3], spine2: [-2, 0, -2], lArm: [10, 0, 30], lFore: [-60, 0, -110], lHand: [0, 0, 0], rArm: [0, 0, -165], rFore: [0, 0, 0] });
    return rep(a, b, 0.1);
  })() },

  // billenrek (figuur 4): linkerenkel rust op het rechterbovenbeen, tenen naar rechts, linkerknie naar buiten; met rechte rug voorover buigen
  billen: { dur: 5, props: ['chair-seat'], view: 'front', floor: false, keys: (() => {
    const seat = { pos: [0, -0.385, 0], feet: { r: [-0.03, 0.4], l: [-0.2, 0.35, 0.5, 0, 0] }, knee: { l: 75 }, roll: { l: -90 } };
    const a = mk(seat, { hands: { l: [0.2, 0.62, 0.42], r: [-0.05, 0.6, 0.44], pole: [0.6, -0.2, -1] } });
    const b = mk(seat, sp(11), { neck: [-14, 0, 0], hands: { l: [0.2, 0.6, 0.47], r: [-0.05, 0.58, 0.48], pole: [0.6, -0.2, -1] } });
    return rep(a, b, 0.1);
  })() },
  // rug draaien zittend: armen gekruist voor de borst, bekken blijft recht op de stoel; rustig naar rechts, even blijven, dan naar links
  rugdraai: { smooth: true, dur: 8, props: ['chair-seat'], view: 'front', floor: false, keys: loop(...[...Array(24).keys()].map(i => {
    const u = i / 24, r = Math.max(-1, Math.min(1, 1.35 * Math.sin(2 * Math.PI * u)));
    return mk({ pos: [0, -0.385, 0], feet: { l: [0.03, 0.4], r: [-0.03, 0.4] }, ...CROSS }, sp(0, 18 * r, 0), { neck: [0, 14 * r, 0], head: [0, 8 * r, 0] });
  })) },
  // binnenbeenrek: wijde stand, voeten iets naar buiten, handen op de bovenbenen; door één knie zakken en naar die kant schuiven, het andere been gestrekt
  binnenbeenrek: { dur: 6, view: 'front', floor: false, keys: (() => {
    const w = 0.3, feet = { feet: { l: [w, 0, 0, 0, 14], r: [-w, 0, 0, 0, -14] } };
    // handen rusten zichtbaar op de voorkant van de bovenbenen, net boven de knieën
    const at = (dx, low, lean) => mk(feet, { pos: [dx, -low, 0], root: [lean, 0, 0], neck: [-lean * 0.8, 0, 0], spine: [0, 0, -dx * 20], palmDown: 0.6,
      hands: { l: [w * 0.55 + dx * 0.5 + (dx > 0 ? 0.04 : 0), 0.56 - low * 0.75, 0.2 + (dx > 0 ? 0.05 : 0)], r: [-w * 0.55 + dx * 0.5 - (dx < 0 ? 0.04 : 0), 0.56 - low * 0.75, 0.2 + (dx < 0 ? 0.05 : 0)], pole: [0.9, 0, -0.4] } });
    return alt(at(0, 0.08, 4), at(0.25, 0.27, 10), at(-0.25, 0.27, 10));
  })() },
  // enkels en polsen draaien, zittend: de linkervoet net van de grond maakt cirkels, tegelijk draaien beide handen rondjes
  // (halverwege de oefening spiegelt de app de figuur naar de andere voet)
  enkelpols: { smooth: true, dur: 4.4, props: ['chair-seat'], view: 'quarter', floor: false, keys: (() => {
    const N = 32, keys = [];
    for (let i = 0; i < N; i++) {
      const u = i / N, t = 4 * Math.PI * u, left = true, c = Math.cos(t), n = Math.sin(t);
      const lift = 1; // de voet blijft tussentijds van de grond
      const leg = (on) => on ? { Thigh: [-88 - 12 * lift, 0, 6], Calf: [88 - 50 * lift, 0, 0], Foot: [18 * c * lift, 0, 18 * n * lift] } : { Thigh: [-88, 0, 6], Calf: [88, 0, 0], Foot: [0, 0, 0] };
      const L = leg(left), Rg = leg(!left);
      keys.push([u, mk({ pos: [0, -0.385, 0], lThigh: L.Thigh, lCalf: L.Calf, lFoot: L.Foot, rThigh: mir(Rg.Thigh), rCalf: mir(Rg.Calf), rFoot: mir(Rg.Foot),
        sym: { Arm: [-18, 0, 10], Fore: [-72, 0, 0], Hand: [25 * n, 0, 25 * c] } })]);
    }
    return keys.concat([[1, keys[0][1]]]);
  })() },

  // schaduwboksen: rustig tempo, strikt om en om links en rechts; vuisten in de dekking bij de kin, romp draait licht mee
  boksen: { fist: true, dur: 2.8, view: 'quarter', floor: false, keys: (() => {
    const F = { pos: [0, -0.04, 0], feet: { l: [0.02, 0.12], r: [-0.02, -0.1, 0, 0, -10] } }, pole = [0.7, -1, -0.3];
    const guard = { l: [0.11, 1.4, 0.2], r: [-0.11, 1.38, 0.16], pole };
    const g = mk(F, { hands: guard, neck: [-4, 0, 0] });
    const pl = mk(F, { hands: { ...guard, l: [0.0, 1.38, 0.9] }, ...sp(0, -14, 0), neck: [-4, 14, 0] });
    const pr = mk(F, { hands: { ...guard, r: [0.0, 1.37, 0.9] }, ...sp(0, 16, 0), neck: [-4, -16, 0] });
    return [[0, g], [0.1, g], [0.22, pl], [0.3, pl], [0.45, g], [0.6, g], [0.72, pr], [0.8, pr], [0.95, g], [1, g]];
  })() }
};

// ---- varianten per niveau (1-1-2027): EX3D['<id><niveau>'] hoort bij de tekst van dat niveau; de keuze staat in index.html (LEVEL3D).
// Oefeningen waarbij je halverwege wisselt tonen één kant (de app spiegelt); oefeningen die om en om gaan, wisselen in de lus.
const SEAT = { pos: [0, -0.385, 0], feet: { l: [0.02, 0.4], r: [-0.02, 0.4] } };
const PO = [0.5, -0.3, -1];
const both = (x, y, z, pole = PO) => ({ hands: { l: [x, y, z], r: [-x, y, z], pole } });
const bar = both(0.19, 1.0, 0.42), bar2 = both(0.22, 1.0, 0.52, [1, 0.15, -0.3]);              // beide handen op het aanrecht
const chairR = { hands: { r: [-0.42, 0.95, 0.12], pole: PO } }; // rechterhand op een stoelleuning naast je
const lerpK = (a, b, hold, dur, x = {}) => ({ dur, keys: rep(a, b, hold), ...x });
Object.assign(EX3D, {
  stoel1: { pingpong: true, dur: 2.6, props: ['chair-seat'], view: 'side', floor: false, keys: (() => {
    const FZ = 0.36, F = { feet: { l: [0.13 - F0X + 0.01, FZ - F0Z], r: [-0.13 + F0X - 0.01, FZ - F0Z] } };
    return [[0, mk(F, both(0.16, 0.6, 0.27), { pos: [0, -0.385, 0] })], [0.1, mk(F, both(0.16, 0.6, 0.27), { pos: [0, -0.385, 0] })],
      [0.38, mk(F, both(0.16, 0.6, 0.35), { root: [36, 0, 0], neck: [-26, 0, 0], head: [-6, 0, 0], pos: [0, -0.37, 0.07] })],
      [0.6, mk(F, both(0.18, 0.7, 0.42), { root: [32, 0, 0], neck: [-22, 0, 0], head: [-6, 0, 0], pos: [0, -0.26, 0.2] })],
      [0.88, mk(F, both(0.25, 0.84, 0.4), { root: [2, 0, 0], pos: [0, -0.012, FZ - 0.02] })], [1, mk(F, both(0.25, 0.84, 0.4), { root: [2, 0, 0], pos: [0, -0.012, FZ - 0.02] })]];
  })() },
  ...Object.fromEntries([[1, 0.15, 0.1, 16], [2, 0.3, 0.2, 28]].map(([n, low, back, lean]) => ['squat' + n, lerpK(
    mk(bar2, { pos: [0, -0.012, 0], root: [4, 0, 0], feet: { l: [0.03, 0], r: [-0.03, 0] } }),
    mk(bar2, { pos: [0, -low, -back], root: [lean, 0, 0], neck: [-lean * 0.7, 0, 0], feet: { l: [0.03, 0], r: [-0.03, 0] } }), 0.1, 3.6, { props: ['counter'], view: 'side', floor: false })])),
  squat5: { dur: 2.8, view: 'side', floor: false, keys: (() => {
    const F = { feet: { l: [0.03, 0], r: [-0.03, 0] } };
    const st = mk(F, s({ Arm: [0, 0, 6] }), { pos: [0, -0.012, 0] }), low = mk(F, s({ Arm: [35, 0, 8], Fore: [-10, 0, 0] }), { pos: [0, -0.38, -0.2], root: [36, 0, 0], neck: [-24, 0, 0] });
    const up = mk(s({ Arm: [-150, 0, 8], Fore: [-5, 0, 0], Toe: [-10, 0, 0] }), { pos: [0, 0.13, 0], feet: { l: [0.03, 0, 0.15, 30], r: [-0.03, 0, 0.15, 30] } });
    return [[0, st], [0.1, st], [0.4, low], [0.48, low], [0.64, up], [0.78, st], [1, st]];
  })() },
  ...(() => { // kuitheffen: 1 = met steun, 3 = één been met steun, 4 = één been, 5 = één been op een traptree (hiel zakt onder de tree)
    const A = s({ Arm: [0, 0, 8], Fore: [-8, 0, 0] }), up = [0, 0.086, 0.066, 38], T = { sym: { Toe: [-38, 0, 0] } };
    const lift = { lThigh: [-14, 0, 2], lCalf: [75, 0, 0], lFoot: [15, 0, 0] };
    const cl = (x, dn, hi) => ({ dur: 3.2, view: 'side', floor: false, ...x, keys: rep(dn, hi) });
    const one = H => [mk(A, H, lift, { pos: [-0.05, -0.008, 0], feet: { r: [-0.01, 0] } }), mk(A, H, lift, { pos: [-0.05, 0.058, 0.035], feet: { r: [-0.01, ...up.slice(1)] }, rToe: [-38, 0, 0] })];
    const H5 = { hands: { l: [0.19, 1.18, 0.5], r: [-0.19, 1.18, 0.5], pole: PO } };
    return {
      kuit1: cl({ props: ['counter'] }, mk(bar, { pos: [0, -0.008, 0], feet: { l: [0, 0], r: [0, 0] } }), mk(bar, T, { pos: [0, 0.058, 0.035], feet: { l: up, r: up } })),
      kuit3: cl({ props: ['counter'] }, ...one(bar)), kuit4: cl({}, ...one({})),
      kuit5: cl({ props: ['step'] }, mk(A, lift, { pos: [-0.05, 0.13, 0.13], feet: { r: [-0.01, 0.14, 0.135, -20] }, rToe: [15, 0, 0] }), mk(A, lift, { pos: [-0.05, 0.235, 0.17], feet: { r: [-0.01, 0.226, 0.246, 38] }, rToe: [-38, 0, 0] }))
    };
  })(),
  zijbeen1: { ...EX3D.zijbeen, props: ['chairback-r'], keys: rep(
    mk(s(HIPS), chairR), mk(s(HIPS), chairR, { pos: [-0.06, 0, 0], root: [0, 0, 4], spine: [0, 0, 3], neck: [0, 0, -4], lThigh: [0, 0, 30], rThigh: [0, 0, -4], rFoot: [0, 0, 4], lFoot: [0, 0, -10] })) },
  achterbeen2: lerpK(mk(s(HIPS), { pos: [0, -0.012, 0], feet: { l: [0, 0], r: [0, 0] } }),
    mk(s(HIPS), { pos: [-0.04, -0.02, -0.03], root: [10, 0, 0], spine: [-4, 0, 0], neck: [-6, 0, 0], feet: { r: [0, 0] }, lThigh: [34, 0, 0], lCalf: [6, 0, 0], lFoot: [20, 0, 0] }), 0.12, 3.6, { view: 'side', floor: false }),
  achterbeen3: lerpK(mk(s(HIPS), { pos: [0, -0.012, 0], feet: { l: [0, 0], r: [0, 0] } }), // 2 tellen boven houden
    mk(s(HIPS), { pos: [-0.04, -0.02, -0.03], root: [10, 0, 0], spine: [-4, 0, 0], neck: [-6, 0, 0], feet: { r: [0, 0] }, lThigh: [34, 0, 0], lCalf: [6, 0, 0], lFoot: [20, 0, 0] }), 0.3, 6, { view: 'side', floor: false }),
  achterbeen4: lerpK(mk(s(HIPS), { pos: [0, -0.015, -0.03], root: [16, 0, 0], neck: [-12, 0, 0], feet: { l: [0, 0], r: [0, 0] } }),
    mk(s(HIPS), { pos: [-0.04, -0.025, -0.05], root: [24, 0, 0], neck: [-18, 0, 0], feet: { r: [0, 0] }, lThigh: [36, 0, 0], lCalf: [4, 0, 0], lFoot: [20, 0, 0] }), 0.3, 6, { view: 'side', floor: false }),
  achterbeen5: lerpK(mk({ pos: [0, -0.012, 0], feet: { l: [0, 0], r: [0, 0] } }),
    mk(s({ Arm: [-78, 0, 4], Fore: [0, 0, 0] }), { pos: [-0.04, -0.04, -0.1], root: [78, 0, 0], neck: [-26, 0, 0], head: [-8, 0, 0], feet: { r: [0, 0] }, lThigh: [4, 0, 0], lCalf: [3, 0, 0], lFoot: [20, 0, 0] }), 0.1, 4.6, { view: 'side', floor: false }),
  uitval4: { ...EX3D.uitval, bottles: true },
  ...(() => { // één been gestrekt in het verlengde van de romp
    const A = s({ Arm: [0, 0, 12] }), F = { feet: { r: [0.05, 0.47, 0.014] } };
    return { brug3: { dur: 4, props: ['mat'], view: 'side', floor: false, keys: rep(
      mk(BACK, A, F, { pos: [0, -0.737, 0], lThigh: [-48, 0, 2], lCalf: [5, 0, 0], lFoot: [0, 0, 0] }),
      mk(A, F, { root: [-125, 0, 0], spine: [10, 0, 0], spine1: [10, 0, 0], spine2: [10, 0, 0], pos: [0, -0.571, -0.03], lThigh: [-4, 0, 2], lCalf: [5, 0, 0], lFoot: [0, 0, 0] })) } };
  })(),
  muurzit2: { ...EX3D.muurzit, keys: (() => { const F = { feet: { l: [0.02, 0.36], r: [-0.02, 0.36] } }, a = mk(s({ Arm: [-6, 0, 8], Fore: [-12, 0, 0] }), F, { pos: [0, -0.2, 0] }), b = mk(s({ Arm: [-6, 0, 9], Fore: [-12, 0, 0], Clav: [0, 0, 1.5] }), F, { pos: [0, -0.2, 0], spine2: [-2, 0, 0] }); return [[0, a], [0.45, b], [0.55, b], [1, a]]; })() },
  muurzit5: { ...EX3D.muurzit, keys: (() => { const F = { feet: { l: [0.02, 0.5, 0.12], r: [-0.02, 0.46] } }, a = mk(s({ Arm: [-6, 0, 8], Fore: [-12, 0, 0] }), F, { pos: [0, -0.4, 0] }), b = mk(s({ Arm: [-6, 0, 9], Fore: [-12, 0, 0], Clav: [0, 0, 1.5] }), F, { pos: [0, -0.4, 0], spine2: [-2, 0, 0] }); return [[0, a], [0.45, b], [0.55, b], [1, a]]; })() },
  binnenbeen1: lerpK(mk(SEAT, both(0.2, 0.6, 0.27), { feet: { l: [0.07, 0.4], r: [-0.07, 0.4] } }), mk(SEAT, both(0.18, 0.6, 0.27), { feet: { l: [0.045, 0.4], r: [-0.045, 0.4] } }), 0.25, 5, { props: ['chair-seat', 'cushion'], view: 'front', floor: false }),
  pushup1: lerpK(mk(both(0.3, 1.3, 0.62, [1, -0.5, -0.4]), s({ Hand: [-75, 0, 0] }), { pos: [0, -0.02, 0.06], root: [10, 0, 0], feet: { l: [0, -0.08], r: [0, -0.08] } }),
    mk(both(0.3, 1.3, 0.62, [1, -0.5, -0.4]), s({ Hand: [-60, 0, 0] }), { pos: [0, -0.05, 0.22], root: [19, 0, 0], neck: [-6, 0, 0], feet: { l: [0, -0.06, 0.03, 14], r: [0, -0.06, 0.03, 14] } }), 0.1, 3.4, { props: ['wall'], view: 'side', floor: false }),
  pushup2: lerpK(mk(both(0.3, 0.98, 0.62, [1, 0, -0.6]), s({ Hand: [-60, 0, 0], Toe: [-25, 0, 0] }), { pos: [0, -0.1, -0.06], root: [28, 0, 0], neck: [-14, 0, 0], feet: { l: [0, -0.47, 0.03, 30], r: [0, -0.47, 0.03, 30] } }),
    mk(both(0.3, 0.98, 0.62, [1, 0, -0.6]), s({ Hand: [-60, 0, 0], Toe: [-30, 0, 0] }), { pos: [0, -0.2, 0.08], root: [40, 0, 0], neck: [-20, 0, 0], feet: { l: [0, -0.47, 0.05, 40], r: [0, -0.47, 0.05, 40] } }), 0.1, 3.4, { props: ['counter'], view: 'side', floor: false }),
  pushup3: (() => { const maak = (A0, A1, KY, HZ) => { // op de knieën: knieën op de mat, romp en bovenbenen in één lijn
    const H = { palmDown: 1, hands: { l: [0.33, 0.042, HZ], r: [-0.33, 0.042, HZ], pole: [0.6, 0, -1] } }, KZ = -0.27, LEN = 0.3986;
    const at = a => { const f = (a + 2) * Math.PI / 180; // a = kanteling van het lichaam; het bekken draait om de vaste knie
      return mk(H, { sym: { Thigh: [2, 0, 2], Calf: [98 - a, 0, 0], Foot: [0, 0, 0], Toe: [-30, 0, 0] }, root: [a, 0, 0], neck: [-20, 0, 0], pos: [0, KY + LEN * Math.cos(f) - 0.895, KZ + LEN * Math.sin(f)] }); };
    const keys = [[0, at(A0)], [0.1, at(A0)]];
    for (let i = 1; i <= 6; i++) keys.push([0.1 + 0.35 * i / 6, at(A0 + (A1 - A0) * (0.5 - 0.5 * Math.cos(Math.PI * i / 6)))]);
    keys.push([0.55, at(A1)]);
    for (let i = 1; i <= 6; i++) keys.push([0.55 + 0.4 * i / 6, at(A1 - (A1 - A0) * (0.5 - 0.5 * Math.cos(Math.PI * i / 6)))]);
    return { dur: 3.2, smooth: true, props: ['mat'], view: 'side', floor: false, keys: keys.concat([[1, at(A0)]]) };
    }; return { ...maak(56, 77, 0.06, 0.5), vrouw: maak(61, 77, 0.037, 0.45) }; // de vrouw heeft andere verhoudingen
  })(),
  armheffen1: { ...EX3D.armheffen, bottles: false },
  druk1: { ...EX3D.druk, props: ['chair-seat'], floor: false, keys: rep(
    mk(SEAT, s({ Arm: [0, 0, 80], Fore: [0, 0, 95], Hand: [0, 0, 0], Clav: [0, 0, 6] })), mk(SEAT, s({ Arm: [0, 0, 150], Fore: [0, 0, 12], Clav: [0, 0, 22] }))) },
  dip4: { ...EX3D.dip, keys: EX3D.dip.keys.map(([t, p]) => [t, { ...p, feet: [0, 0.72, 0.03, -28, 0, 0, 0.72, 0.03, -28, 0], pos: [p.pos[0], p.pos[1], p.pos[2]] }]) },
  schouderblad1: { ...EX3D.schouderblad, props: ['chair-seat'], floor: false, keys: rep(mk(SEAT, s({ Arm: [-10, 0, 10], Fore: [-90, 0, 0] })), mk(SEAT, s({ Arm: [30, 0, 14], Fore: [-90, 0, 0], Clav: [0, 14, 0] }), { spine2: [-4, 0, 0] })) },
  schouderblad3: { ...EX3D.schouderblad, keys: rep(mk(s({ Arm: [0, -18, 85], Fore: [0, 0, 0] })), mk(s({ Arm: [0, 16, 85], Fore: [0, 0, 0], Clav: [0, 14, 6] }), { spine2: [-5, 0, 0] })) },
  schouderblad4: { ...EX3D.schouderblad, view: 'front', keys: rep(mk(s({ Arm: [-12, 0, 140], Fore: [0, 0, 0], Clav: [0, -4, 22] })), mk(s({ Arm: [10, 0, 138], Fore: [0, 0, 0], Clav: [0, 12, 10] }), { spine2: [-5, 0, 0] })) },
  ...(() => { // knie heffen op de stoel: om en om, of beide knieën tegelijk (handen aan de zitting)
    const H = both(0.25, 0.5, 0.05), up = [0, 0.3, 0.24, 5];
    const q = (l, r) => mk(SEAT, H, { feet: { l: l || SEAT.feet.l, r: r || SEAT.feet.r }, root: [l && r ? -8 : 0, 0, 0], neck: [l && r ? 6 : 0, 0, 0] });
    return { knieheffen: { dur: 4.4, props: ['chair-seat'], view: 'quarter', floor: false, keys: alt(q(), q([0.02, 0.3, 0.24, 5]), q(null, [-0.02, 0.3, 0.24, 5])) },
      knieheffen2: { dur: 3.4, props: ['chair-seat'], view: 'quarter', floor: false, keys: rep(q(), q([0.01, 0.3, 0.2, 5], [-0.01, 0.3, 0.2, 5])) } };
  })(),
  draaien: { smooth: true, dur: 5, props: ['chair-seat'], view: 'front', floor: false, keys: loop(...[...Array(16).keys()].map(i => {
    const r = Math.sin(i * Math.PI / 8);
    return mk(SEAT, { lArm: [-28, 0, 14], lFore: [-95, 0, -50], rArm: [-28, 0, -14], rFore: [-95, 0, 50] }, sp(0, 15 * r, 0), { neck: [0, 6 * r, 0], feet: { l: [0.05, 0.4], r: [-0.05, 0.4] } });
  })) },
  plank1: { dur: 4, props: ['counter-low'], view: 'side', floor: false, keys: (() => {
    const B = a => mk({ root: [36, 0, 0], neck: [-18, 0, 0], pos: [0, -0.14, -0.06], spine2: [a, 0, 0], feet: { l: [0, -0.56, 0.04, 36], r: [0, -0.56, 0.04, 36] } }, s({ Arm: [-44, 0, 8], Fore: [-82, 0, 0], Hand: [0, 0, 0], Toe: [-30, 0, 0] }));
    return [[0, B(0)], [0.45, B(-2)], [1, B(0)]];
  })() },
  plank3: { dur: 4, props: ['chair-front'], view: 'side', floor: false, keys: (() => {
    const B = a => mk({ root: [56, 0, 0], neck: [-26, 0, 0], pos: [0, -0.3, -0.2], palmDown: 1, spine2: [a, 0, 0], ...both(0.18, 0.5, 0.42, [0.6, 0, -1]), feet: { l: [0, -0.86, 0.04, 70], r: [0, -0.86, 0.04, 70] } }, s({ Toe: [-55, 0, 0] }));
    return [[0, B(0)], [0.45, B(-2)], [1, B(0)]];
  })() },
  plank5: { ...EX3D.plank, dur: 4.4, keys: (() => {
    const B = (l, r) => mk({ level: 1, root: [80, 0, 0], neck: [-25, 0, 0], palmDown: 1, lThigh: [l, 0, 0], rThigh: [r, 0, 0], sym: { Arm: [-80, 0, 6], Fore: [-90, 0, 0], Foot: [40, 0, 0], Toe: [-60, 0, 0] } });
    return alt(B(0, 0), B(14, 0), B(0, 14));
  })() },
  vogelhond1: { ...EX3D.vogelhond, keys: alt(mk(FOURS()), mk(FOURS(), { rThigh: [0, 0, -3], rCalf: [6, 0, 0] }), mk(FOURS(), { lThigh: [0, 0, 3], lCalf: [6, 0, 0] })) },
  zijbuig2: { ...EX3D.zijbuig, bottles: true },
  rugstrek1: { ...EX3D.rugstrek, keys: (() => { const A = l => mk({ root: [90, 0, 0], spine: [-l * 0.3, 0, 0], spine1: [-l * 0.4, 0, 0], spine2: [-l * 0.3, 0, 0], neck: [-8 - l * 0.3, 0, 0], sym: { Arm: [l * 0.8, 0, 12], Fore: [-4, 0, 0], Thigh: [-3, 0, 4], Calf: [0, 0, 0], Foot: [50, 0, 0] } }); return rep(A(0), A(22), 0.15); })() },
  rugstrek2: { ...EX3D.rugstrek, keys: (() => { const A = l => mk({ root: [90, 0, 0], spine: [-l * 0.4, 0, 0], spine1: [-l * 0.4, 0, 0], spine2: [-l * 0.3, 0, 0], neck: [-14 - l * 0.2, 0, 0], sym: { Arm: [-172 + l * 0.4, 0, 14], Fore: [-4, 0, 0], Thigh: [-3, 0, 4], Calf: [0, 0, 0], Foot: [50, 0, 0] } }); return rep(A(0), A(30), 0.15); })() },
  zijplank1: { dur: 4, props: ['wall-side'], view: 'front', floor: false, keys: (() => {
    const B = br => mk({ root: [0, 0, 16], pos: [-0.1, -0.03, 0], spine2: [-br, 0, 0], neck: [0, 0, -6], rArm: [0, 0, -74], rFore: [0, 0, -106], rHand: [0, 0, 0], lArm: [10, 0, 30], lFore: [-60, 0, -110], feet: { l: [0.2, 0], r: [0.24, 0.03] } });
    return [[0, B(0)], [0.45, B(1)], [1, B(0)]];
  })() },
  zijplank2: { ...EX3D.zijplank, keys: (() => {
    const B = br => mk({ root: [0, 0, 66], neck: [0, 0, -12], head: [0, 0, -6], spine2: [-br, 0, 0], rArm: [0, 0, -66], rFore: [-90, 0, 0], rHand: [0, 0, 0], lArm: [10, 0, 30], lFore: [-60, 0, -110], lHand: [0, 0, 0], sym: { Thigh: [4, 0, -2], Calf: [88, 0, 0], Foot: [30, 0, 0] } });
    return [[0, B(0)], [0.45, B(1)], [1, B(0)]];
  })() },
  zijplank5: (() => { const maak = (D, sp1, a1, a2) => ({ ...EX3D.zijplank, dur: 4.4, smooth: true, keys: (() => {
    // elleboog en voeten blijven op hun plek; alleen de heup zakt tot net boven de grond en gaat weer omhoog
    const B = d => mk({ root: [0, 0, 74.5 + d], spine: [0, 0, -sp1 * d], spine1: [0, 0, -sp1 * d], neck: [0, 0, -12 + d * 0.5], head: [0, 0, -6], rArm: [0, 0, -74.5 + a1 * d - a2 * d * d], rFore: [-90, 0, 0], lArm: [10, 0, 30], lFore: [-60, 0, -110],
      sym: { Thigh: [0, 0, -4], Foot: [10, 0, 0] }, pos: [0, -0.511 - 0.0109 * d, 0] });
    return [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.55, 0.65, 0.75, 0.85, 0.95, 1].map((u, i) => [u, B(D * [0, 0, 0.15, 0.5, 0.85, 1, 1, 0.85, 0.5, 0.15, 0, 0][i])]);
  })() }); return { ...maak(17, 1.52, 2.15, 0.014), floor: false, vrouw: { ...maak(13, 1.73, 2.586, 0.0226), floor: true } }; })(),
  ...(() => { // zittend: marcheren, boksen, knie naar elleboog
    const arm = w => ({ lArm: [18 * w, 0, 8], rArm: [-18 * w, 0, -8], lFore: [-75, 0, 0], rFore: [-75, 0, 0] });
    const q = (l, r, w) => mk(SEAT, arm(w), { feet: { l: [0.02, 0.4 - l * 0.4, l, 0], r: [-0.02, 0.4 - r * 0.4, r, 0] } });
    const pole = [0.7, -1, -0.3], G = { l: [0.11, 1.02, 0.22], r: [-0.11, 1.0, 0.2], pole };
    const g = mk(SEAT, { hands: G }), pl = mk(SEAT, { hands: { ...G, l: [0.0, 1.0, 0.68] } }, sp(0, -8, 0), { neck: [0, 8, 0] }), pr = mk(SEAT, { hands: { ...G, r: [0.0, 0.99, 0.68] } }, sp(0, 8, 0), { neck: [0, -8, 0] });
    // ellebogen echt naar de knie aan de andere kant: romp buigt en draait, de arm komt naar voren
    const el = { rArm: [19.7, 95, -75], rFore: [0, 0, -152.5] }, kn = mk(SEAT, s(HEAD), sp(14, 14, 0), { neck: [4, -7, 0], ...el, feet: { l: [0.02, 0.28, 0.15, 0], r: [-0.02, 0.4] } });
    const km = mk(SEAT, s(HEAD), sp(14, -14, 0), { neck: [4, 7, 0], lArm: mir(el.rArm), lFore: mir(el.rFore), feet: { r: [-0.02, 0.28, 0.15, 0], l: [0.02, 0.4] } });
    const k0 = mk(SEAT, s(HEAD));
    return { marcheren1: { dur: 2.4, props: ['chair-seat'], view: 'quarter', floor: false, keys: alt(q(0, 0, 0), q(0.17, 0, 1), q(0, 0.17, -1)) },
      boksen1: { fist: true, dur: 2.8, props: ['chair-seat'], view: 'quarter', floor: false, keys: EX3D.boksen.keys.map(([t], i) => [t, [g, g, pl, pl, g, g, pr, pr, g, g][i]]) },
      knieelleboog1: { dur: 3, props: ['chair-seat'], view: 'quarter', floor: false, keys: alt(k0, kn, km) } };
  })(),
  staptik3: { ...EX3D.staptik, dur: 2.2 }, // vlot tempo
  marcheren3: { ...EX3D.marcheren, dur: 2, keys: (() => {
    const arm = w => ({ lArm: [30 * w, 0, 8], rArm: [-30 * w, 0, -8], lFore: [-75, 0, 0], rFore: [-75, 0, 0] });
    const a = mk(s({ Fore: [-75, 0, 0] }), { pos: [0, -0.012, 0], feet: { l: [0, 0], r: [0, 0] } });
    return alt(a, mk(arm(1), { pos: [-0.02, -0.012, 0], lThigh: [-88, 0, 0], lCalf: [88, 0, 0], feet: { r: [0, 0] } }), mk(arm(-1), { pos: [0.02, -0.012, 0], rThigh: [-88, 0, 0], rCalf: [88, 0, 0], feet: { l: [0, 0] } }));
  })() },
  hielen1: { ...EX3D.hielen, props: ['chairback-front'], keys: EX3D.hielen.keys.map(([t, p], i) => { const r = Math.sin(i * Math.PI / 8), l = Math.max(0, r), q = Math.max(0, -r); return [t, mk({ hands: { l: [0.19, 1.0, 0.3], r: [-0.19, 1.0, 0.3], pole: PO }, lThigh: [-8 * l, 0, 0], lCalf: [130 * l, 0, 0], lFoot: [30 * l, 0, 0], rThigh: [-8 * q, 0, 0], rCalf: [130 * q, 0, 0], rFoot: [30 * q, 0, 0] })]; }) },
  eenbeen1: { ...EX3D.eenbeen, props: ['chairback-r'], keys: EX3D.eenbeen.keys.map(([t, p]) => [t, { ...p, hands: [NaN, NaN, NaN, -0.45, 0.95, 0.1], elbow: [0.5, -0.3, -1, -0.5, -0.3, -1] }]) },
  tandem1: { ...EX3D.tandem, props: ['chairback-l'], keys: EX3D.tandem.keys.map(([t, p]) => [t, { ...p, hands: [0.42, 0.95, 0.1, NaN, NaN, NaN], elbow: [0.5, -0.3, -1, -0.5, -0.3, -1] }]) },
  klok1: { ...EX3D.klok, props: ['chairback-l'], keys: EX3D.klok.keys.map(([t, p]) => [t, { ...p, hands: [0.48, 0.95, 0.1, NaN, NaN, NaN], elbow: [0.5, -0.3, -1, -0.5, -0.3, -1] }]) },
  bovenbeen1: { ...EX3D.bovenbeen, props: ['chairback-r'], keys: EX3D.bovenbeen.keys.map(([t, p]) => [t, { ...p, hands: [...p.hands.slice(0, 3), -0.4, 0.95, 0.14], elbow: p.elbow }]) },
  katkoe1: lerpK(mk(SEAT, both(0.17, 0.6, 0.3), { root: [8, 0, 0], spine: [-10, 0, 0], spine1: [-9, 0, 0], spine2: [-6, 0, 0], neck: [-10, 0, 0], head: [-6, 0, 0] }),
    mk(SEAT, both(0.17, 0.6, 0.3), { root: [-12, 0, 0], spine: [14, 0, 0], spine1: [14, 0, 0], spine2: [10, 0, 0], neck: [18, 0, 0], head: [10, 0, 0] }), 0.12, 5, { props: ['chair-seat'], view: 'side', floor: false }),
  schouderrol4: { ...EX3D.schouderrol, bottles: true },
  step4: { ...EX3D.step, bottles: true },
  adem3: { dur: 10, props: ['mat'], view: 'side', floor: false, keys: (() => {
    const F = { feet: { l: [-0.005, 0.47, 0.014], r: [0.005, 0.47, 0.014] }, pos: [0, -0.737, 0] }, H = y => both(0.07, y, -0.16, [1, 0.2, 0.3]);
    return [[0, mk(BACK, F, H(0.27))], [0.4, mk(BACK, F, H(0.3), { spine2: [-2, 0, 0] })], [1, mk(BACK, F, H(0.27))]];
  })() }
});

EX3D.draaien2 = { ...EX3D.draaien, bottles: true };
{ // beide knieën zonder handen; op de rand van de stoel achterover leunen, knieën intrekken en benen uitstrekken
  const q = (f, lean, arm) => mk(SEAT, arm, { feet: f, root: [-lean, 0, 0], neck: [lean * 0.7, 0, 0] });
  const ft = (z, y, t) => ({ l: [0.01, z, y, t], r: [-0.01, z, y, t] }), down = SEAT.feet, H = both(0.25, 0.5, -0.05);
  EX3D.knieheffen4 = { dur: 3.4, props: ['chair-seat'], view: 'quarter', floor: false, keys: rep(q(down, 0, CROSS), q(ft(0.2, 0.3, 5), 8, CROSS)) };
  EX3D.knieheffen5 = { dur: 3.6, props: ['chair-seat'], view: 'quarter', floor: false, keys: rep(q(ft(0.58, 0.28, -25), 18, H), q(ft(0.2, 0.34, 5), 12, H)) };
  // strekken, dan elleboog naar knie (drie keer per kant zichtbaar als strekken-intrekken), daarna de andere kant
  const o = mk(FOURS()), x1 = EX3D.vogelhond.keys, out = (L) => L ? mk(FOURS(), { lArm: [-175, 0, 4], lHand: [0, 0, 0], rThigh: [0, 0, -3], rCalf: [6, 0, 0], neck: [-30, 0, 0] }) : mk(FOURS(), { rArm: [-175, 0, -4], rHand: [0, 0, 0], lThigh: [0, 0, 3], lCalf: [6, 0, 0], neck: [-30, 0, 0] });
  const inn = (L) => L ? mk(FOURS(), { lArm: [-50, 0, 4], lFore: [-95, 0, 0], rThigh: [-112, 0, -3], rCalf: [115, 0, 0], neck: [-10, 0, 0] }) : mk(FOURS(), { rArm: [-50, 0, -4], rFore: [-95, 0, 0], lThigh: [-112, 0, 3], lCalf: [115, 0, 0], neck: [-10, 0, 0] });
  EX3D.vogelhond4 = { ...EX3D.vogelhond, dur: 8, keys: [[0, o], [0.1, out(1)], [0.18, out(1)], [0.28, inn(1)], [0.32, inn(1)], [0.42, out(1)], [0.5, o], [0.6, out(0)], [0.68, out(0)], [0.78, inn(0)], [0.82, inn(0)], [0.92, out(0)], [1, o]] };
  // springende uitvalspas: in de lucht van been wisselen
  const H5 = s({ Arm: [0, 0, 8], Fore: [-30, 0, 0] });
  const dn = (L, low) => mk(H5, { pos: [0, low, 0], root: [4, 0, 0], neck: [-4, 0, 0], feet: L ? { l: [0, 0.4, 0], r: [0, -0.4, 0.1, 50] } : { r: [0, 0.4, 0], l: [0, -0.4, 0.1, 50] } }, L ? { rToe: [-50, 0, 0] } : { lToe: [-50, 0, 0] });
  const air = mk(H5, { pos: [0, 0.1, 0], feet: { l: [0, 0.02, 0.13, 25], r: [0, -0.02, 0.13, 25] } });
  EX3D.uitval5 = { dur: 3.2, view: 'side', floor: false, keys: [[0, dn(1, -0.16)], [0.12, dn(1, -0.33)], [0.18, dn(1, -0.33)], [0.28, dn(1, -0.12)], [0.38, air], [0.5, dn(0, -0.16)], [0.62, dn(0, -0.33)], [0.68, dn(0, -0.33)], [0.78, dn(0, -0.12)], [0.88, air], [1, dn(1, -0.16)]] };
}
