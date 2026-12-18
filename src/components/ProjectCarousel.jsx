import { useEffect, useRef, useState } from 'react';

const INITIAL_PROJECTS = [
  {
    id: 'clip1',
    num: '01',
    title: 'SYMBIOTE 3D REEL',
    tag: 'BLENDER // AFTER EFFECTS // CLAUDE',
    year: '2026',
    likes: 42,
    videoUrl: '/videos/clip 1.mp4'
  },
  {
    id: 'clip2',
    num: '02',
    title: 'STAR EYE PIPELINE',
    tag: 'BLENDER // AFTER EFFECTS // CLAUDE',
    year: '2026',
    likes: 58,
    videoUrl: '/videos/clip 2.mp4'
  },
  {
    id: 'clip3',
    num: '03',
    title: 'VFX MOTION STUDY',
    tag: 'AFTER EFFECTS // BLENDER // CLAUDE',
    year: '2026',
    likes: 74,
    videoUrl: '/videos/clip 3.mp4'
  },
  {
    id: 'clip4',
    num: '04',
    title: 'FINAL COMPOSITE',
    tag: 'BLENDER // AFTER EFFECTS // CLAUDE',
    year: '2026',
    likes: 61,
    videoUrl: '/videos/clip 4.mp4'
  }
];

function VideoCenterThumb({ videoUrl, alt }) {
  const [thumbSrc, setThumbSrc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const video = document.createElement('video');
    video.src = encodeURI(videoUrl);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    const captureFrame = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 270;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (!cancelled) setThumbSrc(canvas.toDataURL('image/jpeg', 0.8));
      } catch {
        // Fallback if frame capture fails
      } finally {
        video.src = '';
        video.load();
      }
    };

    const onLoadedMeta = () => {
      const mid = Number.isFinite(video.duration) && video.duration > 0 ? video.duration * 0.5 : 1.5;
      video.currentTime = mid;
    };

    video.addEventListener('loadedmetadata', onLoadedMeta, { once: true });
    video.addEventListener('seeked', captureFrame, { once: true });

    return () => {
      cancelled = true;
      video.removeEventListener('loadedmetadata', onLoadedMeta);
      video.removeEventListener('seeked', captureFrame);
      video.src = '';
    };
  }, [videoUrl]);

  if (!thumbSrc) return null;
  return <img src={thumbSrc} alt={alt} className="acid-thumb-img" />;
}

const PROCESS_STEPS = [
  { icon: '❖', title: 'RESEARCH', desc: 'Understand the problem, audience, and context.' },
  { icon: '✳', title: 'CONCEPT', desc: 'Explore directions. Sketch. Question. Refine.' },
  { icon: '⚛', title: 'DESIGN', desc: 'Build visual systems with purpose and edge.' },
  { icon: '🌐', title: 'DEVELOP', desc: 'Prototype, iterate, and bring 3D & AI to life.' },
  { icon: '☀', title: 'DELIVER', desc: 'Polish every detail. Launch with impact.' }
];

const SKILLS_MATRIX = [
  { name: '3D BLENDER', levels: [0, 0, 0, 1, 2, 2, 2, 0] },
  { name: 'UI / UX DESIGN', levels: [0, 0, 1, 1, 2, 2, 0, 0] },
  { name: 'MOTION & VFX', levels: [0, 0, 0, 2, 2, 2, 2, 0] },
  { name: 'REACT + R3F', levels: [0, 0, 1, 2, 2, 2, 0, 0] },
  { name: 'AI AUTOMATION', levels: [0, 0, 2, 2, 2, 2, 0, 0] },
  { name: 'VIDEO EDITING', levels: [0, 0, 0, 2, 2, 2, 2, 0] }
];

