// Eigen 3D-animaties op het Rocketbox-skelet (Bip01_*).
// Een pose is een object { gewricht: [rx, ry, rz] } in graden, als rotatie om de lichaamsassen
// (x = naar links van de persoon, y = omhoog, z = naar voren), toegepast in het al gedraaide frame van de ouder.
// L* gewrichten worden automatisch gespiegeld naar R* als die ontbreken (alleen bij helpers).
import * as THREE from 'three';
const D = Math.PI / 180;
export const JOINTS = {
  root: 'Pelvis', spine: 'Spine', spine1: 'Spine1', spine2: 'Spine2', neck: 'Neck', head: 'Head',
  lClav: 'L_Clavicle', lArm: 'L_UpperArm', lFore: 'L_Forearm', lHand: 'L_Hand',
  rClav: 'R_Clavicle', rArm: 'R_UpperArm', rFore: 'R_Forearm', rHand: 'R_Hand',
  lThigh: 'L_Thigh', lCalf: 'L_Calf', lFoot: 'L_Foot', lToe: 'L_Toe0',
  rThigh: 'R_Thigh', rCalf: 'R_Calf', rFoot: 'R_Foot', rToe: 'R_Toe0'
};
const ORDER = Object.keys(JOINTS);
const ALIGN = [['L_UpperArm', 'L_Forearm', [0.13, -1, 0]], ['L_Forearm', 'L_Hand', [0.1, -1, 0.04]], ['L_Hand', 'L_Finger2', [0.05, -1, 0.02]],
  ['R_UpperArm', 'R_Forearm', [-0.13, -1, 0]], ['R_Forearm', 'R_Hand', [-0.1, -1, 0.04]], ['R_Hand', 'R_Finger2', [-0.05, -1, 0.02]],
  ['L_Thigh', 'L_Calf', [0.02, -1, 0]], ['L_Calf', 'L_Foot', [0, -1, -0.02]], ['R_Thigh', 'R_Calf', [-0.02, -1, 0]], ['R_Calf', 'R_Foot', [0, -1, -0.02]]];
