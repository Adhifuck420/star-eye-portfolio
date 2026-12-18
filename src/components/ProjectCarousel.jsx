import { useEffect, useRef, useState } from 'react';

const INITIAL_PROJECTS = [
  {
    id: 'clip1',
    num: '01',
    title: 'CLIP 01 // MOTION REEL',
    tag: 'BLENDER // 3D SHOWCASE',
    accent: '#c8ff00',
    likes: 42,
    videoUrl: '/videos/clip 1.mp4'
  },
  {
    id: 'clip2',
    num: '02',
    title: 'CLIP 02 // AI WORKFLOW',
    tag: 'STAR EYE // VISUALS',
    accent: '#1d35ff',
    likes: 58,
    videoUrl: '/videos/clip 2.mp4'
  },
  {
    id: 'clip3',
    num: '03',
    title: 'CLIP 03 // STUDIO EDIT',
    tag: 'VFX // AFTER EFFECTS',
    accent: '#c8ff00',
    likes: 74,
    videoUrl: '/videos/clip 3.mp4'
  },
  {
    id: 'clip4',
    num: '04',
    title: 'CLIP 04 // FINAL CUT',
    tag: 'CINEMATIC // 2026',
    accent: '#1d35ff',
    likes: 61,
    videoUrl: '/videos/clip 4.mp4'
  }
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

  const [activeIndex, setActiveIndex] = useState(1);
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

  const getOffset = (idx) => {
    const len = projects.length;
    let diff = idx - activeIndex;
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;
    return diff;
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
    <section className="arc-showcase">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        style={{ display: 'none' }}
        onChange={handleVideoFile}
      />

      {/* Editorial Arc Header */}
      <div className="arc-top-bar">
        <span>SELECTED<br />PROJECTS</span>
        <span className="arc-cross">+</span>
        <div className="arc-kinetic-title">
          <span className="arc-title-back">WORK REEL</span>
          <span className="arc-title-front">WORK REEL</span>
        </div>
        <span className="arc-cross">+</span>
        <span style={{ textAlign: 'right' }}>ADHI<br />CLIP 01 — 04</span>
      </div>

      {/* Curved Arc Card Wheel (Click any card to smoothly expand & play) */}
      <div className="arc-stage">
        {projects.map((proj, idx) => {
          const offset = getOffset(idx);
          const abs = Math.abs(offset);
          const isCenter = offset === 0;
          const visible = abs <= 2.2;

          const translateX = offset * 245;
          const translateY = abs * abs * 26;
          const rotateDeg = offset * 10;
          const scale = isCenter ? 1.06 : Math.max(0.8, 1 - abs * 0.1);
          const zIndex = 20 - abs * 4;
          const opacity = visible ? 1 - abs * 0.14 : 0;

          return (
            <article
              key={proj.id}
              className={`arc-card ${isCenter ? 'is-center' : ''}`}
              onClick={(e) => openCardModal(idx, e.currentTarget)}
              style={{
                transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotateDeg}deg) scale(${scale})`,
                zIndex,
                opacity,
                pointerEvents: visible ? 'auto' : 'none',
                borderColor: isCenter ? proj.accent : 'var(--border)'
              }}
            >
              <div className="arc-card-media" style={{ '--card-accent': proj.accent }}>
                <div className="arc-placeholder">
                  <span className="arc-num">{proj.num}</span>
                  <span className="arc-play-glyph">▶</span>
                  <small>CLICK TO PLAY</small>
                </div>

                <button
                  className="arc-upload-pill"
                  onClick={(e) => triggerVideoUpload(e, proj.id)}
                >
                  + VIDEO
                </button>
              </div>

              <div className="arc-card-footer">
                <div>
                  <div className="arc-card-tag">{proj.tag}</div>
                  <div className="arc-card-title">{proj.title}</div>
                </div>
                <button
                  className={`arc-like-btn ${proj.liked ? 'liked' : ''}`}
                  onClick={(e) => toggleLike(e, proj.id)}
                >
                  <span>{proj.liked ? '♥' : '♡'}</span>
                  <span>{proj.likes}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom Prev / Ring / Next */}
      <div className="arc-bottom-controls">
        <button
          className="btn-outline"
          onClick={() => setActiveIndex((prev) => (prev - 1 + projects.length) % projects.length)}
        >
          ← PREV
        </button>

        <div className="arc-ring-badge">
          <span>▲<br />{activeProject.num} / 0{projects.length}</span>
        </div>

        <button
          className="btn-outline"
          onClick={() => setActiveIndex((prev) => (prev + 1) % projects.length)}
        >
          NEXT →
        </button>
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
            {/* Top-Right Close (X) */}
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

            {/* Center Play/Pause + Speaker Sound Controls */}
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
