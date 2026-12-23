import { useEffect, useRef } from 'react';
import { type Direction, type Run } from '@/lib/carrot-quest';
import { useGardenWorld } from '@/components/GardenWorld';
import { createScene, pose } from './scene';

function loadImage(name: string) {
  const image = new Image();
  image.src = '/carrot-quest/' + name + '.webp';
  return image;
}

export default function Board({ run, move }: { run: Run; move: (direction: Direction) => void }) {
  const { night, still, christmas } = useGardenWorld();
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<((next: Run) => void) | null>(null);
  const current = useRef(run);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const node = canvas.current!;
    const ctx = node.getContext('2d')!;
    const art = {
      back: loadImage('back'), treehouse: loadImage(`${christmas ? 'christmas-' : ''}treehouse${night ? '-night' : ''}`),
      carrot: loadImage('carrot'), lettuce: loadImage('lettuce'),
    };
    const draw = createScene(ctx, art);
    let frame = 0;
    function paint() {
      draw(current.current, pose(current.current));
    }
    function resize() {
      const ratio = Math.min(Math.max(1.5, window.devicePixelRatio), 1440 / node.clientWidth, 1100 / node.clientHeight);
      node.width = Math.max(1, Math.round(node.clientWidth * ratio));
      node.height = Math.max(1, Math.round(node.clientHeight * ratio));
      paint();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    for (const image of Object.values(art)) image.onload = paint;
    resize();

    update.current = next => {
      const last = current.current;
      const from = pose(last), to = pose(next);
      const distance = Math.hypot(to.x - from.x, to.z - from.z);
      let angle = to.angle - from.angle;
      if (angle > Math.PI) angle -= Math.PI * 2;
      if (angle < -Math.PI) angle += Math.PI * 2;
      if (!angle && !distance && next.level === last.level) {
        // Restarting at the entrance puts eaten lettuce back without moving.
        if (next.eaten !== last.eaten) draw(next, to);
        return;
      }
      cancelAnimationFrame(frame);
      if (still || last.level !== next.level || distance > 1 || (distance && angle)) {
        draw(next, to);
        return;
      }
      const start = performance.now();
      function animate(now: number) {
        // A busy page can deliver a frame time from before the move started.
        const t = Math.max(0, Math.min(1, (now - start) / (Math.abs(angle) === Math.PI ? 330 : 215)));
        const blend = t * t * (3 - 2 * t);
        const camera = {
          x: from.x + (to.x - from.x) * blend, z: from.z + (to.z - from.z) * blend,
          angle: from.angle + angle * blend,
        };
        draw(t < .6 ? last : next, camera, distance * Math.sin(t * Math.PI * 2), Math.sign(angle) * Math.sin(t * Math.PI));
        if (t < 1) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    };
    return () => {
      update.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const image of Object.values(art)) image.onload = null;
    };
  }, [night, still, christmas]);

  useEffect(() => {
    update.current?.(run);
    current.current = run;
  }, [run]);

  return (
    <canvas className="quest-board" ref={canvas} role="img"
      aria-label="Looking over Wilfred’s ears. Tap the sides to turn or the middle to walk."
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerUp={event => {
        const touch = drag.current;
        if (!touch || touch.id !== event.pointerId) return;
        drag.current = null;
        const dx = event.clientX - touch.x, dy = event.clientY - touch.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= 24) {
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
          else move(dy > 0 ? 'down' : 'up');
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        const fraction = (touch.x - box.left) / box.width;
        move(fraction < .28 ? 'left' : fraction > .72 ? 'right' : 'up');
      }}
      onPointerCancel={() => { drag.current = null; }}
      // Stop a winning tap's follow-up click from pressing the Next button.
      onTouchEnd={event => event.preventDefault()}
    />
  );
}