// basishouding: rechtop, armen ontspannen langs het lichaam
export const BASE = { lArm: [0, 0, 3], rArm: [0, 0, -3], lFore: [-10, 0, 0], rFore: [-10, 0, 0] };
export const mirror = v => [v[0], -v[1], -v[2]];
// vul een pose aan: basishouding + pose, met spiegeling voor 'sym'-gewrichten
export function pose(p = {}, base = BASE) {
  const o = {};
  for (const k of ORDER) o[k] = (base[k] || [0, 0, 0]).slice();
  if (p.sym) for (const k in p.sym) { o['l' + k] = p.sym[k].slice(); o['r' + k] = mirror(p.sym[k]); }
  for (const k in p) if (!['pos', 'sym', 'g', 'feet', 'hands', 'palmDown', 'knee', 'level', 'roll', 'kneeMin'].includes(k)) o[k] = p[k].slice();
  o.palmDown = p.palmDown || 0; // 0..1: mate waarin de hand plat ligt (vloeiend overgaan)
  // voeten: [dx, dz, dy, kanteling (+ = hiel omhoog), draai (+ = tenen naar links)] t.o.v. de ruststand
  const F = v => v ? [v[0], v[1], v[2] || 0, v[3] || 0, v[4] || 0] : [NaN, NaN, NaN, NaN, NaN];
  if (p.feet) o.feet = Array.isArray(p.feet) ? p.feet.slice() : [...F(p.feet.l), ...F(p.feet.r)];
  // knie: richting van de knie (graden draai, + = naar links) los van de voetdraai, bv. been gekruist over het andere been
  if (p.knee) o.knee = [p.knee.l ?? NaN, p.knee.r ?? NaN];
  // roll: voet kantelen om zijn lengteas (graden, + = buitenkant omhoog voor links), bv. buitenkant van de voet op het andere been
  if (p.roll) o.roll = [p.roll.l || 0, p.roll.r || 0];
  // handen: [x, y, z] in m, t.o.v. de vloer tussen de voeten in rust; elleboog wijst naar pole (lichaamsassen, links; rechts gespiegeld)
  const H = v => v ? [v[0], v[1], v[2]] : [NaN, NaN, NaN];
  if (p.hands) { o.hands = [...H(p.hands.l), ...H(p.hands.r)]; const pl = p.hands.pole || [0.4, -0.2, -1]; o.elbow = [...pl, ...(p.hands.poleR || [-pl[0], pl[1], pl[2]])]; }
  // poleR (optioneel): eigen richting voor de rechterelleboog in modelassen, bv. als het lichaam gedraaid staat (anders gespiegelde pole)
  // schouders gaan vanzelf mee omhoog als de arm boven schouderhoogte komt
  for (const [sd, sg] of [['l', 1], ['r', -1]]) {
    const abd = sg * o[sd + 'Arm'][2], c = o[sd + 'Clav'];
    if (abd > 60 && !c[0] && !c[1] && !c[2]) o[sd + 'Clav'] = [0, 0, sg * Math.min(24, (abd - 60) * 0.25)];
  }
  o.pos = (p.pos || [0, 0, 0]).slice();
  o.g = p.g || 0;
  if (p.level) o.level = 1;
  if (p.kneeMin) o.kneeMin = p.kneeMin; // knie (botpunt) minstens zo hoog boven de vloer: voet gaat zo nodig omhoog
  return o;
}
const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a + (b - a) * t;
const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * t);
function poseAt(keys, ph, linear = false) {
  let i = 0; while (i < keys.length - 2 && ph >= keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1];
  const t = t1 > t0 ? (linear ? (x => x) : ease)(Math.min(1, Math.max(0, (ph - t0) / (t1 - t0)))) : 0;
  const o = {}; for (const k in a) o[k] = b[k] === undefined ? a[k] : lerp(a[k], b[k], t); return o;
}
// grondpunten: [bot, marge in m]
const GROUND = [['L_Toe0', 0.015], ['R_Toe0', 0.015], ['L_Foot', 0.075], ['R_Foot', 0.075], ['L_Hand', 0.03], ['R_Hand', 0.03],
  ['L_Calf', 0.055], ['R_Calf', 0.055], ['Pelvis', 0.11], ['Spine2', 0.12], ['Head', 0.11], ['L_Forearm', 0.04], ['R_Forearm', 0.04], ['L_Finger2', 0.012], ['R_Finger2', 0.012]];
