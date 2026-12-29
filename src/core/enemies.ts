import { ARENA } from './config.ts';
import { distance, event, insideArena, toward } from './math.ts';
import type { GameState } from './types.ts';
export function updateEnemies(s: GameState, dt: number) {
  const alive = s.players.filter(p => p.hp > 0);
  for (const e of s.enemies) {
    e.attack = Math.max(0, e.attack - dt); e.hurt = Math.max(0, e.hurt - dt);
    if (!alive.length || e.hp <= 0) continue;
    const target = alive.reduce((a, b) => distance(a.pos, e.pos) <= distance(b.pos, e.pos) ? a : b);
    const d = distance(e.pos, target.pos), dir = toward(e.pos, target.pos);
    const desired = e.kind === 'spitter' ? 200 : e.radius + ARENA.playerRadius - 2;
    if (d > desired) { e.pos.x += dir.x * e.speed * dt; e.pos.y += dir.y * e.speed * dt; }
    else if (e.kind === 'spitter' && d < 145) { e.pos.x -= dir.x * e.speed * .7 * dt; e.pos.y -= dir.y * e.speed * .7 * dt; }
    for (const other of s.enemies) {
      if (other.id <= e.id || other.hp <= 0) continue;
      const separation = distance(e.pos, other.pos), overlap = e.radius + other.radius - separation;
      if (overlap > 0) {
        const push = separation < .001 ? { x: 1, y: 0 } : toward(e.pos, other.pos);
        const amount = Math.min(overlap * .35, 100 * dt);
        e.pos.x -= push.x * amount; e.pos.y -= push.y * amount;
        other.pos.x += push.x * amount; other.pos.y += push.y * amount;
      }
    }
    if (e.kind === 'walker' && d < e.radius + ARENA.playerRadius + 5 && e.attack === 0) {
      target.hp = Math.max(0, target.hp - 10); target.hurt = .28; e.attack = .72;
      event(s, 'hurt', target.pos, { hostile: true, amount: 10 });
    } else if (e.kind === 'spitter' && d < 300 && e.attack === 0) {
      s.projectiles.push({ id: s.nextId++, kind: 'acid', owner: String(e.id), hostile: true,
        pos: { x:e.pos.x + dir.x*26, y:e.pos.y + dir.y*26 }, vel: { x:dir.x*250, y:dir.y*250 }, radius: 8, ttl: 3, damage: 16, splash: 0 });
      e.attack = 1.65; event(s, 'shot', e.pos, { hostile: true });
    }
  }
  for (const e of s.enemies) e.pos = insideArena(e.pos, e.radius, ARENA.width, ARENA.height, ARENA.inset);
}
