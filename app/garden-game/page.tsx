'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import GardenPage from '@/components/GardenPage';
import GameIntro from '@/components/GameIntro';
import { drawSprite, loadSprite } from '@/lib/game-art';

const width = 800;
const height = 600;
const frogY = height - 60;
const flyCount = 24;

export default function FrogInvaders() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [score, setScore] = useState(0);
  const frogX = useRef(width / 2);
  const tongue = useRef<{ x: number; y: number } | null>(null);

  function move(x: number) {
    frogX.current = Math.max(20, Math.min(width - 20, x));
  }

  function catchFly() {
    if (!tongue.current) tongue.current = { x: frogX.current, y: frogY };
  }

  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const frog = loadSprite('frog');
    const fly = loadSprite('fly');
    frogX.current = width / 2;
    tongue.current = null;
    const flies = Array.from({ length: flyCount }, (_, i) => ({
      x: 70 + (i % 8) * 60,
      y: 70 + Math.floor(i / 8) * 60,
    }));
    let direction = 1;
    let frame: number;

    function onKey(event: KeyboardEvent) {
      if (event.code === 'ArrowLeft') move(frogX.current - 20);
      else if (event.code === 'ArrowRight') move(frogX.current + 20);
      else if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) catchFly();
      else return;
      event.preventDefault();
    }

    function step() {
      const shot = tongue.current;
      if (shot) {
        shot.y -= 15;
        const hit = flies.findIndex(f => Math.abs(f.x - shot.x) < 25 && shot.y < f.y + 20);
        if (hit !== -1) {
          flies.splice(hit, 1);
          setScore(flyCount - flies.length);
        }
        if (hit !== -1 || shot.y <= 0) tongue.current = null;
      }
      for (const f of flies) f.x += direction;
      if (flies.some(f => f.x <= 20 || f.x >= width - 20)) {
        direction *= -1;
        for (const f of flies) f.y += 20;
      }
    }

    // Keep the original 60 Hz movement speed on high refresh-rate screens.
    let last = performance.now();
    let elapsed = 0;
    const draw = (now: number) => {
      elapsed += Math.min(50, now - last);
      last = now;
      while (elapsed >= 1000 / 60) {
        step();
        elapsed -= 1000 / 60;
        if (!flies.length || flies.some(f => f.y + 20 >= frogY)) {
          setPhase('finished');
          return;
        }
      }

      ctx.clearRect(0, 0, width, height);
      const shot = tongue.current;
      if (shot) {
        ctx.beginPath();
        ctx.moveTo(frogX.current, frogY + 10);
        ctx.lineTo(shot.x, shot.y);
        ctx.strokeStyle = '#ff7792';
        ctx.lineCap = 'round';
        ctx.lineWidth = 10;
        ctx.stroke();
      }
      drawSprite(ctx, frog, frogX.current, frogY + 17, 68, '#a4df48');
      for (const f of flies) drawSprite(ctx, fly, f.x, f.y, 48, '#21354a');
      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
  }, [phase]);

  const idle = phase === 'idle';
  return (
    <GardenPage title="Frog Invaders">
      {phase === 'playing' ? (
        <section className="garden-panel arcade frog">
          <div className="game-stats"><span>Caught {score} of {flyCount} flies</span></div>
          <canvas ref={canvasRef} width={width} height={height}
            aria-label="Tap the pond to move the frog and catch a fly"
            onPointerDown={event => {
              const bounds = event.currentTarget.getBoundingClientRect();
              move((event.clientX - bounds.left) * width / bounds.width);
              catchFly();
            }}
          />
          {/* Keep focus off clicked buttons so Space still works as a game key. */}
          <div className="game-controls" onMouseDown={event => event.preventDefault()}>
            <button className="garden-button" aria-label="Move left" onClick={() => move(frogX.current - 20)}><ArrowLeft /></button>
            <button className="garden-button gold" onClick={catchFly}>Catch</button>
            <button className="garden-button" aria-label="Move right" onClick={() => move(frogX.current + 20)}><ArrowRight /></button>
          </div>
        </section>
      ) : (
        <GameIntro game="garden-game"
          title={idle ? 'Catch the flies!' : score === flyCount ? 'You cleared the pond!' : 'The flies landed!'}
          instructions={idle
            ? 'Tap the pond to aim and catch flies before they reach the frog. Or move with the arrow keys and press Space to catch.'
            : `You caught ${score} of ${flyCount} flies.`}>
          <button className="garden-button gold" onClick={() => { setScore(0); setPhase('playing'); }}>
            {idle ? 'Start game' : 'Play again'}
          </button>
        </GameIntro>
      )}
    </GardenPage>
  );
}
