import Image from 'next/image';
import Ornament from '@/components/Ornament';
import Link from 'next/link';
import { Gamepad2, Hand, House, PawPrint, Sprout } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useGardenWorld } from '@/components/GardenWorld';

export default function Treehouse({ enter, returning }: { enter: () => void; returning: boolean }) {
  const { still } = useGardenWorld();
  const [climbing, setClimbing] = useState(!returning);
  const [held, setHeld] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const pet = useRef<HTMLButtonElement>(null);
  const entrance = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (held && !drag && !placed && pointer.current === null) entrance.current?.focus({ preventScroll: true });
  }, [held, drag, placed]);

  useEffect(() => {
    if (!placed) return;
    const timer = window.setTimeout(enter, still ? 0 : 750);
    return () => window.clearTimeout(timer);
  }, [placed, enter, still]);

  function putBack() {
    pointer.current = null;
    setHeld(false);
    setDrag(null);
    pet.current?.focus({ preventScroll: true });
  }

  function drop(event: PointerEvent) {
    const start = pointer.current;
    if (event.pointerId !== start?.id) return;
    pointer.current = null;
    const target = entrance.current!.getBoundingClientRect();
    setDrag(null);
    if (event.clientX >= target.left && event.clientX <= target.right
      && event.clientY >= target.top && event.clientY <= target.bottom) setPlaced(true);
    else if (drag || Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 8) putBack();
    else entrance.current?.focus({ preventScroll: true });
  }

  return (
    <section className="quest-room" aria-label="Wilfred’s treehouse" onFocus={() => setClimbing(false)}
      onKeyDown={event => { if (event.key === 'Escape' && held && !placed) putBack(); }}>
      <div className="quest-table treehouse-interior" data-placed={placed}>
        <div className="quest-cage treehouse-prop">
          <Image src="/carrot-quest/cage.webp" alt="Wilfred’s open cage" width={915} height={582}
            priority unoptimized draggable={false} />
          {!held && <Ornament color="red" />}
          {held && !placed && <button aria-label="Return Wilfred to his cage" onClick={putBack} />}
        </div>
        <button ref={pet} className="quest-pet" aria-label="Pick up Wilfred" disabled={placed}
          data-carry={held} data-drag={!!drag}
          style={drag ? { left: drag.x, top: drag.y } : undefined}
          onClick={event => { if (!event.detail) setHeld(true); }}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || pointer.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            setHeld(true);
          }}
          onPointerMove={event => {
            const start = pointer.current;
            if (start?.id !== event.pointerId) return;
            if (!drag && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) return;
            setDrag({ x: event.clientX, y: event.clientY });
          }}
          onPointerUp={drop} onPointerCancel={putBack}>
          <Image src={placed ? '/carrot-quest/back.webp' : '/carrot-quest/front.webp'} width={320} height={320}
            priority unoptimized draggable={false} alt="" />
        </button>
        <button ref={entrance} className="quest-entrance treehouse-prop" disabled={!held || placed}
          aria-label="Put Wilfred in the maze" onClick={() => setPlaced(true)}>
          <Image src="/carrot-quest/tiles.webp" alt="" width={859} height={546} priority unoptimized draggable={false} />
          {held && !placed && <span><PawPrint fill="currentColor" /></span>}
        </button>
      </div>
      <nav className="quest-nav" aria-label="Leave the treehouse">
        <Link href="/" aria-label="Kid Garden home"><House fill="#acd36b" /><span>Kid Garden</span></Link>
        <Link href="/wilfreds-garden"><Sprout /> Grow snacks</Link>
        <Link href="/games" aria-label="All activities"><Gamepad2 fill="#d9cbff" /></Link>
      </nav>
      <p role="status" className="quest-invite">
        {held ? <PawPrint /> : <Hand />}
        {placed ? 'Off we go!' : held ? 'Set him at the paw print.' : 'Pick up Wilfred!'}
      </p>
      {climbing && !held && !still && (
        <div className="quest-climb" aria-hidden="true" onAnimationEnd={() => setClimbing(false)} />
      )}
    </section>
  );
}
