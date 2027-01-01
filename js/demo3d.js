// CorpoLibero Golf PWA — Real-Time 3D Anatomical Golfer Engine (Three.js WebGL, Offline, Interactive 360° Orbit)
import * as THREE from './vendor/three.module.min.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function createStudioColors() {
  const cs = getComputedStyle(document.documentElement);
  const bg = (cs.getPropertyValue('--bg') || '').trim() || '#f4f6f3';
  const isDark = /^#0|^#1|^rgb\(\s*[0-3]?\d,/.test(bg);
  return {
    isDark,
    stageBg: isDark ? 0x161f1b : 0xf2f5f1,
    floor: isDark ? 0x1c2722 : 0xe8eee7,
    mat: isDark ? 0x205442 : 0x286e55,
    matTrim: isDark ? 0x3ea882 : 0x1d5440,
    skin: 0xdca982,
    shirt: isDark ? 0x2ba176 : 0x1f6f54,
    shirtAccent: 0xeef4f0,
    shorts: 0x24303c,
    shoe: 0xf1f5f2,
    sole: 0x1e293b,
    cap: 0x1c2630,
    hair: 0x3b2a1f,
    highlight: 0xf59e0b
  };
}

function makeCapsuleMesh(radius, length, mat, scaleX = 1, scaleZ = 1) {
  const geom = new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 8, 16);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.scale.set(scaleX, 1, scaleZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildGolferRig(colors) {
  const mats = {
    skin: new THREE.MeshStandardMaterial({ color: colors.skin, roughness: 0.62, metalness: 0.02 }),
    shirt: new THREE.MeshStandardMaterial({ color: colors.shirt, roughness: 0.72, metalness: 0.04 }),
    collar: new THREE.MeshStandardMaterial({ color: colors.shirtAccent, roughness: 0.68 }),
    shorts: new THREE.MeshStandardMaterial({ color: colors.shorts, roughness: 0.78, metalness: 0.04 }),
    shoe: new THREE.MeshStandardMaterial({ color: colors.shoe, roughness: 0.45 }),
    sole: new THREE.MeshStandardMaterial({ color: colors.sole, roughness: 0.85 }),
    cap: new THREE.MeshStandardMaterial({ color: colors.cap, roughness: 0.65 }),
    hair: new THREE.MeshStandardMaterial({ color: colors.hair, roughness: 0.88 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 }),
    glow: new THREE.MeshBasicMaterial({ color: colors.highlight, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
  };

  // Root holds full-body orientation & world translation
  const root = new THREE.Group();

  // Pelvis (center of mass at y=0.94 when standing)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.19), mats.shorts);
  pelvisMesh.position.set(0, 0.02, 0);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  // Round pelvis with capsule shell
  const pelvisCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.12, 8, 16), mats.shorts);
  pelvisCap.rotation.z = Math.PI / 2;
  pelvisCap.scale.set(1, 1, 0.86);
  pelvisCap.position.set(0, 0.015, 0);
  pelvisCap.castShadow = true;
  pelvisCap.receiveShadow = true;
  pelvis.add(pelvisCap);

  // Subtle belt line to read hip rotation clearly!
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.013, 8, 24), mats.sole);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.12, 0.78, 1);
  belt.position.set(0, 0.092, 0);
  pelvis.add(belt);
  // Belt buckle front (+Z) so front/twist reads immediately
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.022), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 }));
  buckle.position.set(0, 0.092, 0.108);
  pelvis.add(buckle);

  // Lumbar spine pivot
  const spine = new THREE.Group();
  spine.position.set(0, 0.095, 0);
  pelvis.add(spine);

  // Waist/lower torso (tapered polo)
  const waistMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.20, 18), mats.shirt);
  waistMesh.scale.set(1.06, 1, 0.74);
  waistMesh.position.set(0, 0.10, 0);
  waistMesh.castShadow = true;
  waistMesh.receiveShadow = true;
  spine.add(waistMesh);

  // Thoracic chest pivot (drives real 3D golf shoulder rotation!)
  const chest = new THREE.Group();
  chest.position.set(0, 0.20, 0);
  spine.add(chest);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.145, 0.28, 20), mats.shirt);
  chestMesh.scale.set(1.08, 1, 0.76);
  chestMesh.position.set(0, 0.13, 0);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  chest.add(chestMesh);

  // Rounded chest pectorals & shoulders cap
  const pecCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.19, 8, 16), mats.shirt);
  pecCap.rotation.z = Math.PI / 2;
  pecCap.scale.set(0.95, 1, 0.86);
  pecCap.position.set(0, 0.215, 0.015);
  pecCap.castShadow = true;
  chest.add(pecCap);

  // Polo front placket stripe (+Z) so torso twist reads with 100% clarity!
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.13, 0.025), mats.collar);
  placket.position.set(0, 0.20, 0.128);
  chest.add(placket);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 20), mats.collar);
  collar.rotation.x = Math.PI / 2 + 0.18;
  collar.position.set(0, 0.278, 0.006);
  chest.add(collar);

  // Neck + Head
  const neck = new THREE.Group();
  neck.position.set(0, 0.285, 0.008);
  chest.add(neck);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.11, 14), mats.skin);
  neckMesh.position.set(0, 0.045, 0);
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.165, 0.012);
  neck.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), mats.skin);
  skull.scale.set(0.88, 1.06, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Subtle nose (+Z), eyes, ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.042, 8), mats.skin);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.005, 0.105);
  head.add(nose);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), mats.eye);
    eye.position.set(sx * 0.032, 0.016, 0.088);
    head.add(eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.skin);
    ear.scale.set(0.55, 1.0, 0.8);
    ear.position.set(sx * 0.092, 0.0, -0.006);
    head.add(ear);
  }

  // Hair back
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.104, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.hair);
  hair.rotation.x = -0.55;
  hair.scale.set(0.9, 1.02, 0.97);
  hair.position.set(0, 0.012, -0.012);
  head.add(hair);

  // Sculpted Golf Cap + curved visor (+Z)
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.109, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.cap);
  capDome.scale.set(0.92, 0.94, 1.0);
  capDome.position.set(0, 0.025, 0.0);
  capDome.castShadow = true;
  head.add(capDome);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.102, 0.016, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84), mats.cap);
  visor.position.set(0, 0.028, 0.068);
  visor.rotation.x = 0.12;
  visor.castShadow = true;
  head.add(visor);
  // Subtle emerald emblem on cap front
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), mats.shirt);
  logo.position.set(0, 0.072, 0.096);
  logo.rotation.x = -0.35;
  head.add(logo);

  // Build symmetric arms
  function makeArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.215, 0.225, 0);
    chest.add(sh);
    // Deltoid / polo sleeve
    const sleeve = makeCapsuleMesh(0.056, 0.18, mats.shirt, 1.02, 1.0);
    sleeve.position.set(0, -0.06, 0);
    sh.add(sleeve);
    const upper = makeCapsuleMesh(0.044, 0.29, mats.skin);
    upper.position.set(0, -0.145, 0);
    sh.add(upper);

    const el = new THREE.Group();
    el.position.set(0, -0.285, 0);
    sh.add(el);
    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), mats.skin);
    el.add(elbowBall);
    const fore = makeCapsuleMesh(0.036, 0.26, mats.skin);
    fore.position.set(0, -0.13, 0);
    el.add(fore);

    const wr = new THREE.Group();
    wr.position.set(0, -0.26, 0);
    el.add(wr);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.092, 0.034), mats.skin);
    hand.position.set(0, -0.042, 0.004);
    hand.castShadow = true;
    wr.add(hand);
    return { sh, el, wr };
  }

  // Build symmetric legs
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.025, 0);
    pelvis.add(hip);
    // Shorts leg
    const shortLeg = makeCapsuleMesh(0.082, 0.28, mats.shorts, 1.02, 1.04);
    shortLeg.position.set(0, -0.125, 0);
    hip.add(shortLeg);
    // Thigh skin
    const thigh = makeCapsuleMesh(0.062, 0.43, mats.skin, 1.0, 1.06);
    thigh.position.set(0, -0.215, 0);
    hip.add(thigh);

    const kn = new THREE.Group();
    kn.position.set(0, -0.43, 0);
    hip.add(kn);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), mats.skin);
    kn.add(kneeCap);
    // Calf muscle
    const shin = makeCapsuleMesh(0.048, 0.42, mats.skin, 0.94, 1.06);
    shin.position.set(0, -0.21, -0.005);
    kn.add(shin);

    const an = new THREE.Group();
    an.position.set(0, -0.42, 0);
    kn.add(an);
    // Golf sneaker (white upper + emerald stripe + dark sole)
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.066, 0.22), mats.shoe);
    shoeUpper.position.set(0, -0.022, 0.055);
    shoeUpper.castShadow = true;
    shoeUpper.receiveShadow = true;
    an.add(shoeUpper);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.047, 10, 10), mats.shoe);
    toe.scale.set(0.96, 0.68, 1.05);
    toe.position.set(0, -0.026, 0.16);
    toe.castShadow = true;
    an.add(toe);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.016, 0.10), mats.shirt);
    stripe.position.set(0, -0.022, 0.06);
    an.add(stripe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.024, 0.24), mats.sole);
    sole.position.set(0, -0.06, 0.06);
    sole.castShadow = true;
    sole.receiveShadow = true;
    an.add(sole);
    return { hip, kn, an };
  }

  const lArm = makeArm(1);   // golfer's left (+X on viewer's left? Wait: facing +Z, golfer's LEFT is +X!)
  const rArm = makeArm(-1);  // golfer's right (-X)
  const lLeg = makeLeg(1);
  const rLeg = makeLeg(-1);

  // Pulsing target ring (placed at pelvis/chest/floor as needed)
  const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.26, 32), mats.glow);
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(0, 0.02, 0);
  glowRing.visible = false;

  // Optional simple golf club / alignment prop for speed_swings & standing_t_turn
  const club = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.92, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 }));
  shaft.position.set(0, -0.46, 0);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.22, 8), mats.sole);
  grip.position.set(0, -0.08, 0);
  const clubHead = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.11), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 }));
  clubHead.position.set(0, -0.92, 0.045);
  club.add(shaft, grip, clubHead);
  club.visible = false;
  rArm.wr.add(club);

  return { root, pelvis, spine, chest, neck, head, lArm, rArm, lLeg, rLeg, glowRing, club, mats };
}

