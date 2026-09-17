export const COURSE = Array.from({ length: 12 }, (_, i) => ({
  x: i === 0 ? 0 : Math.sin(i * 0.85) * 6,
  y: 8 + Math.sin(i * 0.65) * 3,
  z: -32 - i * 32,
}));
export const RING_RADIUS = 3.2;
export const BEST_TIME_KEY = 'kidgarden:falcon-racing:v1';
export function formatTime(seconds: number) {
  const hundredths = Math.round(seconds * 100);
  return `${Math.floor(hundredths / 6000)}:${((hundredths % 6000) / 100).toFixed(2).padStart(5, '0')}`;
}
// Test the segment at the ring plane, so a fast frame cannot skip a checkpoint.
export function crossesRing(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, ring: { x: number; y: number; z: number }) {
  if (from.z <= ring.z || to.z > ring.z) return null;
  const t = (ring.z - from.z) / (to.z - from.z);
  return Math.hypot(from.x + (to.x - from.x) * t - ring.x, from.y + (to.y - from.y) * t - ring.y) <= RING_RADIUS - 0.35;
}
