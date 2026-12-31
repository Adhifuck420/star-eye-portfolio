import { lazy, Suspense, useState } from 'react';
import HeroSection from './components/HeroSection';
import AdhiFaceStage from './components/AdhiFaceStage';
import DinoLoader from './components/DinoLoader';

const ProjectCarousel = lazy(() => import('./components/ProjectCarousel'));
const AppShowcase = lazy(() => import('./components/AppShowcase'));

export default function App() {
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [loaderKey, setLoaderKey] = useState(0);

  return (
    <>
      <DinoLoader key={loaderKey} onComplete={() => setHeroRevealed(true)} />
      <div className={`poster-shell ${heroRevealed ? 'is-revealed' : 'is-pre-reveal'}`}>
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
              <div className="venom-title-white">ADHI</div>
              <div className="venom-title-lime">KANNAN</div>
            </div>

            <div className="venom-sub-row reveal-step reveal-2">
              <span className="venom-port-txt">PORTFOLIO</span>
              <span className="venom-arrow-badge">↗</span>
              <span className="venom-status-pill">3D • MOTION • FULL-STACK</span>
            </div>

            {/* Personal Details Summary inside Hero Left */}
            <div className="venom-hero-meta reveal-step reveal-4">
              <div className="telemetry-box">
                <div><strong>Name:</strong> Adhi Kannan</div>
                <div><strong>Role:</strong> 3D Artist, Motion Designer &amp; Creative Developer</div>
                <div><strong>Focus:</strong> Blender 3D, After Effects, React Three Fiber</div>
                <div><strong>Email:</strong> adhimilu@gmail.com</div>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <a href="#projects-section" className="btn-primary" style={{ textDecoration: 'none' }}>
                  VIEW PROJECTS ↗
                </a>
                <a href="#app-showcase" className="btn-outline" style={{ textDecoration: 'none' }}>
                  WEEKFIT APP ▶
                </a>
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

            {/* Off-white Brutalist INTRODUCTION Card */}
            <div className="venom-intro-card">
              <div className="intro-arrow">↘</div>
              <div className="intro-head">ABOUT ME</div>
              <p className="intro-body">
                I craft bold 3D models, interactive web experiences, and high-impact motion reels that blend Blender, After Effects, and modern code.
              </p>
              <div className="intro-foot">
                <ul className="intro-list">
                  <li>BLENDER 3D</li>
                  <li>AFTER EFFECTS</li>
                  <li>REACT THREE FIBER</li>
                  <li>MOBILE &amp; WEB APPS</li>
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

        {/* My Projects: PC-9801UX 3D CRT Stage + WeekFit 3D Phone App */}
        <div id="projects-section">
          <Suspense fallback={null}>
            <ProjectCarousel />
            <AppShowcase />
          </Suspense>
        </div>

        {/* Footer: Contact & Details */}
        <footer className="poster-footer" id="contact">
          <div className="footer-cta">
            <div className="cta-white">LET'S CREATE <span className="cta-arrow-big">↗</span></div>
            <div className="cta-lime">SOMETHING REAL.</div>
          </div>

          <div className="footer-controls">
            <div className="mono-label" style={{ color: 'var(--lime)' }}>MY DETAILS &amp; CONTACT</div>
            <div className="network-box">
              <div><strong>ADHI KANNAN</strong> — 3D &amp; Creative Developer</div>
              <div>Email: adhimilu@gmail.com</div>
              <div>GitHub: github.com/Adhifuck420</div>
              <div>Location: India // Available Worldwide</div>
            </div>
          </div>

          <a
            href="mailto:adhimilu@gmail.com"
            className="work-together-card"
            style={{ textDecoration: 'none' }}
          >
            <div className="wt-arrow">↗</div>
            <div className="wt-title">WORK<br />TOGETHER</div>
            <div className="wt-stripes">///////////////</div>
          </a>
        </footer>
      </div>
    </>
  );
}
