'use client';

import Image from 'next/image';
import { ArrowLeft, CornerUpLeft, CornerUpRight, Undo2, ArrowUp, ChevronRight, RotateCcw, Volume2, VolumeX, Wind } from 'lucide-react';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { begin, directions, mazes, passages, play, scent, type Direction } from '@/lib/carrot-quest';
import Board from './Board';
import Treehouse from './Treehouse';

const arrows = { up: ArrowUp, down: Undo2, left: CornerUpLeft, right: CornerUpRight };
const commands = { up: 'Walk forward', down: 'Turn around', left: 'Turn left', right: 'Turn right' };
const openings = { up: 'ahead', down: 'behind', left: 'on the left', right: 'on the right' };
const keys: Record<string, Direction> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

function useChimes() {
  const audio = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(true);
  useEffect(() => () => { void audio.current?.close(); }, []);

  const prepare = useCallback(() => {
    if (!sound || !window.AudioContext) return;
    audio.current ??= new AudioContext();
    if (audio.current.state === 'suspended') void audio.current.resume();
  }, [sound]);

  const chime = useCallback((notes: number[]) => {
    const ctx = audio.current;
    if (!sound || !ctx) return;
    notes.forEach((frequency, i) => {
      const start = ctx.currentTime + i * .095;
      const tone = ctx.createOscillator();
      const volume = ctx.createGain();
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(.045, start + .012);
      volume.gain.exponentialRampToValueAtTime(.0001, start + .26);
      tone.connect(volume).connect(ctx.destination);
      tone.start(start);
      tone.stop(start + .27);
    });
  }, [sound]);

  return { sound, setSound, prepare, chime };
}

export default function CarrotQuest() {
  const [inside, setInside] = useState(false);
  const visited = useRef(false);
  const enter = useCallback(() => {
    visited.current = true;
    setInside(true);
  }, []);
  const [run, act] = useReducer(play, 0, begin);
  const { sound, setSound, prepare, chime } = useChimes();
  const maze = mazes[run.level];
  const won = run.cell === maze.carrot;
  const final = run.level === mazes.length - 1;
  const held = useRef<number | undefined>(undefined);
  const nextButton = useRef<HTMLButtonElement>(null);
  const forwardButton = useRef<HTMLButtonElement>(null);

  function release() {
    window.clearTimeout(held.current);
    held.current = undefined;
  }

  const repeatWalk = useCallback(() => {
    release();
    function step() {
      act('up');
      held.current = window.setTimeout(step, 285);
    }
    held.current = window.setTimeout(step, 500);
  }, []);

  useEffect(() => {
    if (!inside || won) return;
    function keyDown(event: KeyboardEvent) {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      const direction = keys[event.key.toLowerCase()];
      if (!direction) return;
      event.preventDefault();
      if (event.repeat) return;
      prepare();
      act(direction);
      if (direction === 'up') repeatWalk();
    }
    function keyUp(event: KeyboardEvent) {
      if (keys[event.key.toLowerCase()] === 'up') release();
    }
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', release);
    };
  }, [inside, won, prepare, repeatWalk]);

  useEffect(() => {
    if (won) nextButton.current?.focus({ preventScroll: true });
    else if (inside) forwardButton.current?.focus({ preventScroll: true });
  }, [inside, won]);

  const last = useRef(run);
  useEffect(() => {
    const previous = last.current;
    last.current = run;
    if (run === previous) return;
    if (won) chime([523, 659, 784, 1047]);
    else if (run.eaten.length > previous.eaten.length) chime([659, 880]);
    else if (run.hint.length > previous.hint.length) chime([392, 523]);
  }, [run, won, chime]);

  if (!inside) return <Treehouse enter={enter} returning={visited.current} />;
  const moves = passages(run);
  const hint = scent(run);
  const status = hint ? commands[hint] + '!' : moves.length === 1 && moves[0] === 'down'
    ? 'Turn around!' : run.blocked ? 'Try a turn!' : 'Find the carrot!';
  const total = run.previousLeaves + run.eaten.length;

  return (
    <div className="quest" onPointerDownCapture={prepare} onKeyDownCapture={prepare}>
      <div className="quest-stage">
        <Board run={run} move={act} />
        {won && (
          <section className="quest-finish" aria-label="Maze complete">
            <div className="garden-panel">
              <Image src="/carrot-quest/munch.webp" width={170} height={170} alt="Wilfred munching on his carrot" unoptimized />
              <h2>{final ? 'Five carrots for Wilfred!' : 'Wilfred found it!'}</h2>
              <p>{final ? `You collected ${total} of ${mazes.length * 3} lettuce leaves.`
                : `Maze ${run.level + 1} complete! ${run.eaten.length} of 3 leaves.`}</p>
              <button ref={nextButton} className="garden-button gold" onClick={() => {
                act('next');
                if (final) setInside(false);
              }}
                onKeyDown={event => { if (event.repeat) event.preventDefault(); }}>
                {final ? 'Back to the treehouse' : 'Next maze'} <ChevronRight />
              </button>
            </div>
          </section>
        )}
      </div>
      {!won && <section className="quest-panel" aria-label="Maze controls">
        <button className="garden-button soft quest-return" aria-label="Back to the treehouse"
          onClick={() => setInside(false)}><ArrowLeft /> <span>Treehouse</span></button>
        <div className="quest-info">
          <div className="quest-progress">
            <span>Maze {run.level + 1} of {mazes.length}</span>
            <span><Image src="/carrot-quest/lettuce.webp" alt="Lettuce" width={28} height={28} unoptimized /> {run.eaten.length}/3</span>
          </div>
          <h2>{status}</h2>
          <p>Tap the sides to turn. Tap the middle to walk.</p>
          <span className="sr-only" role="status">
            {`${status} Open paths ${moves.map(dir => openings[dir]).join(', ')}.`}
          </span>
        </div>
        <div className="quest-pad">
          {directions.map(dir => {
            const Arrow = arrows[dir];
            return (
              <button key={dir} className={hint === dir ? 'garden-button gold' : 'garden-button'} style={{ gridArea: dir }}
                ref={dir === 'up' ? forwardButton : null}
                aria-label={commands[dir]} title={commands[dir]}
                onPointerDown={event => {
                  if (!event.isPrimary || event.button !== 0) return;
                  // Keep a winning press from taking focus off the Next button.
                  event.preventDefault();
                  release();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  act(dir);
                  if (dir === 'up') repeatWalk();
                }}
                onLostPointerCapture={release}
                onPointerUp={release}
                onPointerCancel={release}
                onClick={event => { if (event.detail === 0) act(dir); }}>
                <Arrow strokeWidth={3.2} />
              </button>
            );
          })}
        </div>
        <button className="garden-button gold quest-sniff" onClick={() => act('sniff')}
            title="Guide Wilfred for three steps"><Wind aria-hidden="true" /> Sniff</button>
        <div className="quest-tools">
          <button className="garden-button soft" aria-label="Restart maze" title="Restart maze"
            onClick={() => { release(); act('restart'); }}><RotateCcw /></button>
          <button className="garden-button soft" aria-pressed={sound} aria-label="Sound"
            title={sound ? 'Mute sounds' : 'Turn on sounds'}
            onClick={() => setSound(!sound)}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </section>}
    </div>
  );
}