export default function ProjectCarousel() {
  const [projects, setProjects] = useState(() => {
    try {
      const savedLikes = JSON.parse(localStorage.getItem('star_eye_likes') || '{}');
      return INITIAL_PROJECTS.map((p) => ({
        ...p,
        likes: savedLikes[p.id]?.count ?? p.likes,
        liked: savedLikes[p.id]?.liked ?? false
      }));
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPhase, setModalPhase] = useState('closed'); // 'closed' | 'opening' | 'open' | 'closing'
  const [originOffset, setOriginOffset] = useState({ x: 0, y: 0 });
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  const modalVideoRef = useRef(null);
  const fileInputRef = useRef(null);
  const uploadTargetId = useRef(null);

  const activeProject = projects[activeIndex];

  const openCardModal = (idx, cardEl) => {
    setActiveIndex(idx);
    if (cardEl) {
      const rect = cardEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2 - window.innerWidth / 2;
      const cy = rect.top + rect.height / 2 - window.innerHeight / 2;
      setOriginOffset({ x: cx, y: cy });
    } else {
      setOriginOffset({ x: 0, y: 0 });
    }

    setModalOpen(true);
    setModalPhase('opening');
    setIsPlaying(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setModalPhase('open');
      });
    });
  };

  const closeCardModal = () => {
    if (modalPhase === 'closing') return;
    if (modalVideoRef.current) modalVideoRef.current.pause();
    setModalPhase('closing');
    setTimeout(() => {
      setModalOpen(false);
      setModalPhase('closed');
    }, 450);
  };

  useEffect(() => {
    if (modalPhase === 'open' && modalVideoRef.current) {
      modalVideoRef.current.play().catch(() => {});
    }
  }, [modalPhase, activeIndex]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && modalOpen) closeCardModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, modalPhase]);

  const togglePlay = (e) => {
    e.stopPropagation();
    const vid = modalVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const vid = modalVideoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const toggleLike = (e, id) => {
    e.stopPropagation();
    setProjects((prev) => {
      const next = prev.map((p) => {
        if (p.id !== id) return p;
        const liked = !p.liked;
        return { ...p, liked, likes: p.likes + (liked ? 1 : -1) };
      });
      const map = {};
      next.forEach((p) => {
        map[p.id] = { count: p.likes, liked: p.liked };
      });
      localStorage.setItem('star_eye_likes', JSON.stringify(map));
      return next;
    });
  };

  const triggerVideoUpload = (e, id) => {
    e.stopPropagation();
    uploadTargetId.current = id;
    fileInputRef.current?.click();
  };

  const handleVideoFile = (e) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetId.current;
    if (!file || !targetId) return;
    const objectUrl = URL.createObjectURL(file);
    setProjects((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? { ...p, videoUrl: objectUrl, title: file.name.replace(/\.[^.]+$/, '').toUpperCase() }
          : p
      )
    );
    e.target.value = '';
  };

  const isCollapsed = modalPhase === 'opening' || modalPhase === 'closing';
  const modalBoxStyle = isCollapsed
    ? {
        transform: `translate(${originOffset.x}px, ${originOffset.y}px) scale(0.28)`,
        opacity: 0
      }
    : {
        transform: 'translate(0px, 0px) scale(1)',
        opacity: 1
      };

  return (
    <section className="acid-projects-wrap">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        style={{ display: 'none' }}
        onChange={handleVideoFile}
      />

      {/* Top Row: SELECTED PROJECTS (Left) + PROCESS NOTES (Right) */}
      <div className="acid-main-grid">
        {/* LEFT: SELECTED PROJECTS 01 - 04 */}
        <div className="acid-selected-col">
          <div className="acid-col-head">SELECTED PROJECTS</div>

          <div className="acid-project-rows">
            {projects.map((proj, idx) => (
              <div
                key={proj.id}
                className="acid-proj-row"
                onClick={(e) => openCardModal(idx, e.currentTarget)}
              >
                <div className="acid-num-block">
                  <span className="acid-num">{proj.num}</span>
                  <span className="acid-vbar">|||</span>
                </div>

                <div className="acid-proj-thumb">
                  <VideoCenterThumb videoUrl={proj.videoUrl} alt={proj.title} />
                  <div className="acid-thumb-tint" />
                  <div className="acid-thumb-overlay">
                    <span className="acid-thumb-play">▶</span>
                    <span className="acid-thumb-label">PLAY {proj.num}</span>
                  </div>
                  <button
                    className="arc-upload-pill"
                    onClick={(e) => triggerVideoUpload(e, proj.id)}
                  >
                    + VIDEO
                  </button>
                </div>

                <div className="acid-proj-info">
                  <div>
                    <div className="acid-proj-title">{proj.title}</div>
                    <div className="acid-proj-meta">{proj.tag}</div>
                    <div className="acid-proj-year">{proj.year}</div>
                  </div>
                  <div className="acid-proj-actions">
                    <button
                      className={`arc-like-btn ${proj.liked ? 'liked' : ''}`}
                      onClick={(e) => toggleLike(e, proj.id)}
                    >
                      <span>{proj.liked ? '♥' : '♡'}</span>
                      <span>{proj.likes}</span>
                    </button>
                    <span className="acid-arrow">↗</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="acid-archive-foot">
            <span>CLICK ANY PROJECT TO WATCH IN THEATER</span>
            <span>+</span>
          </div>
        </div>

        {/* RIGHT: PROCESS NOTES */}
        <div className="acid-process-col">
          <div className="acid-col-head lime-txt">PROCESS NOTES</div>
          <div className="acid-process-list">
            {PROCESS_STEPS.map((step) => (
              <div key={step.title} className="acid-process-row">
                <div className="acid-process-icon">{step.icon}</div>
                <div>
                  <div className="acid-process-title">{step.title}</div>
                  <div className="acid-process-desc">{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: SKILLS MATRIX (Left) + QUOTE & TOOLS LIME CARD (Right) */}
      <div className="acid-bottom-grid">
        <div className="acid-matrix-card">
          <div className="acid-col-head">SKILLS MATRIX</div>
          <div className="matrix-rows">
            {SKILLS_MATRIX.map((row) => (
              <div key={row.name} className="matrix-row">
                <span className="matrix-label">{row.name}</span>
                <div className="matrix-cells">
                  {row.levels.map((lv, i) => (
                    <span
                      key={i}
                      className={`m-cell ${lv === 2 ? 'is-lime' : lv === 1 ? 'is-white' : ''}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="matrix-scale">
            <span>BASIC</span>
            <span>EXPERT</span>
          </div>
        </div>

        <div className="acid-quote-tools">
          <div className="acid-quote-box">
            <div className="acid-quote-text">
              “DESIGN IS<br />INTELLIGENCE<br />MADE VISIBLE.”
            </div>
            <div className="acid-quote-foot">
              <span>🌐</span>
              <span>+</span>
            </div>
          </div>

          <div className="acid-tools-box">
            <div className="acid-tools-head">TOOLS</div>
            <ul className="acid-tools-list">
              <li>BLENDER 3D</li>
              <li>AFTER EFFECTS</li>
              <li>CLAUDE AI</li>
              <li>REACT THREE FIBER</li>
              <li>PREMIERE PRO</li>
              <li>STAR EYE AI</li>
            </ul>
            <div className="acid-tools-star">✳</div>
          </div>
        </div>
      </div>

      {/* Smooth Expand & Reverse-Close Non-Downloadable Center Video Modal */}
      {modalOpen && (
        <div
          className={`vid-modal-backdrop ${isCollapsed ? 'is-hidden' : ''}`}
          onClick={closeCardModal}
        >
          <div
            className="vid-modal-box"
            style={modalBoxStyle}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <button
              className="vid-close-x"
              onClick={closeCardModal}
              aria-label="Close video"
              title="Close (Reverse Animation)"
            >
              ✕
            </button>

            <video
              ref={modalVideoRef}
              src={encodeURI(activeProject.videoUrl)}
              preload="auto"
              loop
              muted={isMuted}
              playsInline
              disablePictureInPicture
              controlsList="nodownload noplaybackrate"
              onContextMenu={(e) => e.preventDefault()}
              onClick={togglePlay}
              className="vid-modal-video"
            />

            <div className="vid-center-controls">
              <button
                className="vid-ux-btn vid-play-btn"
                onClick={togglePlay}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? '❚❚' : '▶'}
              </button>
              <button
                className="vid-ux-btn vid-speaker-btn"
                onClick={toggleMute}
                title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
            </div>

            <div className="vid-modal-caption">
              <span>{activeProject.num} // {activeProject.title}</span>
              <span className="vid-tag-accent">{activeProject.tag}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
