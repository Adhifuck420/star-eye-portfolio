import { useEffect, useRef, useState } from 'react';

const INITIAL_PROJECTS = [
  {
    id: 'clip1',
    num: '01',
    title: 'CLIP 01 // MOTION REEL',
    tag: 'BLENDER // 3D SHOWCASE',
    likes: 42,
    videoUrl: '/videos/clip 1.mp4'
  },
  {
    id: 'clip2',
    num: '02',
    title: 'CLIP 02 // AI WORKFLOW',
    tag: 'STAR EYE // VISUALS',
    likes: 58,
    videoUrl: '/videos/clip 2.mp4'
  },
  {
    id: 'clip3',
    num: '03',
    title: 'CLIP 03 // STUDIO EDIT',
    tag: 'VFX // AFTER EFFECTS',
    likes: 74,
    videoUrl: '/videos/clip 3.mp4'
  },
  {
    id: 'clip4',
    num: '04',
    title: 'CLIP 04 // FINAL CUT',
    tag: 'CINEMATIC // 2026',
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

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const stageVideoRef = useRef(null);
  const fileInputRef = useRef(null);
  const uploadTargetId = useRef(null);

  const activeProject = projects[activeIndex];

  useEffect(() => {
    const vid = stageVideoRef.current;
    if (!vid) return;
    vid.load();
    if (isPlaying) {
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }, [activeIndex, activeProject.videoUrl]);

  const handlePlayCard = (idx) => {
    setActiveIndex(idx);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    const vid = stageVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = stageVideoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + projects.length) % projects.length);
    setIsPlaying(true);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % projects.length);
    setIsPlaying(true);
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
    setIsPlaying(true);
    e.target.value = '';
  };

  return (
    <section className="bento-reel-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        style={{ display: 'none' }}
        onChange={handleVideoFile}
      />

      {/* Top Rounded Header Pill Bar (matching video) */}
      <div className="bento-reel-top">
        <div className="bento-brand-pill">STAR EYE // REEL</div>
        <div className="bento-top-right">
          <span className="bento-email">adhimilu@gmail.com</span>
          <button className="bento-nav-pill" onClick={goPrev} title="Previous Clip">← PREV</button>
          <button className="bento-nav-pill" onClick={goNext} title="Next Clip">NEXT →</button>
        </div>
      </div>

      {/* Main Split: Left Sliding Cards (moves left smoothly 0.5s) | Right Active Video Player */}
      <div className="bento-reel-main">
        {/* LEFT: Smooth 0.5s Horizontal Sliding Track */}
        <div className="bento-left-col">
          <div className="bento-track-viewport">
            <div
              className="bento-track-slider"
              style={{ transform: `translateX(-${activeIndex * 244}px)` }}
            >
              {projects.map((proj, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <article
                    key={proj.id}
                    className={`bento-vid-card ${isActive ? 'is-active' : ''}`}
                    onClick={() => handlePlayCard(idx)}
                  >
                    <div className="bento-vid-thumb">
                      <div className="bento-thumb-graphic">
                        <span className="bento-thumb-num">{proj.num}</span>
                        <span className="bento-thumb-tag">{proj.tag}</span>
                      </div>
                      <div className="bento-play-badge">
                        {isActive && isPlaying ? '❚❚ PLAYING' : '▶ PLAY'}
                      </div>
                      <button
                        className="arc-upload-pill"
                        onClick={(e) => triggerVideoUpload(e, proj.id)}
                      >
                        + VIDEO
                      </button>
                    </div>
                    <div className="bento-vid-meta">
                      <div>
                        <div className="arc-card-tag">{proj.num} // {proj.tag}</div>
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
          </div>

          {/* Bottom-Left Accent Bento Card + Prev/Next (matching purple card in video) */}
          <div className="bento-accent-row">
            <div className="bento-purple-card" onClick={goNext}>
              <div className="purple-card-text">
                We craft<br />bold 3D &amp;<br />motion.
              </div>
              <span className="purple-arrow">↗</span>
            </div>

            <div className="bento-stat-card">
              <div className="stat-card-big">{activeProject.num} / 0{projects.length}</div>
              <div className="stat-card-sub">ACTIVE CLIP<br />0.5S SMOOTH SLIDE</div>
              <div className="stat-card-btns">
                <button className="bento-circle-btn" onClick={goPrev}>←</button>
                <button className="bento-circle-btn" onClick={goNext}>→</button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Active Video Player Stage */}
        <div className="bento-right-stage">
          <div className="stage-header">
            <div>
              <span className="stage-pill">{activeProject.num} // {activeProject.tag}</span>
              <h3>{activeProject.title}</h3>
            </div>
            <div className="stage-actions">
              <button className="btn-primary" onClick={togglePlay}>
                {isPlaying ? '❚❚ PAUSE' : '▶ PLAY'}
              </button>
              <button className="btn-outline" onClick={toggleMute}>
                {isMuted ? '🔇 UNMUTE' : '🔊 MUTE'}
              </button>
              <button
                className={`arc-like-btn ${activeProject.liked ? 'liked' : ''}`}
                onClick={(e) => toggleLike(e, activeProject.id)}
              >
                <span>{activeProject.liked ? '♥' : '♡'}</span>
                <span>{activeProject.likes}</span>
              </button>
            </div>
          </div>

          <div className="bento-player-box">
            <video
              ref={stageVideoRef}
              src={encodeURI(activeProject.videoUrl)}
              preload="auto"
              loop
              muted={isMuted}
              playsInline
              controls
              className="stage-video"
            />
          </div>
        </div>
      </div>

      {/* Bottom Collaboration Bar (matching video) */}
      <div className="bento-reel-bottom">
        <div className="bento-collab-title">Collaboration</div>
        <div className="bento-collab-desc">
          Select any clip on the left or use Prev / Next — cards slide smoothly left in 0.5s while the stage plays on the right.
        </div>
        <button className="bento-getmore-pill" onClick={goNext}>
          <span>Next Clip</span>
          <span className="getmore-dot">→</span>
        </button>
      </div>
    </section>
  );
}
