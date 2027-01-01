import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import VenomLogo from './VenomLogo';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function StudioScene({ reducedMotion }) {
  return (
    <>
      <Environment files="/hdri/studio_dark.hdr" environmentIntensity={0.45} />
      <directionalLight position={[4, 5, 6]} intensity={2.6} color="#ffffff" />
      <directionalLight position={[-5, 2, -4]} intensity={3.5} color="#1d6bff" />
      <pointLight position={[0, -3.5, -2]} intensity={1.2} color="#1d35ff" />

      <Suspense fallback={null}>
        <VenomLogo
          dampSpeed={6}
          maxLeanRad={0.08}
          planeZ={0.6}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.9}
      />

      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.0}
          luminanceSmoothing={0.25}
          intensity={0.55}
        />
      </EffectComposer>
    </>
  );
}

export default function HeroSection() {
  const reducedMotion = usePrefersReducedMotion();
  const stageRef = useRef(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="r3f-stage" ref={stageRef}>
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        dpr={[1.5, 2]}
        camera={{ position: [0, 0, 5.4], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <StudioScene reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
