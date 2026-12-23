"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Droplet, Flower2, Sprout, House } from "lucide-react";
import GardenPage from "@/components/GardenPage";

type LevelDefinition = {
  name: string;
  rows: string[];
  tip?: string;
};

type Position = {
  x: number;
  y: number;
};

type ParsedLevel = LevelDefinition & {
  width: number;
  height: number;
  start: Position;
  exit: Position;
  nectarPositions: Set<string>;
  nectarTotal: number;
};

const LEVELS: LevelDefinition[] = [
  {
    name: "Meadow Loop",
    tip: "Follow the sunny path across the top to reach the deeper maze.",
    rows: [
      "#########",
      "#S....N.#",
      "#.###...#",
      "#...#.#.#",
      "###.#.#.#",
      "#...#...#",
      "#.#.###.#",
      "#...N..F#",
      "#########",
    ],
  },
  {
    name: "Hedge Weave",
    tip: "Use the middle corridor to weave between the two nectar drops.",
    rows: [
      "#########",
      "#S..#..N#",
      "#.#.#.#.#",
      "#.#...#.#",
      "#.###.#.#",
      "#...#...#",
      "#.#.#.###",
      "#N..#..F#",
      "#########",
    ],
  },
];

const parseLevel = (level: LevelDefinition): ParsedLevel => {
  const width = level.rows[0]?.length ?? 0;
  const height = level.rows.length;
  let start: Position = { x: 0, y: 0 };
  let exit: Position = { x: 0, y: 0 };
  const nectarPositions = new Set<string>();

  level.rows.forEach((row, y) => {
    row.split("").forEach((cell, x) => {
      if (cell === "S") start = { x, y };
      if (cell === "F") exit = { x, y };
      if (cell === "N") nectarPositions.add(`${x},${y}`);
    });
  });

  return {
    ...level,
    width,
    height,
    start,
    exit,
    nectarPositions,
    nectarTotal: nectarPositions.size,
  };
};

const LEVEL_DATA = LEVELS.map(parseLevel);

const directions = [
  { label: "up", key: "w", dx: 0, dy: -1, Icon: ArrowUp },
  { label: "left", key: "a", dx: -1, dy: 0, Icon: ArrowLeft },
  { label: "right", key: "d", dx: 1, dy: 0, Icon: ArrowRight },
  { label: "down", key: "s", dx: 0, dy: 1, Icon: ArrowDown },
];

export default function PollinatorPath() {
  const [index, setIndex] = useState(0);
  const level = LEVEL_DATA[index];
  const [{ player, moves, collected }, setFlight] = useState({
    player: level.start, moves: 0, collected: new Set<string>(),
  });
  const open = collected.size === level.nectarTotal;
  const won = open && player.x === level.exit.x && player.y === level.exit.y;

  function start(next: number) {
    setIndex(next);
    setFlight({ player: LEVEL_DATA[next].start, moves: 0, collected: new Set() });
  }

  const move = useCallback((dx: number, dy: number) => {
    if (won) return;
    setFlight(previous => {
      const x = previous.player.x + dx;
      const y = previous.player.y + dy;
      const cell = level.rows[y]?.[x];
      if (!cell || cell === "#") return previous;
      const nectar = new Set(previous.collected);
      if (level.nectarPositions.has(`${x},${y}`)) nectar.add(`${x},${y}`);
      return { player: { x, y }, moves: previous.moves + 1, collected: nectar };
    });
  }, [level, won]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      const direction = directions.find(d => key === d.key || key === "arrow" + d.label);
      if (direction) {
        event.preventDefault();
        move(direction.dx, direction.dy);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  return (
    <GardenPage title="Pollinator Path">
      <div className="garden-panel maze">
        <div className="maze-board" style={{ gridTemplateColumns: `repeat(${level.width}, 1fr)` }}
          role="img" aria-label={`Bee on row ${player.y + 1}, column ${player.x + 1} of the garden maze`}>
          {level.rows.map((row, y) => row.split("").map((cell, x) => {
            const key = `${x},${y}`;
            return (
              <div key={key} className={cell === "#" ? "hedge" : ""}>
                {x === player.x && y === player.y ? <span className="maze-bee" />
                  : cell === "N" && !collected.has(key) ? <Droplet fill="#ffba22" stroke="#ac5d0d" />
                  : cell === "F" ? (open ? <Flower2 fill="#ff95b7" /> : <Sprout fill="#97ce4e" />)
                  : cell === "S" ? <House fill="#e59050" /> : null}
              </div>
            );
          }))}
        </div>
        <section>
          <h2>{level.name}</h2>
          <div className="game-stats">
            <span>Level {index + 1}/{LEVEL_DATA.length}</span>
            <span>Nectar {collected.size}/{level.nectarTotal}</span>
            <span>Moves {moves}</span>
          </div>
          <p role="status">{won ? "You reached the flower!" : open ? "Fly to the pink flower!" : "Collect both nectar drops to open the flower."}</p>
          {won ? (
            <button className="garden-button gold my-5" onClick={() => start((index + 1) % LEVEL_DATA.length)}>
              {index === LEVEL_DATA.length - 1 ? "Play again" : "Next level"}
            </button>
          ) : (
            <div className="maze-pad">
              {directions.map(({ label, dx, dy, Icon }) => (
                <button key={label} className="garden-button" style={{ gridArea: label }}
                  aria-label={`Move ${label}`} onClick={() => move(dx, dy)}><Icon /></button>
              ))}
              <button className="garden-button soft" style={{ gridArea: "reset" }}
                aria-label="Reset level" title="Reset level" onClick={() => start(index)}><RotateCcw /></button>
            </div>
          )}
          <p className="text-sm">Tap the arrows or use the arrow keys or WASD.</p>
          <details><summary>Hint</summary>{level.tip}</details>
        </section>
      </div>
    </GardenPage>
  );
}
