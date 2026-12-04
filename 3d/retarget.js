// Zet een opgenomen beweging (Mixamo-FBX/GLB of CMU-BVH) over op het Rocketbox-skelet (Bip01_*).
import * as THREE from 'three';
const Q = THREE.Quaternion, V = THREE.Vector3;
const wp = o => o.getWorldPosition(new V());
const wq = o => o.getWorldQuaternion(new Q());
// bronnamen per skelettype: [heup, romp1, romp2, romp3, nek, hoofd] en per zijde [sleutelbeen, bovenarm, onderarm, hand, bovenbeen, onderbeen, voet, teen]
const SKEL = {
  mixamo: { pre: 'mixamorig', torso: ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'], side: s => [s + 'Shoulder', s + 'Arm', s + 'ForeArm', s + 'Hand', s + 'UpLeg', s + 'Leg', s + 'Foot', s + 'ToeBase'] },
  cmu: { pre: '', torso: ['Hips', 'LowerBack', 'Spine', 'Spine1', 'Neck1', 'Head'], side: s => [s + 'Shoulder', s + 'Arm', s + 'ForeArm', s + 'Hand', s + 'UpLeg', s + 'Leg', s + 'Foot', s + 'ToeBase'] }
};
const TT = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
const TS = s => [s + '_Clavicle', s + '_UpperArm', s + '_Forearm', s + '_Hand', s + '_Thigh', s + '_Calf', s + '_Foot', s + '_Toe0'];
export function retarget(tgt, src, clip, o = {}) {
  const K = SKEL[o.type || 'mixamo'], fps = o.fps || 30;
  const S = n => src.getObjectByName(K.pre + n), T = n => tgt.getObjectByName('Bip01_' + n);
  const MAP = K.torso.map((n, i) => [n, TT[i]]), ALIGN = [];
  for (const [s, t] of [['Left', 'L'], ['Right', 'R']]) {
    const a = K.side(s), b = TS(t);
    for (let i = 0; i < 8; i++) MAP.push([a[i], b[i]]);
    for (const i of [0, 1, 2, 4, 5, 6]) ALIGN.push([b[i], b[i + 1], a[i], a[i + 1]]);
  }
  const saved = new Map(); tgt.traverse(x => { if (x.isBone) saved.set(x, [x.quaternion.clone(), x.position.clone()]); });
  const t0 = o.t0 || 0, t1 = Math.min(o.t1 || clip.duration, clip.duration);
  src.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
  for (const [t, tc, s, sc] of ALIGN) {
    const tb = T(t), tk = T(tc), sb = S(s), sk = S(sc);
    if (!tb || !tk || !sb || !sk) continue;
    const sd = wp(sk).sub(wp(sb)), td = wp(tk).sub(wp(tb));
    if (sd.lengthSq() < 1e-8) continue;
    const w = new Q().setFromUnitVectors(td.normalize(), sd.normalize()).multiply(wq(tb));
    tb.quaternion.copy(wq(tb.parent).invert().multiply(w)); tb.updateMatrixWorld(true);
  }
  const pairs = MAP.map(([s, t]) => ({ s: S(s), t: T(t) })).filter(p => p.s && p.t);
  pairs.forEach(p => { p.sr = wq(p.s).invert(); p.tr = wq(p.t); p.v = []; });
  const root = T('Pelvis'), hips = S(K.torso[0]);
  // lengteverhouding via beenlengte (heup tot voet)
  const legS = wp(S(K.side('Left')[4])).distanceTo(wp(S(K.side('Left')[5]))) + wp(S(K.side('Left')[5])).distanceTo(wp(S(K.side('Left')[6])));
  const legT = wp(T('L_Thigh')).distanceTo(wp(T('L_Calf'))) + wp(T('L_Calf')).distanceTo(wp(T('L_Foot')));
  const ratio = legT / legS, r0 = wp(root);
  // rustrichting van de heup (vooruit) voor het rechtzetten van de kijkrichting
  const fwd = q => { const v = new V(0, 0, 1).applyQuaternion(q); v.y = 0; return v.normalize(); };
  const hipRest = wq(hips);
  const mixer = new THREE.AnimationMixer(src); mixer.clipAction(clip).play();
  mixer.setTime(t0); src.updateMatrixWorld(true);
  if (o.faceFront) { const a = fwd(hipRest), b = fwd(wq(hips)); o.yawFix = Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z) + (o.yaw || 0); }
  const h0 = wp(hips), pos = [], times = [];
  const n = Math.max(1, Math.round((t1 - t0) * fps));
  let groundMin = Infinity; const feet = [S(K.side('Left')[7]), S(K.side('Right')[7]), S(K.side('Left')[6]), S(K.side('Right')[6])].filter(Boolean);
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * i / n; times.push(t - t0);
    mixer.setTime(t); src.updateMatrixWorld(true);
    const d = wp(hips).sub(h0).multiplyScalar(ratio);
    if (o.inPlace) { d.x = 0; d.z = 0; }
    if (o.yawFix) d.applyAxisAngle(new V(0, 1, 0), o.yawFix);
    root.position.copy(root.parent.worldToLocal(r0.clone().add(d))); root.updateMatrixWorld(true);
    const yaw = o.yawFix ? new Q().setFromAxisAngle(new V(0, 1, 0), o.yawFix) : null;
    for (const pr of pairs) {
      let w = wq(pr.s).multiply(pr.sr);
      if (yaw) w = yaw.clone().multiply(w);
      w.multiply(pr.tr);
      pr.t.quaternion.copy(wq(pr.t.parent).invert().multiply(w)); pr.t.updateMatrixWorld(true);
      pr.v.push(...pr.t.quaternion.toArray());
    }
    pos.push(...root.position.toArray());
  }
  saved.forEach(([q, p], x) => { x.quaternion.copy(q); x.position.copy(p); });
  const tracks = pairs.map(p => new THREE.QuaternionKeyframeTrack(p.t.name + '.quaternion', times, p.v));
  tracks.push(new THREE.VectorKeyframeTrack(root.name + '.position', times, pos));
  return new THREE.AnimationClip(o.name || clip.name, t1 - t0, tracks);
}
