import * as THREE from 'three';
import { ENEMIES } from '../data.js';
import { mat, box, cyl, cone, makeGlowTexture, windowMat } from './Props.js';
import { createCharacter, setCharacterWeapon, NPC_LOOKS, animateCharacter, playAttack } from './Characters.js';
import { clamp, lerp } from './noise.js';

function glowSprite(color, size = 2, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1);
  return s;
}

function buildModel(model, def) {
  const g = new THREE.Group();
  const parts = {};
  const glow = def.glow || '#ffd27a';
  if (model === 'crab') {
    const shell = mat('#c94f2e', { roughness: 0.55 });
    const dark = mat('#8c2f1f', { roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), shell); body.scale.set(1.25, 0.55, 0.95); body.position.y = 0.55; body.castShadow = true; g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 6), mat('#f0b07d')); belly.scale.set(1.1, 0.35, 0.85); belly.position.y = 0.42; g.add(belly);
    for (const sx of [-1, 1]) {
      const stalk = cyl(0.05, 0.05, 0.3, dark, sx * 0.3, 0.98, 0.52, 5); g.add(stalk);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 6), mat('#fff7e8')); eye.position.set(sx * 0.3, 1.15, 0.55); g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), mat('#161616')); pupil.position.set(sx * 0.3, 1.15, 0.63); g.add(pupil);
      // claws
      const clawG = new THREE.Group(); clawG.position.set(sx * 0.95, 0.62, 0.45); g.add(clawG);
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), shell); arm.scale.set(1.2, 0.7, 0.8); clawG.add(arm);
      const pincerA = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 6), shell); pincerA.rotation.z = sx * -1.15; pincerA.position.set(sx * 0.35, 0.24, 0.28); clawG.add(pincerA);
      const pincerB = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 6), dark); pincerB.rotation.z = sx * -0.6; pincerB.position.set(sx * 0.18, 0.12, 0.4); clawG.add(pincerB);
      parts['claw' + (sx < 0 ? 'L' : 'R')] = clawG;
      // legs
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.8, 5), dark);
        leg.position.set(sx * (0.62 + i * 0.14), 0.33, -0.3 + i * 0.42); leg.rotation.z = sx * 1.0; leg.rotation.x = (i - 1) * 0.35; g.add(leg);
      }
    }
    parts.body = body;
    g.userData.animate = (t, moving) => {
      body.position.y = 0.55 + Math.sin(t * 4) * 0.04;
      parts.clawL.rotation.x = Math.sin(t * 5) * 0.25; parts.clawR.rotation.x = -Math.sin(t * 5) * 0.25;
    };
  } else if (model === 'wolf') {
    const col = def.color || '#7b7268';
    const fur = mat(col, { roughness: 0.92 }), darkFur = mat('#4e463f', { roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), fur); body.scale.set(0.8, 0.78, 1.7); body.position.y = 1.15; body.castShadow = true; g.add(body);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.6, 9, 7), fur); chest.position.set(0, 1.25, 0.72); chest.scale.set(0.95, 0.95, 0.9); g.add(chest);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.7, 8), fur); neck.position.set(0, 1.48, 1.0); neck.rotation.x = 0.55; g.add(neck);
    const head = new THREE.Group(); head.position.set(0, 1.82, 1.38); g.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), fur); skull.scale.set(0.95, 0.9, 1.1); skull.castShadow = true; head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.62), fur); snout.position.set(0, -0.12, 0.48); head.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), mat('#191616')); nose.position.set(0, -0.02, 0.8); head.add(nose);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 4), darkFur); ear.position.set(sx * 0.25, 0.42, -0.05); ear.rotation.z = sx * -0.16; head.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: model === 'icewolf' ? '#9ff0ff' : '#ffd35c' })); eye.position.set(sx * 0.2, 0.08, 0.4); head.add(eye);
    }
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.44), darkFur); jaw.position.set(0, -0.3, 0.42); head.add(jaw);
    for (let i = 0; i < 4; i++) {
      const sx = i < 2 ? -1 : 1, z = i % 2 ? 0.62 : -0.58;
      const leg = new THREE.Group(); leg.position.set(sx * 0.44, 1.05, z); g.add(leg);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.72, 6), fur); upper.position.y = -0.36; leg.add(upper);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 5), darkFur); paw.position.set(0, -0.76, 0.06); leg.add(paw);
      parts['leg' + i] = leg;
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.25, 6), fur); tail.position.set(0, 1.25, -1.32); tail.rotation.x = -1.0; g.add(tail); parts.tail = tail;
    parts.head = head;
    g.userData.animate = (t, moving) => {
      const s = Math.sin(t * 9) * moving;
      parts.leg0.rotation.x = s * 0.65; parts.leg3.rotation.x = s * 0.65; parts.leg1.rotation.x = -s * 0.65; parts.leg2.rotation.x = -s * 0.65;
      parts.tail.rotation.y = Math.sin(t * 4) * 0.3; parts.head.rotation.x = Math.sin(t * 2) * 0.05;
    };
  } else if (model === 'scorpion') {
    const col = def.color || '#b9893f', shell = mat(col, { roughness: 0.55 }), darkShell = mat('#6e4d22', { roughness: 0.55 });
    const body = new THREE.Group(); g.add(body); parts.body = body;
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.45 - i * 0.05, 8, 6), i % 2 ? darkShell : shell); s.scale.set(1.15, 0.65, 1); s.position.set(0, 0.55, 0.55 - i * 0.36); body.add(s); }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), shell); head.scale.set(1.1, 0.7, 0.9); head.position.set(0, 0.58, 0.95); body.add(head);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffdb5e' })); eye.position.set(sx * 0.2, 0.76, 1.18); body.add(eye);
      const pincerArm = new THREE.Group(); pincerArm.position.set(sx * 0.65, 0.5, 1.1); body.add(pincerArm);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 0.85), shell); arm.position.set(sx * 0.22, 0, 0.38); arm.rotation.y = sx * -0.45; pincerArm.add(arm);
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 5), shell); p1.rotation.z = sx * -1.1; p1.rotation.x = Math.PI / 2; p1.position.set(sx * 0.5, 0, 0.86); pincerArm.add(p1);
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.52, 5), darkShell); p2.rotation.z = sx * -0.55; p2.rotation.x = Math.PI / 2; p2.position.set(sx * 0.32, 0, 0.9); pincerArm.add(p2);
      parts['claw' + (sx < 0 ? 'L' : 'R')] = pincerArm;
      for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.95, 5), darkShell); leg.position.set(sx * 0.58, 0.32, 0.5 - i * 0.38); leg.rotation.z = sx * 1.05; leg.rotation.x = (i - 1) * 0.35; body.add(leg); }
    }
    // tail arcing up and over
    const tail = new THREE.Group(); tail.position.set(0, 0.65, -0.72); g.add(tail); parts.tail = tail;
    let ty = 0, tz = 0;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.24 - i * 0.025, 7, 5), i % 2 ? darkShell : shell);
      tz -= 0.32 - i * 0.03; ty += 0.34 + i * 0.1; seg.position.set(0, ty, tz); tail.add(seg);
    }
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.75, 6), mat('#3a2a28', { metalness: 0.3 }));
    stinger.position.set(0, ty + 0.1, tz + 0.35); stinger.rotation.x = 1.95; tail.add(stinger);
    g.userData.animate = (t, moving) => {
      parts.tail.rotation.x = Math.sin(t * 2.2) * 0.08 - 0.1;
      parts.clawL.rotation.x = Math.sin(t * 4) * 0.2; parts.clawR.rotation.x = -Math.sin(t * 4) * 0.2;
    };
  } else if (model === 'slime') {
    const col = def.color || '#69a84f';
    const outer = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, transparent: true, opacity: 0.78, emissive: '#1e3f17', emissiveIntensity: 0.35 }));
    outer.position.y = 0.82; outer.scale.y = 0.82; outer.castShadow = true; g.add(outer); parts.body = outer;
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: '#c9f27a', emissive: '#7bc043', emissiveIntensity: 0.7, roughness: 0.4 })); core.position.y = 0.8; g.add(core); parts.core = core;
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 6), mat('#fffbe8')); eye.position.set(sx * 0.28, 0.98, 0.74); g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), mat('#181818')); pupil.position.set(sx * 0.28, 0.98, 0.85); g.add(pupil);
    }
    const gl0 = glowSprite(col, 2.6, 0.32); gl0.position.set(0, 0.9, 0); g.add(gl0);
    g.userData.animate = (t, moving) => {
      const sq = 1 + Math.sin(t * 4.2) * 0.09;
      parts.body.scale.set(1 / Math.sqrt(sq), 0.82 * sq, 1 / Math.sqrt(sq)); parts.body.position.y = 0.82 * sq;
      parts.core.position.y = 0.8 * sq; parts.core.rotation.y = t * 1.2;
    };
  } else if (model === 'imp') {
    const skin = mat(def.color || '#b4422a', { roughness: 0.65 }), dark = mat('#4a1f1a', { roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 9, 7), skin); body.position.y = 0.95; body.scale.set(0.9, 1.1, 0.8); body.castShadow = true; g.add(body); parts.body = body;
    const head = new THREE.Group(); head.position.y = 1.78; g.add(head); parts.head = head;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.4, 9, 7), skin); skull.scale.set(1, 0.95, 0.95); head.add(skull);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), dark); horn.position.set(sx * 0.3, 0.4, 0); horn.rotation.z = sx * -0.5; horn.rotation.x = -0.2; head.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe35c' })); eye.position.set(sx * 0.16, 0.05, 0.35); head.add(eye);
      const arm = new THREE.Group(); arm.position.set(sx * 0.52, 1.25, 0.05); g.add(arm); parts['arm' + (sx < 0 ? 'L' : 'R')] = arm;
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.8, 6), skin); a.position.y = -0.38; arm.add(a);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), dark); hand.position.y = -0.82; arm.add(hand);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.6, 6), skin); leg.position.set(sx * 0.25, 0.34, 0); g.add(leg);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.05), dark); mouth.position.set(0, -0.16, 0.38); head.add(mouth);
    const gl1 = glowSprite('#ff6a2a', 2.6, 0.35); gl1.position.set(0, 1.1, 0); g.add(gl1);
    g.userData.animate = (t, moving) => {
      parts.body.position.y = 0.95 + Math.sin(t * 5) * 0.06; parts.head.position.y = 1.78 + Math.sin(t * 5 + 0.5) * 0.06;
      parts.armL.rotation.x = Math.sin(t * 6) * 0.35 + (moving ? -0.6 : 0); parts.armR.rotation.x = -Math.sin(t * 6) * 0.35 + (moving ? -0.6 : 0);
    };
  } else if (model === 'skeleton') {
    const bone = mat(def.color || '#e3dcc4', { roughness: 0.7 });
    const cloth = mat('#3c3a4a', { roughness: 0.9 });
    const torso = new THREE.Group(); g.add(torso); parts.torso = torso;
    // pelvis and spine
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.3), bone); pelvis.position.y = 0.95; torso.add(pelvis);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 6), bone); spine.position.y = 1.35; torso.add(spine);
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.025, 0.045, 5, 10, Math.PI * 1.25), bone);
      rib.position.set(0, 1.22 + i * 0.14, 0.04); rib.rotation.set(Math.PI / 2, 0, Math.PI * 0.375); torso.add(rib);
    }
    // ragged captain coat
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.92, 8, 1, true, Math.PI * 0.15, Math.PI * 1.7), new THREE.MeshStandardMaterial({ color: '#2c3b4a', roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }));
    coat.position.y = 1.18; torso.add(coat);
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.15, 0.28), mat('#2b3a49')); shoulder.position.y = 1.68; torso.add(shoulder);
    const head = new THREE.Group(); head.position.y = 2.05; torso.add(head); parts.head = head;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 9, 8), bone); skull.scale.set(0.95, 1.08, 1); head.add(skull);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.26), bone); jaw.position.set(0, -0.22, 0.06); head.add(jaw);
    for (const sx of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshBasicMaterial({ color: glow })); socket.position.set(sx * 0.1, 0.03, 0.23); head.add(socket);
      const s = glowSprite(glow, 0.9, 0.75); s.position.set(sx * 0.1, 0.03, 0.28); head.add(s);
    }
    // tricorn hat
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.07, 12), mat('#221f24')); hat.position.y = 0.24; hat.scale.z = 0.85; head.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.24, 10), mat('#2b262d')); crown.position.y = 0.35; head.add(crown);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.48, 1.64, 0); torso.add(arm); parts['arm' + (sx < 0 ? 'L' : 'R')] = arm;
      const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.48, 6), bone); humerus.position.y = -0.22; arm.add(humerus);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.46, 6), bone); forearm.position.y = -0.64; arm.add(forearm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), bone); hand.position.y = -0.9; arm.add(hand);
      const leg = new THREE.Group(); leg.position.set(sx * 0.2, 0.9, 0); g.add(leg); parts['leg' + (sx < 0 ? 'L' : 'R')] = leg;
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.5, 6), bone); femur.position.y = -0.25; leg.add(femur);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.45, 6), bone); shin.position.y = -0.68; leg.add(shin);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.34), mat('#232020')); boot.position.set(0, -0.92, 0.07); leg.add(boot);
    }
    const swordMount = new THREE.Group(); swordMount.position.set(0, -0.92, 0.08); parts.armR.add(swordMount);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.035), mat('#b9c9d6', { metalness: 0.75, roughness: 0.3, emissive: glow, emissiveIntensity: 0.25 }));
    blade.position.y = 0.62; swordMount.add(blade);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.07), mat('#a78a4c', { metalness: 0.7 })); guard.position.y = 0.02; swordMount.add(guard);
    swordMount.rotation.set(-0.9, 0.25, -0.15);
    g.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; } });
    g.userData.animate = (t, moving, attacking) => {
      const s = Math.sin(t * 7) * moving;
      parts.legL.rotation.x = s * 0.55; parts.legR.rotation.x = -s * 0.55;
      parts.armL.rotation.x = -s * 0.45; parts.armR.rotation.x = attacking ? -1.9 : s * 0.35 - 0.1;
      parts.torso.position.y = Math.abs(Math.cos(t * 7)) * 0.04 * moving; parts.head.rotation.y = Math.sin(t * 0.9) * 0.2;
    };
  } else if (model === 'golem') {
    const col = def.color || '#75716b';
    const rock = mat(col, { roughness: 0.92, metalness: 0.05 });
    const darkRock = mat('#3e3a38', { roughness: 0.9 });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rock); torso.scale.set(1.2, 1.15, 0.85); torso.position.y = 1.95; torso.castShadow = true; g.add(torso); parts.torso = torso;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), rock); head.position.set(0, 3.12, 0.15); head.scale.set(1.05, 0.9, 0.95); head.castShadow = true; g.add(head); parts.head = head;
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 2.2, roughness: 0.3 })); core.position.set(0, 1.95, 0.76); g.add(core); parts.core = core;
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 5), new THREE.MeshBasicMaterial({ color: glow })); eye.position.set(sx * 0.18, 3.16, 0.54); g.add(eye);
      const eyeGlow = glowSprite(glow, 0.9, 0.7); eyeGlow.position.set(sx * 0.18, 3.16, 0.58); g.add(eyeGlow);
      const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rock); shoulder.position.set(sx * 1.18, 2.55, 0); shoulder.castShadow = true; g.add(shoulder);
      const arm = new THREE.Group(); arm.position.set(sx * 1.32, 2.42, 0); g.add(arm); parts['arm' + (sx < 0 ? 'L' : 'R')] = arm;
      const upper = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), rock); upper.position.y = -0.5; upper.scale.y = 1.3; upper.castShadow = true; arm.add(upper);
      const fore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), darkRock); fore.position.set(0, -1.22, 0.1); fore.scale.set(1, 1.25, 1); fore.castShadow = true; arm.add(fore);
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), rock); fist.position.set(0, -1.82, 0.15); fist.castShadow = true; arm.add(fist);
      const leg = new THREE.Group(); leg.position.set(sx * 0.48, 1.25, 0); g.add(leg); parts['leg' + (sx < 0 ? 'L' : 'R')] = leg;
      const thigh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), rock); thigh.position.y = -0.36; thigh.scale.y = 1.2; thigh.castShadow = true; leg.add(thigh);
      const foot = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), darkRock); foot.position.set(0, -0.88, 0.1); foot.scale.set(1.1, 0.6, 1.35); foot.castShadow = true; leg.add(foot);
    }
    if (def.boss) {
      // crown / horns for bosses
      for (let i = 0; i < 5; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55 + (i === 2 ? 0.3 : 0), 4), new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 0.85, roughness: 0.4 }));
        sp.position.set((i - 2) * 0.22, 3.62, 0.15); g.add(sp);
      }
      // floating crystal shards / lava veins
      for (let i = 0; i < 4; i++) {
        const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 1.5, roughness: 0.25 }));
        sh.position.set((i % 2 ? 1 : -1) * (1.2 + (i > 1 ? 0.5 : 0)), 2.9 + (i > 1 ? 0.6 : 0), -0.4); g.add(sh);
      }
    }
    const gl = glowSprite(glow, def.boss ? 4.5 : 2.2, 0.35); gl.position.set(0, 2.4, 0.3); g.add(gl);
    g.userData.animate = (t, moving, attacking) => {
      const s = Math.sin(t * (moving ? 4.4 : 1.6)) * (moving ? 0.55 : 0.1);
      parts.legL.rotation.x = s; parts.legR.rotation.x = -s;
      parts.armL.rotation.x = attacking ? -2.1 : -s * 0.45; parts.armR.rotation.x = attacking ? -1.4 : s * 0.45;
      parts.torso.position.y = 1.95 + Math.abs(Math.cos(t * (moving ? 4.4 : 1.6))) * 0.07;
      parts.core.scale.setScalar(1 + Math.sin(t * 3.2) * 0.12);
      parts.core.material.emissiveIntensity = 2.0 + Math.sin(t * 3.2) * 0.6;
    };
  } else if (model === 'dragon') {
    const col = def.color || '#a8d8f0';
    const scale = mat(col, { roughness: 0.48, metalness: 0.1, emissive: '#2a4a66', emissiveIntensity: 0.4 });
    const belly = mat('#e8f4fb', { roughness: 0.6 });
    const bodyG = new THREE.Group(); g.add(bodyG); parts.body = bodyG;
    const segs = [];
    for (let i = 0; i < 8; i++) {
      const r = 0.62 - Math.abs(i - 3.2) * 0.055;
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), i % 2 ? scale : scale);
      s.position.set(0, 1.7 + Math.sin(i * 0.7) * 0.22, -1.8 + i * 0.58); s.scale.set(0.95, 0.9, 1.15); s.castShadow = true; bodyG.add(s); segs.push(s);
      if (i < 6) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, 0.12, 0.42), belly); b.position.set(0, s.position.y - r * 0.7, s.position.z + 0.08); bodyG.add(b); }
      // dorsal spikes
      if (i > 1 && i < 7) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), mat('#d8f2ff', { roughness: 0.4, emissive: '#6fb9e6', emissiveIntensity: 0.4 })); sp.position.set(0, s.position.y + r + 0.15, s.position.z); bodyG.add(sp); }
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.5, 8), scale); neck.position.set(0, 2.65, 1.8); neck.rotation.x = 0.8; bodyG.add(neck);
    const head = new THREE.Group(); head.position.set(0, 3.28, 2.55); bodyG.add(head); parts.head = head;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 1.15), scale); skull.castShadow = true; head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.4, 0.85), scale); snout.position.set(0, -0.08, 0.86); head.add(snout);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.78), belly); jaw.position.set(0, -0.32, 0.82); jaw.rotation.x = 0.12; head.add(jaw);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 5), mat('#e9e2d2', { roughness: 0.5 })); horn.position.set(sx * 0.32, 0.5, -0.25); horn.rotation.x = -0.7; horn.rotation.z = sx * -0.3; head.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: '#b9f4ff' })); eye.position.set(sx * 0.36, 0.12, 0.32); head.add(eye);
      // wings
      const wing = new THREE.Group(); wing.position.set(sx * 0.46, 2.45, 0.35); bodyG.add(wing); parts['wing' + (sx < 0 ? 'L' : 'R')] = wing;
      const membrane = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.4, 4), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, transparent: true, opacity: 0.9, side: THREE.DoubleSide, emissive: '#25425c', emissiveIntensity: 0.35 }));
      membrane.rotation.z = sx * 1.05; membrane.rotation.x = -0.15; membrane.scale.set(1, 0.95, 0.16); membrane.position.set(sx * 1.5, 0.55, -0.35); wing.add(membrane);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 5), scale); bone.rotation.z = sx * 1.08; bone.position.set(sx * 1.4, 0.62, -0.35); wing.add(bone);
    }
    // tail
    const tail = new THREE.Group(); tail.position.set(0, 1.6, -2.3); bodyG.add(tail); parts.tail = tail;
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.07, 7, 5), scale); s.position.set(0, -i * 0.12, -i * 0.52); tail.add(s); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 5), mat('#d8f2ff', { emissive: '#6fb9e6', emissiveIntensity: 0.5 })); tip.position.set(0, -0.62, -2.75); tip.rotation.x = -1.2; tail.add(tip);
    for (let i = 0; i < 4; i++) { const sx = i < 2 ? -1 : 1, z = i % 2 ? 0.9 : -0.4; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.9, 6), scale); leg.position.set(sx * 0.55, 0.55, z); leg.castShadow = true; g.add(leg); }
    const gl2 = glowSprite('#9fe6ff', 4, 0.3); gl2.position.set(0, 2.2, 0.5); g.add(gl2);
    g.userData.animate = (t, moving, attacking) => {
      bodyG.position.y = Math.sin(t * 1.8) * 0.14;
      const flap = Math.sin(t * 2.6) * 0.38 + 0.15;
      parts.wingL.rotation.z = flap; parts.wingR.rotation.z = -flap;
      parts.tail.rotation.y = Math.sin(t * 1.5) * 0.35; parts.head.rotation.x = Math.sin(t * 1.2) * 0.08 + (attacking ? 0.25 : 0);
    };
  } else if (model === 'witch') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.9, 9), mat(def.color || '#31463a', { roughness: 0.9 })); robe.position.y = 1.45; robe.castShadow = true; g.add(robe); parts.body = robe;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.85, 8), mat('#3e5747')); torso.position.y = 2.4; g.add(torso);
    const head = new THREE.Group(); head.position.y = 3.15; g.add(head); parts.head = head;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 9, 8), mat('#b8c9a8', { roughness: 0.7 })); skull.scale.set(0.95, 1.05, 0.95); head.add(skull);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.65), mat('#2a2729')); hair.position.set(0, 0.04, -0.06); head.add(hair);
    for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), new THREE.MeshBasicMaterial({ color: '#d8ff7a' })); eye.position.set(sx * 0.11, 0.03, 0.27); head.add(eye); }
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.07, 12), mat('#24222c')); hatBrim.position.y = 0.24; head.add(hatBrim);
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 8), mat('#2b2834')); hatCone.position.set(0.1, 0.8, -0.05); hatCone.rotation.z = -0.22; head.add(hatCone);
    const hatTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.5, 6), mat('#2b2834')); hatTip.position.set(0.36, 1.32, -0.05); hatTip.rotation.z = -0.95; head.add(hatTip);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.42, 2.62, 0); g.add(arm); parts['arm' + (sx < 0 ? 'L' : 'R')] = arm;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.9, 7), mat('#3a5443')); sleeve.position.y = -0.42; arm.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), mat('#b8c9a8')); hand.position.y = -0.9; arm.add(hand);
    }
    const staff = new THREE.Group(); staff.position.set(0, -0.9, 0.1); parts.armR.add(staff);
    staff.add(cyl(0.05, 0.07, 2.35, mat('#4b3524'), 0, 0.35, 0, 6));
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 1), new THREE.MeshStandardMaterial({ color: '#9dff6a', emissive: '#6bff3b', emissiveIntensity: 2.0, roughness: 0.2 })); orb.position.y = 1.62; staff.add(orb); parts.orb = orb;
    const orbGlow = glowSprite('#8cff5a', 2.6, 0.6); orbGlow.position.y = 1.62; staff.add(orbGlow);
    const gl3 = glowSprite('#8cff5a', 4.8, 0.3); gl3.position.set(0, 2.4, 0); g.add(gl3);
    g.userData.animate = (t, moving, attacking) => {
      parts.body.position.y = 1.45 + Math.sin(t * 1.8) * 0.1; parts.head.position.y = 3.15 + Math.sin(t * 1.8) * 0.1;
      parts.armL.rotation.x = Math.sin(t * 2.4) * 0.25 - 0.2; parts.armR.rotation.x = attacking ? -1.25 : Math.sin(t * 2.4 + 1) * 0.2 - 0.35;
      parts.orb.rotation.y = t * 2; parts.orb.scale.setScalar(1 + Math.sin(t * 5) * 0.15);
    };
  } else if (model === 'humanoid') {
    // Rival duellist / human enemy via character factory, attached to this group
    const look = def.human ? { ...NPC_LOOKS.kira } : { ...NPC_LOOKS.pirate };
    const ch = createCharacter({ ...look, name: '', nameTag: false });
    if (ch.group.userData.cape) ch.group.userData.cape.visible = false;
    setCharacterWeapon(ch, def.human ? 'kris' : 'saebel', { scale: 0.95 });
    g.add(ch.group);
    parts.char = ch;
    g.userData.animate = (t, moving, attacking, dt = 0.016) => {
      if (attacking) playAttack(ch);
      animateCharacter(ch, dt, moving ? def.speed : 0);
    };
  }
  return { group: g, parts };
}

