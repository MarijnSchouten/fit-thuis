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
const sp = (x, y = 0, z = 0) => ({ spine: [x, y, z], spine1: [x, y, z], spine2: [x, y, z] });

export const EX3D = {
  // armen ontspannen langs het lichaam, op de tenen en weer terug
  kuit: { dur: 3.2, view: 'side', keys: rep(
    mk(s({ Arm: [0, 0, 5], Fore: [-6, 0, 0] })),
    mk(s({ Arm: [0, 0, 5], Fore: [-6, 0, 0], Foot: [38, 0, 0], Toe: [-38, 0, 0] }))) },

  zijbeen: { dur: 3.6, view: 'front', keys: rep(
    mk(s(HIPS)),
    mk(s(HIPS), { pos: [-0.06, 0, 0], root: [0, 0, 6], spine: [0, 0, 5], spine1: [0, 0, 4], neck: [0, 0, -7], head: [0, 0, -4], lThigh: [0, 0, 32], rThigh: [0, 0, -6], rFoot: [0, 0, 6], lFoot: [0, 0, -10] })) },

  achterbeen: { dur: 3.6, props: ['counter'], view: 'side', keys: rep(
    mk(s(COUNTER)),
    mk(s(COUNTER), { pos: [0, 0, -0.07], root: [12, 0, 0], spine: [-4, 0, 0], rThigh: [-12, 0, 0], rFoot: [0, 0, 0], lThigh: [38, 0, 0], lCalf: [8, 0, 0], lFoot: [20, 0, 0] })) },

  uitval: { dur: 5, view: 'side', keys: rep(
    mk(s(HIPS)),
    mk(s(HIPS), { lThigh: [-88, 0, 2], lCalf: [92, 0, 0], lFoot: [-4, 0, 0], rThigh: [22, 0, -2], rCalf: [92, 0, 0], rFoot: [50, 0, 0], rToe: [-50, 0, 0], pos: [0, 0, 0.25] }), 0.1) },

  step: { dur: 4.4, props: ['step'], view: 'side', keys: [
    [0, mk(s(HIPS))], [0.08, mk(s(HIPS))],
    [0.25, mk(s(HIPS), { lThigh: [-62, 0, 0], lCalf: [70, 0, 0], lFoot: [-8, 0, 0], pos: [0, 0, 0.12] })],
    [0.45, mk(s(HIPS), { g: 0.18, pos: [0, 0, 0.3] })], [0.55, mk(s(HIPS), { g: 0.18, pos: [0, 0, 0.3] })],
    [0.75, mk(s(HIPS), { rThigh: [22, 0, 0], rCalf: [30, 0, 0], g: 0.18, pos: [0, 0, 0.2] })],
    [0.92, mk(s(HIPS))], [1, mk(s(HIPS))]] },

  brug: { dur: 4, props: ['mat'], view: 'side', keys: rep(
    mk(BACK, s({ Thigh: [-50, 0, 4], Calf: [120, 0, 0], Foot: [5, 0, 0], Arm: [0, 0, 12] })),
    mk({ root: [-125, 0, 0], spine: [10, 0, 0], spine1: [10, 0, 0], spine2: [10, 0, 0], pos: [0, 0, -0.03] },
      s({ Thigh: [0, 0, 4], Calf: [110, 0, 0], Foot: [-20, 0, 0], Arm: [0, 0, 12] }))) },

  druk: { dur: 3.6, view: 'front', bottles: true, keys: rep(
    mk(s({ Arm: [0, 0, 80], Fore: [0, 0, 95], Hand: [0, 0, 0], Clav: [0, 0, 6] })),
    mk(s({ Arm: [0, 0, 150], Fore: [0, 0, 12], Clav: [0, 0, 22] }))) },

  // rechtop; handen draaien een ronde cirkel naast het lichaam (zijaanzicht, kijkend naar rechts: met de klok mee):
  // omgekeerde richting (Marijn 4-12): onder -> naar je toe -> omhoog -> van je af naar voren -> omlaag
  roei: { smooth: true, dur: 3.6, view: 'side', bottles: true, keys: loop(...ring([[12, -45], [-25, -15], [-60, -10], [-80, -45], [-30, -130], [20, -100]], 24).reverse()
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

  jack: { dur: 1.6, view: 'front', keys: [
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
  eenbeen: { smooth: true, dur: 10, view: 'front', keys: (() => {
    const A = s({ Arm: [0, 0, 18], Fore: [-15, 0, 0] });
    const st = (dx, lf, rf, sw = 0) => mk(A, { pos: [dx, -0.02, 0], root: [0, 0, sw], spine: [0, 0, -sw], feet: { l: lf, r: rf } });
    const D = [0.02, 0, 0], UP = [-0.05, 0.2, 0.38];
    return [[0, st(0, D, [-0.02, 0, 0])], [0.06, st(-0.07, D, [-0.02, 0, 0])],
      [0.14, st(-0.08, UP, [-0.02, 0, 0])], [0.25, st(-0.08, UP, [-0.02, 0, 0], 1.5)], [0.36, st(-0.08, UP, [-0.02, 0, 0], -1.5)],
      [0.44, st(-0.07, D, [-0.02, 0, 0])], [0.5, st(0, D, [-0.02, 0, 0])], [0.56, st(0.07, D, [-0.02, 0, 0])],
      [0.64, st(0.08, D, [0.05, 0.2, 0.38])], [0.75, st(0.08, D, [0.05, 0.2, 0.38], -1.5)], [0.86, st(0.08, D, [0.05, 0.2, 0.38], 1.5)],
      [0.94, st(0.07, D, [-0.02, 0, 0])], [1, st(0, D, [-0.02, 0, 0])]];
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

  hielen: { smooth: true, dur: 2.6, view: 'side', keys: loop(...[...Array(16).keys()].map(i => {
    const r = Math.sin(i * Math.PI / 8), L = Math.max(0, r), R = Math.max(0, -r);
    return mk(s({ Fore: [-80, 0, 0] }), {
      lThigh: [10 * L, 0, 0], lCalf: [115 * L, 0, 0], lFoot: [28 * L, 0, 0],
      rThigh: [10 * R, 0, 0], rCalf: [115 * R, 0, 0], rFoot: [28 * R, 0, 0],
      lArm: [-10 + 28 * r, 0, 4], rArm: [-10 - 28 * r, 0, -4] });
  })) },

  knieelleboog: { dur: 2.4, view: 'quarter', keys: alt(
    mk(s(HEAD)),
    mk(s(HEAD), sp(10, -10, 0), { lThigh: [-88, 0, -10], lCalf: [95, 0, 0] }),
    mk(s(HEAD), sp(10, 10, 0), { rThigh: [-88, 0, 10], rCalf: [95, 0, 0] })) },

  // handen en de voet van het gestrekte been blijven op de grond; de knie komt naar de borst zonder de vloer te raken
  mountain: { smooth: true, dur: 2.6, props: ['mat'], view: 'side', floor: false, keys: (() => {
    const B = { root: [69, 0, 0], neck: [-20, 0, 0], pos: [0, -0.5, 0], palmDown: 1 }, S = s({ Arm: [-69, 0, 4], Fore: [0, 0, 0], Hand: [-70, 0, 0], Foot: [40, 0, 0], Toe: [-60, 0, 0] });
    return alt(mk(B, S), mk(B, S, { lThigh: [-105, 0, 4], lCalf: [130, 0, 0], lFoot: [30, 0, 0] }), mk(B, S, { rThigh: [-105, 0, -4], rCalf: [130, 0, 0], rFoot: [30, 0, 0] }));
  })() },

  koord: { pingpong: true, dur: 4.2, props: ['line'], view: 'quarter', keys: lineWalk({ Arm: [0, 0, 70] }) },

  // tandemlopen: hiel steeds tegen de punt van de andere schoen, armen iets uit voor de balans
  tandem: { pingpong: true, dur: 5, view: 'quarter', keys: lineWalk({ Arm: [0, 0, 22], Fore: [-15, 0, 0] }) },

  verplaatsen: { dur: 4.4, view: 'front', keys: alt(
    mk(s(HIPS), stance({ w: 0.13, low: 0.03 })),
    mk(s(HIPS), stance({ dx: 0.15, rz: -3, w: 0.13, low: 0.06 }), { spine: [0, 0, -4] }),
    mk(s(HIPS), stance({ dx: -0.15, rz: 3, w: 0.13, low: 0.06 }), { spine: [0, 0, 4] })) },

  klok: { dur: 6, view: 'quarter', keys: loop(
    mk(s(HIPS), { rThigh: [-14, 0, 0], rCalf: [24, 0, 0], rFoot: [-10, 0, 0], lThigh: [-48, 0, 0], lCalf: [10, 0, 0], lFoot: [20, 0, 0] }),
    mk(s(HIPS), { rThigh: [-14, 0, 0], rCalf: [24, 0, 0], rFoot: [-10, 0, 0], lThigh: [0, 0, 40], lCalf: [10, 0, 0] }),
    mk(s(HIPS), { rThigh: [-14, 0, 0], rCalf: [24, 0, 0], rFoot: [-10, 0, 0], lThigh: [34, 0, 0], lCalf: [10, 0, 0], spine: [8, 0, 0] }),
    mk(s(HIPS), { rThigh: [-6, 0, 0], rCalf: [10, 0, 0], lThigh: [-20, 0, 0], lCalf: [60, 0, 0] })) },

  schouderrol: { dur: 2.6, view: 'quarter', keys: loop(
    mk(),
    mk(s({ Clav: [0, -14, 4] })),
    mk(s({ Clav: [0, 0, 22] })),
    mk(s({ Clav: [0, 16, 6] }))) },

  // armcirkels: armen gestrekt zijwaarts op schouderhoogte, kleine cirkels vanuit de schouders (naar voren, omhoog, terug, omlaag)
  armcirkel: { smooth: true, dur: 2.4, view: 'quarter', keys: loop(...[...Array(16).keys()].map(i => {
    const t = i * Math.PI / 8;
    return mk(s({ Arm: [0, -14 * Math.cos(t), 86 + 14 * Math.sin(t)], Fore: [0, 0, 0], Hand: [0, 0, 0] }));
  })) },

  heup: { smooth: true, dur: 4.8, view: 'quarter', keys: loop(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const t = i * Math.PI / 4, c = Math.cos(t), n = Math.sin(t);
    return mk(s(HIPS), stance({ dx: 0.11 * c, dz: 0.08 * n, rx: -9 * n, rz: 9 * c, w: 0.07, low: 0.05 }), { spine: [6 * n, 0, -7 * c], spine1: [4 * n, 0, -5 * c] });
  })) },

  hamstring: { dur: 5, props: ['chair-seat'], view: 'side', floor: false, keys: rep(
    mk(s({ Thigh: [-88, 0, 6], Calf: [88, 0, 0], Arm: [-30, 0, 6], Fore: [-30, 0, 0] }), { lCalf: [4, 0, 0], lFoot: [-25, 0, 0], lThigh: [-80, 0, 4], pos: [0, -0.385, 0] }),
    mk(s({ Thigh: [-88, 0, 6], Calf: [88, 0, 0], Arm: [-62, 0, 6], Fore: [-10, 0, 0] }), { lCalf: [4, 0, 0], lFoot: [-25, 0, 0], lThigh: [-80, 0, 4], pos: [0, -0.385, 0], spine: [14, 0, 0], spine1: [12, 0, 0], spine2: [8, 0, 0], neck: [-12, 0, 0] }), 0.08) },

  // voorste been gebogen, achterste been gestrekt; beide voeten blijven plat op de grond, handen tegen de muur
  kuitrek: { dur: 5, props: ['wall'], view: 'side', keys: rep(
    mk({ root: [8, 0, 0], pos: [0, -0.03, 0.02], feet: { l: [0, 0.3], r: [0, -0.32] } }, s({ Arm: [-82, 0, 6], Fore: [-12, 0, 0], Hand: [-70, 0, 0] })),
    mk({ root: [14, 0, 0], pos: [0, -0.07, 0.1], feet: { l: [0, 0.3], r: [0, -0.32] } }, s({ Arm: [-56, 0, 6], Fore: [-82, 0, 0], Hand: [-50, 0, 0] })), 0.08) },

  bovenbeen: { dur: 5, view: 'side', keys: rep(
    mk({ rArm: [0, 0, -12], feet: { r: [0, 0] } }),
    mk({ feet: { r: [0, 0] }, rArm: [-10, 0, -35], rFore: [-10, 0, 0], lThigh: [6, 0, 0], lCalf: [150, 0, 0], lFoot: [40, 0, 0], lArm: [18, 0, -20], lFore: [-5, 0, 0] }), 0.08) },

  borst: { dur: 4.4, view: 'side', keys: rep(
    mk(),
    mk(s({ Arm: [48, 0, -14], Fore: [-6, 0, -16], Clav: [0, 16, 0] }), { spine2: [-8, 0, 0], neck: [-6, 0, 0] }), 0.1) },

  katkoe: { dur: 5, props: ['mat'], view: 'side', keys: rep(
    mk(FOURS({ sym: { Thigh: [-104, 0, 3] }, root: [96, 0, 0], spine: [-9, 0, 0], spine1: [-9, 0, 0], spine2: [4, 0, 0], neck: [-40, 0, 0] })),
    mk(FOURS({ sym: { Thigh: [-78, 0, 3] }, root: [70, 0, 0], spine: [9, 0, 0], spine1: [9, 0, 0], spine2: [-6, 0, 0], neck: [10, 0, 0], head: [10, 0, 0] })), 0.12) },

  // ---- nieuwe oefeningen (dec 2026)
  // bicepscurl: ellebogen blijven langs het lichaam, flessen naar de schouders
  curl: { dur: 3.4, view: 'side', bottles: true, keys: rep(
    mk(s({ Arm: [-4, 0, 6], Fore: [-8, 0, 0] }), stance()),
    mk(s({ Arm: [-14, 0, 6], Fore: [-138, 0, 0], Hand: [-10, 0, 0] }), stance())) },

  // armen gestrekt naar voren tot schouderhoogte
  armheffen: { dur: 3.6, view: 'side', bottles: true, keys: rep(
    mk(s({ Arm: [-4, 0, 6], Fore: [-6, 0, 0] }), stance()),
    mk(s({ Arm: [-88, 0, 8], Fore: [-4, 0, 0], Clav: [0, 0, 4] }), stance())) },

  // rug tegen de muur, voeten vast; zakken tot de knieën haaks staan, blijven zitten, weer omhoog
  muurzit: { dur: 9, props: ['wall-back'], view: 'side', floor: false, keys: (() => {
    const A = s({ Arm: [-6, 0, 8], Fore: [-12, 0, 0] }), F = { feet: { l: [0.02, 0.46], r: [-0.02, 0.46] } };
    const up = mk(A, F, { pos: [0, -0.13, 0] }), sit = mk(A, F, { pos: [0, -0.40, 0] }), breathe = mk(A, F, { pos: [0, -0.40, 0], spine2: [-2, 0, 0] });
    return [[0, up], [0.08, up], [0.25, sit], [0.45, breathe], [0.62, sit], [0.8, sit], [0.95, up], [1, up]];
  })() },

  // onderarmplank: ellebogen onder de schouders, lichaam in één lijn; rustig doorademen
  plank: { dur: 4, props: ['mat'], view: 'side', keys: (() => {
    const B = a => ({ root: [80, 0, 0], neck: [-25, 0, 0], palmDown: 1, spine2: [a, 0, 0], sym: { Arm: [-80, 0, 6], Fore: [-90, 0, 0], Foot: [40, 0, 0], Toe: [-60, 0, 0] } });
    return [[0, mk(B(0))], [0.45, mk(B(-2))], [1, mk(B(0))]];
  })() },

  // push-up: handen iets breder dan de schouders blijven op hun plek, tenen ook; het lichaam draait om de tenen
  pushup: { dur: 3, props: ['mat'], view: 'side', floor: false, keys: (() => {
    const S = { neck: [-20, 0, 0], palmDown: 1, hands: { l: [0.35, 0.042, 0.525], r: [-0.35, 0.042, 0.525], pole: [0.6, 0, -1] },
      sym: { Hand: [-70, 0, 0], Foot: [40, 0, 0], Toe: [-60, 0, 0] } };
    return rep(mk(S, { root: [70, 0, 0], pos: [0, -0.5, 0] }), mk(S, { root: [84, 0, 0], pos: [0, -0.725, 0.062] }), 0.1);
  })() }
};
