import { useRef, useState } from 'react';

const FLOATING_WORDS = [
  { text: 'BLENDER 3D', x: 14, y: 18, depth: 24, tone: 'lime' },
  { text: 'AFTER EFFECTS', x: 68, y: 14, depth: 30, tone: 'dark' },
  { text: 'CLAUDE AI', x: 8, y: 48, depth: 20, tone: 'blue' },
  { text: 'STAR EYE', x: 74, y: 44, depth: 28, tone: 'lime' },
  { text: 'VENOM', x: 18, y: 78, depth: 26, tone: 'dark' },
  { text: 'MOTION VFX', x: 66, y: 76, depth: 22, tone: 'blue' },
  { text: 'AI ARCHITECT', x: 42, y: 10, depth: 18, tone: 'dark' },
  { text: 'ADHI KANNAN', x: 44, y: 86, depth: 32, tone: 'lime' }
];

export default function AdhiFaceStage() {
  const stageRef = useRef(null);
  const [cursor, setCursor] = useState({ nx: 0, ny: 0, px: 50, py: 50, hovering: false });

  const handleMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const nx = (px / 100) * 2 - 1;
    const ny = (py / 100) * 2 - 1;
    setCursor({ nx, ny, px, py, hovering: true });
  };

  const handleLeave = () => {
    setCursor({ nx: 0, ny: 0, px: 50, py: 50, hovering: false });
  };

  const faceStyle = {
    transform: cursor.hovering
      ? `translate(${cursor.nx * 10}px, ${cursor.ny * 8}px) scale(1.05) rotate(${cursor.nx * 2}deg)`
      : 'translate(0px, 0px) scale(1) rotate(0deg)'
  };

  return (
    <div
      ref={stageRef}
      className="adhi-face-stage"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="adhi-face-circle" />

      <img
        src="/images/adhi_face.jpg"
        alt="ADHI KANNAN Portrait"
        className="adhi-face-img"
        style={faceStyle}
        draggable={false}
      />

      {FLOATING_WORDS.map((w) => {
        const dx = w.x - cursor.px;
        const dy = w.y - cursor.py;
        const dist = Math.hypot(dx, dy) || 1;
        const repel = cursor.hovering && dist < 42 ? (42 - dist) * 0.9 : 0;
        const tx = cursor.hovering ? (dx / dist) * repel + cursor.nx * w.depth : 0;
        const ty = cursor.hovering ? (dy / dist) * repel + cursor.ny * w.depth : 0;
        const rot = cursor.hovering ? (dx / dist) * 6 : 0;

        return (
          <span
            key={w.text}
            className={`face-word tone-${w.tone}`}
            style={{
              left: `${w.x}%`,
              top: `${w.y}%`,
              transform: `translate(-50%, -50%) translate(${tx}px, ${ty}px) rotate(${rot}deg)`
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
}
