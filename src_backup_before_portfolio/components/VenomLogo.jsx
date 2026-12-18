import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';

const MORPH_NAMES = [
  'Reach_Right',
  'Reach_Left',
  'Reach_Up',
  'Reach_Down',
  'Clench',
  'Breathe'
];

export default function VenomLogo({
  dampSpeed = 6,
  maxLeanRad = 0.08,
  planeZ = 0.6,
  reducedMotion = false
}) {
  const groupRef = useRef();
  const { scene } = useGLTF('/models/star_eye_venom_rigged.glb');
  const { gl, camera, raycaster, pointer } = useThree();

  // Collect all mesh primitives that have morphTargetDictionary & morphTargetInfluences
  const morphMeshes = useMemo(() => {
    const list = [];
    scene.traverse((obj) => {
      if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
        list.push(obj);
      }
    });
    return list;
  }, [scene]);

  // Pre-allocated math objects to avoid GC in useFrame
  const frontPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), -planeZ), [planeZ]);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);

  // Smoothed state refs
  const stateRef = useRef({
    pointerActive: false,
    clenchTarget: 0,
    clenchValue: 0,
    reach: {
      Reach_Right: 0,
      Reach_Left: 0,
      Reach_Up: 0,
      Reach_Down: 0
    },
    wobblePhase: 0
  });

  useEffect(() => {
    const dom = gl.domElement;

    const handlePointerMove = () => {
      stateRef.current.pointerActive = true;
    };
    const handlePointerDown = () => {
      stateRef.current.pointerActive = true;
      stateRef.current.clenchTarget = 1;
    };
    const handlePointerLeave = () => {
      stateRef.current.pointerActive = false;
    };

    dom.addEventListener('pointermove', handlePointerMove, { passive: true });
    dom.addEventListener('pointerdown', handlePointerDown, { passive: true });
    dom.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    dom.addEventListener('pointercancel', handlePointerLeave, { passive: true });

    return () => {
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointerleave', handlePointerLeave);
      dom.removeEventListener('pointercancel', handlePointerLeave);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = stateRef.current;

    // 1. Breathing (always active, slower feel if reducedMotion)
    const breatheFreq = reducedMotion ? 0.9 : 1.6;
    const breatheInfluence = 0.5 + 0.5 * Math.sin(t * breatheFreq);
    const breatheScale = 1 + 0.02 * Math.sin(t * breatheFreq);

    let targetRight = 0;
    let targetLeft = 0;
    let targetUp = 0;
    let targetDown = 0;
    let targetLeanY = 0;
    let targetLeanX = 0;

    // 2. Pointer tracking on world-space plane in front of logo
    if (!reducedMotion && s.pointerActive) {
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.ray.intersectPlane(frontPlane, hitPoint);

      if (hit) {
        const dx = hitPoint.x;
        const dy = hitPoint.y;
        const distance = Math.hypot(dx, dy);
        const proximity = THREE.MathUtils.clamp((6.5 - distance) / 3, 0, 1);

        if (distance > 0.001) {
          const nx = dx / distance;
          const ny = dy / distance;
          targetRight = Math.max(nx, 0) * proximity;
          targetLeft = Math.max(-nx, 0) * proximity;
          targetUp = Math.max(ny, 0) * proximity;
          targetDown = Math.max(-ny, 0) * proximity;

          // Body lean toward pointer (capped at ~0.08 rad)
          targetLeanY = THREE.MathUtils.clamp(nx * maxLeanRad * proximity, -maxLeanRad, maxLeanRad);
          targetLeanX = THREE.MathUtils.clamp(-ny * maxLeanRad * proximity, -maxLeanRad, maxLeanRad);
        }
      }
    }

    // 3. Smooth damping + subtle organic wobble on reach
    s.wobblePhase += dt * 7.5;
    const applyReachDamp = (key, target) => {
      const prev = s.reach[key];
      const damped = THREE.MathUtils.damp(prev, target, dampSpeed, dt);
      const vel = Math.abs(damped - prev) / Math.max(dt, 0.001);
      const wobble = Math.sin(s.wobblePhase) * Math.min(0.06, vel * 0.015);
      s.reach[key] = THREE.MathUtils.clamp(damped + wobble, 0, 1.1);
    };

    applyReachDamp('Reach_Right', targetRight);
    applyReachDamp('Reach_Left', targetLeft);
    applyReachDamp('Reach_Up', targetUp);
    applyReachDamp('Reach_Down', targetDown);

    // 4. Clench spike on pointerdown, then relax
    s.clenchTarget = THREE.MathUtils.damp(s.clenchTarget, 0, 3.2, dt);
    s.clenchValue = THREE.MathUtils.damp(
      s.clenchValue,
      reducedMotion ? 0 : s.clenchTarget,
      12,
      dt
    );

    // 5. Apply morphTargetInfluences on BOTH primitives via morphTargetDictionary
    const influences = {
      Reach_Right: s.reach.Reach_Right,
      Reach_Left: s.reach.Reach_Left,
      Reach_Up: s.reach.Reach_Up,
      Reach_Down: s.reach.Reach_Down,
      Clench: s.clenchValue,
      Breathe: breatheInfluence
    };

    for (const mesh of morphMeshes) {
      for (const name of MORPH_NAMES) {
        const idx = mesh.morphTargetDictionary[name];
        if (idx !== undefined) {
          mesh.morphTargetInfluences[idx] = influences[name];
        }
      }
    }

    // 6. Apply group scale & lean
    if (groupRef.current) {
      groupRef.current.scale.setScalar(breatheScale);
      groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetLeanY, dampSpeed, dt);
      groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetLeanX, dampSpeed, dt);
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={scene} />
    </group>
  );
}

useGLTF.preload('/models/star_eye_venom_rigged.glb');
