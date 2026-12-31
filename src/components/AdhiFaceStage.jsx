import { useEffect, useRef, useState } from 'react';

const EDGE_WORDS = [
  { text: 'BLENDER 3D', x: 14, y: 8, tone: 'lime' },
  { text: 'AFTER EFFECTS', x: 84, y: 8, tone: 'dark' },
  { text: 'CLAUDE AI', x: 14, y: 92, tone: 'blue' },
  { text: 'STAR EYE', x: 84, y: 92, tone: 'lime' }
];

export default function AdhiFaceStage({ revealed = true }) {
  const wrapRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const canvasRef = useRef(null);
  const revealedRef = useRef(revealed);
  const assembleStartRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    revealedRef.current = revealed;
    if (revealed) {
      assembleStartRef.current = performance.now();
    } else {
      assembleStartRef.current = null;
    }
  }, [revealed]);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!bgCanvas || !canvas || !wrap) return;

    const bgCtx = bgCanvas.getContext('2d');
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = wrap.clientWidth || 400;
    let height = wrap.clientHeight || 460;

    let particles = [];
    let shards = [];
    let cutoutCanvas = null;
    let bgSettled = false;
    let lastW = 0;
    let lastH = 0;
    let rafId = null;
    let isVisible = true;
    const mouse = { x: -9999, y: -9999, active: false };

    const img = new Image();
    img.src = '/images/adhi_face.jpg';

    const buildShards = (w, h, sourceCanvas) => {
      const cols = 3;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      const list = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = c * cw;
          const y0 = r * ch;
          const x1 = (c + 1) * cw;
          const y1 = (r + 1) * ch;
          const pad = 10;
          const path = new Path2D();
          path.moveTo(x0 - pad, y0 - pad);
          path.lineTo(x0 + cw * 0.35, y0 - pad + ((r + c) % 2 ? 7 : -6));
          path.lineTo(x0 + cw * 0.7, y0 - pad + ((r * 2 + c) % 2 ? -7 : 6));
          path.lineTo(x1 + pad, y0 - pad);
          path.lineTo(x1 + pad + ((c + r) % 2 ? 6 : -5), y0 + ch * 0.5);
          path.lineTo(x1 + pad, y1 + pad);
          path.lineTo(x0 + cw * 0.65, y1 + pad + ((r + c) % 2 ? -6 : 7));
          path.lineTo(x0 + cw * 0.3, y1 + pad + ((r + c * 2) % 2 ? 6 : -6));
          path.lineTo(x0 - pad, y1 + pad);
          path.lineTo(x0 - pad + ((r + c) % 2 ? -6 : 6), y0 + ch * 0.48);
          path.closePath();

          // Pre-render each torn-paper shard once so the 1.5s animation runs at locked 60fps
          const shardCanvas = document.createElement('canvas');
          shardCanvas.width = w;
          shardCanvas.height = h;
          const sCtx = shardCanvas.getContext('2d');
          sCtx.save();
          sCtx.clip(path);
          sCtx.drawImage(sourceCanvas, 0, 0, w, h);
          sCtx.restore();

          const angle = ((r * cols + c) * 2.39996);
          const dist = 105 + ((r * 3 + c * 5) % 4) * 30;
          list.push({
            shardCanvas,
            cx: x0 + cw * 0.5,
            cy: y0 + ch * 0.5,
            sx: Math.cos(angle) * dist,
            sy: Math.sin(angle) * dist,
            rot: (((r * 3 + c) % 5) - 2) * 0.25,
            delay: ((r + c) % 4) * 0.055
          });
        }
      }
      return list;
    };

    const buildParticles = (force = false) => {
      width = wrap.clientWidth || 400;
      height = wrap.clientHeight || 460;
      if (!force && width === lastW && height === lastH && particles.length > 0) return;
      lastW = width;
      lastH = height;

      [bgCanvas, canvas].forEach((c) => {
        c.width = width * dpr;
        c.height = height * dpr;
        c.style.width = `${width}px`;
        c.style.height = `${height}px`;
      });
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!img.complete || !img.naturalWidth) return;

      // Fit portrait big & bold inside stage
      const scale = Math.min((width * 1.18) / img.naturalWidth, (height * 1.18) / img.naturalHeight);
      const drawW = Math.floor(img.naturalWidth * scale);
      const drawH = Math.floor(img.naturalHeight * scale);
      const offsetX = Math.floor((width - drawW) / 2);
      const offsetY = Math.floor((height - drawH) / 2);

      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const offCtx = off.getContext('2d');
      offCtx.fillStyle = '#ffffff';
      offCtx.fillRect(0, 0, width, height);
      offCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const imgFrame = offCtx.getImageData(0, 0, width, height);
      const imgData = imgFrame.data;

      // Flood-fill outer white background from borders so NO white card appears
      const visited = new Uint8Array(width * height);
      const stack = [];
      for (let x = 0; x < width; x++) {
        stack.push(x, (height - 1) * width + x);
      }
      for (let y = 0; y < height; y++) {
        stack.push(y * width, y * width + (width - 1));
      }
      while (stack.length > 0) {
        const p = stack.pop();
        if (visited[p]) continue;
        visited[p] = 1;
        const idx = p * 4;
        const b = (imgData[idx] + imgData[idx + 1] + imgData[idx + 2]) / 3;
        if (b > 228) {
          imgData[idx + 3] = 0; // transparent outer background
          const px = p % width;
          const py = (p - px) / width;
          if (px > 0 && !visited[p - 1]) stack.push(p - 1);
          if (px < width - 1 && !visited[p + 1]) stack.push(p + 1);
          if (py > 0 && !visited[p - width]) stack.push(p - width);
          if (py < height - 1 && !visited[p + width]) stack.push(p + width);
        }
      }

      // Soft bottom neck fade so portrait blends smoothly into dark bg
      const fadeStart = Math.floor(height * 0.8);
      for (let y = fadeStart; y < height; y++) {
        const t = 1 - (y - fadeStart) / Math.max(1, height - fadeStart);
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          imgData[idx + 3] = Math.floor(imgData[idx + 3] * t);
        }
      }

      // Store natural non-inverted cutout face for 1.5s torn-paper shard assembly
      offCtx.putImageData(imgFrame, 0, 0);
      cutoutCanvas = off;
      shards = buildShards(width, height, off);
      bgSettled = false; // Force redraw after resize / fullscreen toggle

      const nextParticles = [];
      const gap = 3; // Crisp 3px particle grid over the face
      const alreadyAssembled = revealedRef.current && assembleStartRef.current !== null && (performance.now() - assembleStartRef.current >= 1500);

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const idx = (y * width + x) * 4;
          const alpha = imgData[idx + 3];
          if (alpha < 40) continue;
          const brightness = (imgData[idx] + imgData[idx + 1] + imgData[idx + 2]) / 3;
          // Sample stipple ink dots on the face (dark hair, eyes, beard, contours)
          if (brightness < 215) {
            const darkness = 1 - brightness / 215; // 0..1
            const ang = ((x * 73 + y * 151) % 628) / 100;
            const dist = 85 + ((x * 31 + y * 17) % 135);
            const sx = Math.cos(ang) * dist;
            const sy = Math.sin(ang) * dist;
            nextParticles.push({
              ox: x,
              oy: y,
              sx,
              sy,
              phase: x * 0.035 + y * 0.025,
              x: alreadyAssembled ? x : x + sx,
              y: alreadyAssembled ? y : y + sy,
              vx: 0,
              vy: 0,
              size: 1.3 + darkness * 1.6,
              alpha: 0.5 + darkness * 0.5,
              isLime: brightness > 140 && brightness < 195
            });
          }
        }
      }
      particles = nextParticles;
      setLoaded(true);
    };

    const onResize = () => buildParticles(false);
    img.onload = () => buildParticles(true);
    if (img.complete && img.naturalWidth) buildParticles(true);
    window.addEventListener('resize', onResize);

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const onPointerLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    wrap.addEventListener('pointermove', onPointerMove);
    wrap.addEventListener('pointerleave', onPointerLeave);

    const radius = 55;
    const friction = 0.78;
    const ease = 0.14;

    const animate = (now = performance.now()) => {
      if (!isVisible) {
        rafId = null;
        return;
      }

      let particleAlpha = 1;
      let assembleInv = 0;
      if (cutoutCanvas) {
        if (!revealedRef.current) {
          bgSettled = false;
          bgCtx.clearRect(0, 0, width, height);
          particleAlpha = 0;
          assembleInv = 1;
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x = p.ox + p.sx;
            p.y = p.oy + p.sy;
            p.vx = 0;
            p.vy = 0;
          }
        } else {
          const start = assembleStartRef.current ?? now;
          const elapsed = reducedMotion ? 1500 : now - start;
          const tGlobal = Math.min(1, Math.max(0, elapsed / 1500));

          if (tGlobal < 1) {
            bgSettled = false;
            bgCtx.clearRect(0, 0, width, height);
            for (let i = 0; i < shards.length; i++) {
              const s = shards[i];
              const localT = Math.min(1, Math.max(0, (tGlobal - s.delay) / (1 - s.delay)));
              const eased = 1 - Math.pow(1 - localT, 3);
              const inv = 1 - eased;

              bgCtx.save();
              bgCtx.translate(s.cx + s.sx * inv, s.cy + s.sy * inv);
              bgCtx.rotate(s.rot * inv);
              bgCtx.translate(-s.cx, -s.cy);
              bgCtx.globalAlpha = 0.5 * Math.min(1, eased * 1.45);
              bgCtx.drawImage(s.shardCanvas, 0, 0, width, height);
              bgCtx.restore();
            }
            const dotEased = 1 - Math.pow(1 - tGlobal, 3);
            assembleInv = 1 - dotEased;
            particleAlpha = Math.min(1, tGlobal * 1.35);
          } else if (!bgSettled) {
            bgCtx.clearRect(0, 0, width, height);
            bgCtx.globalAlpha = 0.5;
            bgCtx.drawImage(cutoutCanvas, 0, 0, width, height);
            bgCtx.globalAlpha = 1;
            bgSettled = true;
          }
        }
      }

      ctx.clearRect(0, 0, width, height);
      if (particleAlpha <= 0) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      ctx.globalAlpha = particleAlpha;

      const idleT = reducedMotion ? 0 : now * 0.0018;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (assembleInv > 0) {
          p.x = p.ox + p.sx * assembleInv;
          p.y = p.oy + p.sy * assembleInv;
        } else {
          const targetX = p.ox + Math.sin(idleT + p.phase) * 0.85;
          const targetY = p.oy + Math.cos(idleT * 0.85 + p.phase) * 0.85;
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;

          if (mouse.active && distSq < radius * radius && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = (radius - dist) / radius;
            const angle = Math.atan2(dy, dx);
            const push = force * 2.2;
            p.vx += Math.cos(angle) * push;
            p.vy += Math.sin(angle) * push;
          }

          // Spring back cleanly to subtly breathing portrait pixel
          p.vx += (targetX - p.x) * ease;
          p.vy += (targetY - p.y) * ease;
          p.vx *= friction;
          p.vy *= friction;
          p.x += p.vx;
          p.y += p.vy;
        }

        ctx.fillStyle = `rgba(12, 13, 14, ${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      rafId = requestAnimationFrame(animate);
    };

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !rafId) rafId = requestAnimationFrame(animate);
        }, { threshold: 0.05 })
      : null;
    if (io) io.observe(wrap);

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener('resize', onResize);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className="adhi-face-stage">
      <canvas ref={bgCanvasRef} className="adhi-face-bg-canvas" aria-hidden="true" />
      <canvas ref={canvasRef} className="adhi-particle-canvas" />
      {!loaded && (
        <img src="/images/adhi_face.jpg" alt="ADHI KANNAN" className="adhi-face-img" />
      )}
      {EDGE_WORDS.map((w) => (
        <span
          key={w.text}
          className={`face-word tone-${w.tone}`}
          style={{ left: `${w.x}%`, top: `${w.y}%`, transform: 'translate(-50%, -50%)' }}
        >
          {w.text}
        </span>
      ))}
    </div>
  );
}
