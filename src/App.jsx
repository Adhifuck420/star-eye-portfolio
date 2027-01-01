import { lazy, Suspense, useEffect, useState } from 'react';
import HeroSection from './components/HeroSection';
import AdhiFaceStage from './components/AdhiFaceStage';
import DinoLoader from './components/DinoLoader';
import MascotFavicon from './components/MascotFavicon';

const ProjectCarousel = lazy(() => import('./components/ProjectCarousel'));
const AppShowcase = lazy(() => import('./components/AppShowcase'));

const RANDOM_STICKERS = [
  { src: '/stickers/gamer_zone.png', alt: 'Gamer Zone', cls: 'st-pos-1', rot: '-14deg' },
  { src: '/stickers/level_up.png', alt: 'Level Up', cls: 'st-pos-2', rot: '8deg' },
  { src: '/stickers/gamer.png', alt: 'Gamer', cls: 'st-pos-3', rot: '-7deg' },
  { src: '/stickers/wasd.png', alt: 'WASD', cls: 'st-pos-5', rot: '-11deg' },
  { src: '/stickers/uno.png', alt: 'Uno +4', cls: 'st-pos-6', rot: '12deg' },
  { src: '/stickers/wasted.png', alt: 'Wasted', cls: 'st-pos-8', rot: '6deg' },
];

