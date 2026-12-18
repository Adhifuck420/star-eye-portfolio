import { useEffect, useRef, useState } from 'react';

export default function DinoLoader({ onComplete }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const W = 820;
    const H = 260;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Strip black background from ADHI head image cleanly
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
      hCtx.drawImage(headImg, (size - dw) / 2, (size - dh) / 2, dw, dh);

      const imgData = hCtx.getImageData(0, 0, size, size);
      const d = imgData.data;
      const visited = new Uint8Array(size * size);
      const queue = [];
      for (let x = 0; x < size; x++) queue.push(x, (size - 1) * size + x);
      for (let y = 0; y < size; y++) queue.push(y * size, y * size + (size - 1));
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

    const groundY = 212;
    let dinoY = groundY;
    let dinoVy = 0;
    let isJumping = false;
    let legFrame = 0;
    let wingFrame = 0;
    let frameCount = 0;
    let currentScore = 0;
    let finished = false;
    let rafId = null;
    const startTime = performance.now();
    const RUN_DURATION_MS = 9400; // 9.4s run + 0.6s fade = 10s total into Hero page

    // Obstacles: early trees/cacti -> later flying crows/pterodactyls
    const obstacles = [
      { kind: 'cactus', x: 460, w: 20, h: 42 },
      { kind: 'cactus', x: 740, w: 28, h: 48 },
      { kind: 'crow', x: 1080, y: groundY - 62, w: 36, h: 22 }
    ];

    const clouds = [
      { x: 180, y: 55, w: 46 },
      { x: 480, y: 38, w: 58 },
      { x: 720, y: 72, w: 40 }
    ];

    const dots = Array.from({ length: 28 }, (_, i) => ({
      x: i * 32 + (i % 3) * 6,
      y: groundY + 6 + (i % 3) * 4,
      w: (i % 2) + 2
    }));

    const triggerJump = () => {
      if (!isJumping && !finished) {
        dinoVy = -12;
        isJumping = true;
      }
    };

    const drawCloud = (c) => {
      ctx.fillStyle = '#2a2d34';
      ctx.fillRect(c.x, c.y, c.w, 8);
      ctx.fillRect(c.x + 8, c.y - 6, c.w - 16, 6);
    };

    const drawDinoBody = (x, y, frame) => {
      ctx.fillStyle = '#f2f2ed';
      // Tail
      ctx.fillRect(x - 24, y - 34, 8, 12);
      ctx.fillRect(x - 18, y - 28, 10, 14);
      // Torso
      ctx.fillRect(x - 10, y - 38, 26, 24);
      ctx.fillRect(x - 4, y - 46, 20, 12);
      // Neck
      ctx.fillRect(x + 4, y - 54, 14, 10);
      // Tiny T-Rex Arm
      ctx.fillRect(x + 16, y - 34, 8, 4);
      ctx.fillRect(x + 22, y - 34, 3, 7);

      // Running Legs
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

      // ADHI's smiling face as Dino head
      if (headReady) {
        const bob = isJumping ? 0 : frame === 0 ? -1 : 1;
        ctx.drawImage(headCanvas, x - 12, y - 106 + bob, 56, 56);
      }
    };

    const drawCactus = (c) => {
      ctx.fillStyle = '#c8ff00';
      ctx.fillRect(c.x + c.w * 0.35, groundY - c.h, c.w * 0.3, c.h);
      ctx.fillRect(c.x, groundY - c.h * 0.72, c.w * 0.35, c.h * 0.14);
      ctx.fillRect(c.x, groundY - c.h * 0.9, c.w * 0.2, c.h * 0.25);
      ctx.fillRect(c.x + c.w * 0.65, groundY - c.h * 0.6, c.w * 0.35, c.h * 0.14);
      ctx.fillRect(c.x + c.w * 0.8, groundY - c.h * 0.82, c.w * 0.2, c.h * 0.28);
    };

    const drawCrow = (c, flap) => {
      ctx.fillStyle = '#f2f2ed';
      // Beak + Head
      ctx.fillRect(c.x, c.y + 6, 10, 6);
      ctx.fillRect(c.x + 8, c.y + 4, 10, 8);
      // Body + Tail
      ctx.fillRect(c.x + 16, c.y + 6, 16, 8);
      ctx.fillRect(c.x + 30, c.y + 4, 6, 4);
      // Flapping Wings
      if (flap === 0) {
        ctx.fillRect(c.x + 14, c.y - 8, 10, 14);
      } else {
        ctx.fillRect(c.x + 14, c.y + 12, 10, 12);
      }
    };

    const tick = () => {
      frameCount++;
      ctx.clearRect(0, 0, W, H);

      // Slow-to-fast speed curve as score climbs from 0 -> 100
      const progress = currentScore / 100;
      const speed = 4.2 + progress * 6.8;

      // Clouds
      for (const cl of clouds) {
        cl.x -= speed * 0.22;
        if (cl.x < -70) cl.x = W + 40;
        drawCloud(cl);
      }

      // Horizon line
      ctx.fillStyle = '#5a5f6b';
      ctx.fillRect(0, groundY, W, 2);

      // Ground pebbles
      for (const dot of dots) {
        dot.x -= speed;
        if (dot.x < -10) dot.x = W + 10;
        ctx.fillRect(dot.x, dot.y, dot.w, 2);
      }

      const dinoX = 95;
      for (const obs of obstacles) {
        obs.x -= speed;
        if (obs.x < -60) {
          obs.x = W + 140 + Math.random() * 140;
          // Transition from trees (cactus) to flying crows after score 45
          if (currentScore >= 45 && Math.random() > 0.35) {
            obs.kind = 'crow';
            obs.y = Math.random() > 0.5 ? groundY - 46 : groundY - 92;
            obs.w = 36;
            obs.h = 22;
          } else {
            obs.kind = 'cactus';
            obs.w = 22;
            obs.h = 40 + Math.floor(Math.random() * 12);
          }
        }

        // Self-playing auto-jump over cacti and low crows
        const jumpWindow = 50 + speed * 7;
        if (!isJumping && obs.x - dinoX > 20 && obs.x - dinoX < jumpWindow) {
          if (obs.kind === 'cactus' || (obs.kind === 'crow' && obs.y > groundY - 70)) {
            triggerJump();
          }
        }

        if (obs.kind === 'cactus') drawCactus(obs);
        else drawCrow(obs, wingFrame);
      }

      // Jump physics
      if (isJumping) {
        dinoY += dinoVy;
        dinoVy += 0.72;
        if (dinoY >= groundY) {
          dinoY = groundY;
          dinoVy = 0;
          isJumping = false;
        }
      }

      const strideInterval = Math.max(3, Math.round(7 - progress * 4));
      if (frameCount % strideInterval === 0) legFrame = 1 - legFrame;
      if (frameCount % 8 === 0) wingFrame = 1 - wingFrame;

      drawDinoBody(dinoX, dinoY, legFrame);

      // Time-synced self-play score: smoothly reaches 100 in ~9.4s, then 0.6s fade -> 10s total
      if (!finished) {
        const elapsed = performance.now() - startTime;
        const nextScore = Math.min(100, Math.floor((elapsed / RUN_DURATION_MS) * 100));
        if (nextScore !== currentScore) {
          currentScore = nextScore;
          setScore(currentScore);
        }
        if (elapsed >= RUN_DURATION_MS) {
          currentScore = 100;
          setScore(100);
          finished = true;
          setExiting(true);
          setTimeout(() => onComplete?.(), 550);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <div className={`dino-loader-overlay ${exiting ? 'is-exiting' : ''}`}>
      <div className="dino-chrome-stage">
        <div className="dino-hud-top">
          <span className="dino-score">
            HI 00100 &nbsp; {String(score).padStart(5, '0')}
          </span>
        </div>
        <canvas ref={canvasRef} className="dino-canvas-clean" />
      </div>
    </div>
  );
}
