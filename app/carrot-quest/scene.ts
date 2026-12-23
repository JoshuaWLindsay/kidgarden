import { directions, mazes, type Maze, type Run } from '@/lib/carrot-quest';

const colors = ['#f04455', '#13bdaa', '#ffa324', '#3984eb', '#b154db', '#8bcc39'];
// A lighter palette keeps the walkable squares distinct from the walls.
const floorColors = ['#61cfc9', '#81b9ee', '#ffbf55', '#a699ec'];
const size = 512;
const quarter = Math.PI / 2;
const eye = .42;
const height = .92;

type Brush = CanvasRenderingContext2D;
type Art = Record<'treehouse' | 'back' | 'carrot' | 'lettuce', HTMLImageElement>;

function texture(paint: (ctx: Brush) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  paint(ctx);
  return new Uint32Array(ctx.getImageData(0, 0, size, size).data.buffer);
}

// Molded magnetic tiles. The glossy faces are opaque so a treat or side
// passage behind a wall cannot give away the route.
function tile(color: string, floor = false) {
  return texture(ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    const wash = ctx.createLinearGradient(0, 0, 0, size);
    wash.addColorStop(0, '#ffffff94');
    wash.addColorStop(.58, '#fff7bd44');
    wash.addColorStop(1, '#43134a66');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, size, size);
    ctx.lineJoin = ctx.lineCap = 'round';
    const ribs = floor ? [[0, color]] as const : [[4, '#4b083855'], [-4, '#fffee297'], [0, color]] as const;
    for (const [offset, stroke] of ribs) {
      ctx.beginPath();
      ctx.moveTo(27, 27 + offset);
      ctx.lineTo(485, 485 + offset);
      ctx.moveTo(485, 27 + offset);
      ctx.lineTo(27, 485 + offset);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 15;
      ctx.stroke();
    }
    const shine = ctx.createLinearGradient(0, 0, 500, 310);
    for (const [stop, alpha] of [[0, .45], [.26, .05], [.27, .24], [.33, .09], [.34, .03], [.62, .01], [.63, .23], [.86, .01]]) {
      shine.addColorStop(stop, 'rgba(255,255,255,' + alpha + ')');
    }
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, size, size);
    for (const [inset, width, stroke] of [[0, 24, '#460e3b85'], [27, 42, color], [45, 4, '#ffffff88'], [10, 6, '#fffcdddd']] as const) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
    }
    for (const x of [30, 482]) for (const y of [30, 482]) {
      const metal = ctx.createRadialGradient(x - 4, y - 6, 1, x, y, 14);
      metal.addColorStop(0, '#fff');
      metal.addColorStop(.6, '#ffebad');
      metal.addColorStop(1, '#9e5a2c');
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fillStyle = metal;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#300e4155';
      ctx.stroke();
    }
    if (floor) {
      ctx.fillStyle = '#fffadf4d';
      ctx.fillRect(0, 0, size, size);
      return;
    }
    const shade = ctx.createLinearGradient(0, 420, 0, size);
    shade.addColorStop(0, '#390a3200');
    shade.addColorStop(1, '#390a325c');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 420, size, 92);
  });
}

// Both sprites were drawn diagonally. Rest the long edge on the tile and
// anchor the contact shadow to that edge, including during a turn.
function snack(ctx: Brush, sprite: HTMLImageElement, carrot: boolean, span: number) {
  const squash = carrot ? .86 : .58;
  const contact = carrot ? .15 : .23;
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, '#37201299');
  shadow.addColorStop(.64, '#3923234d');
  shadow.addColorStop(1, '#33233100');
  ctx.save();
  ctx.translate(-span * .045, -span * .032);
  ctx.scale(span * .6, span * .089);
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.translate(0, .39);
  ctx.scale(.88, .4);
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.scale(span, span * squash);
  ctx.translate(0, -contact);
  ctx.rotate(carrot ? .56 : .5);
  ctx.drawImage(sprite, -.5, -.5, 1, 1);
}

export function pose(run: Run) {
  const { columns } = mazes[run.level];
  return { x: run.cell % columns + .5, z: Math.floor(run.cell / columns) + .5, angle: directions.indexOf(run.facing) * quarter };
}

// Walk along a ray to the first closed edge, using the game's actual paths.
// The ray has unit forward component, so t also gives perspective depth.
export function cast(maze: Maze, x: number, z: number, dx: number, dz: number) {
  let col = Math.floor(x), row = Math.floor(z);
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const stepX = Math.abs(1 / dx), stepZ = Math.abs(1 / dz);
  let tx = dx === 0 ? Infinity : Math.abs((col + Number(dx > 0) - x) / dx);
  let tz = dz === 0 ? Infinity : Math.abs((row + Number(dz > 0) - z) / dz);
  while (true) {
    const side = tx < tz;
    const direction = side ? (sx > 0 ? 'right' : 'left') : (sz > 0 ? 'down' : 'up');
    const next = maze.paths[row * maze.columns + col][direction];
    if (next === undefined) {
      const depth = side ? tx : tz;
      const u = side ? z + dz * depth : x + dx * depth;
      const edgeX = col + Number(side && sx > 0);
      const edgeZ = row + Number(!side && sz > 0);
      return { depth, u: u - Math.floor(u), color: (edgeX * 5 + edgeZ * 3 + (side ? 2 : 0)) % colors.length };
    }
    if (side) { col += sx; tx += stepX; }
    else { row += sz; tz += stepZ; }
  }
}

