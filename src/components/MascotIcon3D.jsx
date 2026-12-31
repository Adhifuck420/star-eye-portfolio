import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, useAnimations, useGLTF } from '@react-three/drei';

function MascotMesh({ hoverRef }) {
  const group = useRef();
  const { scene, animations } = useGLTF('/models/lime_mascot_loop.glb');
  const { actions, names } = useAnimations(animations, group);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = 1.9 / maxDim;
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -center.y * s, -center.z * s);
    return clone;
  }, [scene]);

  useEffect(() => {
    if (names && names.length > 0) {
      const action = actions[names[0]];
      action?.reset().fadeIn(0.2).play();
      return () => action?.fadeOut(0.2);
    }
  }, [actions, names]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    const hovered = hoverRef.current;
    const targetRotY = (hovered ? 0.6 : 0) + t * 0.9;
    const targetScale = hovered ? 1.15 : 1;
    group.current.rotation.y = targetRotY;
    group.current.position.y = Math.sin(t * 2.4) * 0.08;
    const nextS = THREE.MathUtils.damp(group.current.scale.x, targetScale, 8, delta);
    group.current.scale.setScalar(nextS);
  });

  return (
    <group ref={group}>
      <primitive object={normalized} />
    </group>
  );
}

useGLTF.preload('/models/lime_mascot_loop.glb');

export default function MascotIcon3D() {
  const hoverRef = useRef(false);

  return (
    <div
      className="meta-mascot-3d"
      title="3D Mascot"
      onPointerEnter={() => { hoverRef.current = true; }}
      onPointerLeave={() => { hoverRef.current = false; }}
    >
      <Canvas
        dpr={[1.5, 2]}
        camera={{ position: [0, 0.15, 3.2], fov: 36 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={1.2} />
        <Environment files="/hdri/studio_dark.hdr" environmentIntensity={0.65} />
        <directionalLight position={[3, 4, 4]} intensity={2.2} color="#ffffff" />
        <directionalLight position={[-3, -2, 2]} intensity={1.4} color="#c8ff00" />
        <Suspense fallback={null}>
          <MascotMesh hoverRef={hoverRef} />
        </Suspense>
      </Canvas>
    </div>
  );
}
