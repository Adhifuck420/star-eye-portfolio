import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Html, useAnimations, useGLTF } from '@react-three/drei';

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

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function InteractiveLimePhone({ appOpen, screenActive, onCloseApp, hoverRef }) {
  const { scene } = useGLTF('/models/phone_lime.glb?v=3');
  const phoneGroup = useRef();
  const baseRotXRef = useRef(0);
  const flipAnimRef = useRef({ from: 0, to: 0, current: 0, progress: 1 });
  const prevOpenRef = useRef(appOpen);

  useEffect(() => {
    if (appOpen !== prevOpenRef.current) {
      // Smooth 1.05s Hollywood backflip on open, reverse flip on close
      const cur = flipAnimRef.current.current;
      flipAnimRef.current = {
        from: cur,
        to: cur + (appOpen ? -Math.PI * 2 : Math.PI * 2),
        current: cur,
        progress: 0
      };
      prevOpenRef.current = appOpen;
    }
  }, [appOpen]);

  const { normalizedPhone, frontZ, screenBounds } = useMemo(() => {
    const clone = scene.clone(true);
    let screenMesh = null;
    clone.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.side = THREE.DoubleSide;
          m.needsUpdate = true;
          if (/screen/i.test(m.name || '')) {
            screenMesh = obj;
          }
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
    clone.updateMatrixWorld(true);

    const fz = (box.max.z - center.z) * s + 0.015;
    let sb = { cx: 0, cy: 0, w: 1.38, h: 2.86, z: fz, domW: 280, domH: 580, distFactor: 1.97 };
    if (screenMesh) {
      const sBox = new THREE.Box3().setFromObject(screenMesh);
      const sCenter = sBox.getCenter(new THREE.Vector3());
      const sSize = sBox.getSize(new THREE.Vector3());
      // Exact 1:1 mapping: worldSize = domSize * (distanceFactor / 400)
      const domW = 280;
      const domH = Math.round((sSize.y / sSize.x) * domW);
      const distFactor = (sSize.x * 400) / domW;
      sb = {
        cx: sCenter.x,
        cy: sCenter.y,
        w: sSize.x,
        h: sSize.y,
        z: sBox.max.z + 0.005,
        domW,
        domH,
        distFactor
      };
    }
    return { normalizedPhone: clone, frontZ: fz, screenBounds: sb };
  }, [scene]);

  useFrame((state, delta) => {
    if (!phoneGroup.current) return;
    const t = state.clock.elapsedTime;
    const { nx, ny, active } = hoverRef.current;

    const anim = flipAnimRef.current;
    if (anim.progress < 1) {
      anim.progress = Math.min(1, anim.progress + delta / 1.05);
      const eased = easeInOutCubic(anim.progress);
      anim.current = anim.from + (anim.to - anim.from) * eased;
    }
    const flipArcZ = Math.sin(anim.progress * Math.PI) * 0.45;

    // When app is open, align 3D phone upright & flush with screen; when closed, flow & tilt freely
    const baseRotY = appOpen ? (active ? nx * 0.04 : 0) : Math.sin(t * 0.95) * 0.14 + (active ? nx * 0.34 : 0);
    const baseRotX = appOpen ? (active ? -ny * 0.03 : 0) : Math.cos(t * 0.75) * 0.05 + (active ? -ny * 0.22 : 0);
    const targetRotZ = appOpen ? 0 : -0.05 + Math.sin(t * 0.65) * 0.03 + (active ? -nx * 0.05 : 0);
    const targetPosY = appOpen ? 0 : Math.sin(t * 1.45) * 0.07;

    phoneGroup.current.rotation.y = THREE.MathUtils.damp(phoneGroup.current.rotation.y, baseRotY, 7, delta);
    baseRotXRef.current = THREE.MathUtils.damp(baseRotXRef.current, baseRotX, 7, delta);
    phoneGroup.current.rotation.x = baseRotXRef.current + anim.current;
    phoneGroup.current.rotation.z = THREE.MathUtils.damp(phoneGroup.current.rotation.z, targetRotZ, 7, delta);
    phoneGroup.current.position.y = THREE.MathUtils.damp(phoneGroup.current.position.y, targetPosY, 6, delta);
    phoneGroup.current.position.z = THREE.MathUtils.damp(phoneGroup.current.position.z, flipArcZ, 7, delta);
  });

  return (
    <group ref={phoneGroup} scale={1.03}>
      <primitive object={normalizedPhone} />
      {!screenActive && <NikkiAnimatedModel />}
      {screenActive && (
        <Html
          transform
          distanceFactor={screenBounds.distFactor}
          position={[screenBounds.cx, screenBounds.cy, screenBounds.z]}
          zIndexRange={[30, 10]}
        >
          <div
            className={`weekfit-screen-overlay is-3d-child ${appOpen ? 'is-visible' : 'is-fading'}`}
            style={{ width: `${screenBounds.domW}px`, height: `${screenBounds.domH}px` }}
          >
            <div className="weekfit-bar">
              <span>WEEKFIT // LIVE</span>
              <button type="button" className="weekfit-back-btn" onClick={onCloseApp}>
                ✕ BACK
              </button>
            </div>
            <iframe
              src="/weekfit/index.html"
              title="WeekFit Live App"
              className="weekfit-iframe"
            />
          </div>
        </Html>
      )}
    </group>
  );
}

