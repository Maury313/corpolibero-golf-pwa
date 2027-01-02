// CorpoLibero Golf PWA — Realistic Skinned 3D Biomechanics Coach (Three.js r170 + Xbot GLB, RoomEnvironment PBR, Offline)
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const V_LX = new THREE.Vector3(1, 0, 0);
const V_RX = new THREE.Vector3(-1, 0, 0);
const _tmpV = new THREE.Vector3();
const _tmpQ = new THREE.Quaternion();
const _tmpQ2 = new THREE.Quaternion();

function createStudioColors() {
  const cs = getComputedStyle(document.documentElement);
  const bg = (cs.getPropertyValue('--bg') || '').trim() || '#f4f6f3';
  const isDark = /^#0|^#1|^rgb\(\s*[0-3]?\d,/.test(bg);
  return {
    isDark,
    stageBg: isDark ? 0x111916 : 0xe4ebe4,
    floor: isDark ? 0x17221d : 0xd3ddd4,
    mat: isDark ? 0x1b4d3c : 0x1b5e46,
    matTrim: isDark ? 0x3eb389 : 0x124231,
    surface: isDark ? 0xcfd9d3 : 0x3e4b46,   // sleek matte athletic slate-charcoal for razor-sharp contrast!
    joint: isDark ? 0x3fd09b : 0x2ec08c,     // bright fairway emerald biomechanics joints
    cap: isDark ? 0x0b1210 : 0x15221d,
    highlight: 0xf59e0b
  };
}

// Create a subtle procedural woven rubber mat texture so floor/mat look tactile & grounded
function createMatTexture(baseHex, trimHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + baseHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 256, 512);
  // Subtle woven grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 512; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 2, 512);
  }
  // Subtle alignment centerline & cross markers (golf posture guide!)
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.lineTo(128, 482);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(46, 256);
  ctx.lineTo(210, 256);
  ctx.stroke();
  // Stitched inner border
  ctx.strokeStyle = '#' + trimHex.toString(16).padStart(6, '0');
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 492);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shared GLB loader cache (loaded once, reused by player + detail modal!)
let glbCachePromise = null;
function loadXbotTemplate() {
  if (glbCachePromise) return glbCachePromise;
  glbCachePromise = new Promise((resolve, reject) => {
    new GLTFLoader().load('./js/vendor/Xbot.glb', (gltf) => resolve(gltf.scene), undefined, reject);
  });
  return glbCachePromise;
}

// Simple skeleton clone compatible with SkinnedMesh
function cloneSkinnedScene(template) {
  const clone = template.clone(true);
  const bonesByName = {};
  clone.traverse((o) => { if (o.isBone) bonesByName[o.name] = o; });
  clone.traverse((o) => {
    if (o.isSkinnedMesh) {
      const newBones = o.skeleton.bones.map(b => bonesByName[b.name] || b);
      o.skeleton = new THREE.Skeleton(newBones, o.skeleton.boneInverses);
      o.bind(o.skeleton, o.bindMatrix);
    }
  });
  return { root: clone, bones: bonesByName };
}

// Rotate a Mixamo bone from its T-pose axis (+X left / -X right) toward a desired LOCAL direction (in chest frame)
function aimArm(bone, side, dx, dy, dz) {
  if (!bone) return;
  const rest = side > 0 ? V_LX : V_RX;
  _tmpV.set(dx, dy, dz).normalize();
  _tmpQ.setFromUnitVectors(rest, _tmpV);
  bone.quaternion.copy(_tmpQ);
}

// Bend forearm relative to upper arm (bend forward/inward cleanly without gimbal lock)
function bendElbow(foreBone, side, bendRad, liftY = 0) {
  if (!foreBone) return;
  const rest = side > 0 ? V_LX : V_RX;
  _tmpV.set(side * Math.cos(bendRad), liftY, Math.sin(bendRad)).normalize();
  foreBone.quaternion.setFromUnitVectors(rest, _tmpV);
}

// Add small golf cap + visor + club prop attached to real Mixamo bones
function attachGolfProps(bones, colors) {
  const head = bones.mixamorigHead;
  const rHand = bones.mixamorigRightHand;
  const hips = bones.mixamorigHips;
  let capGroup = null;
  let clubGroup = null;
  const hipRest = hips ? hips.position.clone() : new THREE.Vector3(0, 1.04, 0.02);
  const hipUnit = hipRest.y > 10 ? hipRest.y / 1.04 : 1.0;

  if (head) {
    const ws = new THREE.Vector3();
    head.getWorldScale(ws);
    const inv = ws.x > 0.0001 ? 1 / ws.x : 1;
    capGroup = new THREE.Group();
    const capMat = new THREE.MeshStandardMaterial({ color: colors.cap, roughness: 0.5, metalness: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: colors.joint, roughness: 0.42, metalness: 0.12 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.102, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
    dome.position.set(0, 0.115, 0.018);
    dome.scale.set(0.95, 0.88, 1.06);
    dome.castShadow = true;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.104, 0.014, 20, 1, false, -Math.PI * 0.44, Math.PI * 0.88), capMat);
    visor.position.set(0, 0.112, 0.085);
    visor.rotation.x = 0.15;
    visor.castShadow = true;
    const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.021, 14), trimMat);
    emblem.position.set(0, 0.154, 0.118);
    emblem.rotation.x = -0.34;
    capGroup.add(dome, visor, emblem);
    capGroup.scale.setScalar(inv);
    head.add(capGroup);
  }

  if (rHand) {
    const ws = new THREE.Vector3();
    rHand.getWorldScale(ws);
    const inv = ws.x > 0.0001 ? 1 / ws.x : 1;
    clubGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.006, 0.96, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.25 })
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(-0.46, 0, 0.02);
    const headIron = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.055, 0.105),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.18 })
    );
    headIron.position.set(-0.94, 0, 0.055);
    clubGroup.add(shaft, headIron);
    clubGroup.scale.setScalar(inv);
    clubGroup.visible = false;
    rHand.add(clubGroup);
  }

  return { capGroup, clubGroup, hipRest, hipUnit };
}

