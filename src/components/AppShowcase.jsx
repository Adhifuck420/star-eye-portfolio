import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, useAnimations, useGLTF } from '@react-three/drei';

function NikkiAnimatedModel() {
  const group = useRef();
  const { scene, animations } = useGLTF('/models/nikki.glb');
  const { actions, names } = useAnimations(animations, group);

  useEffect(() => {
    if (names && names.length > 0) {
      const action = actions[names[0]];
      action?.reset().fadeIn(0.3).play();
      return () => action?.fadeOut(0.2);
    }
  }, [actions, names]);

  useFrame((state) => {
    if (group.current && (!names || names.length === 0)) {
      group.current.rotation.y = Math.sin(state.clock.elapsedTime * 1.2) * 0.35;
    }
  });

  return (
    <group ref={group} position={[0, -0.05, 0.38]} scale={0.18}>
      <primitive object={scene} />
    </group>
  );
}

function InteractiveLimePhone({ appOpen, hoverRef }) {
  const { scene } = useGLTF('/models/phone_lime.glb?v=3');
  const phoneGroup = useRef();

  const normalizedPhone = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.side = THREE.DoubleSide;
          m.needsUpdate = true;
        });
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = 3.2 / maxDim;
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -center.y * s, -center.z * s);
    return clone;
  }, [scene]);

  useFrame((state, delta) => {
    if (!phoneGroup.current) return;
    const t = state.clock.elapsedTime;
    const { nx, ny, active } = hoverRef.current;

    // When app is open, align 3D phone upright & flush with screen; when closed, flow & tilt freely
    const targetRotY = appOpen ? (active ? nx * 0.04 : 0) : Math.sin(t * 0.95) * 0.14 + (active ? nx * 0.34 : 0);
    const targetRotX = appOpen ? (active ? -ny * 0.03 : 0) : Math.cos(t * 0.75) * 0.05 + (active ? -ny * 0.22 : 0);
    const targetRotZ = appOpen ? 0 : -0.05 + Math.sin(t * 0.65) * 0.03 + (active ? -nx * 0.05 : 0);
    const targetPosY = appOpen ? 0 : Math.sin(t * 1.45) * 0.07;

    phoneGroup.current.rotation.y = THREE.MathUtils.damp(phoneGroup.current.rotation.y, targetRotY, 7, delta);
    phoneGroup.current.rotation.x = THREE.MathUtils.damp(phoneGroup.current.rotation.x, targetRotX, 7, delta);
    phoneGroup.current.rotation.z = THREE.MathUtils.damp(phoneGroup.current.rotation.z, targetRotZ, 7, delta);
    phoneGroup.current.position.y = THREE.MathUtils.damp(phoneGroup.current.position.y, targetPosY, 6, delta);
  });

  return (
    <group ref={phoneGroup} scale={1.03}>
      <primitive object={normalizedPhone} />
      {!appOpen && <NikkiAnimatedModel />}
    </group>
  );
}

useGLTF.preload('/models/phone_lime.glb?v=3');
useGLTF.preload('/models/nikki.glb');

export default function AppShowcase() {
  const [appOpen, setAppOpen] = useState(false);
  const hoverRef = useRef({ nx: 0, ny: 0, active: false });
  const stageRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [parallax, setParallax] = useState({ nx: 0, ny: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    hoverRef.current = { nx, ny, active: true };
    setParallax({ nx, ny });
  };

  const handlePointerLeave = () => {
    hoverRef.current = { nx: 0, ny: 0, active: false };
    setParallax({ nx: 0, ny: 0 });
  };

  const badgeTransform = (depthX, depthY, baseRot) => ({
    transform: `translate3d(${parallax.nx * depthX}px, ${parallax.ny * depthY}px, 0) rotate(${baseRot + parallax.nx * 5}deg)`
  });

  return (
    <section className="app-showcase-section" id="app-showcase">
      <div className="app-showcase-top">
        <span className="app-brand-mark">WEEKFIT // APP</span>
        <div className="app-top-pills">
          <span>FITNESS</span>
          <span>3D AI COACH</span>
          <span>CAPACITOR + REACT</span>
        </div>
        <span className="app-live-badge">LOCAL LIVE</span>
      </div>

      <div
        className="app-showcase-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="app-bg-word" aria-hidden="true">WEEKFIT</div>

        <div className="app-float-badge badge-tl" style={badgeTransform(-28, -22, -10)}>
          ⚡<br /><small>WORKOUT</small>
        </div>
        <div className="app-float-badge badge-bl" style={badgeTransform(-20, 26, 0)}>
          +
        </div>
        <div className="app-float-badge badge-tr" style={badgeTransform(28, -20, 9)}>
          📶<br /><small>SYNC</small>
        </div>
        <div className="app-float-badge badge-br" style={badgeTransform(24, 24, -8)}>
          ∞
        </div>

        {/* 3D Lime Phone Canvas ALWAYS stays mounted */}
        <div className="phone-only-canvas-wrap" ref={stageRef}>
          <Canvas
            frameloop={inView ? 'always' : 'demand'}
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 4.9], fov: 40 }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          >
            <ambientLight intensity={1.1} />
            <Environment files="/hdri/studio_dark.hdr" environmentIntensity={0.7} />
            <directionalLight position={[4, 5, 6]} intensity={2.8} color="#ffffff" />
            <directionalLight position={[-4, -2, 3]} intensity={2.0} color="#c8ff00" />
            <Suspense fallback={null}>
              <InteractiveLimePhone appOpen={appOpen} hoverRef={hoverRef} />
            </Suspense>
          </Canvas>

          {!appOpen ? (
            <>
              <div className="nikki-top-pill">WEEKFIT OS // NIKKI 3D</div>
              <button
                type="button"
                className="phone-click-me-floating"
                onClick={() => setAppOpen(true)}
              >
                CLICK ME ▶
              </button>
            </>
          ) : (
            /* Live WeekFit App Screen fitted flush inside the 3D Lime Phone bezel */
            <div className="weekfit-screen-overlay">
              <div className="weekfit-bar">
                <span>WEEKFIT // LIVE</span>
                <button type="button" className="weekfit-back-btn" onClick={() => setAppOpen(false)}>
                  ✕ BACK
                </button>
              </div>
              <iframe
                src="http://localhost:5174"
                title="WeekFit Live App"
                className="weekfit-iframe"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