useGLTF.preload('/models/phone_lime.glb?v=3');
useGLTF.preload('/models/nikki.glb');

const WEEKFIT_DETAILS = [
  {
    pill: '01 // SPLIT PLANNER',
    title: 'PRO WORKOUT SPLITS',
    desc: 'PPL, UL Rest UL, Bro Split, Arnold Split & custom routines with sets, reps, kg & heavy-lift tracking.'
  },
  {
    pill: '02 // BODY METRICS',
    title: 'PROGRESS CHECK-INS',
    desc: 'Track Weight (kg), Chest, Waist, Arms & Thighs (cm) across weekly check-ins.'
  },
  {
    pill: '03 // 3D AI COACH',
    title: 'NIKKI 3D + REMINDERS',
    desc: 'Interactive 3D character guide paired with native LocalNotifications workout alerts.'
  },
  {
    pill: '04 // CLOUD + NATIVE',
    title: 'SUPABASE + CAPACITOR',
    desc: 'Google, Email & Phone PIN auth with real-time cloud sync, built for Android & iOS.'
  }
];

export default function AppShowcase() {
  const [appOpen, setAppOpen] = useState(false);
  const [screenActive, setScreenActive] = useState(false);
  const hoverRef = useRef({ nx: 0, ny: 0, active: false });
  const stageRef = useRef(null);
  const stageWrapRef = useRef(null);
  const [inView, setInView] = useState(false);

  // Swap phone screen mid-backflip (at ~500ms) for seamless Hollywood reveal/close
  useEffect(() => {
    const swapTimer = setTimeout(() => {
      setScreenActive(appOpen);
    }, appOpen ? 500 : 420);
    return () => clearTimeout(swapTimer);
  }, [appOpen]);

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
    if (stageWrapRef.current) {
      stageWrapRef.current.style.setProperty('--px', nx.toFixed(3));
      stageWrapRef.current.style.setProperty('--py', ny.toFixed(3));
    }
  };

  const handlePointerLeave = () => {
    hoverRef.current = { nx: 0, ny: 0, active: false };
    if (stageWrapRef.current) {
      stageWrapRef.current.style.setProperty('--px', '0');
      stageWrapRef.current.style.setProperty('--py', '0');
    }
  };

  const badgeTransform = (depthX, depthY, baseRot) => ({
    transform: `translate3d(calc(var(--px, 0) * ${depthX}px), calc(var(--py, 0) * ${depthY}px), 0) rotate(calc(${baseRot}deg + var(--px, 0) * 5deg))`,
    willChange: 'transform'
  });

  return (
    <section className="app-showcase-section page-100vh parallax-page" id="app-showcase">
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
        ref={stageWrapRef}
        className={`app-showcase-stage ${appOpen ? 'is-app-open' : ''}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="app-bg-word" aria-hidden="true">WEEKFIT</div>

        <div className={`app-float-badges-group ${appOpen ? 'is-hidden' : ''}`}>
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
        </div>

        {/* 3D Lime Phone Canvas ALWAYS stays mounted; glides left + backflips on open */}
        <div className="phone-only-canvas-wrap" ref={stageRef}>
          <Canvas
            frameloop={inView ? 'always' : 'demand'}
            dpr={[1.5, 2]}
            camera={{ position: [0, 0, 4.9], fov: 40 }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          >
            <ambientLight intensity={1.1} />
            <Environment files="/hdri/studio_dark.hdr" environmentIntensity={0.7} />
            <directionalLight position={[4, 5, 6]} intensity={2.8} color="#ffffff" />
            <directionalLight position={[-4, -2, 3]} intensity={2.0} color="#c8ff00" />
            <Suspense fallback={null}>
              <InteractiveLimePhone
                appOpen={appOpen}
                screenActive={screenActive}
                onCloseApp={() => setAppOpen(false)}
                hoverRef={hoverRef}
              />
            </Suspense>
          </Canvas>

          {!screenActive && (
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
          )}
        </div>

        {/* Right Side: Option 1 Editorial Poster + Handwritten Callouts Pointing to 3D Phone */}
        <aside className={`weekfit-editorial-right ${appOpen ? 'is-open' : ''}`} aria-hidden={!appOpen}>
          <div className="wf-ed-eyebrow wf-stagger" style={{ '--idx': 0 }}>
            <span className="sticker-pill-lime">ANDROID • IOS • WEB</span>
            <span className="wf-ed-tag">BUILT BY ADHI</span>
          </div>

          <h3 className="wf-ed-headline wf-stagger" style={{ '--idx': 1 }}>
            WEEKFIT<br />
            <span className="wf-ed-lime">3D GYM COACH</span>
          </h3>

          <p className="wf-ed-script wf-stagger" style={{ '--idx': 2 }}>
            ← swipe Nikki 3D up, track{' '}
            <span className="wf-ed-oval-word">
              heavy lifts
              <svg className="wf-ed-oval-svg" viewBox="0 0 180 54" fill="none" aria-hidden="true">
                <ellipse cx="90" cy="27" rx="82" ry="20" stroke="#0c0d0e" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </span>{' '}
            &amp; sync live to cloud.
          </p>

          <div className="wf-ed-notes wf-stagger" style={{ '--idx': 3 }}>
            <span>✦ PPL / BRO / ARNOLD SPLITS</span>
            <span>✦ BODY CHECK-INS</span>
            <span>✦ SUPABASE + CAPACITOR</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
