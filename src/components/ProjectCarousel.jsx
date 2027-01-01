import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, useGLTF, useTexture } from '@react-three/drei';

const INITIAL_PROJECTS = [
  {
    id: 'clip1',
    num: '01',
    title: 'SYMBIOTE 3D MOTION',
    tag: 'BLENDER 3D // MORPH & LIGHTING',
    desc: 'Organic 3D symbiote animation, studio specular shaders, and real-time web motion.',
    year: '2026',
    likes: 42,
    videoUrl: '/videos/clip_1_web.mp4',
    thumbUrl: '/videos/thumb_1.jpg'
  },
  {
    id: 'clip2',
    num: '02',
    title: 'STAR EYE INTERFACE',
    tag: 'BLENDER + AFTER EFFECTS // UI MOTION',
    desc: 'Kinetic typography, smooth transitions, and AI-driven interactive motion graphics.',
    year: '2026',
    likes: 58,
    videoUrl: '/videos/clip_2_web.mp4',
    thumbUrl: '/videos/thumb_2.jpg'
  },
  {
    id: 'clip3',
    num: '03',
    title: 'VFX COMPOSITE REEL',
    tag: 'AFTER EFFECTS // CLAUDE PIPELINE',
    desc: 'High-contrast 3D compositing, camera tracking, and frame-accurate beat cuts.',
    year: '2026',
    likes: 74,
    videoUrl: '/videos/clip_3_web.mp4',
    thumbUrl: '/videos/thumb_3.jpg'
  },
  {
    id: 'clip4',
    num: '04',
    title: 'FINAL SHOWREEL CUT',
    tag: 'BLENDER // AFTER EFFECTS // 3D',
    desc: 'End-to-end 3D render pipeline with dynamic camera motion and crisp monochrome grading.',
    year: '2026',
    likes: 61,
    videoUrl: '/videos/clip_4_web.mp4',
    thumbUrl: '/videos/thumb_4.jpg'
  }
];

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

