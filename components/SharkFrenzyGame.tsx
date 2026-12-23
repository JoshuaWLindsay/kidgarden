"use client";

import GameIntro from "@/components/GameIntro";
import { drawSprite, loadSprite } from "@/lib/game-art";
import { useRef, useEffect, useCallback, useState } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CONFIG = {
  WIDTH: 700,
  HEIGHT: 500,
  SHARK_RADIUS: 22,
  SHARK_SPEED: 240,
  FISH_RADIUS: 10,
  HOUSE_WIDTH: 60,
  HOUSE_HEIGHT: 80,
  FISH_WOBBLE: 30,
  EAT_RADIUS: 30,
} as const;

const C = CONFIG;

// ─── LEVELS ───────────────────────────────────────────────────────────────────

interface LevelConfig {
  name: string;
  totalFish: number;
  maxEscaped: number;
  fishSpeedBase: number;
  fishSpeedMax: number;
  spawnIntervalBase: number;
  spawnIntervalMin: number;
  difficultyInterval: number;
  speedBump: number;
  spawnDecrease: number;
}

const LEVELS: LevelConfig[] = [
  {
    name: "Level 1 — Slow Fish",
    totalFish: 20,
    maxEscaped: 5,
    fishSpeedBase: 35,
    fishSpeedMax: 65,
    spawnIntervalBase: 2200,
    spawnIntervalMin: 1200,
    difficultyInterval: 8000,
    speedBump: 5,
    spawnDecrease: 100,
  },
  {
    name: "Level 2 — Medium Fish",
    totalFish: 25,
    maxEscaped: 5,
    fishSpeedBase: 55,
    fishSpeedMax: 100,
    spawnIntervalBase: 1800,
    spawnIntervalMin: 800,
    difficultyInterval: 6000,
    speedBump: 8,
    spawnDecrease: 150,
  },
  {
    name: "Level 3 — Fast Fish",
    totalFish: 30,
    maxEscaped: 5,
    fishSpeedBase: 80,
    fishSpeedMax: 140,
    spawnIntervalBase: 1400,
    spawnIntervalMin: 500,
    difficultyInterval: 5000,
    speedBump: 10,
    spawnDecrease: 180,
  },
];

// ─── TYPES ────────────────────────────────────────────────────────────────────

type Phase = "idle" | "playing" | "won" | "lost";

interface Fish {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  wobbleOffset: number;
  wobbleSpeed: number;
  color: string;
  tailPhase: number;
}

interface GS {
  phase: Phase;
  level: number;
  fishes: Fish[];
  sharkX: number;
  sharkY: number;
  targetX: number;
  targetY: number;
  sharkAngle: number;
  eaten: number;
  escaped: number;
  spawned: number;
  spawnTimer: number;
  spawnInterval: number;
  difficultyTimer: number;
  fishSpeed: number;
  nextId: number;
  mouthOpen: number;
}

interface UiState {
  phase: Phase;
  level: number;
  eaten: number;
  escaped: number;
  remaining: number;
  totalFish: number;
  maxEscaped: number;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const FISH_COLORS = [
  "#FF6B6B", "#FFD93D", "#6BCB77", "#4D96FF", "#FF6FD8",
  "#FF8C42", "#A66CFF", "#54BAB9", "#FF5E78", "#00C9A7",
];

function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

function normalize(dx: number, dy: number) {
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: dx / len, y: dy / len };
}

function makeInitialState(level: number): GS {
  const lv = LEVELS[level];
  return {
    phase: "idle",
    level,
    fishes: [],
    sharkX: C.WIDTH * 0.3,
    sharkY: C.HEIGHT / 2,
    targetX: C.WIDTH * 0.3,
    targetY: C.HEIGHT / 2,
    sharkAngle: 0,
    eaten: 0,
    escaped: 0,
    spawned: 0,
    spawnTimer: 0,
    spawnInterval: lv.spawnIntervalBase,
    difficultyTimer: 0,
    fishSpeed: lv.fishSpeedBase,
    nextId: 0,
    mouthOpen: 0,
  };
}

