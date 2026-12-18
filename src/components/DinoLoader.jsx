import { useEffect, useRef, useState } from 'react';

const FACE_IMG = '/images/dino_face.png';

export default function DinoLoader({ onComplete }) {
  const [score, setScore] = useState('000');
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);
  const [jumping, setJumping] = useState(false);

  const arenaRef = useRef(null);
  const dinoRef = useRef(null);
  const groundRef = useRef(null);
  const cactus1Ref = useRef(null);
  const cactus2Ref = useRef(null);
  const cloud1Ref = useRef(null);
  const cloud2Ref = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDone(true);
      onComplete?.();
      return;
    }

    document.body.classList.add('is-loading');

    const DURATION_MS = 4500;
    let startTime = null;
    let lastTime = null;
    let groundOffset = 0;
    let dinoY = 0;
    let dinoVy = 0;
    const GRAVITY = -1950;
    const JUMP_VELOCITY = 670;
    let finished = false;
    let rafId = null;

    const cacti = [
      { ref: cactus1Ref, x: 640 },
      { ref: cactus2Ref, x: 1020 }
    ];
    const clouds = [
      { ref: cloud1Ref, x: 580, speed: 0.35 },
      { ref: cloud2Ref, x: 240, speed: 0.22 }
    ];

    const triggerJump = (vel = JUMP_VELOCITY) => {
      if (dinoY <= 0.5) {
        dinoVy = vel;
        setJumping(true);
      }
    };

    const tick = (now) => {
      if (!startTime) startTime = now;
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / DURATION_MS);
      const val = Math.floor(progress * 100);
      setScore(String(val).padStart(3, '0'));

      const speed = 320 + progress * 210;
      const arenaWidth = arenaRef.current?.clientWidth || 800;

      groundOffset = (groundOffset + speed * dt) % 90;
      if (groundRef.current) {
        groundRef.current.style.transform = `translateX(${-groundOffset}px)`;
      }

      clouds.forEach((c) => {
        c.x -= speed * c.speed * dt;
        if (c.x < -80) c.x = arenaWidth + 40;
        if (c.ref.current) c.ref.current.style.transform = `translateX(${c.x}px)`;
      });

      const dinoX = dinoRef.current?.offsetLeft || 60;
      cacti.forEach((c, idx) => {
        c.x -= speed * dt;
        if (c.x < -40) {
          const other = cacti[(idx + 1) % cacti.length];
          c.x = Math.max(arenaWidth + 60, other.x + 280 + Math.random() * 140);
        }
        if (c.ref.current) c.ref.current.style.transform = `translateX(${c.x}px)`;

        if (!finished && c.x > dinoX + 20 && c.x < dinoX + 125) {
          triggerJump(JUMP_VELOCITY);
        }
      });

      if (dinoY > 0 || dinoVy > 0) {
        dinoY += dinoVy * dt;
        dinoVy += GRAVITY * dt;
        if (dinoY <= 0) {
          dinoY = 0;
          dinoVy = 0;
          setJumping(false);
        }
        if (dinoRef.current) {
          dinoRef.current.style.transform = `translateY(${-dinoY}px)`;
        }
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!finished) {
        finished = true;
        setScore('100');
        dinoY = 0;
        triggerJump(520);
        setTimeout(() => {
          setLeaving(true);
          document.body.classList.remove('is-loading');
          onComplete?.();
          setTimeout(() => setDone(true), 850);
        }, 420);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.classList.remove('is-loading');
    };
  }, []);

  if (done) return null;

  return (
    <div id="dino-loader" className={leaving ? 'is-leaving' : ''} role="status" aria-label="Loading">
      <div className="dino-hud-top">
        <span>ADHI KANNAN // BOOT SEQUENCE</span>
        <div className="dino-score-wrap">
          <span className="dino-hi">HI 00100</span>
          <span id="dino-score">{score}</span>
        </div>
      </div>

      <div className="dino-arena" ref={arenaRef}>
        <svg ref={cloud1Ref} className="dino-cloud" style={{ top: '26px', width: '84px' }} viewBox="0 0 64 32">
          <path d="M18 28h32a10 10 0 0 0 2-19.8A14 14 0 0 0 25 6a11 11 0 0 0-9 10.8A8 8 0 0 0 18 28z" />
        </svg>
        <svg ref={cloud2Ref} className="dino-cloud" style={{ top: '82px', width: '68px' }} viewBox="0 0 64 32">
          <path d="M18 28h32a10 10 0 0 0 2-19.8A14 14 0 0 0 25 6a11 11 0 0 0-9 10.8A8 8 0 0 0 18 28z" />
        </svg>

        <div className="ground-line" />
        <div className="ground-texture" ref={groundRef} />

        <div className={`dino-actor ${jumping ? 'is-jumping' : ''}`} ref={dinoRef}>
          <div className="dino-bob">
            <img className="dino-head-face" src={FACE_IMG} alt="ADHI Face" />
            <svg className="dino-body-svg" viewBox="0 0 74 68" aria-hidden="true">
              <path
                fill="#f2f2ed"
                d="M4 30 h6 v6 h6 v-6 h6 v-6 h16 v-12 h14 v16 h-4 v6 h8 v6 h-8 v12 h-22 v-4 h-10 v-6 h-12 z"
              />
              <rect x="48" y="34" width="8" height="4" fill="#c8ff00" />
              <g className="dino-leg dino-leg-a">
                <rect x="28" y="48" width="6" height="18" fill="#f2f2ed" />
                <rect x="28" y="62" width="10" height="4" fill="#c8ff00" />
              </g>
              <g className="dino-leg dino-leg-b">
                <rect x="40" y="48" width="6" height="18" fill="#f2f2ed" />
                <rect x="40" y="62" width="10" height="4" fill="#c8ff00" />
              </g>
            </svg>
          </div>
        </div>

        <svg ref={cactus1Ref} className="dino-cactus" viewBox="0 0 26 46" aria-hidden="true">
          <path fill="#c8ff00" d="M10 4h6v42h-6zM2 14h5v14h3v5H2zM19 10h5v18h-3v-5h-2z" />
        </svg>
        <svg ref={cactus2Ref} className="dino-cactus" viewBox="0 0 26 46" aria-hidden="true">
          <path fill="#c8ff00" d="M10 8h6v38h-6zM3 18h4v12h3v4H3zM19 16h4v12h-3v-4h-1z" />
        </svg>
      </div>

      <div className="dino-caption">LOADING STAR EYE ENGINE // AUTO-RUNNER ACTIVE</div>
    </div>
  );
}
