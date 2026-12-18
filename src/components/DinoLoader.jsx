import { useEffect, useRef, useState } from 'react';

export default function DinoLoader({ onComplete }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const W = 720;
    const H = 260;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Strip black background from ADHI head image into an offscreen canvas
    const headCanvas = document.createElement('canvas');
    let headReady = false;
    const headImg = new Image();
    headImg.src = '/images/adhi_dino_head.jpg';
    headImg.onload = () => {
      const size = 128;
      headCanvas.width = size;
      headCanvas.height = size;
      const hCtx = headCanvas.getContext('2d');
      const scale = Math.min(size / headImg.naturalWidth, size / headImg.naturalHeight);
      const dw = headImg.naturalWidth * scale;
      const dh = headImg.naturalHeight * scale;
      const dx = (size - dw) / 2;
      const dy = (size - dh) / 2;
      hCtx.drawImage(headImg, dx, dy, dw, dh);

      const imgData = hCtx.getImageData(0, 0, size, size);
      const d = imgData.data;
      // Flood-fill / edge-connected near-black removal so dark hair stays intact
      const visited = new Uint8Array(size * size);
      const queue = [];
      for (let x = 0; x < size; x++) {
        queue.push(x, (size - 1) * size + x);
      }
      for (let y = 0; y < size; y++) {
        queue.push(y * size, y * size + (size - 1));
      }
      while (queue.length > 0) {
        const p = queue.pop();
        if (visited[p]) continue;
        visited[p] = 1;
        const idx = p * 4;
        const lum = (d[idx] + d[idx + 1] + d[idx + 2]) / 3;
        if (lum < 26) {
          d[idx + 3] = 0;
          const px = p % size;
          const py = Math.floor(p / size);
          if (px > 0) queue.push(p - 1);
          if (px < size - 1) queue.push(p + 1);
          if (py > 0) queue.push(p - size);
          if (py < size - 1) queue.push(p + size);
        }
      }
      hCtx.putImageData(imgData, 0, 0);
      headReady = true;
    };

    const groundY = 205;
    let dinoY = groundY;
    let dinoVy = 0;
    let isJumping = false;
    let legFrame = 0;
    let frameCount = 0;
    let currentScore = 0;
    let finished = false;
    let rafId = null;

    const cacti = [
      { x: 460, w: 18, h: 30 },
      { x: 780, w: 20, h: 34 }
    ];

    const dots = Array.from({ length: 24 }, (_, i) => ({
      x: i * 34 + (i % 3) * 8,
      y: groundY + 6 + (i % 3) * 4,
      w: (i % 2) + 2
    }));

    const triggerJump = () => {
      if (!isJumping && !finished) {
        dinoVy = -12.5;
        isJumping = true;
      }
    };

    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('pointerdown', triggerJump);

    // Draw pixelated Chrome T-Rex body (neck up to shoulder, tail, arms, alternating legs)
    const drawDinoBody = (x, y, frame) => {
      ctx.fillStyle = '#f2f2ed';
      // Tail
      ctx.fillRect(x - 24, y - 34, 8, 12);
      ctx.fillRect(x - 18, y - 28, 10, 14);
      // Torso
      ctx.fillRect(x - 10, y - 38, 26, 24);
      ctx.fillRect(x - 4, y - 46, 20, 12);
      // Neck (where ADHI's head attaches)
      ctx.fillRect(x + 4, y - 54, 14, 10);
      // Tiny T-Rex Arm
      ctx.fillRect(x + 16, y - 34, 8, 4);
      ctx.fillRect(x + 22, y - 34, 3, 7);

      // Alternating Running Legs
      if (isJumping) {
        ctx.fillRect(x - 4, y - 14, 6, 14);
        ctx.fillRect(x + 8, y - 14, 6, 14);
      } else if (frame === 0) {
        ctx.fillRect(x - 4, y - 14, 6, 14);
        ctx.fillRect(x - 4, y - 2, 9, 3);
        ctx.fillRect(x + 8, y - 14, 6, 8);
      } else {
        ctx.fillRect(x - 4, y - 14, 6, 8);
        ctx.fillRect(x + 8, y - 14, 6, 14);
        ctx.fillRect(x + 8, y - 2, 9, 3);
      }

      // ADHI's Face as the Dino Head
      if (headReady) {
        const bob = isJumping ? 0 : frame === 0 ? -1 : 1;
        ctx.drawImage(headCanvas, x - 12, y - 106 + bob, 56, 56);
      }
    };

    const drawCactus = (c) => {
      ctx.fillStyle = '#c8ff00';
      // Main stem
      ctx.fillRect(c.x + c.w * 0.35, groundY - c.h, c.w * 0.3, c.h);
      // Left arm
      ctx.fillRect(c.x, groundY - c.h * 0.72, c.w * 0.35, c.h * 0.14);
      ctx.fillRect(c.x, groundY - c.h * 0.9, c.w * 0.2, c.h * 0.25);
      // Right arm
      ctx.fillRect(c.x + c.w * 0.65, groundY - c.h * 0.6, c.w * 0.35, c.h * 0.14);
      ctx.fillRect(c.x + c.w * 0.8, groundY - c.h * 0.82, c.w * 0.2, c.h * 0.28);
    };

    const tick = () => {
      frameCount++;
      ctx.clearRect(0, 0, W, H);

      // Ground line
      ctx.fillStyle = '#3a3d45';
      ctx.fillRect(0, groundY, W, 2);

      // Ground pebbles
      ctx.fillStyle = '#5a5f6b';
      for (const dot of dots) {
        dot.x -= 4.5;
        if (dot.x < -10) dot.x = W + 10;
        ctx.fillRect(dot.x, dot.y, dot.w, 2);
      }

      // Auto-jump before hitting cactus (easy wide spacing)
      const dinoX = 95;
      for (const c of cacti) {
        c.x -= 4.5;
        if (c.x < -40) c.x = W + 220 + Math.random() * 140;
        if (!isJumping && c.x - dinoX > 20 && c.x - dinoX < 105) {
          triggerJump();
        }
        drawCactus(c);
      }

      // Jump physics (smooth floaty jump)
      if (isJumping) {
        dinoY += dinoVy;
        dinoVy += 0.55;
        if (dinoY >= groundY) {
          dinoY = groundY;
          dinoVy = 0;
          isJumping = false;
        }
      }

      if (frameCount % 6 === 0) legFrame = 1 - legFrame;
      drawDinoBody(dinoX, dinoY, legFrame);

      // Progress score smoothly to 100
      if (!finished && frameCount % 2 === 0) {
        currentScore = Math.min(100, currentScore + 1);
        setScore(currentScore);
        if (currentScore >= 100) {
          finished = true;
          setExiting(true);
          setTimeout(() => {
            onComplete?.();
          }, 550);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', triggerJump);
    };
  }, [onComplete]);

  return (
    <div className={`dino-loader-overlay ${exiting ? 'is-exiting' : ''}`}>
      <div className="dino-loader-box">
        <div className="dino-hud-top">
          <span className="dino-label">ADHI DINO RUN // INITIALIZING STAR EYE</span>
          <span className="dino-score">
            HI 00100 &nbsp; {String(score).padStart(5, '0')}
          </span>
        </div>

        <canvas ref={canvasRef} className="dino-canvas" />

        <div className="dino-progress-bar">
          <div className="dino-progress-fill" style={{ width: `${score}%` }} />
        </div>
        <div className="dino-hint">SPACE / TAP TO JUMP • ENTERING AT 100</div>
      </div>
    </div>
  );
}