function spawnFish(id: number, speed: number): Fish {
  const y = 40 + Math.random() * (C.HEIGHT - 80);
  const houseTargetX = C.WIDTH - C.HOUSE_WIDTH / 2;
  const houseTargetY = C.HEIGHT / 2 + (Math.random() - 0.5) * C.HOUSE_HEIGHT * 0.6;
  const dir = normalize(houseTargetX - (-C.FISH_RADIUS), houseTargetY - y);
  const s = speed + (Math.random() - 0.5) * 20;
  return {
    id,
    x: -C.FISH_RADIUS,
    y,
    vx: dir.x * s,
    vy: dir.y * s,
    speed: s,
    wobbleOffset: Math.random() * Math.PI * 2,
    wobbleSpeed: 1.5 + Math.random() * 2,
    color: FISH_COLORS[id % FISH_COLORS.length],
    tailPhase: Math.random() * Math.PI * 2,
  };
}

// ─── UPDATE ───────────────────────────────────────────────────────────────────

function update(gs: GS, dt: number, keys: Set<string>): GS {
  if (gs.phase !== "playing") return gs;
  const sec = dt / 1000;
  const lv = LEVELS[gs.level];

  let {
    spawnTimer, spawnInterval, difficultyTimer, fishSpeed,
    spawned, nextId, eaten, escaped, mouthOpen,
  } = gs;

  // Difficulty ramp
  difficultyTimer += dt;
  if (difficultyTimer >= lv.difficultyInterval) {
    difficultyTimer -= lv.difficultyInterval;
    fishSpeed = Math.min(lv.fishSpeedMax, fishSpeed + lv.speedBump);
    spawnInterval = Math.max(lv.spawnIntervalMin, spawnInterval - lv.spawnDecrease);
  }

  let fishes = [...gs.fishes];

  // Spawn fish
  spawnTimer += dt;
  if (spawnTimer >= spawnInterval && spawned < lv.totalFish) {
    spawnTimer -= spawnInterval;
    fishes.push(spawnFish(nextId++, fishSpeed));
    spawned++;
  }

  // Shark movement
  let sharkX = gs.sharkX;
  let sharkY = gs.sharkY;
  let targetX = gs.targetX;
  let targetY = gs.targetY;
  let sharkAngle = gs.sharkAngle;

  let kdx = 0;
  let kdy = 0;
  if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) kdy -= 1;
  if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) kdy += 1;
  if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) kdx -= 1;
  if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) kdx += 1;

  if (kdx !== 0 || kdy !== 0) {
    const n = normalize(kdx, kdy);
    sharkX += n.x * C.SHARK_SPEED * sec;
    sharkY += n.y * C.SHARK_SPEED * sec;
    targetX = sharkX;
    targetY = sharkY;
    sharkAngle = Math.atan2(n.y, n.x);
  } else {
    const cdx = targetX - sharkX;
    const cdy = targetY - sharkY;
    const cdist = Math.sqrt(cdx * cdx + cdy * cdy);
    if (cdist > 3) {
      const step = Math.min(C.SHARK_SPEED * sec, cdist);
      const n = normalize(cdx, cdy);
      sharkX += n.x * step;
      sharkY += n.y * step;
      sharkAngle = Math.atan2(n.y, n.x);
    }
  }

  sharkX = Math.max(C.SHARK_RADIUS, Math.min(C.WIDTH - C.SHARK_RADIUS, sharkX));
  sharkY = Math.max(C.SHARK_RADIUS, Math.min(C.HEIGHT - C.SHARK_RADIUS, sharkY));

  // Mouth animation decay
  mouthOpen = Math.max(0, mouthOpen - sec * 4);

  // Move fish & check collisions
  const survivingFish: Fish[] = [];
  for (const f of fishes) {
    const wobble = Math.sin(f.wobbleOffset + f.wobbleSpeed * (Date.now() / 1000)) * C.FISH_WOBBLE * sec;
    const nx = f.x + f.vx * sec;
    const ny = Math.max(C.FISH_RADIUS, Math.min(C.HEIGHT - C.FISH_RADIUS, f.y + f.vy * sec + wobble));

    if (dist(sharkX, sharkY, nx, ny) < C.EAT_RADIUS) {
      eaten++;
      mouthOpen = 1;
      continue;
    }

    const houseY = C.HEIGHT / 2;
    if (nx >= C.WIDTH - C.HOUSE_WIDTH && Math.abs(ny - houseY) < C.HOUSE_HEIGHT / 2 + C.FISH_RADIUS) {
      escaped++;
      continue;
    }

    if (nx > C.WIDTH + C.FISH_RADIUS * 2) {
      escaped++;
      continue;
    }

    survivingFish.push({ ...f, x: nx, y: ny, tailPhase: f.tailPhase + sec * 8 });
  }
  fishes = survivingFish;

  let phase: Phase = "playing";
  if (escaped >= lv.maxEscaped) {
    phase = "lost";
  } else if (eaten >= lv.totalFish) {
    phase = "won";
  } else if (eaten + escaped >= lv.totalFish && fishes.length === 0) {
    phase = "lost";
  }

  return {
    phase, level: gs.level, fishes, sharkX, sharkY, targetX, targetY, sharkAngle,
    eaten, escaped, spawned, spawnTimer, spawnInterval,
    difficultyTimer, fishSpeed, nextId, mouthOpen,
  };
}

