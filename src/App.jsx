import { lazy, Suspense, useEffect, useState } from 'react';
import HeroSection from './components/HeroSection';
import AdhiFaceStage from './components/AdhiFaceStage';
import DinoLoader from './components/DinoLoader';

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

  return (
    <>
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

            {/* Personal Details Sticker Card inside Hero Left */}
            <div className="venom-hero-meta reveal-step reveal-4">
              <div className="sticker-bio-card">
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
            </div>
          </div>

          {/* MIDDLE: ADHI Interactive Face + Hover-Reactive Words */}
          <div className="venom-hero-mid reveal-step reveal-5">
            <AdhiFaceStage />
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

            {/* Cream Paper Sticker ABOUT ME Card */}
            <div className="venom-intro-card sticker-paper-card">
              <div className="sticker-card-head" style={{ marginBottom: '6px' }}>
                <span className="sticker-pill-lime">LIMITED EDITION // 2026</span>
                <span style={{ fontSize: '1.2rem' }}>👑</span>
              </div>
              <div className="intro-head">ABOUT ME — ADHI</div>
              <p className="intro-body">
                I craft bold 3D models, interactive web experiences, and high-impact motion reels that blend Blender, After Effects, and modern code.
              </p>
              <div className="intro-foot">
                <ul className="intro-list">
                  <li>★ BLENDER 3D</li>
                  <li>★ AFTER EFFECTS</li>
                  <li>★ REACT THREE FIBER</li>
                  <li>★ MOBILE &amp; WEB APPS</li>
                </ul>
                <div className="intro-glyphs">
                  <span>🌐</span>
                  <span className="intro-plus-box">+</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Acid-Lime Portfolio Stats Strip */}
        <section className="lime-strip">
          <div className="stat-cell">
            <div className="stat-big">04+</div>
            <div className="stat-sub">FEATURED 3D &amp;<br />MOTION REELS</div>
          </div>
          <div className="stat-cell">
            <div className="stat-big">3D + 2D</div>
            <div className="stat-sub">BLENDER &amp; AFTER<br />EFFECTS PIPELINE</div>
          </div>
          <div className="stat-cell">
            <div className="stat-big">100%</div>
            <div className="stat-sub">INTERACTIVE<br />WEB &amp; APP BUILDS</div>
          </div>
          <div className="stat-cell stat-arrow">
            <span>↗</span>
          </div>
        </section>

        {/* Torn-Paper Manifesto Band (between Hero Stats & Featured Projects) */}
        <section className="torn-manifesto-band reveal-on-scroll">
          <div className="torn-paper-sheet">
            <span className="torn-tape torn-tape-tl" aria-hidden="true" />
            <span className="torn-tape torn-tape-br" aria-hidden="true" />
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
        </section>

        {/* My Projects: PC-9801UX 3D CRT Stage + WeekFit 3D Phone App */}
        <div id="projects-section" className="reveal-on-scroll">
          <Suspense fallback={null}>
            <ProjectCarousel />
            <AppShowcase />
          </Suspense>
        </div>

        {/* Footer: Contact & Details Sticker */}
        <footer className="poster-footer sticker-footer-box reveal-on-scroll" id="contact">
          <div className="footer-cta">
            <div className="cta-white">LET'S CREATE <span className="cta-arrow-big">↗</span></div>
            <div className="cta-lime">SOMETHING REAL.</div>
          </div>

          <div className="footer-controls sticker-paper-card" style={{ padding: '18px 20px' }}>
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