let _barBg = '#101a28';

export class Enemy {
  constructor(typeKey, opts = {}) {
    this.typeKey = typeKey;
    this.def = ENEMIES[typeKey];
    this.id = opts.id || `enemy_${typeKey}_${Math.random().toString(36).slice(2, 8)}`;
    this.isBoss = !!this.def.boss;
    this.duel = !!this.def.duel;
    this.hostile = opts.hostile !== undefined ? opts.hostile : true;
    const danger = opts.danger || 1;
    const scalePow = 0.82 + danger * 0.2;
    this.maxHp = Math.round((this.def.hp || 100) * (opts.hpScale || 1) * (this.isBoss ? (0.82 + danger * 0.16) : scalePow));
    this.hp = this.maxHp;
    this.dmg = (this.def.dmg || 10) * (this.isBoss ? (0.78 + danger * 0.12) : (0.82 + danger * 0.12)) * (opts.dmgScale || 1);
    this.speed = this.def.speed * (opts.speedScale || 1);
    this.aggro = this.def.aggro || 14;
    this.scale = (this.def.scale || 1) * (opts.scale || 1);
    this.home = new THREE.Vector3(opts.x || 0, 0, opts.z || 0);
    this.pos = this.home.clone();
    this.yaw = opts.yaw ?? Math.random() * Math.PI * 2;
    this.islandId = opts.islandId || null;
    this.level = danger;
    this.model = buildModel(this.def.model, this.def);
    this.group = new THREE.Group();
    this.group.add(this.model.group);
    this.group.scale.setScalar(this.scale);
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
    this.state = 'idle';
    this.dead = false;
    this.deadT = 0;
    this.respawnAt = 0;
    this.wanderTarget = null;
    this.wanderT = Math.random() * 4;
    this.attackT = 0;
    this.attackCd = 0;
    this.attackAnim = 0;
    this.moveAmt = 0;
    this.time = Math.random() * 10;
    this.knock = new THREE.Vector3();
    this.hostileToPlayer = this.hostile;
    this.provoked = false;
    this.aggroed = false;
    // overhead name/health bar
    this._makeBar();
    this.updateBar();
    this.group.userData.enemy = this;
  }

