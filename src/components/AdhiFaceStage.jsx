import { useEffect, useRef, useState } from 'react';

const EDGE_WORDS = [
  { text: 'BLENDER 3D', x: 14, y: 8, tone: 'lime' },
  { text: 'AFTER EFFECTS', x: 84, y: 8, tone: 'dark' },
  { text: 'CLAUDE AI', x: 14, y: 92, tone: 'blue' },
  { text: 'STAR EYE', x: 84, y: 92, tone: 'lime' }
];

export default function AdhiFaceStage() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = wrap.clientWidth || 360;
    let height = wrap.clientHeight || 360;

    let particles = [];
    let rafId = null;
    const mouse = { x: -9999, y: -9999, active: false };

    const img = new Image();
    img.src = '/images/adhi_face.jpg';

    const buildParticles = () => {
      width = wrap.clientWidth || 360;
      height = wrap.clientHeight || 360;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!img.complete || !img.naturalWidth) return;

      // Fit portrait cleanly inside stage with padding
      const scale = Math.min((width * 0.88) / img.naturalWidth, (height * 0.88) / img.naturalHeight);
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

      const imgData = offCtx.getImageData(0, 0, width, height).data;
      const nextParticles = [];
      const gap = 3; // High-density 3px grid for crystal-clear facial detail

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const idx = (y * width + x) * 4;
          const brightness = (imgData[idx] + imgData[idx + 1] + imgData[idx + 2]) / 3;
          // Sample only the stipple ink pixels (ignore white background)
          if (brightness < 215) {
            const darkness = 1 - brightness / 215; // 0..1
            nextParticles.push({
              ox: x,
              oy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              size: 1.15 + darkness * 1.45,
              alpha: 0.4 + darkness * 0.6
            });
          }
        }
      }
      particles = nextParticles;
      setLoaded(true);
    };

    img.onload = buildParticles;
    window.addEventListener('resize', buildParticles);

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

    const radius = 85;
    const friction = 0.84;
    const ease = 0.09;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const distSq = dx * dx + dy * dy;

        let displaced = 0;
        if (mouse.active && distSq < radius * radius && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (radius - dist) / radius;
          const angle = Math.atan2(dy, dx);
          const push = force * 9.5;
          p.vx += Math.cos(angle) * push;
          p.vy += Math.sin(angle) * push;
          displaced = force;
        }

        // Spring back cleanly to exact portrait pixel
        p.vx += (p.ox - p.x) * ease;
        p.vy += (p.oy - p.y) * ease;
        p.vx *= friction;
        p.vy *= friction;
        p.x += p.vx;
        p.y += p.vy;

        const moveAmt = Math.abs(p.x - p.ox) + Math.abs(p.y - p.oy);
        if (moveAmt > 3 || displaced > 0.25) {
          ctx.fillStyle = `rgba(200, 255, 0, ${Math.min(1, p.alpha + 0.2)})`;
        } else {
          ctx.fillStyle = `rgba(242, 242, 237, ${p.alpha})`;
        }
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', buildParticles);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className="adhi-face-stage">
      <div className="adhi-face-circle" />
      <img src="/images/adhi_face.jpg" alt="ADHI KANNAN" className="adhi-face-bg" draggable={false} />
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
