'use client';

import Image from 'next/image';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronRight, RotateCcw, Volume2, VolumeX, Wind } from 'lucide-react';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { begin, directions, mazes, play, type Direction } from '@/lib/carrot-quest';
import Board from './Board';

const arrows = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight };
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
  const [run, act] = useReducer(play, 0, begin);
  const { sound, setSound, prepare, chime } = useChimes();
  const maze = mazes[run.level];
  const won = run.cell === maze.carrot;
  const final = run.level === mazes.length - 1;
  const held = useRef<number | undefined>(undefined);
  const nextButton = useRef<HTMLButtonElement>(null);

  function release() {
    window.clearTimeout(held.current);
    held.current = undefined;
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (won || event.metaKey || event.altKey || event.ctrlKey) return;
      const direction = keys[event.key.toLowerCase()];
      if (!direction) return;
      event.preventDefault();
      prepare();
      act(direction);
    }
    window.addEventListener('keydown', keyDown);
    window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('blur', release);
    };
  }, [won, prepare]);

  useEffect(() => {
    if (won) nextButton.current?.focus({ preventScroll: true });
  }, [won]);

  const last = useRef(run);
  useEffect(() => {
    const previous = last.current;
    last.current = run;
    if (run === previous) return;
    if (won) chime([523, 659, 784, 1047]);
    else if (run.eaten.length > previous.eaten.length) chime([659, 880]);
    else if (run.hint.length > previous.hint.length) chime([392, 523]);
  }, [run, won, chime]);

  const moves = directions.filter(dir => maze.paths[run.cell][dir] !== undefined);
  const status = run.blocked ? 'Try a turn!' : run.hint.length
    ? 'Follow the dots!' : 'Find the carrot!';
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
              <button ref={nextButton} className="garden-button gold" onClick={() => act('next')}
                onKeyDown={event => { if (event.repeat) event.preventDefault(); }}>
                {final ? 'Play again' : 'Next maze'} <ChevronRight />
              </button>
            </div>
          </section>
        )}
      </div>
      <section className="garden-panel quest-panel" aria-label="Maze controls">
        <div className="quest-info">
          <div className="quest-progress">
            <span>Maze {run.level + 1} of {mazes.length}</span>
            <span><Image src="/carrot-quest/lettuce.webp" alt="Lettuce" width={28} height={28} unoptimized /> {run.eaten.length}/3</span>
          </div>
          <h2>{won ? 'Crunch, crunch!' : status}</h2>
          <p>Swipe or use the arrows to guide Wilfred.</p>
          <span className="sr-only" role="status">
            {won ? 'Wilfred found the carrot.' : `${status} Row ${Math.floor(run.cell / maze.columns) + 1}, column ${run.cell % maze.columns + 1}. Go ${moves.join(' or ')}.`}
          </span>
        </div>
        <div className="quest-pad">
          {directions.map(dir => {
            const Arrow = arrows[dir];
            return (
              <button key={dir} className="garden-button" style={{ gridArea: dir }}
                aria-label={`Move ${dir}`} disabled={won}
                onPointerDown={event => {
                  if (!event.isPrimary || event.button !== 0) return;
                  // Keep a winning press from taking focus off the Next button.
                  event.preventDefault();
                  release();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  act(dir);
                  // Wait longer before the first repeat so a slow tap is one step.
                  const repeat = () => {
                    act(dir);
                    held.current = window.setTimeout(repeat, 240);
                  };
                  held.current = window.setTimeout(repeat, 500);
                }}
                onLostPointerCapture={release}
                onPointerUp={release}
                onPointerCancel={release}
                onClick={event => { if (event.detail === 0) act(dir); }}>
                <Arrow strokeWidth={3.2} />
              </button>
            );
          })}
          <Image src="/carrot-quest/front.webp" alt="" width={62} height={62} unoptimized />
        </div>
        <div className="quest-tools">
          <button className="garden-button gold" disabled={won} onClick={() => act('sniff')}
            title="Show the next three steps"><Wind aria-hidden="true" /> Sniff</button>
          <button className="garden-button soft" aria-label="Restart maze" title="Restart maze"
            onClick={() => { release(); act('restart'); }}><RotateCcw /></button>
          <button className="garden-button soft" aria-pressed={sound} aria-label="Sound"
            title={sound ? 'Mute sounds' : 'Turn on sounds'}
            onClick={() => setSound(!sound)}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </section>
    </div>
  );
}