  _makeBar() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    this.barCanvas = c; this.barCtx = c.getContext('2d');
    this.barTex = new THREE.CanvasTexture(c); this.barTex.colorSpace = THREE.SRGBColorSpace;
    this.bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.barTex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    this.bar.scale.set(this.isBoss ? 5.2 : 3.4, this.isBoss ? 1.3 : 0.85, 1);
    this.bar.position.set(0, (this.def.model === 'dragon' ? 4.8 : this.def.model === 'golem' ? 4.1 : this.def.model === 'witch' ? 4.4 : 2.9), 0);
    this.bar.renderOrder = 20;
    this.group.add(this.bar);
  }

  updateBar() {
    const g = this.barCtx, w = 256, h = 64;
    g.clearRect(0, 0, w, h);
    g.font = '600 26px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,0.72)'; g.strokeText(this.def.name, w / 2, 20);
    g.fillStyle = this.duel ? '#ffd6dc' : this.isBoss ? '#ffe2a6' : '#fff5e0'; g.fillText(this.def.name, w / 2, 20);
    const x = 28, y = 40, bw = 200, bh = 13;
    g.fillStyle = 'rgba(6,12,20,0.85)'; g.beginPath(); g.roundRect(x - 3, y - 3, bw + 6, bh + 6, 8); g.fill();
    const frac = clamp(this.hp / this.maxHp, 0, 1);
    const grd = g.createLinearGradient(x, 0, x + bw, 0);
    if (this.isBoss) { grd.addColorStop(0, '#ff6a3a'); grd.addColorStop(1, '#ffd05a'); } else { grd.addColorStop(0, '#c63a44'); grd.addColorStop(1, '#ed6654'); }
    g.fillStyle = grd; g.beginPath(); g.roundRect(x, y, bw * frac, bh, 5); g.fill();
    g.strokeStyle = 'rgba(245,220,160,0.75)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 3, y - 3, bw + 6, bh + 6, 8); g.stroke();
    this.barTex.needsUpdate = true;
  }

  setVisible(v) { this.bar.visible = v && !this.dead && (this.hp < this.maxHp || this.aggroed || this.isBoss || this.duel); }

  syncGroup() {
    this.group.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.group.rotation.y = this.yaw;
  }
}
