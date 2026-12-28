import { useEffect, useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { PointerRef } from './types';

interface GltfCharacterProps {
  url: string;
  pointer: MutableRefObject<PointerRef>;
  reduced?: boolean;
}

interface MorphTarget {
  mesh: THREE.Mesh;
  index: number;
}

/** A bone layer whose motion is blended from the captured rest pose. */
interface BoneLayer {
  bone: THREE.Object3D;
  baseQ: THREE.Quaternion;
  /** 0–1 contribution when several bones share one motion. */
  weight: number;
}

interface HairLayer extends BoneLayer {
  phase: number;
}

/** Eyelid bones close by rotating around their local blink axis. */
interface EyelidLayer extends BoneLayer {
  axis: THREE.Vector3;
  angle: number;
}

/* Bone-name matchers — forgiving, word-boundary based so mixamorig:/rig prefixes work. */
const word = (token: string) => new RegExp(`(^|[^a-z])${token}([^a-z]|$)`);
const HEAD_RE = word('head');
const NECK_RE = word('neck');
const CHEST_RE = word('(?:upper[\\s_-]?chest|chest|ribcage|torso)');
const SPINE_RE = word('spine\\d*');
const EYELID_RE = /(eyelid|eye[\s_.-]?lid|upper[\s_.-]?lid)/;
const LOWER_LID_RE = /(lower[\s_.-]?(lid|eyelid)|eyelid[\s_.-]?(lower|low))/;
const HAIR_RE = /(hair|bang|ponytail|twin|braid)/;
const HELPER_RE = /(^|[^a-z])(ik|helper|target|ctrl|control|controller|pole|constraint)([^a-z]|$)/;

const isBone = (obj: THREE.Object3D): obj is THREE.Bone => (obj as THREE.Bone).isBone === true;

const readAxis = (value: unknown): THREE.Vector3 | null => {
  if (!Array.isArray(value) || value.length !== 3) return null;
  if (!value.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  const v = new THREE.Vector3().fromArray(value as number[]);
  return v.lengthSq() > 0 ? v.normalize() : null;
};

/** Roughly 0.21 Hz breathing cycle. */
const BREATH_OMEGA = 1.32;

/**
 * Rigged 3D character loader (the final form of the hero).
 * ---------------------------------------------------------------------------
 * Drop your model at `public/models/character.glb` and it replaces the 2.5D
 * illustration automatically (see public/models/README.md for the spec).
 *
 * Normalisation
 *   • scaled to 3.5 world units tall
 *   • grounded at y = 0 (feet on the floor light)
 *   • centred on X/Z, expected to face +Z
 *
 * Animation layers — every layer is applied only when the GLB provides the
 * matching rig; nothing is faked on a model that lacks it:
 *   1. Breathing   — slow, subtle pitch on the `chest` / `spine` bones.
 *   2. Blinking    — facial morph targets (`blink`, `eyeClose`, …), or upper
 *                    eyelid bones when no blink morph target exists. Natural
 *                    intervals with occasional double-blinks.
 *   3. Head/neck   — damped cursor tracking, clamped to natural limits.
 *   4. Hair        — lagging secondary motion on hair bones.
 *   5. Idle clip   — loops if the file ships one; skipped for reduced motion.
 * Camera drift and the GSAP ScrollTrigger scroll transition live in
 * `HeroScene.tsx`.
 */
export function GltfCharacter({ url, pointer, reduced = false }: GltfCharacterProps) {
  const { scene, animations } = useGLTF(url);

  const { model, aimLayers, breathLayers, eyelidLayers, hairLayers, blinkMorphs } = useMemo(() => {
    // SkeletonUtils keeps SkinnedMesh → Skeleton bone references intact after cloning.
    const clone = cloneSkeleton(scene);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 3.5 / (size.y || 1);
    clone.scale.setScalar(scale);
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= scaledBox.min.y;

    let headBone: THREE.Bone | null = null;
    let neckBone: THREE.Bone | null = null;
    const chestBones: THREE.Bone[] = [];
    const spineBones: THREE.Bone[] = [];
    const eyelidBones: THREE.Bone[] = [];
    const hairBones: THREE.Object3D[] = [];
    const strongMorphs: MorphTarget[] = [];
    const fallbackMorphs: MorphTarget[] = [];

    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }

      const dict = mesh.morphTargetDictionary;
      if (mesh.isMesh && dict && mesh.morphTargetInfluences) {
        Object.entries(dict).forEach(([key, index]) => {
          if (/blink|eye[\s_.-]?clos/i.test(key)) strongMorphs.push({ mesh, index });
          else if (/wink/i.test(key)) fallbackMorphs.push({ mesh, index });
        });
      }

      const name = obj.name.toLowerCase();
      const helper = HELPER_RE.test(name);
      if (!helper && HAIR_RE.test(name) && obj.parent) hairBones.push(obj);
      if (!isBone(obj) || helper) return;

      if (!headBone && HEAD_RE.test(name)) headBone = obj;
      else if (!neckBone && NECK_RE.test(name)) neckBone = obj;

      if (SPINE_RE.test(name)) spineBones.push(obj);
      else if (CHEST_RE.test(name)) chestBones.push(obj);

      if (EYELID_RE.test(name) && !LOWER_LID_RE.test(name)) eyelidBones.push(obj);
    });

    // Aim: share the turn between neck and head so the pose stays natural.
    const aimBones: Array<{ bone: THREE.Object3D; weight: number }> = [];
    if (headBone && neckBone) {
      aimBones.push({ bone: neckBone, weight: 0.32 }, { bone: headBone, weight: 0.68 });
    } else if (headBone) {
      aimBones.push({ bone: headBone, weight: 1 });
    } else if (neckBone) {
      aimBones.push({ bone: neckBone, weight: 1 });
    }

    // Breathing: chest carries the motion; 1–2 spine bones add a gentle follow-through.
    const breath: Array<{ bone: THREE.Bone; weight: number }> = [];
    const spineSorted = [...spineBones].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
    );
    if (chestBones.length) {
      breath.push({ bone: chestBones[0], weight: 1 });
      spineSorted
        .slice(-2)
        .reverse()
        .forEach((bone, i) => breath.push({ bone, weight: i === 0 ? 0.45 : 0.3 }));
    } else {
      spineSorted
        .slice(-3)
        .reverse()
        .forEach((bone, i) => breath.push({ bone, weight: [1, 0.55, 0.35][i] ?? 0.3 }));
    }

    return {
      model: clone,
      aimLayers: aimBones.map<BoneLayer>(({ bone, weight }) => ({
        bone,
        weight,
        baseQ: bone.quaternion.clone(),
      })),
      breathLayers: breath.map<BoneLayer>(({ bone, weight }) => ({
        bone,
        weight,
        baseQ: bone.quaternion.clone(),
      })),
      eyelidLayers: eyelidBones.map<EyelidLayer>((bone) => {
        const data = (bone.userData ?? {}) as Record<string, unknown>;
        return {
          bone,
          weight: 1,
          baseQ: bone.quaternion.clone(),
          axis: readAxis(data.blinkAxis) ?? new THREE.Vector3(1, 0, 0),
          angle: typeof data.blinkAngle === 'number' ? data.blinkAngle : 0.38,
        };
      }),
      hairLayers: hairBones.map<HairLayer>((bone, i) => ({
        bone,
        weight: 1,
        phase: i * 1.7,
        baseQ: bone.quaternion.clone(),
      })),
      // Prefer real eye-close targets; only use a wink key when nothing else exists.
      blinkMorphs: strongMorphs.length ? strongMorphs : fallbackMorphs,
    };
  }, [scene]);

  const { actions, clips } = useAnimations(animations, model);

  const blink = useRef({ timer: 1.6 + Math.random() * 2.2, phase: 1, queued: 0 });
  const tmpEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpDelta = useMemo(() => new THREE.Quaternion(), []);

  // Idle clip — loops when shipped, skipped for reduced motion so the character stays still.
  useEffect(() => {
    const list = clips ?? [];
    if (!list.length || reduced) return;
    const idle = list.find((c) => /idle|breath|stand|loop/i.test(c.name)) ?? list[0];
    const action = actions?.[idle.name];
    if (!action) return;
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.45).play();
    return () => {
      action.fadeOut(0.3).stop();
    };
  }, [actions, clips, reduced]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const px = pointer.current.x;
    const py = pointer.current.y;
    const idle = reduced ? 0 : 1;

    // 1. Whole-body sway (rotation only — never scale the whole character for breathing).
    model.rotation.y = THREE.MathUtils.damp(
      model.rotation.y,
      (px * 0.07 + Math.sin(t * 0.4) * 0.012) * idle,
      2.2,
      dt,
    );
    model.rotation.x = THREE.MathUtils.damp(model.rotation.x, -py * 0.018 * idle, 2.2, dt);

    // 2. Breathing — subtle chest / spine bone pitch, ~12–13 breaths per minute.
    const chestWave = Math.sin(t * BREATH_OMEGA);
    const spineWave = Math.sin(t * BREATH_OMEGA - 0.45);
    for (const layer of breathLayers) {
      const w = layer.weight * idle;
      tmpEuler.set(chestWave * 0.014 * w, 0, spineWave * 0.0045 * w, 'YXZ');
      tmpQuat.setFromEuler(tmpEuler).multiply(layer.baseQ);
      layer.bone.quaternion.slerp(tmpQuat, 1 - Math.exp(-dt * 5.5));
    }

    // 3. Head / neck cursor tracking — damped, clamped to natural limits (~±19° yaw, ±8.5° pitch total).
    const yaw = THREE.MathUtils.clamp(px * 0.34, -0.34, 0.34) * idle;
    const pitch = THREE.MathUtils.clamp(py * 0.15, -0.15, 0.15) * idle;
    for (const layer of aimLayers) {
      tmpEuler.set(pitch * layer.weight, yaw * layer.weight, 0, 'YXZ');
      tmpQuat.setFromEuler(tmpEuler).multiply(layer.baseQ);
      layer.bone.quaternion.slerp(tmpQuat, 1 - Math.exp(-dt * 4.2));
    }

    // 4. Hair secondary motion — small lagging offsets on top of the rest pose.
    for (const layer of hairLayers) {
      tmpEuler.set(
        Math.sin(t * 1.05 + layer.phase) * 0.02 * idle - py * 0.018 * idle,
        0,
        Math.sin(t * 0.85 + layer.phase * 1.3) * 0.024 * idle - px * 0.03 * idle,
      );
      tmpQuat.setFromEuler(tmpEuler).multiply(layer.baseQ);
      layer.bone.quaternion.slerp(tmpQuat, 1 - Math.exp(-dt * 4.5));
    }

    // 5. Natural blinking — morph targets first, upper-eyelid bones as the alternative.
    const canBlink = blinkMorphs.length > 0 || eyelidLayers.length > 0;
    let closed = 0;

    if (canBlink && !reduced) {
      const b = blink.current;
      if (b.phase < 1) {
        b.phase = Math.min(1, b.phase + dt / 0.17);
      } else if (b.queued > 0) {
        // Occasional quick double-blink after a short open beat.
        b.queued -= dt;
        if (b.queued <= 0) {
          b.queued = 0;
          b.phase = 0;
        }
      } else {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.phase = 0;
          // Varied 2.4–6.0 s intervals so blinking never turns metronomic.
          b.timer = 2.4 + Math.random() * 3.6;
          if (Math.random() < 0.16) b.queued = 0.24 + Math.random() * 0.12;
        }
      }

      if (b.phase < 1) {
        // Quick close (~70 ms), slightly slower open (~100 ms).
        const k = b.phase < 0.4 ? b.phase / 0.4 : 1 - (b.phase - 0.4) / 0.6;
        closed = k * k * (3 - 2 * k);
      }
    }

    if (blinkMorphs.length) {
      for (const { mesh, index } of blinkMorphs) {
        if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[index] = closed;
      }
    } else if (eyelidLayers.length) {
      const alpha = reduced ? 1 : 1 - Math.exp(-dt * 22);
      for (const layer of eyelidLayers) {
        tmpDelta.setFromAxisAngle(layer.axis, layer.angle * closed);
        tmpQuat.copy(layer.baseQ).multiply(tmpDelta);
        layer.bone.quaternion.slerp(tmpQuat, alpha);
      }
    }
  });

  return <primitive object={model} />;
}