function setHipPos(bones, props, x, y, z) {
  if (!bones.mixamorigHips) return;
  const u = (props && props.hipUnit) || 1;
  bones.mixamorigHips.position.set(x * u, y * u, z * u);
}

function resetRig(wrapper, bones, props, glowRing) {
  wrapper.position.set(0, 0, 0);
  wrapper.rotation.set(0, 0, 0);
  for (const name of Object.keys(bones)) {
    const b = bones[name];
    b.rotation.set(0, 0, 0);
    b.quaternion.identity();
  }
  setHipPos(bones, props, 0, 1.04, 0.02);
  // Default relaxed athletic hanging arms (down along -Y with slight natural outward flare)
  aimArm(bones.mixamorigLeftArm, 1, 0.16, -1, 0.04);
  aimArm(bones.mixamorigRightArm, -1, -0.16, -1, 0.04);
  bendElbow(bones.mixamorigLeftForeArm, 1, 0.12);
  bendElbow(bones.mixamorigRightForeArm, -1, 0.12);

  if (props.clubGroup) props.clubGroup.visible = false;
  glowRing.visible = false;
  glowRing.position.set(0, 0.025, 0);
  glowRing.rotation.set(-Math.PI / 2, 0, 0);
  glowRing.scale.set(1, 1, 1);
}

function setAddress(bones, props, lean = 0.34) {
  setHipPos(bones, props, 0, 0.99, -0.04);
  bones.mixamorigSpine.rotation.x = lean * 0.45;
  bones.mixamorigSpine1.rotation.x = lean * 0.35;
  bones.mixamorigSpine2.rotation.x = lean * 0.2;
  bones.mixamorigHead.rotation.x = -lean * 0.18;
  bones.mixamorigLeftUpLeg.rotation.set(-0.34, 0, 0.09);
  bones.mixamorigRightUpLeg.rotation.set(-0.34, 0, -0.09);
  bones.mixamorigLeftLeg.rotation.x = 0.36;
  bones.mixamorigRightLeg.rotation.x = 0.36;
  bones.mixamorigLeftFoot.rotation.x = -0.04;
  bones.mixamorigRightFoot.rotation.x = -0.04;
}

function setAllFours(wrapper, bones, props) {
  wrapper.rotation.x = Math.PI / 2;
  wrapper.position.set(0, 0.62, -0.45);
  setHipPos(bones, props, 0, 0, 0);
  bones.mixamorigLeftUpLeg.rotation.x = -Math.PI / 2;
  bones.mixamorigRightUpLeg.rotation.x = -Math.PI / 2;
  bones.mixamorigLeftLeg.rotation.x = Math.PI / 2;
  bones.mixamorigRightLeg.rotation.x = Math.PI / 2;
  aimArm(bones.mixamorigLeftArm, 1, 0.05, 0.04, 1);
  aimArm(bones.mixamorigRightArm, -1, -0.05, 0.04, 1);
  bones.mixamorigLeftForeArm.quaternion.identity();
  bones.mixamorigRightForeArm.quaternion.identity();
  bones.mixamorigNeck.rotation.x = -0.48;
}

function setSupine(wrapper, bones, props) {
  wrapper.rotation.x = -Math.PI / 2;
  wrapper.position.set(0, 0.11, 0.42);
  setHipPos(bones, props, 0, 0, 0);
  bones.mixamorigHead.rotation.x = 0.2;
}

function setProne(wrapper, bones, props) {
  wrapper.rotation.x = Math.PI / 2;
  wrapper.position.set(0, 0.12, -0.42);
  setHipPos(bones, props, 0, 0, 0);
  bones.mixamorigNeck.rotation.x = -0.45;
}