function resetPose(rig) {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.pelvis.position.set(0, 0.94, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0);
  rig.chest.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  for (const a of [rig.lArm, rig.rArm]) {
    a.sh.rotation.set(0, 0, 0);
    a.el.rotation.set(0, 0, 0);
    a.wr.rotation.set(0, 0, 0);
  }
  for (const l of [rig.lLeg, rig.rLeg]) {
    l.hip.rotation.set(0, 0, 0);
    l.kn.rotation.set(0, 0, 0);
    l.an.rotation.set(0, 0, 0);
  }
  rig.club.visible = false;
  rig.glowRing.visible = false;
  rig.glowRing.position.set(0, 0.02, 0);
  rig.glowRing.rotation.set(-Math.PI / 2, 0, 0);
  rig.glowRing.scale.set(1, 1, 1);
}

// Helper: slight athletic standing address posture
function setAddressPose(rig, bend = 0.36) {
  rig.pelvis.position.set(0, 0.90, -0.05);
  rig.spine.rotation.x = bend * 0.55;
  rig.chest.rotation.x = bend * 0.45;
  rig.head.rotation.x = -bend * 0.2;
  rig.lLeg.hip.rotation.x = -0.32;
  rig.rLeg.hip.rotation.x = -0.32;
  rig.lLeg.kn.rotation.x = 0.34;
  rig.rLeg.kn.rotation.x = 0.34;
  rig.lLeg.an.rotation.x = -0.04;
  rig.rLeg.an.rotation.x = -0.04;
  rig.lLeg.hip.rotation.z = 0.09;
  rig.rLeg.hip.rotation.z = -0.09;
}

// Helper: quadruped (all fours)
function setAllFoursPose(rig) {
  rig.root.rotation.x = Math.PI / 2;
  rig.root.position.set(0, 0.60, -0.35);
  rig.pelvis.position.set(0, 0.0, 0);
  rig.lLeg.hip.rotation.x = -Math.PI / 2;
  rig.rLeg.hip.rotation.x = -Math.PI / 2;
  rig.lLeg.kn.rotation.x = Math.PI / 2;
  rig.rLeg.kn.rotation.x = Math.PI / 2;
  rig.lArm.sh.rotation.x = -Math.PI / 2;
  rig.rArm.sh.rotation.x = -Math.PI / 2;
  rig.lArm.el.rotation.x = -0.05;
  rig.rArm.el.rotation.x = -0.05;
  rig.neck.rotation.x = -0.5;
}

