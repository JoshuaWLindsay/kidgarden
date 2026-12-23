// Called in the canvas effect so there's no browser dependency during prerendering.
export function loadSprite(name: string) {
  const image = new Image();
  image.src = `/game-art/${name}.webp`;
  return image;
}

// Keep each piece visible while its illustration is loading or if it fails.
export function drawSprite(
  ctx: CanvasRenderingContext2D, image: HTMLImageElement,
  x: number, y: number, size: number, fallback: string,
) {
  if (image.complete && image.naturalWidth) {
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  } else {
    ctx.fillStyle = fallback;
    ctx.beginPath();
    ctx.arc(x, y, size * .3, 0, Math.PI * 2);
    ctx.fill();
  }
}