export function createScene(ctx: Brush, art: Art) {
  const tiles = colors.map(color => tile(color));
  const floor = floorColors.map(color => tile(color, true));
  let pixels: ImageData;
  let depth: Float32Array;

  return (run: Run, camera: ReturnType<typeof pose>, bounce = 0, lean = 0) => {
    const { width: w, height: h } = ctx.canvas;
    if (!pixels || pixels.width !== w || pixels.height !== h) {
      pixels = ctx.createImageData(w, h);
      depth = new Float32Array(w);
    }
    const maze = mazes[run.level];
    const frame = new Uint32Array(pixels.data.buffer);
    frame.fill(0);
    const sin = Math.sin(camera.angle), cos = Math.cos(camera.angle);
    // Keep the lens inside the current corridor, just behind Wilfred.
    const x = camera.x - .29 * sin, z = camera.z + .29 * cos;
    // Tighten tall views, but leave the openings on both sides of a wall in sight.
    const f = Math.min(Math.max(w * .45, h * .42), w * .58, h * .69);
    const horizon = h * .47 + bounce * h * .012;
    for (let y = Math.ceil(horizon); y < h; y++) {
      const d = f * eye / (y + .5 - horizon);
      if (d > 13) continue;
      const stride = d / f;
      let u = x + sin * d - cos * stride * (w - 1) / 2;
      let v = z - cos * d - sin * stride * (w - 1) / 2;
      for (let i = 0; i < w; i++, u += cos * stride, v += sin * stride) {
        // World coordinates give each maze cell one full tile in every view.
        const col = Math.floor(u), row = Math.floor(v);
        const panel = floor[(col + row * 3 + run.level) & 3];
        frame[y * w + i] = panel[Math.floor((v - row) * size) * size + Math.floor((u - col) * size)];
      }
    }
    for (let i = 0; i < w; i++) {
      const offset = (i + .5 - w / 2) / f;
      const hit = cast(maze, x, z, sin + offset * cos, -cos + offset * sin);
      depth[i] = hit.depth;
      const scale = f / hit.depth;
      const top = horizon - (height - eye) * scale, base = Math.ceil(horizon + eye * scale);
      const tile = tiles[hit.color], column = Math.floor(hit.u * size);
      for (let y = Math.max(0, Math.floor(top)); y < Math.min(h, base); y++) {
        const row = Math.max(0, Math.min(size - 1, Math.floor((y - top) / (scale * height) * size)));
        frame[y * w + i] = tile[row * size + column];
      }
      const shadow = scale * .09;
      for (let y = base; y < Math.min(h, base + shadow); y++) {
        const at = y * w + i, c = frame[at], k = .63 + .37 * ((y - base) / shadow);
        frame[at] = 0xff000000 | ((c & 255) * k) | (((c >> 8 & 255) * k) << 8) | (((c >> 16 & 255) * k) << 16);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.globalCompositeOperation = 'destination-over';
    const bg = Math.max(w * 1.4, h * 1.5);
    if (art.treehouse.naturalWidth) {
      ctx.drawImage(art.treehouse, (w - bg) * (.5 + sin * .48), -bg * (.065 - .055 * cos), bg, bg * 2 / 3);
    }
    ctx.globalCompositeOperation = 'source-over';
    const light = ctx.createRadialGradient(.42 * w, .32 * h, 0, .42 * w, .32 * h, .8 * w);
    light.addColorStop(0, '#fff3ae2b');
    light.addColorStop(.48, '#ffe2a300');
    light.addColorStop(1, '#55113757');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);

    const treats = [...maze.leaves.filter(cell => !run.eaten.includes(cell)), maze.carrot].map(cell => {
      const dx = cell % maze.columns + .5 - x, dz = Math.floor(cell / maze.columns) + .5 - z;
      return { cell, d: dx * sin - dz * cos, side: dx * cos + dz * sin };
    });
    for (const { cell, d, side } of treats.sort((a, b) => b.d - a.d)) {
      if (d < .32 || cell === run.cell) continue;
      const carrot = cell === maze.carrot;
      const sprite = carrot ? art.carrot : art.lettuce;
      if (!sprite.naturalWidth) continue;
      const scale = f / d, cx = w / 2 + side * scale, bottom = horizon + eye * scale;
      const span = (carrot ? .64 : .52) * scale;
      // A corner must hide both the snack and its shadow.
      ctx.save();
      ctx.beginPath();
      let visible = false;
      const end = Math.min(w, Math.ceil(cx + span));
      for (let i = Math.max(0, Math.floor(cx - span)); i < end;) {
        if (depth[i] <= d) { i++; continue; }
        const start = i++;
        while (i < end && depth[i] > d) i++;
        visible = true;
        ctx.rect(start, 0, i - start, h);
      }
      if (visible) {
        ctx.clip();
        ctx.translate(cx, bottom);
        snack(ctx, sprite, carrot, span);
      }
      ctx.restore();
    }

    if (!art.back.naturalWidth) return;
    const head = Math.min(w * .85, h * .96);
    ctx.save();
    ctx.translate(w * .5 + head * lean * .04, h * (1 - bounce * .018));
    ctx.rotate(lean * .055);
    ctx.drawImage(art.back, -head / 2, -head * .32, head, head);
    ctx.restore();
  };
}
