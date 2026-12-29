import type { GameState, Vec } from './types.ts';
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const unit = (v: Vec): Vec => {
  const d = Math.hypot(v.x, v.y);
  return d > 0.00001 && Number.isFinite(d) ? { x: v.x / d, y: v.y / d } : { x: 0, y: 0 };
};
export const toward = (a: Vec, b: Vec) => unit({ x: b.x - a.x, y: b.y - a.y });
export function random(s: GameState) {
  // Seeded xorshift32; state is snapshot-friendly, not a global RNG.
  let x = s.seed >>> 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  s.seed = x >>> 0;
  return s.seed / 4294967296;
}
export function event(s: GameState, type: GameState['events'][number]['type'], pos: Vec, extra: Partial<GameState['events'][number]> = {}) {
  s.events.push({ type, pos: { ...pos }, ...extra });
}
export function insideArena(p: Vec, radius: number, width: number, height: number, inset: number) {
  return { x: clamp(p.x, inset + radius, width - inset - radius), y: clamp(p.y, inset + radius, height - inset - radius) };
}
// Distance from a point to a projectile's swept segment: prevents tunneling.
export function segmentDistance(a: Vec, b: Vec, p: Vec) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return { distance: Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y), t };
}