// Helper: supine (lying on back, head -Z, feet +Z)
function setSupinePose(rig) {
  rig.root.rotation.x = -Math.PI / 2;
  rig.root.position.set(0, 0.105, 0.25);
  rig.pelvis.position.set(0, 0, 0);
  rig.head.rotation.x = 0.25;
}

// Helper: prone (lying on stomach, head +Z, face down)
function setPronePose(rig) {
  rig.root.rotation.x = Math.PI / 2;
  rig.root.position.set(0, 0.115, -0.25);
  rig.pelvis.position.set(0, 0, 0);
  rig.neck.rotation.x = -0.45;
}

function applyExercisePose(rig, id, t) {
  resetPose(rig);
  const w = Math.sin(t * 1.9);
  const c = (Math.sin(t * 2.0 - Math.PI / 2) + 1) / 2;
  let phase = 'Esegui con controllo';
  let pulse = 0.92 + Math.sin(t * 4.5) * 0.12;
  rig.mats.glow.opacity = 0.45 + Math.sin(t * 4.5) * 0.2;

  switch (id) {
    /* ---- 1. STANDING THORACIC ROTATION (GOLF ADDRESS) ---- */
    case 'standing_t_turn': {
      setAddressPose(rig, 0.34);
      const twist = w * 56 * DEG;
      rig.chest.rotation.y = twist;
      rig.spine.rotation.y = twist * 0.35;
      rig.head.rotation.y = -twist * 0.25; // eyes on imaginary ball!
      // Crossed arms cleanly over chest
      rig.lArm.sh.rotation.set(-1.18, -0.45, 0.25);
      rig.lArm.el.rotation.x = -1.78;
      rig.rArm.sh.rotation.set(-1.18, 0.45, -0.25);
      rig.rArm.el.rotation.x = -1.78;
      rig.glowRing.visible = true;
      rig.glowRing.position.set(0, 0.02, 0);
      rig.glowRing.scale.setScalar(1.35 * pulse);
      phase = w > 0.15 ? 'Ruota il petto a destra · Bacino fermo' : w < -0.15 ? 'Ruota il petto a sinistra · Bacino fermo' : 'Posizione di address · Spalle sciolte';
      break;
    }

    /* ---- 2. SPEED SWINGS ---- */
    case 'speed_swings': {
      const s = Math.sin(t * 3.1);
      setAddressPose(rig, 0.38);
      rig.chest.rotation.y = s * 76 * DEG;
      rig.spine.rotation.y = s * 28 * DEG;
      rig.pelvis.rotation.y = s * 30 * DEG;
      rig.head.rotation.y = -s * 20 * DEG;
      rig.lArm.sh.rotation.set(-0.95 - Math.abs(s) * 0.28, -0.28, -0.18 - s * 0.2);
      rig.rArm.sh.rotation.set(-0.95 - Math.abs(s) * 0.28, 0.28, 0.18 - s * 0.2);
      rig.lArm.el.rotation.x = -0.42;
      rig.rArm.el.rotation.x = -0.42;
      rig.club.visible = true;
      rig.club.rotation.set(-0.65, 0, -0.12);
      phase = s > 0.35 ? 'Backswing carico!' : s < -0.35 ? 'Follow-through veloce!' : 'Passaggio all\'impatto!';
      break;
    }

    /* ---- 3. SQUAT ---- */
    case 'squat': {
      const d = c;
      rig.pelvis.position.set(0, lerp(0.92, 0.56, d), lerp(0, -0.16, d));
      rig.spine.rotation.x = lerp(0.05, 0.32, d);
      rig.chest.rotation.x = lerp(0.03, 0.20, d);
      rig.lLeg.hip.rotation.x = lerp(0, -1.52, d);
      rig.rLeg.hip.rotation.x = lerp(0, -1.52, d);
      rig.lLeg.kn.rotation.x = lerp(0.02, 1.56, d);
      rig.rLeg.kn.rotation.x = lerp(0.02, 1.56, d);
      rig.lLeg.an.rotation.x = lerp(0, -0.22, d);
      rig.rLeg.an.rotation.x = lerp(0, -0.22, d);
      rig.lLeg.hip.rotation.z = 0.14;
      rig.rLeg.hip.rotation.z = -0.14;
      rig.lArm.sh.rotation.x = lerp(-0.1, -1.48, d);
      rig.rArm.sh.rotation.x = lerp(-0.1, -1.48, d);
      rig.glowRing.visible = true;
      rig.glowRing.scale.setScalar(1.25 * pulse);
      phase = d > 0.55 ? '1. Scendi spingendo i fianchi indietro' : '2. Spingi forte dai talloni';
      break;
    }

    /* ---- 4. JUMP SQUAT ---- */
    case 'jump_squat': {
      const jp = (t * 2.5) % (Math.PI * 2);
      const lift = Math.max(0, Math.sin(jp)) * 0.30;
      const d = Math.max(0, -Math.sin(jp));
      rig.pelvis.position.set(0, 0.92 + lift - d * 0.34, -d * 0.14);
      rig.spine.rotation.x = d * 0.32;
      rig.lLeg.hip.rotation.x = -d * 1.45;
      rig.rLeg.hip.rotation.x = -d * 1.45;
      rig.lLeg.kn.rotation.x = d * 1.48;
      rig.rLeg.kn.rotation.x = d * 1.48;
      rig.lLeg.an.rotation.x = lift > 0.04 ? 0.5 : -d * 0.2;
      rig.rLeg.an.rotation.x = lift > 0.04 ? 0.5 : -d * 0.2;
      rig.lArm.sh.rotation.x = lift > 0.04 ? -2.4 : 0.4 * d;
      rig.rArm.sh.rotation.x = lift > 0.04 ? -2.4 : 0.4 * d;
      phase = lift > 0.05 ? 'ESPLODI verso l\'alto!' : 'Atterra morbido e carica';
      break;
    }

    /* ---- 5. LUNGE TWIST ---- */
    case 'lunge_twist': {
      const d = Math.abs(w);
      const side = w >= 0 ? 1 : -1;
      rig.pelvis.position.set(0, lerp(0.92, 0.62, d), 0);
      rig.lLeg.hip.rotation.x = side > 0 ? lerp(0, -1.28, d) : lerp(0, 0.55, d);
      rig.lLeg.kn.rotation.x = side > 0 ? lerp(0.05, 1.32, d) : lerp(0.05, 1.15, d);
      rig.rLeg.hip.rotation.x = side < 0 ? lerp(0, -1.28, d) : lerp(0, 0.55, d);
      rig.rLeg.kn.rotation.x = side < 0 ? lerp(0.05, 1.32, d) : lerp(0.05, 1.15, d);
      rig.chest.rotation.y = side * d * 55 * DEG;
      rig.lArm.sh.rotation.set(-1.35, 0, -0.35 * d);
      rig.rArm.sh.rotation.set(-1.35, 0, 0.35 * d);
      rig.lArm.el.rotation.x = -0.3;
      rig.rArm.el.rotation.x = -0.3;
      phase = side > 0 ? 'Affondo e torsione a sinistra' : 'Affondo e torsione a destra';
      break;
    }

    /* ---- 6. SPLIT DRIVE ---- */
    case 'split_drive': {
      const drive = c;
      rig.pelvis.position.set(0, lerp(0.66, 0.94, drive), 0);
      rig.lLeg.hip.rotation.x = lerp(-1.15, -0.05, drive);
      rig.lLeg.kn.rotation.x = lerp(1.15, 0.05, drive);
      rig.rLeg.hip.rotation.x = lerp(0.55, -1.65, drive);
      rig.rLeg.kn.rotation.x = lerp(1.0, 1.45, drive);
      rig.lArm.sh.rotation.x = lerp(-1.0, 0.5, drive);
      rig.rArm.sh.rotation.x = lerp(0.45, -1.55, drive);
      rig.lArm.el.rotation.x = -1.2;
      rig.rArm.el.rotation.x = -1.2;
      phase = drive > 0.55 ? 'SPINGI il ginocchio su!' : 'Carica indietro in affondo';
      break;
    }

    /* ---- 7. SKATER HOPS ---- */
    case 'skater_hops': {
      const x = w * 0.42;
      const side = w >= 0 ? 1 : -1;
      rig.root.position.x = x;
      rig.pelvis.position.y = 0.80 + Math.abs(Math.cos(t * 1.9)) * 0.14;
      rig.spine.rotation.x = 0.32;
      rig.spine.rotation.z = -side * 0.15;
      if (side > 0) {
        rig.lLeg.hip.rotation.set(-0.55, 0, 0.15); rig.lLeg.kn.rotation.x = 0.55;
        rig.rLeg.hip.rotation.set(0.35, 0, 0.35); rig.rLeg.kn.rotation.x = 0.7;
      } else {
        rig.rLeg.hip.rotation.set(-0.55, 0, -0.15); rig.rLeg.kn.rotation.x = 0.55;
        rig.lLeg.hip.rotation.set(0.35, 0, -0.35); rig.lLeg.kn.rotation.x = 0.7;
      }
      rig.lArm.sh.rotation.set(-0.85, 0, side * -0.5); rig.lArm.el.rotation.x = -1.1;
      rig.rArm.sh.rotation.set(-0.85, 0, side * -0.5); rig.rArm.el.rotation.x = -1.1;
      phase = side > 0 ? 'Salta e stabilizza a sinistra!' : 'Salta e stabilizza a destra!';
      break;
    }

    /* ---- 8. SINGLE LEG HINGE ---- */
    case 'single_leg_hinge': {
      const h = c;
      rig.pelvis.position.y = 0.90 - h * 0.04;
      rig.spine.rotation.x = h * 0.72;
      rig.chest.rotation.x = h * 0.42;
      rig.lLeg.hip.rotation.x = -h * 0.22;
      rig.lLeg.kn.rotation.x = h * 0.24;
      rig.rLeg.hip.rotation.x = h * 1.15;
      rig.rLeg.kn.rotation.x = 0.06;
      rig.lArm.sh.rotation.x = h * -0.5;
      rig.rArm.sh.rotation.x = h * -0.5;
      phase = h > 0.5 ? 'Busto avanti · Gamba dietro in linea' : 'Risali spingendo dal gluteo';
      break;
    }

    /* ---- 9. STORK TURN ---- */
    case 'stork_turn': {
      rig.pelvis.rotation.y = w * 42 * DEG;
      rig.chest.rotation.y = -w * 15 * DEG;
      rig.rLeg.hip.rotation.set(-1.35, 0, 0);
      rig.rLeg.kn.rotation.x = 1.45;
      rig.lArm.sh.rotation.set(-0.95, -0.5, 0); rig.lArm.el.rotation.x = -1.5;
      rig.rArm.sh.rotation.set(-0.95, 0.5, 0); rig.rArm.el.rotation.x = -1.5;
      phase = 'Su una gamba · Ruota il bacino';
      break;
    }

    /* ---- 10. CALF RAISE ---- */
    case 'calf_raise': {
      const r = c;
      rig.pelvis.position.y = 0.94 + r * 0.11;
      rig.lLeg.an.rotation.x = r * 0.58;
      rig.rLeg.an.rotation.x = r * 0.58;
      rig.lLeg.hip.rotation.z = 0.07;
      rig.rLeg.hip.rotation.z = -0.07;
      rig.lArm.sh.rotation.z = 0.12;
      rig.rArm.sh.rotation.z = -0.12;
      phase = r > 0.55 ? 'Spingi alto sugli avampiedi!' : 'Scendi lento e controllato';
      break;
    }

    /* ---- 11. PELVIC TILT ---- */
    case 'pelvic_tilt': {
      setAddressPose(rig, 0.38);
      rig.pelvis.rotation.x = w * 22 * DEG;
      rig.spine.rotation.x = 0.22 - w * 18 * DEG;
      rig.lArm.sh.rotation.set(-1.1, -0.5, 0); rig.lArm.el.rotation.x = -1.6;
      rig.rArm.sh.rotation.set(-1.1, 0.5, 0); rig.rArm.el.rotation.x = -1.6;
      phase = w > 0 ? 'Inarca dolcemente il bacino' : 'Retroversione · Attiva il basso addome';
      break;
    }

    /* ---- 12. HIP CIRCLES ---- */
    case 'hip_circles': {
      const a = t * 2.2;
      rig.rLeg.hip.rotation.set(-0.95 - Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.45 - 0.15);
      rig.rLeg.kn.rotation.x = 1.45;
      rig.lArm.sh.rotation.z = 0.22;
      rig.rArm.sh.rotation.z = -0.22;
      phase = 'Cerchi ampi con il ginocchio';
      break;
    }

    /* ---- 13. SIDE REACH ---- */
    case 'side_reach': {
      const bend = w * 28 * DEG;
      rig.spine.rotation.z = bend * 0.55;
      rig.chest.rotation.z = bend * 0.45;
      if (w >= 0) {
        rig.rArm.sh.rotation.z = -2.65;
        rig.lArm.sh.rotation.z = 0.12;
      } else {
        rig.lArm.sh.rotation.z = 2.65;
        rig.rArm.sh.rotation.z = -0.12;
      }
      phase = w > 0 ? 'Allunga il fianco destro verso l\'alto' : 'Allunga il fianco sinistro verso l\'alto';
      break;
    }

    /* ---- 14. WALL ANGELS ---- */
    case 'wall_angels': {
      const slide = c;
      rig.pelvis.position.set(0, 0.90, -0.05);
      rig.lLeg.hip.rotation.x = -0.24; rig.rLeg.hip.rotation.x = -0.24;
      rig.lLeg.kn.rotation.x = 0.26; rig.rLeg.kn.rotation.x = 0.26;
      rig.lArm.sh.rotation.set(-0.15, 0, lerp(1.25, 2.35, slide));
      rig.rArm.sh.rotation.set(-0.15, 0, lerp(-1.25, -2.35, slide));
      rig.lArm.el.rotation.set(-1.35, 0, 0.15);
      rig.rArm.el.rotation.set(-1.35, 0, -0.15);
      phase = slide > 0.5 ? 'Scorri in alto aprendo il petto' : 'Tira i gomiti giù e indietro';
      break;
    }

    /* ---- 15. NECK ROTATION ---- */
    case 'neck_rotation': {
      rig.neck.rotation.y = w * 58 * DEG;
      rig.head.rotation.y = w * 18 * DEG;
      phase = w > 0.2 ? 'Ruota il capo a destra · Spalle ferme' : w < -0.2 ? 'Ruota il capo a sinistra · Spalle ferme' : 'Sguardo dritto avanti';
      break;
    }

    /* ---- 16. HAMSTRING FORWARD FOLD ---- */
    case 'hamstring_fold': {
      const f = c;
      rig.pelvis.position.set(0, 0.92 - f * 0.04, -f * 0.08);
      rig.spine.rotation.x = f * 1.15;
      rig.chest.rotation.x = f * 0.65;
      rig.head.rotation.x = f * 0.45;
      rig.lLeg.hip.rotation.x = -f * 0.14; rig.lLeg.kn.rotation.x = f * 0.16;
      rig.rLeg.hip.rotation.x = -f * 0.14; rig.rLeg.kn.rotation.x = f * 0.16;
      rig.lArm.sh.rotation.x = -f * 1.55;
      rig.rArm.sh.rotation.x = -f * 1.55;
      phase = f > 0.55 ? 'Rilassa testa e spalle verso terra' : 'Risali lento una vertebra alla volta';
      break;
    }

    /* ---- 17. STANDING QUAD STRETCH ---- */
    case 'quad_stretch': {
      const pull = c;
      rig.rLeg.hip.rotation.x = 0.08 + pull * 0.12;
      rig.rLeg.kn.rotation.x = lerp(1.65, 2.22, pull);
      rig.rArm.sh.rotation.set(0.45, 0, -0.18);
      rig.rArm.el.rotation.x = -0.35;
      rig.lArm.sh.rotation.set(-0.65, 0, 0.2);
      rig.lArm.el.rotation.x = -0.5;
      phase = 'Tallone al gluteo · Ginocchia vicine';
      break;
    }

    /* ---- 18. WRIST MOBILITY ---- */
    case 'wrist_mobility': {
      rig.lArm.sh.rotation.set(-1.15, -0.45, 0.1);
      rig.rArm.sh.rotation.set(-1.15, 0.45, -0.1);
      rig.lArm.el.rotation.x = -0.95;
      rig.rArm.el.rotation.x = -0.95;
      rig.lArm.wr.rotation.set(Math.sin(t * 3.5) * 0.7, 0, Math.cos(t * 3.5) * 0.6);
      rig.rArm.wr.rotation.set(Math.sin(t * 3.5) * 0.7, 0, -Math.cos(t * 3.5) * 0.6);
      phase = 'Rotazioni ampie e lente dei polsi';
      break;
    }

    /* ---- 19. GRIP ENDURANCE ---- */
    case 'grip_endurance': {
      const open = c;
      rig.lArm.sh.rotation.set(-1.25, -0.1, 0.12);
      rig.rArm.sh.rotation.set(-1.25, 0.1, -0.12);
      rig.lArm.el.rotation.x = -0.85;
      rig.rArm.el.rotation.x = -0.85;
      rig.lArm.wr.rotation.x = -0.4 + open * 0.8;
      rig.rArm.wr.rotation.x = -0.4 + open * 0.8;
      rig.lArm.wr.scale.setScalar(0.92 + open * 0.28);
      rig.rArm.wr.scale.setScalar(0.92 + open * 0.28);
      phase = open > 0.5 ? 'Apri le dita con energia!' : 'Stringi forte il pugno!';
      break;
    }

    /* ---- 20. CAT-COW ---- */
    case 'cat_cow': {
      setAllFoursPose(rig);
      rig.spine.rotation.x = w * 0.42;
      rig.chest.rotation.x = w * 0.30;
      rig.neck.rotation.x = -0.4 - w * 0.55;
      phase = w > 0 ? 'Gatto: spingi il dorso verso l\'alto' : 'Mucca: apri petto e guarda avanti';
      break;
    }

    /* ---- 21. BIRD-DOG ---- */
    case 'bird_dog': {
      setAllFoursPose(rig);
      const ext = c;
      rig.lArm.sh.rotation.x = lerp(-Math.PI / 2, -Math.PI + 0.08, ext);
      rig.rLeg.hip.rotation.x = lerp(-Math.PI / 2, 0.08, ext);
      rig.rLeg.kn.rotation.x = lerp(Math.PI / 2, 0.04, ext);
      phase = ext > 0.5 ? 'Allunga braccio e gamba opposti!' : 'Torna al centro col core attivo';
      break;
    }

    /* ---- 22. THREAD THE NEEDLE ---- */
    case 'thread_needle': {
      setAllFoursPose(rig);
      const tw = w;
      rig.chest.rotation.y = tw * 62 * DEG;
      rig.rArm.sh.rotation.set(-Math.PI / 2, tw * 0.8, -tw * 1.15);
      rig.neck.rotation.y = tw * 35 * DEG;
      phase = tw > 0 ? 'Apri il braccio alto verso il soffitto' : 'Infila il braccio sotto il busto';
      break;
    }

    /* ---- 23. OPEN BOOK ---- */
    case 'open_book': {
      setSupinePose(rig);
      rig.root.position.set(0, 0.12, 0.25);
      // Roll hips onto left side so both stacked knees rest on the mat
      rig.pelvis.rotation.y = 1.25;
      rig.lLeg.hip.rotation.x = -1.25; rig.lLeg.kn.rotation.x = 1.45;
      rig.rLeg.hip.rotation.x = -1.25; rig.rLeg.kn.rotation.x = 1.45;
      const op = c;
      // Rotate chest back open toward the ceiling!
      rig.chest.rotation.y = -op * 1.22;
      rig.lArm.sh.rotation.set(-Math.PI / 2, 0, -0.35);
      rig.rArm.sh.rotation.set(-Math.PI / 2, 0, -op * 1.45);
      rig.neck.rotation.y = -op * 0.65;
      phase = op > 0.5 ? 'Apri il petto seguendo la mano!' : 'Chiudi lento verso il fianco';
      break;
    }

    /* ---- 24. DEAD BUG ---- */
    case 'dead_bug': {
      setSupinePose(rig);
      const ext = c;
      rig.lArm.sh.rotation.x = lerp(-Math.PI / 2, -0.18, ext);
      rig.rArm.sh.rotation.x = -Math.PI / 2;
      rig.lLeg.hip.rotation.x = -Math.PI / 2; rig.lLeg.kn.rotation.x = Math.PI / 2;
      rig.rLeg.hip.rotation.x = lerp(-Math.PI / 2, -0.12, ext);
      rig.rLeg.kn.rotation.x = lerp(Math.PI / 2, 0.08, ext);
      phase = ext > 0.5 ? 'Estendi braccio e gamba opposti · Schiena piatta!' : 'Richiama al centro con controllo';
      break;
    }

    /* ---- 25. BICYCLE CRUNCH ---- */
    case 'bicycle_crunch': {
      setSupinePose(rig);
      const s = w;
      rig.spine.rotation.x = 0.42;
      rig.chest.rotation.y = s * 38 * DEG;
      rig.lArm.sh.rotation.set(-2.1, -0.4, 0.5); rig.lArm.el.rotation.x = -1.8;
      rig.rArm.sh.rotation.set(-2.1, 0.4, -0.5); rig.rArm.el.rotation.x = -1.8;
      rig.lLeg.hip.rotation.x = s > 0 ? -1.45 : -0.45; rig.lLeg.kn.rotation.x = s > 0 ? 1.5 : 0.25;
      rig.rLeg.hip.rotation.x = s < 0 ? -1.45 : -0.45; rig.rLeg.kn.rotation.x = s < 0 ? 1.5 : 0.25;
      phase = s > 0 ? 'Gomito destro verso ginocchio sinistro!' : 'Gomito sinistro verso ginocchio destro!';
      break;
    }

    /* ---- 26. GLUTE BRIDGE ---- */
    case 'glute_bridge_single': {
      setSupinePose(rig);
      const up = c;
      rig.root.position.set(0, 0.09, 0.22);
      rig.pelvis.position.set(0, 0, up * 0.22);
      rig.spine.rotation.x = -up * 0.36;
      rig.lLeg.hip.rotation.x = -0.82 - up * 0.22; rig.lLeg.kn.rotation.x = 2.02; rig.lLeg.an.rotation.x = -0.65;
      rig.rLeg.hip.rotation.x = -0.82 - up * 0.22; rig.rLeg.kn.rotation.x = 2.02; rig.rLeg.an.rotation.x = -0.65;
      rig.lArm.sh.rotation.z = 0.26; rig.rArm.sh.rotation.z = -0.26;
      phase = up > 0.55 ? 'Strizza forte i glutei in alto!' : 'Scendi vertebra dopo vertebra';
      break;
    }

    /* ---- 27. FIGURE FOUR ---- */
    case 'figure_four': {
      setSupinePose(rig);
      const pull = c;
      rig.root.position.set(0, 0.10, 0.25);
      rig.lLeg.hip.rotation.x = -1.25 - pull * 0.22; rig.lLeg.kn.rotation.x = 1.65;
      rig.rLeg.hip.rotation.set(-1.35 - pull * 0.22, 0.35, -0.58);
      rig.rLeg.kn.rotation.x = 1.72;
      rig.lArm.sh.rotation.x = -0.95; rig.rArm.sh.rotation.x = -0.95;
      phase = 'Tira la coscia verso il petto · Respira';
      break;
    }

    /* ---- 28. SPINAL TWIST ---- */
    case 'spinal_twist': {
      setSupinePose(rig);
      rig.lArm.sh.rotation.z = 1.45;
      rig.rArm.sh.rotation.z = -1.45;
      rig.pelvis.rotation.y = w * 55 * DEG;
      rig.lLeg.hip.rotation.x = -1.35; rig.lLeg.kn.rotation.x = 1.55;
      rig.rLeg.hip.rotation.x = -1.35; rig.rLeg.kn.rotation.x = 1.55;
      phase = w > 0 ? 'Ginocchia a destra · Spalle a terra' : 'Ginocchia a sinistra · Respira';
      break;
    }

    /* ---- 29. PUSHUP ---- */
    case 'pushup': {
      const d = c;
      rig.root.rotation.x = Math.PI / 2 - lerp(0.32, 0.08, d);
      rig.root.position.set(0, lerp(0.46, 0.19, d), -0.15);
      rig.pelvis.position.set(0, 0, 0);
      rig.lArm.sh.rotation.set(-Math.PI / 2 + d * 0.65, 0, 0.08);
      rig.rArm.sh.rotation.set(-Math.PI / 2 + d * 0.65, 0, -0.08);
      rig.lArm.el.rotation.x = -d * 1.45;
      rig.rArm.el.rotation.x = -d * 1.45;
      phase = d > 0.5 ? 'Scendi compatto col petto!' : 'SPINGI su forte!';
      break;
    }

    /* ---- 30. SHOULDER TAPS ---- */
    case 'shoulder_taps': {
      rig.root.rotation.x = Math.PI / 2 - 0.30;
      rig.root.position.set(0, 0.44, -0.15);
      rig.pelvis.position.set(0, 0, 0);
      const tapL = w > 0.25;
      const tapR = w < -0.25;
      rig.lArm.sh.rotation.set(tapL ? -2.0 : -Math.PI / 2 + 0.28, 0, tapL ? -0.55 : 0.1);
      rig.lArm.el.rotation.x = tapL ? -1.4 : -0.05;
      rig.rArm.sh.rotation.set(tapR ? -2.0 : -Math.PI / 2 + 0.28, 0, tapR ? 0.55 : -0.1);
      rig.rArm.el.rotation.x = tapR ? -1.4 : -0.05;
      phase = tapL ? 'Tocca la spalla destra · Bacino fermo!' : tapR ? 'Tocca la spalla sinistra · Bacino fermo!' : 'Plank alto di ferro!';
      break;
    }

    /* ---- 31. SIDE PLANK ---- */
    case 'side_plank': {
      const lift = c * 0.08;
      rig.pelvis.position.set(0, 0, 0);
      rig.root.rotation.set(0, -Math.PI / 2, Math.PI / 2 - 0.14);
      rig.root.position.set(0, 0.18 + lift, 0.0);
      rig.rArm.sh.rotation.set(0, 0, -Math.PI / 2 + 0.14);
      rig.rArm.el.rotation.x = -1.35;
      rig.lArm.sh.rotation.z = 1.48;
      phase = 'Spingi il fianco verso l\'alto!';
      break;
    }

    /* ---- 32. SUPERMAN Y-T-W ---- */
    case 'superman_ytw': {
      setPronePose(rig);
      const lift = c;
      rig.chest.rotation.x = -lift * 0.34;
      rig.lLeg.hip.rotation.x = lift * 0.25;
      rig.rLeg.hip.rotation.x = lift * 0.25;
      rig.lArm.sh.rotation.set(-Math.PI + lift * 0.35, 0, 0.48);
      rig.rArm.sh.rotation.set(-Math.PI + lift * 0.35, 0, -0.48);
      phase = lift > 0.5 ? 'Apri e stringi le scapole in alto!' : 'Rilassa verso terra con controllo';
      break;
    }

    /* ---- 33. SCORPION STRETCH ---- */
    case 'scorpion_stretch': {
      setPronePose(rig);
      rig.lArm.sh.rotation.z = 1.45;
      rig.rArm.sh.rotation.z = -1.45;
      rig.pelvis.rotation.y = w * 35 * DEG;
      rig.rLeg.hip.rotation.set(0.45, 0, w > 0 ? 0.55 : 0);
      rig.rLeg.kn.rotation.x = 1.35;
      phase = 'Porta il piede oltre la gamba opposta · Petto a terra';
      break;
    }

    /* ---- 34. CHILD'S POSE ---- */
    case 'child_pose': {
      rig.root.rotation.x = Math.PI / 2 + 0.14;
      rig.root.position.set(0, 0.26, -0.2);
      rig.lLeg.hip.rotation.x = -2.25; rig.lLeg.kn.rotation.x = 2.45;
      rig.rLeg.hip.rotation.x = -2.25; rig.rLeg.kn.rotation.x = 2.45;
      rig.lArm.sh.rotation.set(-Math.PI + 0.25, 0, 0.18);
      rig.rArm.sh.rotation.set(-Math.PI + 0.25, 0, -0.18);
      rig.neck.rotation.x = 0.2;
      phase = 'Respira profondo rilassando tutta la schiena';
      break;
    }

    /* ---- 35. HIP 90/90 ---- */
    case 'hip_9090': {
      const s = w;
      rig.pelvis.position.set(0, 0.16, 0);
      rig.spine.rotation.x = -0.1;
      rig.lLeg.hip.rotation.set(-1.35, -s * 0.65, 0.45 + s * 0.3);
      rig.lLeg.kn.rotation.x = 1.55;
      rig.rLeg.hip.rotation.set(-1.35, -s * 0.65, -0.45 + s * 0.3);
      rig.rLeg.kn.rotation.x = 1.55;
      rig.lArm.sh.rotation.set(0.35, 0, 0.45);
      rig.rArm.sh.rotation.set(0.35, 0, -0.45);
      phase = s > 0 ? 'Ruota le ginocchia a sinistra' : 'Ruota le ginocchia a destra';
      break;
    }

    /* ---- 36. RUSSIAN TWIST ---- */
    case 'russian_twist': {
      rig.pelvis.position.set(0, 0.18, 0);
      rig.spine.rotation.x = -0.52;
      rig.chest.rotation.y = w * 62 * DEG;
      rig.lLeg.hip.rotation.x = -1.25; rig.lLeg.kn.rotation.x = 1.35;
      rig.rLeg.hip.rotation.x = -1.25; rig.rLeg.kn.rotation.x = 1.35;
      rig.lArm.sh.rotation.set(-1.15, -0.25, 0.08); rig.lArm.el.rotation.x = -0.55;
      rig.rArm.sh.rotation.set(-1.15, 0.25, -0.08); rig.rArm.el.rotation.x = -0.55;
      phase = w > 0 ? 'Torsione forte a sinistra!' : 'Torsione forte a destra!';
      break;
    }

    /* ---- 37. BREATHING 4-6 ---- */
    case 'breathing': {
      const insp = Math.sin(t * 1.15) > 0;
      const expand = c;
      rig.chest.scale.set(1 + expand * 0.08, 1 + expand * 0.03, 1 + expand * 0.12);
      rig.lArm.sh.rotation.set(-0.2 - expand * 0.15, 0, 0.18 + expand * 0.22);
      rig.rArm.sh.rotation.set(-0.2 - expand * 0.15, 0, -0.18 - expand * 0.22);
      rig.glowRing.visible = true;
      rig.glowRing.position.set(0, 1.28, 0.0);
      rig.glowRing.rotation.set(0, 0, 0);
      rig.glowRing.scale.setScalar(0.95 + expand * 0.55);
      phase = insp ? 'INSPIRA lento dal naso (4s)' : 'ESPIRA morbido dalla bocca (6s)';
      break;
    }

    default: {
      rig.chest.scale.set(1, 1, 1);
      phase = 'Esegui con controllo';
      break;
    }
  }
  if (id !== 'breathing') rig.chest.scale.set(1, 1, 1);
  if (id !== 'grip_endurance') {
    rig.lArm.wr.scale.set(1, 1, 1);
    rig.rArm.wr.scale.set(1, 1, 1);
  }
  return phase;
}