function createToonGradient() {
  const data = new Uint8Array([90, 175, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function recolorTo2DArt(sourceTex, mode) {
  if (!sourceTex || !sourceTex.image) return null;
  const img = sourceTex.image;
  const w = img.width || 256;
  const h = img.height || 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
    if (mode === 'keyboard') {
      // Keyboard: Lime Green + Purple + Black (2D artist posterized)
      if (lum < 0.38) {
        d[i] = 16; d[i + 1] = 18; d[i + 2] = 22; // Black keys & legends
      } else if (lum < 0.74) {
        d[i] = 147; d[i + 1] = 51; d[i + 2] = 234; // Purple (#9333ea)
      } else {
        d[i] = 200; d[i + 1] = 255; d[i + 2] = 0; // Lime Green (#c8ff00)
      }
    } else {
      // PC & Monitor: Crisp 2D Off-White + Black (no lime green)
      if (lum < 0.42) {
        d[i] = 16; d[i + 1] = 18; d[i + 2] = 22; // Black
      } else {
        d[i] = 242; d[i + 1] = 242; d[i + 2] = 237; // Off-White (#f2f2ed)
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const out = new THREE.CanvasTexture(canvas);
  out.colorSpace = THREE.SRGBColorSpace;
  out.flipY = sourceTex.flipY;
  out.needsUpdate = true;
  return out;
}

function PC9801MonitorScene({ videoEl, isPlaying, hoverRef, controlsRef }) {
  const { scene } = useGLTF('/models/pc9801.glb?v=2');
  const [joystickTex, gameModeTex, xyzTex] = useTexture([
    '/stickers/controller.png',
    '/stickers/game_mode.png',
    '/stickers/ps_symbols.png'
  ]);
  const pcGroup = useRef();
  const videoTexRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const homeCamPos = useMemo(() => new THREE.Vector3(0, 0.22, 3.75), []);
  const homeTarget = useMemo(() => new THREE.Vector3(0, 0.08, 0.2), []);

  const { clonedScene, screenGeo } = useMemo(() => {
    const clone = scene.clone(true);
    const gradientMap = createToonGradient();
    const outlineMat = new THREE.MeshBasicMaterial({
      color: '#060708',
      side: THREE.BackSide
    });
    const outlinesToAdd = [];

    clone.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (/monitor/i.test(obj.name) || /crt_screen/i.test(obj.material?.name || '')) return;

      const isKeyboard = /9801U$|cable/i.test(obj.name);
      const isFloppy = /^FD/i.test(obj.name);
      const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const origMap = origMat?.map || null;

      let toonColor = isKeyboard ? '#9333ea' : isFloppy ? '#141518' : '#f2f2ed';
      let recoloredMap = null;
      if (origMap) {
        recoloredMap = recolorTo2DArt(origMap, isKeyboard ? 'keyboard' : 'pc');
        toonColor = '#ffffff';
      }

      obj.material = new THREE.MeshToonMaterial({
        color: toonColor,
        map: recoloredMap,
        gradientMap,
        side: THREE.DoubleSide
      });

      if (!isFloppy && !/cable/i.test(obj.name)) {
        const outline = new THREE.Mesh(obj.geometry, outlineMat);
        outline.scale.setScalar(1.015);
        outlinesToAdd.push({ parent: obj, outline });
      }
    });

    outlinesToAdd.forEach(({ parent, outline }) => parent.add(outline));

    // Compute exact Monitor screen bounds for flush inset video plane
    let bounds = { cx: 0, cy: 0.25, cz: 0.04, w: 0.82, h: 0.62 };
    const mon = clone.getObjectByName('Monitor');
    if (mon) {
      const box = new THREE.Box3().setFromObject(mon);
      const c = box.getCenter(new THREE.Vector3());
      const s = box.getSize(new THREE.Vector3());
      bounds = {
        cx: c.x,
        cy: c.y,
        cz: box.max.z + 0.028,
        w: s.x * 0.88,
        h: s.y * 0.86
      };
    }
    return { clonedScene: clone, screenGeo: bounds };
  }, [scene]);

  const [videoMat, setVideoMat] = useState(null);

  // Create fresh VideoTexture inside useEffect (StrictMode-safe) for the inset CRT screen plane
  useEffect(() => {
    if (!videoEl) return;
    const tex = new THREE.VideoTexture(videoEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    videoTexRef.current = tex;

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      toneMapped: false
    });
    setVideoMat(mat);

    return () => {
      videoTexRef.current = null;
      setVideoMat(null);
      mat.dispose();
      tex.dispose();
    };
  }, [videoEl]);

  useEffect(() => {
    [joystickTex, gameModeTex, xyzTex].forEach((t) => {
      if (t) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
    });
  }, [joystickTex, gameModeTex, xyzTex]);

  useFrame((state, delta) => {
    // Only upload VideoTexture to GPU when a new video frame has actually decoded
    if (isPlaying && videoTexRef.current && videoEl && videoEl.readyState >= 2) {
      const ct = videoEl.currentTime;
      if (ct !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = ct;
        videoTexRef.current.needsUpdate = true;
      }
    }

    // When playing, automatically turn camera & OrbitControls back to the proper front viewing position
    if (isPlaying && controlsRef?.current) {
      const ctrl = controlsRef.current;
      state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, homeCamPos.x, 5.5, delta);
      state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, homeCamPos.y, 5.5, delta);
      state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, homeCamPos.z, 5.5, delta);
      ctrl.target.x = THREE.MathUtils.damp(ctrl.target.x, homeTarget.x, 5.5, delta);
      ctrl.target.y = THREE.MathUtils.damp(ctrl.target.y, homeTarget.y, 5.5, delta);
      ctrl.target.z = THREE.MathUtils.damp(ctrl.target.z, homeTarget.z, 5.5, delta);
      ctrl.update();
    }

    if (!pcGroup.current) return;
    const t = state.clock.elapsedTime;
    const { nx, ny, active } = hoverRef.current;

    // When playing: minimal steady motion + forward zoom; when paused: gentle idle + free user 360° orbit
    const motionAmp = isPlaying ? 0.22 : 0.85;
    const flowY = Math.sin(t * 0.75) * 0.08 * motionAmp;
    const flowX = Math.cos(t * 0.6) * 0.02 * motionAmp;
    const targetRotY = isPlaying
      ? (active ? nx * 0.08 : 0) + flowY
      : (active ? nx * 0.25 : 0) + flowY - 0.14;
    const targetRotX = isPlaying
      ? (active ? -ny * 0.05 : 0) + flowX + 0.02
      : (active ? -ny * 0.14 : 0) + flowX + 0.08;
    const targetPosY = Math.sin(t * 1.1) * 0.02 * motionAmp - 0.04;
    const targetPosZ = isPlaying ? 1.05 : -0.18;
    const targetScale = isPlaying ? 1.04 : 0.92;

    pcGroup.current.rotation.y = THREE.MathUtils.damp(pcGroup.current.rotation.y, targetRotY, 5.5, delta);
    pcGroup.current.rotation.x = THREE.MathUtils.damp(pcGroup.current.rotation.x, targetRotX, 5.5, delta);
    pcGroup.current.position.y = THREE.MathUtils.damp(pcGroup.current.position.y, targetPosY, 5.5, delta);
    pcGroup.current.position.z = THREE.MathUtils.damp(pcGroup.current.position.z, targetPosZ, 4.5, delta);
    const nextScale = THREE.MathUtils.damp(pcGroup.current.scale.x, targetScale, 4.5, delta);
    pcGroup.current.scale.setScalar(nextScale);
  });

  return (
    <group ref={pcGroup} scale={0.92} position={[0, -0.04, -0.18]}>
      <primitive object={clonedScene} />
      {videoMat && (
        <mesh position={[screenGeo.cx, screenGeo.cy, screenGeo.cz]} material={videoMat}>
          <planeGeometry args={[screenGeo.w, screenGeo.h]} />
        </mesh>
      )}
      {/* 3D Stickers stuck onto the PC monitor bezel corners with die-cut drop shadows */}
      {/* Top-Left Corner: Joystick */}
      <group
        position={[screenGeo.cx - screenGeo.w * 0.56, screenGeo.cy + screenGeo.h * 0.56, screenGeo.cz + 0.012]}
        rotation={[0, 0, -0.24]}
      >
        <mesh position={[0.014, -0.016, -0.003]}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshBasicMaterial map={joystickTex} color="#000000" transparent opacity={0.55} alphaTest={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.22, 0.22]} />
          <meshBasicMaterial map={joystickTex} transparent alphaTest={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* Top-Right Corner: Game Mode */}
      <group
        position={[screenGeo.cx + screenGeo.w * 0.55, screenGeo.cy + screenGeo.h * 0.56, screenGeo.cz + 0.012]}
        rotation={[0, 0, 0.16]}
      >
        <mesh position={[0.014, -0.016, -0.003]}>
          <planeGeometry args={[0.25, 0.15]} />
          <meshBasicMaterial map={gameModeTex} color="#000000" transparent opacity={0.55} alphaTest={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.25, 0.15]} />
          <meshBasicMaterial map={gameModeTex} transparent alphaTest={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* Bottom Bezel: XYZ / PlayStation Symbols */}
      <group
        position={[screenGeo.cx, screenGeo.cy - screenGeo.h * 0.565, screenGeo.cz + 0.014]}
        rotation={[0, 0, -0.02]}
      >
        <mesh position={[0.012, -0.015, -0.003]}>
          <planeGeometry args={[0.34, 0.1]} />
          <meshBasicMaterial map={xyzTex} color="#000000" transparent opacity={0.55} alphaTest={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.34, 0.1]} />
          <meshBasicMaterial map={xyzTex} transparent alphaTest={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

useGLTF.preload('/models/pc9801.glb?v=2');

const thumbCache = new Map();

function VideoCenterThumb({ videoUrl, alt, delayMs = 0 }) {
  const [thumbSrc, setThumbSrc] = useState(() => thumbCache.get(videoUrl) || null);

  useEffect(() => {
    if (thumbCache.has(videoUrl)) {
      setThumbSrc(thumbCache.get(videoUrl));
      return;
    }
    let cancelled = false;
    let video = null;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      video = document.createElement('video');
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
          const url = canvas.toDataURL('image/jpeg', 0.8);
          thumbCache.set(videoUrl, url);
          if (!cancelled) setThumbSrc(url);
        } catch {
          // Fallback
        } finally {
          if (video) {
            video.src = '';
            video.load();
          }
        }
      };

      const onLoadedMeta = () => {
        const mid = Number.isFinite(video.duration) && video.duration > 0 ? video.duration * 0.5 : 1.5;
        video.currentTime = mid;
      };

      video.addEventListener('loadedmetadata', onLoadedMeta, { once: true });
      video.addEventListener('seeked', captureFrame, { once: true });
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (video) {
        video.src = '';
      }
    };
  }, [videoUrl, delayMs]);

  if (!thumbSrc) return null;
  return <img src={thumbSrc} alt={alt} className="acid-thumb-img" />;
}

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
  const [studioTab, setStudioTab] = useState('process');
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [videoEl, setVideoEl] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalPhase, setModalPhase] = useState('closed');
  const [originOffset, setOriginOffset] = useState({ x: 0, y: 0 });

  const hoverRef = useRef({ nx: 0, ny: 0, active: false });
  const stageRef = useRef(null);
  const [inView, setInView] = useState(true);
  const controlsRef = useRef(null);
  const modalVideoRef = useRef(null);
  const fileInputRef = useRef(null);
  const uploadTargetId = useRef(null);

  const activeProject = projects[activeIndex];

  // Run WebGL at full 60fps when visible; pause off-screen GPU work
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // DOM-mounted hidden video element so Chromium decodes every frame for Three.js VideoTexture
  useEffect(() => {
    const vid = document.createElement('video');
    vid.loop = true;
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.style.cssText = 'position:fixed;left:0;bottom:0;width:16px;height:9px;opacity:0.005;pointer-events:none;z-index:0;';
    document.body.appendChild(vid);
    setVideoEl(vid);
    return () => {
      vid.pause();
      vid.src = '';
      vid.remove();
    };
  }, []);

  // Load new video source when active project changes
  useEffect(() => {
    if (!videoEl) return;
    videoEl.src = encodeURI(activeProject.videoUrl);
    videoEl.muted = isMuted;
    videoEl.load();
    if (isPlaying && inView && !modalOpen) {
      videoEl.play().catch(() => {});
    }
  }, [activeIndex, activeProject.videoUrl, videoEl]);

  // Single source of truth for Play / Pause sync (auto-pause when scrolled off-screen or modal open)
  useEffect(() => {
    if (!videoEl) return;
    if (isPlaying && inView && !modalOpen) {
      videoEl.play().catch(() => {});
    } else {
      videoEl.pause();
    }
  }, [isPlaying, inView, modalOpen, videoEl]);

  const selectProjectOnPC = (idx) => {
    if (idx === activeIndex) {
      setIsPlaying((prev) => !prev);
    } else {
      setActiveIndex(idx);
      setIsPlaying(true);
    }
  };

  const togglePCPlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const togglePCMute = () => {
    if (!videoEl) return;
    videoEl.muted = !videoEl.muted;
    setIsMuted(videoEl.muted);
  };

  const openTheaterModal = (el) => {
    if (el) {
      const rect = el.getBoundingClientRect();
      setOriginOffset({
        x: rect.left + rect.width / 2 - window.innerWidth / 2,
        y: rect.top + rect.height / 2 - window.innerHeight / 2
      });
    }
    setModalOpen(true);
    setModalPhase('opening');
    requestAnimationFrame(() => requestAnimationFrame(() => setModalPhase('open')));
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
          ? { ...p, videoUrl: objectUrl, thumbUrl: null, title: file.name.replace(/\.[^.]+$/, '').toUpperCase() }
          : p
      )
    );
    e.target.value = '';
  };

  const isCollapsed = modalPhase === 'opening' || modalPhase === 'closing';
  const modalBoxStyle = isCollapsed
    ? { transform: `translate(${originOffset.x}px, ${originOffset.y}px) scale(0.28)`, opacity: 0 }
    : { transform: 'translate(0px, 0px) scale(1)', opacity: 1 };

  return (
    <section className="acid-projects-wrap page-100vh parallax-page">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        style={{ display: 'none' }}
        onChange={handleVideoFile}
      />

      {/* PAGE 2 (100vh): 3D PC-9801 (Left) | 2x2 Video Reels + Merged Process/Skills/Tools Tabs (Right) */}
      <div className="acid-pc-showcase sticker-panel-dark page2-merged-deck">
        <div className="sticker-section-header">
          <div className="sticker-title-row">
            <span className="acid-col-head-lg">FEATURED <span className="lime-txt">PROJECTS</span></span>
            <span className="sticker-crown">👑</span>
          </div>
          <span className="sticker-sub-note">COLLECTOR REELS • CLICK CARD TO PLAY ON PC-9801</span>
        </div>

        <div className="acid-pc-grid page2-split-grid">
          {/* LEFT: 3D PC-9801UX Collector Window Box */}
          <div
            className="pc9801-stage-col sticker-collector-box parallax-layer-slow"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              hoverRef.current = {
                nx: ((e.clientX - r.left) / r.width) * 2 - 1,
                ny: ((e.clientY - r.top) / r.height) * 2 - 1,
                active: true
              };
            }}
            onPointerLeave={() => {
              hoverRef.current = { nx: 0, ny: 0, active: false };
            }}
          >
            <div className="collector-box-top">
              <span className="sticker-pill-lime">PC-9801UX // LIVE CRT</span>
              <span className="collector-num-tag">{activeProject.num}</span>
            </div>

            <div className="pc9801-canvas-box" ref={stageRef}>
              <Canvas
                shadows
                frameloop={inView ? 'always' : 'demand'}
                dpr={[1, 1.5]}
                camera={{ position: [0, 0.2, 4.35], fov: 38 }}
                gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
              >
                <ambientLight intensity={0.85} />
                <Environment files="/hdri/studio_dark.hdr" environmentIntensity={0.45} />
                <directionalLight
                  castShadow
                  position={[4, 6, 5]}
                  intensity={2.6}
                  color="#ffffff"
                  shadow-mapSize={[512, 512]}
                />
                <directionalLight position={[-4, 3, -3]} intensity={1.6} color="#9333ea" />
                <Suspense fallback={null}>
                  <PC9801MonitorScene videoEl={videoEl} isPlaying={isPlaying} hoverRef={hoverRef} controlsRef={controlsRef} />
                  <ContactShadows
                    frames={1}
                    position={[0, -1.08, 0]}
                    opacity={0.85}
                    scale={6.5}
                    blur={1.8}
                    far={3}
                    color="#000000"
                  />
                </Suspense>
                <OrbitControls
                  ref={controlsRef}
                  enableZoom={false}
                  enablePan={false}
                  enableRotate={!isPlaying}
                  enableDamping
                  dampingFactor={0.08}
                />
              </Canvas>
            </div>

            <div className="pc9801-controls-bar">
              <div className="pc9801-now-playing">
                <span className="pc-pill-num">{activeProject.num}</span>
                <span>{activeProject.title}</span>
              </div>
              <div className="pc9801-btns">
                <button className="sticker-btn-lime" onClick={togglePCPlay}>
                  {isPlaying ? '❚❚ PAUSE' : '▶ PLAY'}
                </button>
                <button className="sticker-btn-white" onClick={togglePCMute}>
                  {isMuted ? '🔇 SOUND' : '🔊 ON'}
                </button>
                <button
                  className="sticker-btn-white"
                  onClick={(e) => openTheaterModal(e.currentTarget)}
                >
                  ⛶ EXPAND
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: 2x2 Collectible Paper Sticker Cards + Merged Process/Skills/Tools Tabs */}
          <div className="page2-right-col parallax-layer-fast">
            <div className="sticker-cards-grid compact-reels-grid">
              {projects.map((proj, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <article
                    key={proj.id}
                    className={`sticker-proj-card compact-reel-card ${isActive ? 'is-active-sticker' : ''}`}
                    onClick={() => selectProjectOnPC(idx)}
                  >
                    <div className="sticker-card-head">
                      <span className="sticker-tag-badge">
                        {isActive && isPlaying ? '● PLAYING' : `CLIP ${proj.num}`}
                      </span>
                      <button
                        className={`sticker-heart-btn ${proj.liked ? 'liked' : ''}`}
                        onClick={(e) => toggleLike(e, proj.id)}
                        title="Like project"
                      >
                        {proj.liked ? '♥' : '♡'} {proj.likes}
                      </button>
                    </div>

                    <div className="sticker-thumb-frame">
                      {proj.thumbUrl ? (
                        <img src={proj.thumbUrl} alt={proj.title} className="acid-thumb-img" loading="lazy" />
                      ) : (
                        <VideoCenterThumb videoUrl={proj.videoUrl} alt={proj.title} delayMs={idx * 350} />
                      )}
                      <button
                        className="sticker-upload-mini"
                        onClick={(e) => triggerVideoUpload(e, proj.id)}
                        title="Replace video"
                      >
                        + VIDEO
                      </button>
                    </div>

                    <div className="sticker-card-body">
                      <div className="sticker-card-title">{proj.title}</div>
                      <div className="sticker-card-tag">{proj.tag}</div>
                    </div>

                    <div className="sticker-card-cta-row">
                      <span className="sticker-cta-btn">
                        {isActive && isPlaying ? '❚❚ PAUSE PC' : '▶ PLAY ON PC'} →
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Merged Studio Deck: Process Notes | Skills Matrix | Tools & Quote */}
            <div className="studio-tabs-card">
              <div className="studio-tabs-bar" role="tablist" aria-label="Studio Details">
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'process'}
                  className={`studio-tab-pill ${studioTab === 'process' ? 'is-active' : ''}`}
                  onClick={() => setStudioTab('process')}
                >
                  PROCESS NOTES
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'skills'}
                  className={`studio-tab-pill ${studioTab === 'skills' ? 'is-active' : ''}`}
                  onClick={() => setStudioTab('skills')}
                >
                  SKILLS MATRIX
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'tools'}
                  className={`studio-tab-pill ${studioTab === 'tools' ? 'is-active' : ''}`}
                  onClick={() => setStudioTab('tools')}
                >
                  TOOLS &amp; QUOTE
                </button>
              </div>

              <div className="studio-tab-body">
                {studioTab === 'process' && (
                  <div className="studio-process-grid">
                    {PROCESS_STEPS.map((step) => (
                      <div key={step.title} className="studio-process-chip">
                        <span className="acid-process-icon">{step.icon}</span>
                        <div>
                          <div className="acid-process-title">{step.title}</div>
                          <div className="acid-process-desc">{step.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {studioTab === 'skills' && (
                  <div className="studio-skills-wrap">
                    <div className="matrix-rows compact-matrix">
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
                  </div>
                )}

                {studioTab === 'tools' && (
                  <div className="studio-tools-split">
                    <div className="studio-quote-mini">
                      “DESIGN IS<br />INTELLIGENCE<br /><span>MADE VISIBLE.”</span>
                    </div>
                    <ul className="studio-tools-pills">
                      <li>BLENDER 3D</li>
                      <li>AFTER EFFECTS</li>
                      <li>CLAUDE AI</li>
                      <li>REACT THREE FIBER</li>
                      <li>PREMIERE PRO</li>
                      <li>STAR EYE AI</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Non-Downloadable Theater Modal (Portaled to document.body so it always centers on viewport) */}
      {modalOpen && createPortal(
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
              onClick={togglePCPlay}
              className="vid-modal-video"
            />

            <div className="vid-center-controls">
              <button
                className="vid-ux-btn vid-play-btn"
                onClick={() => {
                  const v = modalVideoRef.current;
                  if (!v) return;
                  if (v.paused) { v.play().catch(() => {}); setIsPlaying(true); }
                  else { v.pause(); setIsPlaying(false); }
                }}
              >
                {isPlaying ? '❚❚' : '▶'}
              </button>
              <button
                className="vid-ux-btn vid-speaker-btn"
                onClick={() => {
                  const v = modalVideoRef.current;
                  if (!v) return;
                  v.muted = !v.muted;
                  setIsMuted(v.muted);
                }}
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
            </div>

            <div className="vid-modal-caption">
              <span>{activeProject.num} // {activeProject.title}</span>
              <span className="vid-tag-accent">{activeProject.tag}</span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