// ─── DRAWING ──────────────────────────────────────────────────────────────────

function drawOceanBackground(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, C.WIDTH, C.HEIGHT);
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  const t = Date.now() / 2000;
  for (let wy = 30; wy < C.HEIGHT; wy += 40) {
    ctx.beginPath();
    for (let wx = 0; wx <= C.WIDTH; wx += 5) {
      const y = wy + Math.sin(wx * 0.02 + t + wy * 0.1) * 6;
      wx === 0 ? ctx.moveTo(wx, y) : ctx.lineTo(wx, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 12; i++) {
    const bx = ((i * 67 + 30) % C.WIDTH);
    const by = ((i * 43 + Math.sin(t + i) * 20 + 100) % C.HEIGHT);
    ctx.beginPath();
    ctx.arc(bx, by, 3 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRainbowHouse(ctx: CanvasRenderingContext2D) {
  const hx = C.WIDTH - C.HOUSE_WIDTH;
  const hy = C.HEIGHT / 2 - C.HOUSE_HEIGHT / 2;

  const grad = ctx.createLinearGradient(hx, hy, hx, hy + C.HOUSE_HEIGHT);
  grad.addColorStop(0, "#FF0000");
  grad.addColorStop(0.17, "#FF8C00");
  grad.addColorStop(0.33, "#FFD700");
  grad.addColorStop(0.5, "#00C853");
  grad.addColorStop(0.67, "#2196F3");
  grad.addColorStop(0.83, "#4A148C");
  grad.addColorStop(1, "#E040FB");
  ctx.fillStyle = grad;
  ctx.fillRect(hx, hy, C.HOUSE_WIDTH, C.HOUSE_HEIGHT);

  ctx.fillStyle = "#FFD700";
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy);
  ctx.lineTo(hx + C.HOUSE_WIDTH / 2, hy - 25);
  ctx.lineTo(hx + C.HOUSE_WIDTH + 8, hy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#DAA520";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#8B4513";
  ctx.fillRect(hx + C.HOUSE_WIDTH / 2 - 10, hy + C.HOUSE_HEIGHT - 30, 20, 30);

  ctx.fillStyle = "#FFD700";
  ctx.beginPath();
  ctx.arc(hx + C.HOUSE_WIDTH / 2 + 5, hy + C.HOUSE_HEIGHT - 15, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(135, 206, 250, 0.8)";
  ctx.fillRect(hx + 8, hy + 12, 16, 14);
  ctx.strokeStyle = "#DAA520";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(hx + 8, hy + 12, 16, 14);

  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(hx, hy, C.HOUSE_WIDTH, C.HOUSE_HEIGHT);

  ctx.save();
  ctx.shadowColor = "#FFD700";
  ctx.shadowBlur = 15;
  ctx.strokeStyle = "rgba(255,215,0,0.3)";
  ctx.lineWidth = 3;
  ctx.strokeRect(hx - 2, hy - 2, C.HOUSE_WIDTH + 4, C.HOUSE_HEIGHT + 4);
  ctx.restore();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HOME", hx + C.HOUSE_WIDTH / 2, hy - 28);
  ctx.textAlign = "start";
}

function render(ctx: CanvasRenderingContext2D, gs: GS, shark: HTMLImageElement, fish: HTMLImageElement) {
  drawOceanBackground(ctx);
  drawRainbowHouse(ctx);
  for (const f of gs.fishes) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(Math.atan2(f.vy, f.vx) + Math.sin(f.tailPhase) * .09);
    drawSprite(ctx, fish, 0, 0, 32, f.color);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(gs.sharkX, gs.sharkY);
  ctx.rotate(gs.sharkAngle);
  if (Math.cos(gs.sharkAngle) < 0) ctx.scale(1, -1);
  drawSprite(ctx, shark, -7, 0, 74 + gs.mouthOpen * 7, "#9bdcff");
  ctx.restore();
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────

export default function SharkFrenzyGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>(makeInitialState(0));
  const keysRef = useRef<Set<string>>(new Set());

  const [ui, setUi] = useState<UiState>({
    phase: "idle",
    level: 0,
    eaten: 0,
    escaped: 0,
    remaining: LEVELS[0].totalFish,
    totalFish: LEVELS[0].totalFish,
    maxEscaped: LEVELS[0].maxEscaped,
  });

  // ── Game loop ──
  useEffect(() => {
    if (ui.phase !== "playing") return;
    const player = loadSprite("shark");
    const target = loadSprite("fish");
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let lastTime = 0;

    function loop(now: number) {
      const dt = lastTime === 0 ? 0 : Math.min(now - lastTime, 50);
      lastTime = now;

      gsRef.current = update(gsRef.current, dt, keysRef.current);
      render(ctx!, gsRef.current, player, target);

      const gs = gsRef.current;
      const lv = LEVELS[gs.level];
      setUi({
        phase: gs.phase,
        level: gs.level,
        eaten: gs.eaten,
        escaped: gs.escaped,
        remaining: lv.totalFish - gs.eaten - gs.escaped,
        totalFish: lv.totalFish,
        maxEscaped: lv.maxEscaped,
      });

      if (gs.phase === "playing") animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [ui.phase]);

  // ── Keyboard input ──
  useEffect(() => {
    const PREVENT = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (gsRef.current.phase !== "playing" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      if (PREVENT.has(e.key)) e.preventDefault();
      keysRef.current.add(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key);

    const clearKeys = () => keysRef.current.clear();
    window.addEventListener("blur", clearKeys);
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    return () => {
      window.removeEventListener("blur", clearKeys);
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
    };
  }, []);

  const startLevel = useCallback((level: number) => {
    gsRef.current = { ...makeInitialState(level), phase: "playing" };
    keysRef.current.clear();
    setUi(current => ({ ...current, phase: "playing" }));
    // Blur button so it doesn't capture arrow key events
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (C.WIDTH / rect.width);
    const my = (e.clientY - rect.top) * (C.HEIGHT / rect.height);
    const gs = gsRef.current;
    if (gs.phase !== "playing") return;
    gsRef.current = { ...gs, targetX: mx, targetY: my };
  }, []);

  if (ui.phase === "idle") {
    return (
      <GameIntro game="shark-frenzy" title="Catch every fish!"
        instructions="Tap or use the arrows or WASD to swim. Catch the fish before they reach the rainbow house.">
        <div className="levels">
          {LEVELS.map((level, index) => (
            <button key={level.name} className="garden-button" onClick={() => startLevel(index)}>
              {level.name}<small>{level.totalFish} fish</small>
            </button>
          ))}
        </div>
      </GameIntro>
    );
  }

  if (ui.phase !== "playing") {
    const won = ui.phase === "won";
    const last = ui.level === LEVELS.length - 1;
    return (
      <GameIntro game="shark-frenzy"
        title={won ? (last ? "You beat the game!" : "Level complete!") : "Some fish got away!"}
        instructions={`You caught ${ui.eaten} of ${ui.totalFish} fish. ${ui.escaped} escaped.`}>
        <div className="game-controls">
          {won && !last && (
            <button className="garden-button gold" onClick={() => startLevel(ui.level + 1)}>Next level</button>
          )}
          <button className="garden-button" onClick={() => startLevel(ui.level)}>Replay</button>
          <button className="garden-button soft" onClick={() => setUi({ ...ui, phase: "idle" })}>Levels</button>
        </div>
      </GameIntro>
    );
  }

  return (
    <section className="garden-panel arcade shark">
      <div className="game-stats">
        <span>Level {ui.level + 1}</span>
        <span>Caught {ui.eaten}/{ui.totalFish}</span>
        <span>Escaped {ui.escaped}/{ui.maxEscaped}</span>
        <span>{ui.remaining} left</span>
      </div>
      <canvas ref={canvasRef} width={C.WIDTH} height={C.HEIGHT} onClick={handleClick}
        aria-label="Tap the reef to swim toward the fish" />
    </section>
  );
}