class SceneController {
  constructor(canvas) {
    this.canvas = canvas;
    this.colors = createStudioColors();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.colors.stageBg);
    this.scene.fog = new THREE.Fog(this.colors.stageBg, 6.5, 13);

    this.camera = new THREE.PerspectiveCamera(36, 16 / 10, 0.1, 30);

    // 3-point studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xbdd1c6, 1.05);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ea, 1.5);
    key.position.set(2.4, 4.4, 2.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 12;
    const sc = 2.0;
    key.shadow.camera.left = -sc;
    key.shadow.camera.right = sc;
    key.shadow.camera.top = sc;
    key.shadow.camera.bottom = -sc;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x88e6c2, 0.72);
    rim.position.set(-2.6, 2.6, -2.6);
    this.scene.add(rim);

    // Studio floor + grid + perspective exercise mat
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(10, 48),
      new THREE.MeshStandardMaterial({ color: this.colors.floor, roughness: 0.92, metalness: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.10, 0.02, 2.05),
      new THREE.MeshStandardMaterial({ color: this.colors.mat, roughness: 0.86, metalness: 0.02 })
    );
    matMesh.position.set(0, 0.01, 0);
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    const matBorder = new THREE.Mesh(
      new THREE.BoxGeometry(1.14, 0.016, 2.09),
      new THREE.MeshStandardMaterial({ color: this.colors.matTrim, roughness: 0.9 })
    );
    matBorder.position.set(0, 0.008, 0);
    matBorder.receiveShadow = true;
    this.scene.add(matBorder);

