import { memo, useRef } from 'react';
import { directions, mazes, type Direction, type Maze, type Run } from '@/lib/carrot-quest';

const stepX = 100;
const stepY = 86;
const palette = ['#e33551', '#009f9a', '#ee8500', '#3674db', '#9e47cd', '#70ae19'];

function point(maze: Maze, cell: number) {
  return { x: (cell % maze.columns + .5) * stepX, y: (Math.floor(cell / maze.columns) + .5) * stepY - 12 };
}

function TileShapes() {
  return (
    <defs>
      <linearGradient id="maple" x2=".25" y2="1">
        <stop stopColor="#ffc981" /><stop offset=".46" stopColor="#ffe6af" /><stop offset="1" stopColor="#f8c983" />
      </linearGradient>
      <pattern id="grain" patternUnits="userSpaceOnUse" width="275" height="86">
        <path d="M0 0H275M0 85H275" stroke="#a35f25" strokeOpacity=".25" strokeWidth="2" />
        <path d="M0 3H275M0 32Q60 32 95 22T195 28Q224 32 275 32M0 61Q40 61 90 70T225 63L275 61"
          stroke="white" strokeWidth="3" opacity=".29" fill="none" />
        <path d="M0 12Q38 12 86 9T190 14L275 12M0 47Q45 47 112 34T180 36Q218 47 275 47M0 53Q90 53 126 48T215 51L275 53M0 75H275"
          stroke="#bd6f2c" strokeWidth="1.5" opacity=".14" fill="none" />
        <ellipse cx="143" cy="39" rx="18" ry="3" fill="#b85d2422" />
      </pattern>
      <linearGradient id="glint" x2="1" y2=".7">
        <stop stopColor="white" stopOpacity=".6" />
        <stop offset=".4" stopColor="white" stopOpacity=".05" />
        <stop offset=".45" stopColor="white" stopOpacity=".42" />
        <stop offset=".58" stopColor="white" stopOpacity="0" />
        <stop offset="1" stopColor="#402138" stopOpacity=".22" />
      </linearGradient>
      <radialGradient id="sun">
        <stop stopColor="white" /><stop offset=".6" stopColor="#fff891" /><stop offset="1" stopColor="#fff790" stopOpacity="0" />
      </radialGradient>
      <g id="tile">
        <rect x="2" y="2" width="96" height="96" rx="8" fill="currentColor" fillOpacity=".54" stroke="#46283a" strokeOpacity=".5" strokeWidth="6" />
        <path d="M9 9L91 91M91 9L9 91" stroke="currentColor" strokeWidth="5" />
        <rect x="5" y="5" width="90" height="90" rx="6" fill="url(#glint)" stroke="currentColor" strokeWidth="10" />
        <path d="M8 4H92M5 12V87M12 14L84 86" stroke="white" opacity=".6" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M12 95H88M95 12V88" stroke="#301136" strokeOpacity=".36" strokeWidth="5" />
        <g fill="#fff1c8" stroke="#623e3c" strokeWidth="1">
          <circle cx="8" cy="8" r="4" /><circle cx="92" cy="8" r="4" />
          <circle cx="8" cy="92" r="4" /><circle cx="92" cy="92" r="4" />
        </g>
      </g>
      <path id="twinkle" d="M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10" fill="#fffce4" stroke="#eb9d0c" />
    </defs>
  );
}

// Each wall uses the same raised top edge, projected 15 units to the right
// and 35 units up. The floor line is also the collision boundary.
const Playfield = memo(function Playfield({ maze }: { maze: Maze }) {
  const width = maze.columns * stepX;
  const height = maze.rows * stepY;
  const walls = [];
  for (let row = 0; row <= maze.rows; row++) {
    for (let col = 0; col <= maze.columns; col++) {
      const cell = maze.paths[row * maze.columns + col];
      const x = col * stepX;
      const y = row * stepY;
      const hue = (row * 3 + col * 5) % palette.length;
      if (col < maze.columns && cell?.up === undefined) {
        walls.push(
          <g key={`h${row}.${col}`} transform={`translate(${x} ${y})`} color={palette[hue]}>
            <path d="M0 0h100l-12 13H-12Z" fill="currentColor" opacity=".21" />
            <use href="#tile" transform="matrix(1 0 -.15 .35 15 -35)" />
            <path d="M17 -36H112" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <path d="M19 -37H109" stroke="white" strokeOpacity=".75" strokeWidth="1.6" />
          </g>
        );
      }
      if (row < maze.rows && (col === maze.columns || cell.left === undefined)) {
        walls.push(
          <g key={`v${row}.${col}`} transform={`translate(${x} ${y})`} color={palette[(hue + 2) % palette.length]}>
            <path d="M0 0v86l-11 8V8Z" fill="currentColor" opacity=".26" />
            <use href="#tile" transform="matrix(0 .86 -.15 .35 15 -35)" />
            <path d="M15 -34V50" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <path d="M15 -32V47" stroke="white" strokeOpacity=".75" strokeWidth="1.5" />
          </g>
        );
      }
    }
  }
  return (
    <g>
      <TileShapes />
      <rect x="-20" y="-24" width={width + 50} height={height + 62} rx="23" fill="#773718" />
      <rect x="-20" y="-29" width={width + 50} height={height + 55} rx="22" fill="#bf6c31" stroke="#8f461d" strokeWidth="3" />
      <rect x="-20" y="-34" width={width + 50} height={height + 49} rx="22" fill="url(#maple)" stroke="#ffde98" strokeWidth="4" />
      <rect x="-18" y="-32" width={width + 46} height={height + 45} rx="20" fill="url(#grain)" />
      {walls}
    </g>
  );
});