export function makeRig(model) {
  const T = n => model.getObjectByName('Bip01_' + n);
  model.updateMatrixWorld(true);
  const rig = { model, bones: {}, rest: {}, restLocal: {}, ground: GROUND.map(([n, m]) => [T(n), m]).filter(g => g[0]) };
  for (const k of ORDER) { const b = T(JOINTS[k]); rig.bones[k] = b; rig.restLocal[k] = b.quaternion.clone(); }
  // referentiehouding: armen en benen recht omlaag (anatomische stand), zodat hoeken overal hetzelfde betekenen
  const mq = model.getWorldQuaternion(new THREE.Quaternion());
  const wp = o => o.getWorldPosition(new THREE.Vector3());
  for (const [bn, cn, dir] of ALIGN) {
    const b = T(bn), c = T(cn); if (!b || !c) continue;
    const cur = wp(c).sub(wp(b)).normalize(), want = new THREE.Vector3(...dir).normalize().applyQuaternion(mq);
    const w = new THREE.Quaternion().setFromUnitVectors(cur, want).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); b.updateMatrixWorld(true);
  }
  for (const k of ORDER) rig.rest[k] = rig.bones[k].getWorldQuaternion(new THREE.Quaternion());
  for (const k of ORDER) rig.bones[k].quaternion.copy(rig.restLocal[k]);
  model.updateMatrixWorld(true);
  rig.root0 = rig.bones.root.position.clone();
  rig.foot0 = { l: wp(rig.bones.lFoot), r: wp(rig.bones.rFoot) };
  // assen van het lichaam in wereldruimte (model kijkt naar +z)
  const inv = model.getWorldQuaternion(new THREE.Quaternion());
  rig.ax = [new THREE.Vector3(1, 0, 0).applyQuaternion(inv), new THREE.Vector3(0, 1, 0).applyQuaternion(inv), new THREE.Vector3(0, 0, 1).applyQuaternion(inv)];
  return rig;
}
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
export function applyPose(rig, p, groundY = 0, floorTarget = true) {
  const { bones, rest } = rig, acc = {};
  const modelQ = rig.model.getWorldQuaternion(new THREE.Quaternion());
  for (const k of ORDER) {
    const b = bones[k], v = p[k] || [0, 0, 0];
    // delta in lichaamsassen (Euler XYZ)
    const d = new THREE.Quaternion().setFromEuler(new THREE.Euler(v[0] * D, v[1] * D, v[2] * D, 'XYZ'));
    const dw = modelQ.clone().multiply(d).multiply(modelQ.clone().invert()); // naar wereld
    let parentK = null; for (let o = b.parent; o && !parentK; o = o.parent) parentK = ORDER.find(j => bones[j] === o) || (o === rig.model ? 'none' : null);
    // in het Biped-skelet hangen de sleutelbeenderen aan de nek: laat ze de romp volgen, niet de nek
    if ((k === 'lClav' || k === 'rClav') && (parentK === 'neck' || parentK === 'head')) parentK = 'spine2';
    // de dijen hangen in het Biped-skelet aan de wervelkolom: laat ze het bekken volgen
    if ((k === 'lThigh' || k === 'rThigh') && /^spine/.test(parentK || '')) parentK = 'root';
    const P = parentK && parentK !== 'none' ? acc[parentK] : new THREE.Quaternion();
    const w = P.clone().multiply(dw).multiply(rest[k]);
    acc[k] = w.clone().multiply(rest[k].clone().invert());
    b.quaternion.copy(b.parent.getWorldQuaternion(qa).invert().multiply(w));
    b.updateMatrixWorld(true);
  }
  // positie: verschuiving in lichaamsassen (m), daarna op de grond zetten
  const root = bones.root;
  root.position.copy(rig.root0); root.updateMatrixWorld(true);
  const wpos = root.getWorldPosition(new THREE.Vector3());
  wpos.addScaledVector(rig.ax[0], p.pos[0]).addScaledVector(rig.ax[1], p.pos[1]).addScaledVector(rig.ax[2], p.pos[2]);
  root.position.copy(root.parent.worldToLocal(wpos.clone())); root.updateMatrixWorld(true);
  // handen op de vloer (palmDown) die buiten bereik liggen: bekken zakt tot de handen er net bij kunnen (bv. vrouw met andere verhoudingen)
  if (p.hands && p.palmDown > 0.5) {
    let drop = 0;
    for (const [sd, i] of [['l', 0], ['r', 3]]) {
      const at = p.hands.slice(i, i + 3); if (Number.isNaN(at[0]) || at[1] > 0.2) continue;
      const o = rig.foot0.l.clone().add(rig.foot0.r).multiplyScalar(0.5); o.y = 0;
      const T = o.addScaledVector(rig.ax[0], at[0]).addScaledVector(rig.ax[1], at[1]).addScaledVector(rig.ax[2], at[2]);
      const S = bones[sd + 'Arm'].getWorldPosition(new THREE.Vector3()), E = bones[sd + 'Fore'].getWorldPosition(new THREE.Vector3()), H = bones[sd + 'Hand'].getWorldPosition(new THREE.Vector3());
      const L = (S.distanceTo(E) + E.distanceTo(H)) * 0.995, h2 = (S.x - T.x) ** 2 + (S.z - T.z) ** 2, v = S.y - T.y;
      if (h2 < L * L && v * v + h2 > L * L) drop = Math.max(drop, v - Math.sqrt(L * L - h2));
    }
    if (drop > 0) { wpos.y -= drop; root.position.copy(root.parent.worldToLocal(wpos.clone())); root.updateMatrixWorld(true); }
  }
  if (p.hands) { armIK(rig, 'l', p.hands.slice(0, 3), p.elbow); armIK(rig, 'r', p.hands.slice(3, 6), p.elbow.slice(3, 6)); }
  if (p.palmDown > 0.001) { palmDown(rig, 'l', p.palmDown); palmDown(rig, 'r', p.palmDown); }
  if (p.feet) for (const [sd, i] of [['l', 0], ['r', 5]]) {
    const off = p.feet.slice(i, i + 5), kn = p.knee && p.knee[i ? 1 : 0], rl = p.roll && (i ? -p.roll[1] : p.roll[0]);
    legIK(rig, sd, off, kn, rl);
    // knie niet door de vloer: til de enkel op tot de knie hoog genoeg staat
    // knie niet door de vloer: draai de knie geleidelijk naar buiten (zoals bij lange bovenbenen) tot hij hoog genoeg staat
    let ky0 = (kn === undefined || Number.isNaN(kn)) ? (off[4] || 0) : kn;
    for (let it = 0; p.kneeMin && !Number.isNaN(off[0]) && it < 12; it++) {
      const ky = bones[sd + 'Calf'].getWorldPosition(new THREE.Vector3()).y;
      if (ky >= p.kneeMin) break;
      ky0 += sd === 'l' ? 7 : -7; legIK(rig, sd, off, ky0, rl);
    }
  }
  if (floorTarget) {
    let min = Infinity; const v = new THREE.Vector3();
    for (const [b, m] of rig.ground) { b.getWorldPosition(v); min = Math.min(min, v.y - m); }
    wpos.y += groundY - min;
    root.position.copy(root.parent.worldToLocal(wpos)); root.updateMatrixWorld(true);
    // level: lichaam om de tenen kantelen tot ook de ellebogen op de vloer rusten (onderarmsteun, elk figuur)
    if (p.level) levelOnElbows(rig, groundY);
  }
}
function levelOnElbows(rig, groundY) {
  const B = rig.bones, root = B.root, W = n => rig.model.getObjectByName('Bip01_' + n).getWorldPosition(new THREE.Vector3());
  const piv = W('L_Toe0').add(W('R_Toe0')).multiplyScalar(0.5); piv.y = groundY;
  const elb = () => W('L_Forearm').add(W('R_Forearm')).multiplyScalar(0.5);
  const turn = ang => {
    const q = new THREE.Quaternion().setFromAxisAngle(rig.ax[0], ang);
    const wq = root.getWorldQuaternion(new THREE.Quaternion()), wp = root.getWorldPosition(new THREE.Vector3());
    wp.sub(piv).applyQuaternion(q).add(piv);
    root.position.copy(root.parent.worldToLocal(wp));
    root.quaternion.copy(root.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q.multiply(wq)));
    root.updateMatrixWorld(true);
  };
  const E = elb(), dE = E.y - (groundY + 0.04), r = Math.hypot(E.x - piv.x, E.z - piv.z);
  if (Math.abs(dE) < 0.003 || r < 0.3) return;
  const th = Math.asin(Math.max(-0.5, Math.min(0.5, dE / r)));
  turn(th); if (Math.abs(elb().y - (groundY + 0.04)) > Math.abs(dE)) turn(-2 * th);
}
// hand plat neerleggen: handpalm omlaag, vingers naar voren (bv. steunen op een stoel)
const PALM = { l: new THREE.Matrix4().set(0, 0, -1, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 1), r: new THREE.Matrix4().set(0, 0, 1, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 1) };
function palmDown(rig, sd, amt = 1) {
  const h = rig.bones[sd + 'Hand'], mq = rig.model.getWorldQuaternion(new THREE.Quaternion());
  const R = new THREE.Quaternion().setFromRotationMatrix(PALM[sd]);
  const w = mq.clone().multiply(R).multiply(mq.clone().invert()).multiply(rig.rest[sd + 'Hand']);
  if (amt < 1) w.copy(h.getWorldQuaternion(new THREE.Quaternion()).slerp(w, amt));
  h.quaternion.copy(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); h.updateMatrixWorld(true);
}
// voet op een vaste plek zetten: [dx, dz] in lichaamsassen (m) t.o.v. de ruststand van de voet; voet blijft plat
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
function aimBone(b, from, to) {
  const q = new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  const w = q.multiply(b.getWorldQuaternion(new THREE.Quaternion()));
  b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); b.updateMatrixWorld(true);
}
// twee-botsketen (heup-knie-enkel of schouder-elleboog-pols) naar doel T; het middelste gewricht wijst naar pole
function twoBone(b1, b2, b3, T, pole) {
  const W = o => o.getWorldPosition(new THREE.Vector3());
  const H = W(b1), K = W(b2), A = W(b3), a = H.distanceTo(K), b = K.distanceTo(A);
  let d = H.distanceTo(T); const u = T.clone().sub(H).normalize(); d = Math.min(d, a + b - 1e-4);
  const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))), sinA = Math.sqrt(1 - cosA * cosA);
  const fwd = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  const K2 = H.clone().addScaledVector(u, a * cosA).addScaledVector(fwd, a * sinA);
  aimBone(b1, K.clone().sub(H), K2.clone().sub(H));
  const K3 = W(b2), A3 = W(b3); aimBone(b2, A3.clone().sub(K3), T.clone().sub(K3));
}
function legIK(rig, sd, off, knee, roll) {
  if (Number.isNaN(off[0])) return;
  const th = rig.bones[sd + 'Thigh'], ca = rig.bones[sd + 'Calf'], ft = rig.bones[sd + 'Foot'];
  const T = rig.foot0[sd].clone().addScaledVector(rig.ax[0], off[0]).addScaledVector(rig.ax[2], off[1]).addScaledVector(rig.ax[1], off[2] || 0);
  const yaw = new THREE.Quaternion().setFromAxisAngle(rig.ax[1], (off[4] || 0) * D);
  const pitchAx = rig.ax[0].clone().applyQuaternion(yaw), pitch = new THREE.Quaternion().setFromAxisAngle(pitchAx, (off[3] || 0) * D);
  const kq = (knee === undefined || Number.isNaN(knee)) ? yaw : new THREE.Quaternion().setFromAxisAngle(rig.ax[1], knee * D);
  twoBone(th, ca, ft, T, rig.ax[2].clone().applyQuaternion(kq));
  const rq = new THREE.Quaternion().setFromAxisAngle(rig.ax[2].clone().applyQuaternion(yaw), (roll || 0) * D);
  const w = rq.multiply(pitch).multiply(yaw).multiply(rig.rest[sd + 'Foot']);
  ft.quaternion.copy(ft.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); ft.updateMatrixWorld(true);
}
function armIK(rig, sd, at, pole) {
  if (Number.isNaN(at[0])) return;
  const o = rig.foot0.l.clone().add(rig.foot0.r).multiplyScalar(0.5); o.y = 0;
  const T = o.addScaledVector(rig.ax[0], at[0]).addScaledVector(rig.ax[1], at[1]).addScaledVector(rig.ax[2], at[2]);
  const pv = rig.ax[0].clone().multiplyScalar(pole[0]).addScaledVector(rig.ax[1], pole[1]).addScaledVector(rig.ax[2], pole[2]);
  twoBone(rig.bones[sd + 'Arm'], rig.bones[sd + 'Fore'], rig.bones[sd + 'Hand'], T, pv);
}
// def: { dur, keys: [[fase 0..1, pose]], ground?: hoogte (m) }
export function makeClip(rig, def, name, fps = 30) {
  const n = Math.max(2, Math.round(def.dur * fps)), times = [], vals = {}, pos = [];
  for (const k of ORDER) vals[k] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; times.push(t * def.dur);
    const ps = poseAt(def.keys, t, def.smooth); applyPose(rig, ps, (def.ground || 0) + ps.g, def.floor !== false);
    for (const k of ORDER) vals[k].push(...rig.bones[k].quaternion.toArray());
    pos.push(...rig.bones.root.position.toArray());
  }
  const tracks = ORDER.map(k => new THREE.QuaternionKeyframeTrack(rig.bones[k].name + '.quaternion', times, vals[k]));
  tracks.push(new THREE.VectorKeyframeTrack(rig.bones.root.name + '.position', times, pos));
  // terug naar rust
  for (const k of ORDER) rig.bones[k].quaternion.copy(rig.restLocal[k]);
  rig.bones.root.position.copy(rig.root0);
  return new THREE.AnimationClip(name, def.dur, tracks);
}