    // Subtle orientation ring on floor
    const grid = new THREE.GridHelper(6, 12, this.colors.matTrim, this.colors.floor);
    grid.position.y = 0.002;
    grid.material.opacity = this.colors.isDark ? 0.25 : 0.35;
    grid.material.transparent = true;
    this.scene.add(grid);

    // Athlete rig
    this.rig = buildGolferRig(this.colors);
    this.scene.add(this.rig.root);
    this.scene.add(this.rig.glowRing);

    // Orbit camera state (drag to rotate 360°!)
    this.yaw = 0.58;   // friendly 3/4 view by default
    this.pitch = 0.24;
    this.dist = 3.05;
    this.targetY = 0.86;
    this.bindOrbit();
    this.resize();
  }

  bindOrbit() {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    this.canvas.style.touchAction = 'none';
    this.canvas.style.cursor = 'grab';

    this.canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      this.canvas.style.cursor = 'grabbing';
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      this.yaw -= dx * 0.011;
      this.pitch = clamp(this.pitch + dy * 0.008, 0.08, 0.95);
    });
    const endDrag = () => { dragging = false; this.canvas.style.cursor = 'grab'; };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
    this.canvas.addEventListener('pointerleave', endDrag);
  }

  setCameraPreset(preset) {
    if (preset === 'front') { this.yaw = 0; this.pitch = 0.16; this.dist = 3.0; }
    else if (preset === 'side') { this.yaw = Math.PI / 2; this.pitch = 0.14; this.dist = 3.05; }
    else { this.yaw = 0.58; this.pitch = 0.24; this.dist = 3.05; } // 3/4 view
  }

  applyTheme() {
    const c = createStudioColors();
    this.colors = c;
    this.scene.background.setHex(c.stageBg);
    this.scene.fog.color.setHex(c.stageBg);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || this.canvas.width || 640));
    const h = Math.max(200, Math.round(rect.height || this.canvas.height || 400));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(exId, tSec, labelEl) {
    const phase = applyExercisePose(this.rig, exId, tSec);
    const floorSet = new Set(['open_book','thread_needle','cat_cow','bird_dog','dead_bug','side_plank','glute_bridge_single','figure_four','spinal_twist','child_pose','scorpion_stretch','hip_9090','superman_ytw','pushup','shoulder_taps','russian_twist','bicycle_crunch']);
    const isFloor = floorSet.has(exId);
    const desiredY = exId === 'jump_squat' ? 1.08 : (isFloor ? 0.38 : 0.96);
    const desiredDist = exId === 'jump_squat' ? 4.62 : (isFloor ? 3.30 : 4.12);
    if (this.lastExId !== exId) {
      this.targetY = desiredY;
      this.dist = desiredDist;
      this.lastExId = exId;
    } else {
      this.targetY = lerp(this.targetY, desiredY, 0.18);
      this.dist = lerp(this.dist, desiredDist, 0.18);
    }

    const cx = Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist;
    const cy = this.targetY + Math.sin(this.pitch) * this.dist;
    const cz = Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(0, this.targetY, 0);
    this.renderer.render(this.scene, this.camera);
    if (labelEl) labelEl.textContent = phase;
  }
}

const controllers = new WeakMap();
let webglAvailable = null;

export function isWebGLAvailable() {
  if (webglAvailable !== null) return webglAvailable;
  try {
    const test = document.createElement('canvas');
    webglAvailable = Boolean(window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl')));
  } catch {
    webglAvailable = false;
  }
  return webglAvailable;
}

export function render3DDemo(canvas, exId, tSec, labelEl) {
  if (!canvas || !isWebGLAvailable()) return false;
  try {
    let ctrl = controllers.get(canvas);
    if (!ctrl) {
      ctrl = new SceneController(canvas);
      controllers.set(canvas, ctrl);
    }
    ctrl.render(exId, tSec, labelEl);
    return true;
  } catch (err) {
    console.warn('3D render fallback:', err);
    return false;
  }
}

export function set3DCameraPreset(canvas, preset) {
  const ctrl = controllers.get(canvas);
  if (ctrl) ctrl.setCameraPreset(preset);
}

export function refresh3DTheme(canvas) {
  const ctrl = controllers.get(canvas);
  if (ctrl) ctrl.applyTheme();
}

export function resize3DCanvas(canvas) {
  const ctrl = controllers.get(canvas);
  if (ctrl) ctrl.resize();
}
