import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { Leva, useControls } from 'leva';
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
  const { dampSpeed, envIntensity, keyIntensity, rimIntensity, bloomIntensity } = useControls(
    'Venom Studio',
    {
      dampSpeed: { value: 6, min: 1, max: 15, step: 0.5 },
      envIntensity: { value: 0.45, min: 0.05, max: 1.5, step: 0.05 },
      keyIntensity: { value: 2.6, min: 0.5, max: 6, step: 0.1 },
      rimIntensity: { value: 3.5, min: 0.5, max: 8, step: 0.1 },
      bloomIntensity: { value: 0.55, min: 0, max: 2, step: 0.05 }
    }
  );

  return (
    <>
      <color attach="background" args={['#07080a']} />

      {/* Local dark studio HDRI: deep black base with sharp specular highlights */}
      <Environment files="/hdri/studio_dark.hdr" environmentIntensity={envIntensity} />

      {/* White Key Light */}
      <directionalLight position={[4, 5, 6]} intensity={keyIntensity} color="#ffffff" />

      {/* Blue Rim Light */}
      <directionalLight position={[-5, 2, -4]} intensity={rimIntensity} color="#1d6bff" />
      <pointLight position={[0, -3.5, -2]} intensity={1.2} color="#1d35ff" />

      <Suspense fallback={null}>
        <VenomLogo
          dampSpeed={dampSpeed}
          maxLeanRad={0.08}
          planeZ={0.6}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.0}
          luminanceSmoothing={0.25}
          intensity={bloomIntensity}
        />
      </EffectComposer>
    </>
  );
}

export default function HeroSection() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <section className="hero-section">
      <Leva hidden={!import.meta.env.DEV} collapsed />

      <div className="hero-overlay-top">
        <span className="hero-tag">ADHI // PORTFOLIO 2026</span>
        <span className="hero-badge">STAR EYE SYMBIOTE</span>
      </div>

      <div className="canvas-wrap">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 7.2], fov: 42 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <StudioScene reducedMotion={reducedMotion} />
        </Canvas>
      </div>

      <div className="hero-overlay-bottom">
        <h1 className="hero-title">STAR EYE</h1>
        <p className="hero-sub">
          MOVE CURSOR OR TAP TO INTERACT // CREATIVE DIRECTOR & AI ARCHITECT
        </p>
      </div>
    </section>
  );
}