export default function App() {
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [loaderKey, setLoaderKey] = useState(0);

  // Single lightweight IntersectionObserver for 60fps torn-paper & tape-wipe scroll reveals
  useEffect(() => {
    const els = document.querySelectorAll('.reveal-on-scroll');
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [heroRevealed]);

  // 60fps GPU-only scroll parallax across all 4 100vh pages (zero React re-renders)
  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;
      const pages = document.querySelectorAll('.parallax-page');
      for (let i = 0; i < pages.length; i++) {
        const el = pages[i];
        const rect = el.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
        el.style.setProperty('--p', progress.toFixed(4));
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [heroRevealed]);

  return (
    <>
      <MascotFavicon />
      <DinoLoader key={loaderKey} onComplete={() => setHeroRevealed(true)} />
      <div className={`poster-shell ${heroRevealed ? 'is-revealed' : 'is-pre-reveal'}`}>
        {/* Scattered Die-Cut PNG Stickers */}
        <div className="random-stickers-layer" aria-hidden="true">
          {RANDOM_STICKERS.map((s) => (
            <img
              key={s.src}
              src={s.src}
              alt={s.alt}
              className={`random-sticker ${s.cls}`}
              style={{ '--rot': s.rot }}
              loading="lazy"
            />
          ))}
        </div>
        <div className="hero-full-page page-100vh parallax-page">
          {/* Top Meta Strip */}
          <header className="top-meta reveal-step reveal-1">
          <div className="meta-col">
            <div>3D ARTIST &amp; MOTION DESIGNER</div>
            <div>BLENDER // AFTER EFFECTS // REACT 3D</div>
          </div>
          <div className="meta-globe">🌐</div>
          <div className="meta-col meta-center">
            <span className="dot-live" />
            <span>AVAILABLE FOR<br />PROJECTS</span>
          </div>
          <div className="meta-col meta-right">
            <button
              className="btn-outline"
              style={{ padding: '5px 10px', fontSize: '0.7rem' }}
              onClick={() => {
                setHeroRevealed(false);
                setLoaderKey((k) => k + 1);
              }}
            >
              DINO ↻
            </button>
            <span className="year-txt">2026©</span>
            <div className="sticker-blue">ADHI KANNAN</div>
          </div>
        </header>

        {/* ACID BRUTAL Hero 3-Column: ADHI KANNAN (Left) | ADHI Face + Words (Middle) | 3D Venom + Intro (Right) */}
        <section className="venom-hero-grid">
          <div className="venom-hero-left">
            <div className="venom-title-stack reveal-step reveal-3">
              <div className="venom-title-white" aria-label="ADHI">
                {'ADHI'.split('').map((ch, idx) => (
                  <span key={idx} className="hover-char" style={{ '--i': idx }}>
                    {ch}
                  </span>
                ))}
              </div>
              <div className="venom-title-lime" aria-label="KANNAN">
                {'KANNAN'.split('').map((ch, idx) => (
                  <span key={idx} className="hover-char" style={{ '--i': idx + 4 }}>
                    {ch}
                  </span>
                ))}
              </div>
            </div>

            <div className="venom-sub-row reveal-step reveal-2">
              <span className="venom-port-txt">PORTFOLIO</span>
              <span className="venom-arrow-badge">↗</span>
              <span className="venom-status-pill">3D • MOTION • FULL-STACK</span>
            </div>

            {/* Handwritten Script Note + Animated Hand-Drawn Circle (Video Style) */}
            <div className="hand-note-hero reveal-step reveal-3">
              <span>we craft 3D &amp; AI worlds that </span>
              <span className="hand-circle-wrap">
                amaze you
                <svg className="hand-oval-svg" viewBox="0 0 180 54" fill="none" aria-hidden="true">
                  <ellipse cx="90" cy="27" rx="84" ry="21" stroke="#a3e635" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </span>
              <a href="#projects-section" className="hand-down-arrow" aria-label="Scroll to projects">↓</a>
            </div>
          </div>

          {/* MIDDLE: ADHI Interactive Face + Hover-Reactive Words */}
          <div className="venom-hero-mid reveal-step reveal-5">
            <AdhiFaceStage revealed={heroRevealed} />
          </div>

          <div className="venom-hero-right reveal-step reveal-6">
            {/* Charcoal Stage with Dim Acid-Lime Circle behind Interactive 3D Venom */}
            <div className="venom-stage-paper">
              <div className="venom-lime-circle" />
              <div className="venom-r3f-wrap">
                <HeroSection />
              </div>
              <div className="venom-id-strip">ID: ADHI/2026/05 — DRAG 360°</div>
            </div>

            {/* Right Side: WHAT I CRAFT (No Card, Handwritten Script matching Manifesto) */}
            <div className="i-know-well-block">
              <h2 className="i-know-well-title">WHAT I CRAFT</h2>
              <p className="i-know-well-body">
                I build bold 3D worlds, interactive web apps &amp;{' '}
                <span className="hand-circle-wrap">
                  motion reels
                  <svg className="hand-oval-svg" viewBox="0 0 180 54" fill="none" aria-hidden="true">
                    <ellipse cx="90" cy="27" rx="82" ry="20" stroke="#a3e635" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </span>{' '}
                in Blender, After Effects &amp; code.
              </p>
              <ul className="i-know-well-list">
                <li style={{ '--p': 0 }}>
                  <svg className="px-icon" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
                    <rect x="5" y="2" width="6" height="2" fill="#c8ff00" />
                    <rect x="3" y="4" width="2" height="2" fill="#c8ff00" />
                    <rect x="11" y="4" width="2" height="2" fill="#c8ff00" />
                    <rect x="3" y="6" width="10" height="2" fill="#a3e635" />
                    <rect x="3" y="8" width="2" height="4" fill="#c8ff00" />
                    <rect x="7" y="8" width="2" height="6" fill="#ffffff" />
                    <rect x="11" y="8" width="2" height="4" fill="#a3e635" />
                    <rect x="5" y="12" width="6" height="2" fill="#c8ff00" />
                  </svg>
                  <span>Blender 3D</span>
                </li>
                <li style={{ '--p': 1 }}>
                  <svg className="px-icon" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
                    <rect x="2" y="3" width="12" height="10" fill="none" />
                    <rect x="2" y="3" width="12" height="2" fill="#c8ff00" />
                    <rect x="2" y="11" width="12" height="2" fill="#c8ff00" />
                    <rect x="2" y="5" width="2" height="6" fill="#a3e635" />
                    <rect x="12" y="5" width="2" height="6" fill="#a3e635" />
                    <rect x="6" y="6" width="4" height="4" fill="#ffffff" />
                  </svg>
                  <span>After Effects</span>
                </li>
                <li style={{ '--p': 2 }}>
                  <svg className="px-icon" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
                    <rect x="7" y="2" width="2" height="2" fill="#c8ff00" />
                    <rect x="7" y="12" width="2" height="2" fill="#c8ff00" />
                    <rect x="2" y="7" width="2" height="2" fill="#a3e635" />
                    <rect x="12" y="7" width="2" height="2" fill="#a3e635" />
                    <rect x="4" y="4" width="2" height="2" fill="#c8ff00" />
                    <rect x="10" y="4" width="2" height="2" fill="#c8ff00" />
                    <rect x="4" y="10" width="2" height="2" fill="#c8ff00" />
                    <rect x="10" y="10" width="2" height="2" fill="#c8ff00" />
                    <rect x="6" y="6" width="4" height="4" fill="#ffffff" />
                  </svg>
                  <span>React Three Fiber</span>
                </li>
                <li style={{ '--p': 3 }}>
                  <svg className="px-icon" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
                    <rect x="4" y="1" width="8" height="2" fill="#c8ff00" />
                    <rect x="4" y="13" width="8" height="2" fill="#c8ff00" />
                    <rect x="4" y="3" width="2" height="10" fill="#a3e635" />
                    <rect x="10" y="3" width="2" height="10" fill="#a3e635" />
                    <rect x="6" y="4" width="4" height="6" fill="#0c0d0e" />
                    <rect x="7" y="11" width="2" height="1" fill="#ffffff" />
                  </svg>
                  <span>Mobile &amp; Web Apps</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Bottom Hero Band: CREATOR EDITION Card (Left) + Centered Manifesto (Right) */}
        <section className="torn-manifesto-band reveal-step reveal-6">
          <div className="manifesto-split-row">
            <div className="sticker-bio-card reveal-step reveal-4">
              <div className="sticker-bio-top">
                <span className="sticker-pill-lime">CREATOR EDITION</span>
                <span className="sticker-circle-badge">★ 01<br />ADHI</span>
              </div>
              <div className="sticker-bio-lines">
                <div><strong>NAME:</strong> ADHI KANNAN</div>
                <div><strong>CRAFT:</strong> 3D ARTIST &amp; MOTION DESIGNER</div>
                <div><strong>STACK:</strong> BLENDER 3D • AFTER EFFECTS • REACT 3D</div>
                <div><strong>EMAIL:</strong> adhimilu@gmail.com</div>
              </div>
              <div className="sticker-bio-btns">
                <a href="#projects-section" className="sticker-btn-lime" style={{ textDecoration: 'none' }}>
                  EXPLORE PROJECTS →
                </a>
                <a href="#app-showcase" className="sticker-btn-white" style={{ textDecoration: 'none' }}>
                  WEEKFIT APP ▶
                </a>
              </div>
            </div>

            <div className="torn-paper-sheet">
            <p className="torn-script-quote">
              Enter the world of 3D motion &amp; AI — built in Blender, After Effects &amp; code to{' '}
              <span className="hand-circle-wrap">
                thrill
                <svg className="hand-oval-svg" viewBox="0 0 140 54" fill="none" aria-hidden="true">
                  <ellipse cx="70" cy="27" rx="62" ry="20" stroke="#a3e635" strokeWidth="2.6" strokeLinecap="round" />
                </svg>
              </span>{' '}
              every user who scrolls through.
            </p>
            <div className="torn-manifesto-actions">
              <a href="#projects-section" className="hand-oval-btn">
                EXPLORE REELS ↗
              </a>
              <span className="torn-meta-tag">WARP // 2026 EDITION</span>
            </div>
            </div>

            {/* Bottom-Right Corner: Looping Glowing Pixel Logo Badge */}
            <div className="hero-pixel-corner" aria-hidden="true">
              <svg className="px-corner-logo" viewBox="0 0 16 16" shapeRendering="crispEdges">
                <rect x="6" y="1" width="4" height="2" fill="#c8ff00" />
                <rect x="4" y="3" width="2" height="2" fill="#c8ff00" />
                <rect x="10" y="3" width="2" height="2" fill="#c8ff00" />
                <rect x="2" y="5" width="12" height="6" fill="#141619" />
                <rect x="2" y="5" width="2" height="6" fill="#a3e635" />
                <rect x="12" y="5" width="2" height="6" fill="#a3e635" />
                <rect x="6" y="6" width="4" height="4" fill="#c8ff00" />
                <rect x="7" y="7" width="2" height="2" fill="#0c0d0e" />
                <rect x="4" y="11" width="8" height="2" fill="#c8ff00" />
                <rect x="6" y="13" width="4" height="2" fill="#a3e635" />
              </svg>
              <div className="px-corner-txt">
                <span>PIXEL // 3D</span>
                <small>LIVE LOOP</small>
              </div>
            </div>
          </div>
        </section>
        </div>

        {/* My Projects: PC-9801UX 3D CRT Stage + WeekFit 3D Phone App */}
        <div id="projects-section" className="reveal-on-scroll">
          <Suspense fallback={null}>
            <ProjectCarousel />
            <AppShowcase />
          </Suspense>
        </div>

        {/* Footer: 100vh Closing Contact Deck */}
        <footer className="poster-footer sticker-footer-box page-100vh parallax-page reveal-on-scroll" id="contact">
          <div className="footer-cta parallax-layer-slow">
            <span className="sticker-pill-lime" style={{ marginBottom: '12px', display: 'inline-block' }}>04 // AVAILABLE FOR 2026</span>
            <div className="cta-white">LET'S CREATE <span className="cta-arrow-big">↗</span></div>
            <div className="cta-lime">SOMETHING REAL.</div>
          </div>

          <div className="footer-controls sticker-paper-card parallax-layer-fast" style={{ padding: '22px 24px' }}>
            <div className="sticker-pill-lime" style={{ alignSelf: 'flex-start' }}>MY DETAILS &amp; CONTACT 👑</div>
            <div className="sticker-bio-lines" style={{ marginTop: '6px' }}>
              <div><strong>ADHI KANNAN</strong> — 3D &amp; Creative Developer</div>
              <div>Email: adhimilu@gmail.com</div>
              <div>GitHub: github.com/Adhifuck420</div>
              <div>Location: India // Available Worldwide</div>
            </div>
          </div>

          <a
            href="mailto:adhimilu@gmail.com"
            className="work-together-card sticker-cta-big"
            style={{ textDecoration: 'none' }}
          >
            <div className="wt-arrow">↗</div>
            <div className="wt-title">WORK<br />TOGETHER</div>
            <div className="wt-stripes">★ CONTACT ADHI ★</div>
          </a>
        </footer>
      </div>
    </>
  );
}
