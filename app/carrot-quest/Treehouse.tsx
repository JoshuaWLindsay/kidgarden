import Image from 'next/image';
import { Hand, PawPrint } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

export default function Treehouse({ enter }: { enter: () => void }) {
  const [climbing, setClimbing] = useState(true);
  const [held, setHeld] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const pointer = useRef<number | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const entrance = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (held && !drag && !placed) entrance.current?.focus({ preventScroll: true });
  }, [held, drag, placed]);

  useEffect(() => {
    if (!placed) return;
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 720;
    const timer = window.setTimeout(enter, delay);
    return () => window.clearTimeout(timer);
  }, [placed, enter]);

  function position(event: PointerEvent) {
    const box = room.current!.getBoundingClientRect();
    return { x: 100 * (event.clientX - box.left) / box.width, y: 100 * (event.clientY - box.top) / box.height };
  }

  function drop(event: PointerEvent) {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    const { x, y } = position(event);
    setDrag(null);
    if (x > 51 && x < 100 && y > 38 && y <= 100) setPlaced(true);
  }

  return (
    <section className="quest-room" aria-label="Wilfred’s treehouse" onFocus={() => setClimbing(false)}>
      <div className="quest-table" ref={room}>
        <Image src="/carrot-quest/playroom.webp" alt="Wilfred’s open cage beside a colorful magnetic tile maze."
          width={1536} height={1024} priority unoptimized draggable={false} />
        <button className="quest-pet" aria-label="Pick up Wilfred" disabled={placed}
          data-carry={held} data-drag={!!drag}
          style={drag ? { left: drag.x + '%', top: drag.y + '%' } : undefined}
          onClick={() => setHeld(true)}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer.current = event.pointerId;
            setHeld(true);
          }}
          onPointerMove={event => {
            if (pointer.current === event.pointerId) setDrag(position(event));
          }}
          onPointerUp={drop} onPointerCancel={() => { pointer.current = null; setDrag(null); }}>
          <Image src={placed ? '/carrot-quest/back.webp' : '/carrot-quest/front.webp'} width={320} height={320}
            priority unoptimized draggable={false} alt="" />
        </button>
        <button ref={entrance} className="quest-entrance" disabled={!held || placed}
          aria-label="Put Wilfred in the maze" onClick={() => setPlaced(true)}>
          <PawPrint fill="currentColor" />
        </button>
      </div>
      <p role="status" className="quest-invite">
        {held ? <PawPrint /> : <Hand />}
        {placed ? 'Off we go!' : held ? 'Set him at the paw print.' : 'Pick up Wilfred!'}
      </p>
      {climbing && !held && (
        <div className="quest-climb" aria-hidden="true" onAnimationEnd={() => setClimbing(false)} />
      )}
    </section>
  );
}