function applyPose(wrapper, bones, props, glowRing, glowMat, id, t) {
  resetRig(wrapper, bones, props, glowRing);
  const w = Math.sin(t * 1.9);
  const c = (Math.sin(t * 2.0 - Math.PI / 2) + 1) / 2;
  const pulse = 0.94 + Math.sin(t * 4.2) * 0.09;
  glowMat.opacity = 0.42 + Math.sin(t * 4.2) * 0.18;
  let phase = 'Esegui con controllo';

  switch (id) {
    case 'standing_t_turn': {
      setAddress(bones, props, 0.34);
      const tw = w * 58 * DEG;
      bones.mixamorigSpine1.rotation.y = tw * 0.38;
      bones.mixamorigSpine2.rotation.y = tw * 0.62;
      bones.mixamorigHead.rotation.y = -tw * 0.32;
      // Arms crossed neatly across the chest
      aimArm(bones.mixamorigLeftArm, 1, 0.28, -0.45, 0.85);
      aimArm(bones.mixamorigRightArm, -1, -0.28, -0.45, 0.85);
      bendElbow(bones.mixamorigLeftForeArm, 1, 2.05, 0.15);
      bendElbow(bones.mixamorigRightForeArm, -1, 2.05, 0.15);
      glowRing.visible = true;
      glowRing.scale.setScalar(1.3 * pulse);
      phase = w > 0.15 ? 'Ruota il petto a destra · Bacino fermo' : w < -0.15 ? 'Ruota il petto a sinistra · Bacino fermo' : 'Posizione di address · Spalle sciolte';
      break;
    }

    case 'speed_swings': {
      const s = Math.sin(t * 3.0);
      setAddress(bones, props, 0.36);
      bones.mixamorigHips.rotation.y = s * 32 * DEG;
      bones.mixamorigSpine1.rotation.y = s * 28 * DEG;
      bones.mixamorigSpine2.rotation.y = s * 46 * DEG;
      bones.mixamorigHead.rotation.y = -s * 24 * DEG;
      aimArm(bones.mixamorigLeftArm, 1, -0.22 - s * 0.18, -0.58 + Math.abs(s) * 0.25, 0.82);
      aimArm(bones.mixamorigRightArm, -1, 0.22 - s * 0.18, -0.58 + Math.abs(s) * 0.25, 0.82);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.38);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.38);
      if (props.clubGroup) {
        props.clubGroup.visible = true;
        props.clubGroup.rotation.set(0.0, 0.45, 0.35);
      }
      phase = s > 0.35 ? 'Backswing carico!' : s < -0.35 ? 'Follow-through veloce!' : 'Passaggio all\'impatto!';
      break;
    }

    case 'squat': {
      const d = c;
      setHipPos(bones, props, 0, lerp(1.01, 0.60, d), lerp(0.02, -0.18, d));
      bones.mixamorigSpine.rotation.x = lerp(0.04, 0.30, d);
      bones.mixamorigSpine2.rotation.x = lerp(0.02, 0.16, d);
      bones.mixamorigLeftUpLeg.rotation.set(lerp(0, -1.52, d), 0, 0.14);
      bones.mixamorigRightUpLeg.rotation.set(lerp(0, -1.52, d), 0, -0.14);
      bones.mixamorigLeftLeg.rotation.x = lerp(0.02, 1.56, d);
      bones.mixamorigRightLeg.rotation.x = lerp(0.02, 1.56, d);
      bones.mixamorigLeftFoot.rotation.x = lerp(0, -0.22, d);
      bones.mixamorigRightFoot.rotation.x = lerp(0, -0.22, d);
      aimArm(bones.mixamorigLeftArm, 1, 0.12, lerp(-0.9, 0.08, d), lerp(0.25, 0.98, d));
      aimArm(bones.mixamorigRightArm, -1, -0.12, lerp(-0.9, 0.08, d), lerp(0.25, 0.98, d));
      glowRing.visible = true;
      glowRing.scale.setScalar(1.25 * pulse);
      phase = d > 0.55 ? '1. Scendi spingendo i fianchi indietro' : '2. Spingi forte dai talloni';
      break;
    }

    case 'jump_squat': {
      const jp = (t * 2.5) % (Math.PI * 2);
      const lift = Math.max(0, Math.sin(jp)) * 0.28;
      const d = Math.max(0, -Math.sin(jp));
      setHipPos(bones, props, 0, 1.0 + lift - d * 0.36, -d * 0.15);
      bones.mixamorigSpine.rotation.x = d * 0.3;
      bones.mixamorigLeftUpLeg.rotation.set(-d * 1.42, 0, 0.12);
      bones.mixamorigRightUpLeg.rotation.set(-d * 1.42, 0, -0.12);
      bones.mixamorigLeftLeg.rotation.x = d * 1.46;
      bones.mixamorigRightLeg.rotation.x = d * 1.46;
      bones.mixamorigLeftFoot.rotation.x = lift > 0.03 ? 0.45 : -d * 0.18;
      bones.mixamorigRightFoot.rotation.x = lift > 0.03 ? 0.45 : -d * 0.18;
      if (lift > 0.03) {
        aimArm(bones.mixamorigLeftArm, 1, 0.25, 0.9, 0.35);
        aimArm(bones.mixamorigRightArm, -1, -0.25, 0.9, 0.35);
      } else {
        aimArm(bones.mixamorigLeftArm, 1, 0.18, -0.7, -0.45 * d + 0.2);
        aimArm(bones.mixamorigRightArm, -1, -0.18, -0.7, -0.45 * d + 0.2);
      }
      phase = lift > 0.04 ? 'ESPLODI verso l\'alto!' : 'Atterra morbido e carica';
      break;
    }

    case 'lunge_twist': {
      const d = Math.abs(w);
      const side = w >= 0 ? 1 : -1;
      setHipPos(bones, props, 0, lerp(1.0, 0.65, d), 0);
      bones.mixamorigLeftUpLeg.rotation.x = side > 0 ? lerp(0, -1.32, d) : lerp(0, 0.52, d);
      bones.mixamorigLeftLeg.rotation.x = side > 0 ? lerp(0.04, 1.38, d) : lerp(0.04, 1.15, d);
      bones.mixamorigRightUpLeg.rotation.x = side < 0 ? lerp(0, -1.32, d) : lerp(0, 0.52, d);
      bones.mixamorigRightLeg.rotation.x = side < 0 ? lerp(0.04, 1.38, d) : lerp(0.04, 1.15, d);
      bones.mixamorigSpine2.rotation.y = side * d * 55 * DEG;
      aimArm(bones.mixamorigLeftArm, 1, 0.28, -0.12, 0.95);
      aimArm(bones.mixamorigRightArm, -1, -0.28, -0.12, 0.95);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.35);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.35);
      phase = side > 0 ? 'Affondo e torsione a sinistra' : 'Affondo e torsione a destra';
      break;
    }

    case 'split_drive': {
      const drive = c;
      setHipPos(bones, props, 0, lerp(0.68, 1.01, drive), 0);
      bones.mixamorigLeftUpLeg.rotation.x = lerp(-1.18, -0.04, drive);
      bones.mixamorigLeftLeg.rotation.x = lerp(1.18, 0.04, drive);
      bones.mixamorigRightUpLeg.rotation.x = lerp(0.55, -1.62, drive);
      bones.mixamorigRightLeg.rotation.x = lerp(1.05, 1.48, drive);
      aimArm(bones.mixamorigLeftArm, 1, 0.16, -0.45, lerp(0.85, -0.55, drive));
      aimArm(bones.mixamorigRightArm, -1, -0.16, -0.45, lerp(-0.55, 0.85, drive));
      bendElbow(bones.mixamorigLeftForeArm, 1, 1.25);
      bendElbow(bones.mixamorigRightForeArm, -1, 1.25);
      phase = drive > 0.55 ? 'SPINGI il ginocchio su!' : 'Carica indietro in affondo';
      break;
    }

    case 'skater_hops': {
      const side = w >= 0 ? 1 : -1;
      wrapper.position.x = w * 0.42;
      setHipPos(bones, props, 0, 0.86 + Math.abs(Math.cos(t * 1.9)) * 0.14, 0.02);
      bones.mixamorigSpine.rotation.set(0.32, 0, -side * 0.14);
      if (side > 0) {
        bones.mixamorigLeftUpLeg.rotation.set(-0.55, 0, 0.14); bones.mixamorigLeftLeg.rotation.x = 0.58;
        bones.mixamorigRightUpLeg.rotation.set(0.32, 0, 0.36); bones.mixamorigRightLeg.rotation.x = 0.72;
      } else {
        bones.mixamorigRightUpLeg.rotation.set(-0.55, 0, -0.14); bones.mixamorigRightLeg.rotation.x = 0.58;
        bones.mixamorigLeftUpLeg.rotation.set(0.32, 0, -0.36); bones.mixamorigLeftLeg.rotation.x = 0.72;
      }
      aimArm(bones.mixamorigLeftArm, 1, -side * 0.42, -0.32, 0.82);
      aimArm(bones.mixamorigRightArm, -1, -side * 0.42, -0.32, 0.82);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.95);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.95);
      phase = side > 0 ? 'Salta e stabilizza a sinistra!' : 'Salta e stabilizza a destra!';
      break;
    }

    case 'single_leg_hinge': {
      const h = c;
      setHipPos(bones, props, 0, 0.98 - h * 0.04, 0.02);
      bones.mixamorigSpine.rotation.x = h * 0.65;
      bones.mixamorigSpine2.rotation.x = h * 0.45;
      bones.mixamorigLeftUpLeg.rotation.x = -h * 0.22;
      bones.mixamorigLeftLeg.rotation.x = h * 0.24;
      bones.mixamorigRightUpLeg.rotation.x = h * 1.12;
      aimArm(bones.mixamorigLeftArm, 1, 0.15, -0.95, 0.15 + h * 0.35);
      aimArm(bones.mixamorigRightArm, -1, -0.15, -0.95, 0.15 + h * 0.35);
      phase = h > 0.5 ? 'Busto avanti · Gamba dietro in linea' : 'Risali spingendo dal gluteo';
      break;
    }

    case 'stork_turn': {
      bones.mixamorigHips.rotation.y = w * 40 * DEG;
      bones.mixamorigSpine2.rotation.y = -w * 15 * DEG;
      bones.mixamorigRightUpLeg.rotation.x = -1.35;
      bones.mixamorigRightLeg.rotation.x = 1.48;
      aimArm(bones.mixamorigLeftArm, 1, 0.28, -0.45, 0.85);
      aimArm(bones.mixamorigRightArm, -1, -0.28, -0.45, 0.85);
      bendElbow(bones.mixamorigLeftForeArm, 1, 1.95);
      bendElbow(bones.mixamorigRightForeArm, -1, 1.95);
      phase = 'Su una gamba · Ruota il bacino';
      break;
    }

    case 'calf_raise': {
      setHipPos(bones, props, 0, 1.03 + c * 0.1, 0.02);
      bones.mixamorigLeftFoot.rotation.x = c * 0.56;
      bones.mixamorigRightFoot.rotation.x = c * 0.56;
      bones.mixamorigLeftUpLeg.rotation.z = 0.06;
      bones.mixamorigRightUpLeg.rotation.z = -0.06;
      phase = c > 0.55 ? 'Spingi alto sugli avampiedi!' : 'Scendi lento e controllato';
      break;
    }

    case 'pelvic_tilt': {
      setAddress(bones, props, 0.38);
      bones.mixamorigHips.rotation.x = w * 20 * DEG;
      bones.mixamorigSpine.rotation.x = 0.2 - w * 18 * DEG;
      aimArm(bones.mixamorigLeftArm, 1, 0.28, -0.45, 0.85);
      aimArm(bones.mixamorigRightArm, -1, -0.28, -0.45, 0.85);
      bendElbow(bones.mixamorigLeftForeArm, 1, 1.95);
      bendElbow(bones.mixamorigRightForeArm, -1, 1.95);
      phase = w > 0 ? 'Inarca dolcemente il bacino' : 'Retroversione · Attiva il basso addome';
      break;
    }

    case 'hip_circles': {
      const a = t * 2.2;
      bones.mixamorigRightUpLeg.rotation.set(-0.92 - Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.42 - 0.14);
      bones.mixamorigRightLeg.rotation.x = 1.48;
      aimArm(bones.mixamorigLeftArm, 1, 0.55, -0.82, 0.1);
      aimArm(bones.mixamorigRightArm, -1, -0.55, -0.82, 0.1);
      phase = 'Cerchi ampi con il ginocchio';
      break;
    }

    case 'side_reach': {
      const bend = w * 26 * DEG;
      bones.mixamorigSpine.rotation.z = bend * 0.5;
      bones.mixamorigSpine2.rotation.z = bend * 0.5;
      if (w >= 0) {
        aimArm(bones.mixamorigRightArm, -1, 0.15, 0.96, 0.08);
        aimArm(bones.mixamorigLeftArm, 1, 0.16, -0.96, 0.05);
      } else {
        aimArm(bones.mixamorigLeftArm, 1, -0.15, 0.96, 0.08);
        aimArm(bones.mixamorigRightArm, -1, -0.16, -0.96, 0.05);
      }
      phase = w > 0 ? 'Allunga il fianco destro verso l\'alto' : 'Allunga il fianco sinistro verso l\'alto';
      break;
    }

    case 'wall_angels': {
      const sl = c;
      setHipPos(bones, props, 0, 0.99, -0.04);
      bones.mixamorigLeftUpLeg.rotation.x = -0.22; bones.mixamorigRightUpLeg.rotation.x = -0.22;
      bones.mixamorigLeftLeg.rotation.x = 0.24; bones.mixamorigRightLeg.rotation.x = 0.24;
      aimArm(bones.mixamorigLeftArm, 1, lerp(0.95, 0.52, sl), lerp(-0.1, 0.85, sl), 0.1);
      aimArm(bones.mixamorigRightArm, -1, lerp(-0.95, -0.52, sl), lerp(-0.1, 0.85, sl), 0.1);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.15, lerp(0.85, 0.98, sl));
      bendElbow(bones.mixamorigRightForeArm, -1, 0.15, lerp(0.85, 0.98, sl));
      phase = sl > 0.5 ? 'Scorri in alto aprendo il petto' : 'Tira i gomiti giù e indietro';
      break;
    }

    case 'neck_rotation': {
      bones.mixamorigNeck.rotation.y = w * 48 * DEG;
      bones.mixamorigHead.rotation.y = w * 26 * DEG;
      phase = w > 0.2 ? 'Ruota il capo a destra · Spalle ferme' : w < -0.2 ? 'Ruota il capo a sinistra · Spalle ferme' : 'Sguardo dritto avanti';
      break;
    }

    case 'hamstring_fold': {
      const f = c;
      setHipPos(bones, props, 0, 1.0 - f * 0.04, -f * 0.06);
      bones.mixamorigSpine.rotation.x = f * 0.95;
      bones.mixamorigSpine2.rotation.x = f * 0.7;
      bones.mixamorigHead.rotation.x = f * 0.38;
      bones.mixamorigLeftUpLeg.rotation.x = -f * 0.14; bones.mixamorigLeftLeg.rotation.x = f * 0.16;
      bones.mixamorigRightUpLeg.rotation.x = -f * 0.14; bones.mixamorigRightLeg.rotation.x = f * 0.16;
      aimArm(bones.mixamorigLeftArm, 1, 0.12, lerp(-0.95, -0.15, f), f * 0.95);
      aimArm(bones.mixamorigRightArm, -1, -0.12, lerp(-0.95, -0.15, f), f * 0.95);
      phase = f > 0.55 ? 'Rilassa testa e spalle verso terra' : 'Risali lento una vertebra alla volta';
      break;
    }

    case 'quad_stretch': {
      const pull = c;
      bones.mixamorigRightUpLeg.rotation.x = 0.06 + pull * 0.1;
      bones.mixamorigRightLeg.rotation.x = lerp(1.68, 2.25, pull);
      aimArm(bones.mixamorigRightArm, -1, -0.16, -0.82, -0.45);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.45);
      aimArm(bones.mixamorigLeftArm, 1, 0.25, -0.45, 0.85);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.55);
      phase = 'Tallone al gluteo · Ginocchia vicine';
      break;
    }

    case 'wrist_mobility': {
      aimArm(bones.mixamorigLeftArm, 1, 0.18, -0.35, 0.92);
      aimArm(bones.mixamorigRightArm, -1, -0.18, -0.35, 0.92);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.85, 0.12);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.85, 0.12);
      bones.mixamorigLeftHand.rotation.set(Math.sin(t * 3.5) * 0.65, 0, Math.cos(t * 3.5) * 0.55);
      bones.mixamorigRightHand.rotation.set(Math.sin(t * 3.5) * 0.65, 0, -Math.cos(t * 3.5) * 0.55);
      phase = 'Rotazioni ampie e lente dei polsi';
      break;
    }

    case 'grip_endurance': {
      const open = c;
      aimArm(bones.mixamorigLeftArm, 1, 0.15, -0.25, 0.95);
      aimArm(bones.mixamorigRightArm, -1, -0.15, -0.25, 0.95);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.95, 0.15);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.95, 0.15);
      bones.mixamorigLeftHand.rotation.x = -0.35 + open * 0.7;
      bones.mixamorigRightHand.rotation.x = -0.35 + open * 0.7;
      phase = open > 0.5 ? 'Apri le dita con energia!' : 'Stringi forte il pugno!';
      break;
    }

    case 'cat_cow': {
      setAllFours(wrapper, bones, props);
      bones.mixamorigSpine.rotation.x = w * 0.35;
      bones.mixamorigSpine2.rotation.x = w * 0.3;
      bones.mixamorigNeck.rotation.x = -0.4 - w * 0.52;
      phase = w > 0 ? 'Gatto: spingi il dorso verso l\'alto' : 'Mucca: apri petto e guarda avanti';
      break;
    }

    case 'bird_dog': {
      setAllFours(wrapper, bones, props);
      const ext = c;
      aimArm(bones.mixamorigLeftArm, 1, 0.05, lerp(0, 0.98, ext), lerp(1, 0.06, ext));
      bones.mixamorigRightUpLeg.rotation.x = lerp(-Math.PI / 2, 0.06, ext);
      bones.mixamorigRightLeg.rotation.x = lerp(Math.PI / 2, 0.04, ext);
      phase = ext > 0.5 ? 'Allunga braccio e gamba opposti!' : 'Torna al centro col core attivo';
      break;
    }

    case 'thread_needle': {
      setAllFours(wrapper, bones, props);
      bones.mixamorigSpine2.rotation.y = w * 56 * DEG;
      aimArm(bones.mixamorigRightArm, -1, w > 0 ? -0.95 : 0.72, -w * 0.45, 0.55);
      bones.mixamorigNeck.rotation.y = w * 32 * DEG;
      phase = w > 0 ? 'Apri il braccio alto verso il soffitto' : 'Infila il braccio sotto il busto';
      break;
    }

    case 'open_book': {
      setSupine(wrapper, bones, props);
      wrapper.position.set(0, 0.14, 0.35);
      bones.mixamorigHips.rotation.y = 1.25;
      bones.mixamorigLeftUpLeg.rotation.x = -1.25; bones.mixamorigLeftLeg.rotation.x = 1.48;
      bones.mixamorigRightUpLeg.rotation.x = -1.25; bones.mixamorigRightLeg.rotation.x = 1.48;
      const op = c;
      bones.mixamorigSpine2.rotation.y = -op * 1.15;
      aimArm(bones.mixamorigLeftArm, 1, 0.2, 0.05, 0.96);
      aimArm(bones.mixamorigRightArm, -1, -op * 0.95, 0.12, 1 - op * 0.65);
      bones.mixamorigNeck.rotation.y = -op * 0.55;
      phase = op > 0.5 ? 'Apri il petto seguendo la mano!' : 'Chiudi lento verso il fianco';
      break;
    }

    case 'dead_bug': {
      setSupine(wrapper, bones, props);
      const ext = c;
      aimArm(bones.mixamorigLeftArm, 1, 0.05, lerp(0, 0.95, ext), lerp(1, 0.1, ext));
      aimArm(bones.mixamorigRightArm, -1, -0.05, 0.0, 1);
      bones.mixamorigLeftUpLeg.rotation.x = -Math.PI / 2; bones.mixamorigLeftLeg.rotation.x = Math.PI / 2;
      bones.mixamorigRightUpLeg.rotation.x = lerp(-Math.PI / 2, -0.14, ext);
      bones.mixamorigRightLeg.rotation.x = lerp(Math.PI / 2, 0.08, ext);
      phase = ext > 0.5 ? 'Estendi braccio e gamba opposti · Schiena piatta!' : 'Richiama al centro con controllo';
      break;
    }

    case 'bicycle_crunch': {
      setSupine(wrapper, bones, props);
      bones.mixamorigSpine1.rotation.x = 0.42;
      bones.mixamorigSpine2.rotation.y = w * 38 * DEG;
      aimArm(bones.mixamorigLeftArm, 1, 0.65, 0.72, 0.2);
      aimArm(bones.mixamorigRightArm, -1, -0.65, 0.72, 0.2);
      bendElbow(bones.mixamorigLeftForeArm, 1, 1.85);
      bendElbow(bones.mixamorigRightForeArm, -1, 1.85);
      bones.mixamorigLeftUpLeg.rotation.x = w > 0 ? -1.45 : -0.42; bones.mixamorigLeftLeg.rotation.x = w > 0 ? 1.52 : 0.22;
      bones.mixamorigRightUpLeg.rotation.x = w < 0 ? -1.45 : -0.42; bones.mixamorigRightLeg.rotation.x = w < 0 ? 1.52 : 0.22;
      phase = w > 0 ? 'Gomito destro verso ginocchio sinistro!' : 'Gomito sinistro verso ginocchio destro!';
      break;
    }

    case 'glute_bridge_single': {
      setSupine(wrapper, bones, props);
      const up = c;
      setHipPos(bones, props, 0, 0, up * 0.22);
      bones.mixamorigSpine.rotation.x = -up * 0.34;
      bones.mixamorigLeftUpLeg.rotation.x = -0.82 - up * 0.22; bones.mixamorigLeftLeg.rotation.x = 2.02; bones.mixamorigLeftFoot.rotation.x = -0.65;
      bones.mixamorigRightUpLeg.rotation.x = -0.82 - up * 0.22; bones.mixamorigRightLeg.rotation.x = 2.02; bones.mixamorigRightFoot.rotation.x = -0.65;
      aimArm(bones.mixamorigLeftArm, 1, 0.42, -0.9, 0.05);
      aimArm(bones.mixamorigRightArm, -1, -0.42, -0.9, 0.05);
      phase = up > 0.55 ? 'Strizza forte i glutei in alto!' : 'Scendi vertebra dopo vertebra';
      break;
    }

    case 'figure_four': {
      setSupine(wrapper, bones, props);
      const pull = c;
      bones.mixamorigLeftUpLeg.rotation.x = -1.25 - pull * 0.22; bones.mixamorigLeftLeg.rotation.x = 1.62;
      bones.mixamorigRightUpLeg.rotation.set(-1.35 - pull * 0.22, 0.32, -0.55); bones.mixamorigRightLeg.rotation.x = 1.72;
      aimArm(bones.mixamorigLeftArm, 1, 0.16, -0.5, 0.85);
      aimArm(bones.mixamorigRightArm, -1, -0.16, -0.5, 0.85);
      phase = 'Tira la coscia verso il petto · Respira';
      break;
    }

    case 'spinal_twist': {
      setSupine(wrapper, bones, props);
      bones.mixamorigLeftArm.quaternion.identity();
      bones.mixamorigRightArm.quaternion.identity();
      bones.mixamorigHips.rotation.y = w * 55 * DEG;
      bones.mixamorigLeftUpLeg.rotation.x = -1.35; bones.mixamorigLeftLeg.rotation.x = 1.55;
      bones.mixamorigRightUpLeg.rotation.x = -1.35; bones.mixamorigRightLeg.rotation.x = 1.55;
      phase = w > 0 ? 'Ginocchia a destra · Spalle a terra' : 'Ginocchia a sinistra · Respira';
      break;
    }

    case 'pushup': {
      const d = c;
      wrapper.rotation.x = Math.PI / 2 - lerp(0.30, 0.08, d);
      wrapper.position.set(0, lerp(0.45, 0.18, d), -0.35);
      setHipPos(bones, props, 0, 0, 0);
      aimArm(bones.mixamorigLeftArm, 1, lerp(0.12, 0.65, d), lerp(-0.18, -0.32, d), lerp(0.96, 0.65, d));
      aimArm(bones.mixamorigRightArm, -1, lerp(-0.12, -0.65, d), lerp(-0.18, -0.32, d), lerp(0.96, 0.65, d));
      bendElbow(bones.mixamorigLeftForeArm, 1, d * 1.35);
      bendElbow(bones.mixamorigRightForeArm, -1, d * 1.35);
      phase = d > 0.5 ? 'Scendi compatto col petto!' : 'SPINGI su forte!';
      break;
    }

    case 'shoulder_taps': {
      wrapper.rotation.x = Math.PI / 2 - 0.28;
      wrapper.position.set(0, 0.44, -0.35);
      setHipPos(bones, props, 0, 0, 0);
      const tapL = w > 0.25, tapR = w < -0.25;
      aimArm(bones.mixamorigLeftArm, 1, tapL ? -0.45 : 0.12, tapL ? 0.35 : -0.18, tapL ? 0.72 : 0.96);
      bendElbow(bones.mixamorigLeftForeArm, 1, tapL ? 1.55 : 0.08);
      aimArm(bones.mixamorigRightArm, -1, tapR ? 0.45 : -0.12, tapR ? 0.35 : -0.18, tapR ? 0.72 : 0.96);
      bendElbow(bones.mixamorigRightForeArm, -1, tapR ? 1.55 : 0.08);
      phase = tapL ? 'Tocca la spalla destra · Bacino fermo!' : tapR ? 'Tocca la spalla sinistra · Bacino fermo!' : 'Plank alto di ferro!';
      break;
    }

    case 'side_plank': {
      wrapper.rotation.set(0, -Math.PI / 2, Math.PI / 2 - 0.14);
      wrapper.position.set(0, 0.2 + c * 0.07, 0);
      setHipPos(bones, props, 0, 0, 0);
      aimArm(bones.mixamorigRightArm, -1, -0.1, -0.98, 0.15);
      aimArm(bones.mixamorigLeftArm, 1, 0.98, 0.12, 0);
      phase = 'Spingi il fianco verso l\'alto!';
      break;
    }

    case 'superman_ytw': {
      setProne(wrapper, bones, props);
      const lift = c;
      bones.mixamorigSpine2.rotation.x = -lift * 0.32;
      bones.mixamorigLeftUpLeg.rotation.x = lift * 0.22;
      bones.mixamorigRightUpLeg.rotation.x = lift * 0.22;
      aimArm(bones.mixamorigLeftArm, 1, 0.48, 0.85, -lift * 0.38);
      aimArm(bones.mixamorigRightArm, -1, -0.48, 0.85, -lift * 0.38);
      phase = lift > 0.5 ? 'Apri e stringi le scapole in alto!' : 'Rilassa verso terra con controllo';
      break;
    }

    case 'scorpion_stretch': {
      setProne(wrapper, bones, props);
      bones.mixamorigLeftArm.quaternion.identity();
      bones.mixamorigRightArm.quaternion.identity();
      bones.mixamorigHips.rotation.y = w * 35 * DEG;
      bones.mixamorigRightUpLeg.rotation.set(0.45, 0, w > 0 ? 0.55 : 0);
      bones.mixamorigRightLeg.rotation.x = 1.38;
      phase = 'Porta il piede oltre la gamba opposta · Petto a terra';
      break;
    }

    case 'child_pose': {
      wrapper.rotation.x = Math.PI / 2 + 0.12;
      wrapper.position.set(0, 0.28, -0.25);
      setHipPos(bones, props, 0, 0, 0);
      bones.mixamorigLeftUpLeg.rotation.x = -2.2; bones.mixamorigLeftLeg.rotation.x = 2.4;
      bones.mixamorigRightUpLeg.rotation.x = -2.2; bones.mixamorigRightLeg.rotation.x = 2.4;
      aimArm(bones.mixamorigLeftArm, 1, 0.22, 0.96, -0.18);
      aimArm(bones.mixamorigRightArm, -1, -0.22, 0.96, -0.18);
      phase = 'Respira profondo rilassando tutta la schiena';
      break;
    }

    case 'hip_9090': {
      setHipPos(bones, props, 0, 0.18, 0);
      bones.mixamorigSpine.rotation.x = -0.1;
      bones.mixamorigLeftUpLeg.rotation.set(-1.35, -w * 0.62, 0.45 + w * 0.28);
      bones.mixamorigLeftLeg.rotation.x = 1.55;
      bones.mixamorigRightUpLeg.rotation.set(-1.35, -w * 0.62, -0.45 + w * 0.28);
      bones.mixamorigRightLeg.rotation.x = 1.55;
      phase = w > 0 ? 'Ruota le ginocchia a sinistra' : 'Ruota le ginocchia a destra';
      break;
    }

    case 'russian_twist': {
      setHipPos(bones, props, 0, 0.2, 0);
      bones.mixamorigSpine.rotation.x = -0.5;
      bones.mixamorigSpine2.rotation.y = w * 60 * DEG;
      bones.mixamorigLeftUpLeg.rotation.x = -1.25; bones.mixamorigLeftLeg.rotation.x = 1.35;
      bones.mixamorigRightUpLeg.rotation.x = -1.25; bones.mixamorigRightLeg.rotation.x = 1.35;
      aimArm(bones.mixamorigLeftArm, 1, 0.12, -0.35, 0.92);
      aimArm(bones.mixamorigRightArm, -1, -0.12, -0.35, 0.92);
      bendElbow(bones.mixamorigLeftForeArm, 1, 0.55);
      bendElbow(bones.mixamorigRightForeArm, -1, 0.55);
      phase = w > 0 ? 'Torsione forte a sinistra!' : 'Torsione forte a destra!';
      break;
    }

    case 'breathing': {
      const insp = Math.sin(t * 1.15) > 0;
      bones.mixamorigSpine2.scale.set(1 + c * 0.05, 1, 1 + c * 0.08);
      aimArm(bones.mixamorigLeftArm, 1, 0.22 + c * 0.25, -0.95, 0.1);
      aimArm(bones.mixamorigRightArm, -1, -0.22 - c * 0.25, -0.95, 0.1);
      glowRing.visible = true;
      glowRing.position.set(0, 1.32, 0);
      glowRing.rotation.set(0, 0, 0);
      glowRing.scale.setScalar(0.95 + c * 0.52);
      phase = insp ? 'INSPIRA lento dal naso (4s)' : 'ESPIRA morbido dalla bocca (6s)';
      break;
    }

    default:
      phase = 'Esegui con controllo';
      break;
  }
  if (id !== 'breathing' && bones.mixamorigSpine2) bones.mixamorigSpine2.scale.set(1, 1, 1);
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
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.colors.stageBg);
    this.scene.fog = new THREE.Fog(this.colors.stageBg, 7, 14);

    // Real PBR studio reflections via RoomEnvironment!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(34, 16 / 10, 0.1, 30);

    // 3-point studio lighting
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xbcd0c5, 0.85));
    const key = new THREE.DirectionalLight(0xfff8ed, 1.35);
    key.position.set(2.4, 4.5, 2.9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const sc = 2.0;
    key.shadow.camera.left = -sc; key.shadow.camera.right = sc;
    key.shadow.camera.top = sc; key.shadow.camera.bottom = -sc;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 12;
    key.shadow.bias = -0.0004;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x9eead0, 0.65);
    rim.position.set(-2.5, 2.6, -2.5);
    this.scene.add(rim);

    // Studio floor & textured stitched exercise mat
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(12, 48),
      new THREE.MeshStandardMaterial({ color: this.colors.floor, roughness: 0.9, metalness: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const matTex = createMatTexture(this.colors.mat, this.colors.matTrim);
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.022, 2.15),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.82, metalness: 0.02 })
    );
    matMesh.position.set(0, 0.011, 0);
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    const grid = new THREE.GridHelper(6, 12, this.colors.matTrim, this.colors.floor);
    grid.position.y = 0.002;
    grid.material.opacity = this.colors.isDark ? 0.2 : 0.3;
    grid.material.transparent = true;
    this.scene.add(grid);

    // Focus glow ring
    this.glowMat = new THREE.MeshBasicMaterial({ color: this.colors.highlight, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    this.glowRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.28, 36), this.glowMat);
    this.glowRing.visible = false;
    this.scene.add(this.glowRing);

    // Load skinned Xbot asynchronously (instant after first cached load!)
    this.wrapper = new THREE.Group();
    this.scene.add(this.wrapper);
    this.bones = null;
    this.props = {};
    this.ready = false;
    this.surfaceMat = new THREE.MeshStandardMaterial({ color: this.colors.surface, roughness: 0.42, metalness: 0.08 });
    this.jointMat = new THREE.MeshStandardMaterial({ color: this.colors.joint, roughness: 0.46, metalness: 0.14 });

    loadXbotTemplate().then((tpl) => {
      const { root, bones } = cloneSkinnedScene(tpl);
      root.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          o.frustumCulled = false;
          o.material = o.name.includes('Surface') ? this.surfaceMat : this.jointMat;
        }
      });
      this.wrapper.add(root);
      this.bones = bones;
      this.props = attachGolfProps(bones, this.colors);
      this.ready = true;
    }).catch((err) => console.warn('Xbot GLB load error:', err));

    // Orbit camera state
    this.yaw = 0.55;
    this.pitch = 0.22;
    this.dist = 4.15;
    this.targetY = 0.96;
    this.lastExId = null;
    this.bindOrbit();
    this.resize();
  }

  bindOrbit() {
    let dragging = false, lastX = 0, lastY = 0;
    this.canvas.style.touchAction = 'none';
    this.canvas.style.cursor = 'grab';
    this.canvas.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      this.canvas.style.cursor = 'grabbing';
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      this.yaw -= (e.clientX - lastX) * 0.011;
      this.pitch = clamp(this.pitch + (e.clientY - lastY) * 0.008, 0.08, 0.95);
      lastX = e.clientX; lastY = e.clientY;
    });
    const end = () => { dragging = false; this.canvas.style.cursor = 'grab'; };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
    this.canvas.addEventListener('pointerleave', end);
  }

  setCameraPreset(preset) {
    if (preset === 'front') { this.yaw = 0; this.pitch = 0.14; }
    else if (preset === 'side') { this.yaw = Math.PI / 2; this.pitch = 0.14; }
    else { this.yaw = 0.55; this.pitch = 0.22; }
  }

  applyTheme() {
    const c = createStudioColors();
    this.colors = c;
    this.scene.background.setHex(c.stageBg);
    this.scene.fog.color.setHex(c.stageBg);
    this.surfaceMat.color.setHex(c.surface);
    this.jointMat.color.setHex(c.joint);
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
    if (this.ready && this.bones) {
      const phase = applyPose(this.wrapper, this.bones, this.props, this.glowRing, this.glowMat, exId, tSec);
      if (labelEl) labelEl.textContent = phase;
    } else if (labelEl) {
      labelEl.textContent = 'Caricamento modello 3D...';
    }
    const floorSet = new Set(['open_book','thread_needle','cat_cow','bird_dog','dead_bug','side_plank','glute_bridge_single','figure_four','spinal_twist','child_pose','scorpion_stretch','hip_9090','superman_ytw','pushup','shoulder_taps','russian_twist','bicycle_crunch']);
    const isFloor = floorSet.has(exId);
    const desiredY = exId === 'jump_squat' ? 1.08 : (isFloor ? 0.36 : 0.96);
    const desiredDist = exId === 'jump_squat' ? 4.65 : (isFloor ? 3.35 : 4.18);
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