export default function Board({ run, move }: { run: Run; move: (direction: Direction) => void }) {
  const maze = mazes[run.level];
  const wilfred = point(maze, run.cell);
  const carrot = point(maze, maze.carrot);
  const width = maze.columns * stepX + 60;
  const height = maze.rows * stepY + 90;
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const face = run.facing === 'up' ? 'back' : run.facing === 'down' ? 'front' : 'side';
  const exits = directions.filter(d => maze.paths[run.cell][d] !== undefined);

  function steer(dx: number, dy: number) {
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  }

  return (
    <svg className="quest-board" viewBox={`-25 -47 ${width} ${height}`} role="img"
      aria-label={`Treehouse maze. Wilfred can go ${exits.join(' or ')}. The carrot is at the top right.`}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      }}
      onPointerMove={event => {
        const touch = drag.current;
        if (!touch || touch.id !== event.pointerId) return;
        const dx = event.clientX - touch.x;
        const dy = event.clientY - touch.y;
        const scale = event.currentTarget.clientWidth / width;
        const threshold = touch.moved ? 65 * scale : Math.min(48, 65 * scale);
        if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
        steer(dx, dy);
        // Advance by one whole cell so Wilfred stays with the finger on a long drag.
        const sideways = Math.abs(dx) > Math.abs(dy);
        drag.current = {
          id: touch.id, moved: true,
          x: touch.x + (sideways ? Math.sign(dx) * stepX * scale : 0),
          y: touch.y + (sideways ? 0 : Math.sign(dy) * stepY * scale),
        };
      }}
      onPointerUp={event => {
        const touch = drag.current;
        if (!touch || touch.id !== event.pointerId) return;
        drag.current = null;
        if (touch.moved) return;
        const box = event.currentTarget.getBoundingClientRect();
        const dx = (event.clientX - box.left) / box.width * width - 25 - wilfred.x;
        const dy = (event.clientY - box.top) / box.height * height - 47 - wilfred.y;
        if (Math.hypot(dx, dy) > 20) steer(dx, dy);
      }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <Playfield maze={maze} />
      {run.hint.map(cell => {
        const { x, y } = point(maze, cell);
        return <circle key={cell} cx={x} cy={y} r="30" fill="#ffde36" stroke="white" strokeWidth="5" />;
      })}
      {maze.leaves.filter(cell => !run.eaten.includes(cell)).map(cell => {
        const { x, y } = point(maze, cell);
        return <image key={cell} href="/carrot-quest/lettuce.webp" x={x - 24} y={y - 24} width="48" height="48" />;
      })}
      {run.cell !== maze.carrot && (
        <g transform={`translate(${carrot.x} ${carrot.y})`}>
          <circle r="54" fill="url(#sun)" />
          <image className="quest-treat" href="/carrot-quest/carrot.webp" x="-37" y="-37" width="74" height="74" />
          <use href="#twinkle" x="-28" y="-21" /><use href="#twinkle" x="28" y="21" />
        </g>
      )}
      <g className="quest-player" style={{ transform: `translate(${wilfred.x}px, ${wilfred.y}px)` }}>
        <ellipse cy="20" rx="35" ry="13" fill="#542912" opacity=".28" />
        <g transform={run.facing === 'left' ? 'scale(-1 1)' : undefined}>
          <image key={run.cell} className="quest-wilfred" href={`/carrot-quest/${face}.webp`}
            x="-45" y="-47" width="90" height="90" />
        </g>
      </g>
    </svg>
  );
}
