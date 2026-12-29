import { ARENA, WEAPONS, WEAPON_IDS } from './config.ts';
import { distance, event, random, segmentDistance } from './math.ts';
import type { Enemy, GameState, Player, Vec } from './types.ts';
export function fire(s: GameState, p: Player) {
  const w = WEAPONS[p.weapon], inv = p.inventory[p.weapon];
  if (p.hp <= 0 || p.reload > 0 || p.cooldown > 0 || inv.rounds === 0) return;
  inv.rounds--; p.cooldown = w.interval;
  const base = Math.atan2(p.aim.y, p.aim.x);
  for (let i = 0; i < w.pellets; i++) {
    const angle = base + (random(s) - .5) * w.spread, x = Math.cos(angle), y = Math.sin(angle);
    s.projectiles.push({ id: s.nextId++, owner: p.id, hostile: false, kind: w.splash ? 'rocket' : 'bullet',
      pos: { x: p.pos.x + x*23, y: p.pos.y + y*23 }, vel: { x: x*w.speed, y: y*w.speed },
      radius: w.splash ? 6 : 2.5, damage: w.damage, ttl: p.weapon === 'scatter' ? .48 : 1.4, splash: w.splash });
  }
  event(s, 'shot', p.pos, { weapon: p.weapon });
}
function hurtEnemy(s: GameState, e: Enemy, amount: number, owner: string) {
  if (e.hp <= 0) return;
  e.hp -= amount; e.hurt = .11;
  event(s, 'hurt', e.pos, { amount });
  if (e.hp > 0) return;
  const p = s.players.find(p => p.id === owner);
  if (p) {
    p.kills++; p.streak++; p.streakTime = 3.2;
    p.score += (e.kind === 'spitter' ? 250 : 100) * Math.min(5, 1 + Math.floor((p.streak - 1)/4));
  }
  event(s, 'kill', e.pos);
  const chance = random(s);
  if (chance < .19) s.pickups.push({ id: s.nextId++, pos: { ...e.pos }, kind: chance < .075 ? 'medkit' : 'ammo', ttl: 16 });
}
function explode(s: GameState, pos: Vec, owner: string, radius: number, damage: number) {
  event(s, 'blast', pos, { amount: radius });
  for (const e of s.enemies) {
    const d = distance(pos, e.pos);
    if (d < radius + e.radius) hurtEnemy(s, e, damage * Math.max(.45, 1 - d / (radius + e.radius) * .55), owner);
  }
}
export function updateCombat(s: GameState, dt: number) {
  for (const m of s.mines) {
    m.arm -= dt;
    if (m.arm <= 0 && s.enemies.some(e => e.hp > 0 && distance(e.pos, m.pos) < 48 + e.radius)) {
      explode(s, m.pos, m.owner, 115, 160); m.arm = -999;
    }
  }
  s.mines = s.mines.filter(m => m.arm > -999);
  for (const b of s.projectiles) {
    const last = b.pos; b.pos = { x: last.x + b.vel.x*dt, y: last.y + b.vel.y*dt }; b.ttl -= dt;
    if (b.hostile) {
      for (const p of s.players) {
        if (p.hp > 0 && segmentDistance(last, b.pos, p.pos).distance < ARENA.playerRadius + b.radius) {
          p.hp = Math.max(0, p.hp - b.damage); p.hurt = .28; b.ttl = 0;
          event(s, 'hurt', p.pos, { hostile: true, amount: b.damage }); break;
        }
      }
    } else {
      let closest: Enemy | undefined, t = Infinity;
      for (const e of s.enemies) {
        if (e.hp <= 0) continue;
        const hit = segmentDistance(last, b.pos, e.pos);
        if (hit.distance < e.radius + b.radius && hit.t < t) { closest = e; t = hit.t; }
      }
      if (closest) {
        if (b.splash) explode(s, { x: last.x+(b.pos.x-last.x)*t, y: last.y+(b.pos.y-last.y)*t }, b.owner, b.splash, b.damage);
        else hurtEnemy(s, closest, b.damage, b.owner);
        b.ttl = 0;
      } else if (b.splash && (b.ttl <= 0 || b.pos.x < ARENA.inset || b.pos.x > ARENA.width - ARENA.inset || b.pos.y < ARENA.inset || b.pos.y > ARENA.height - ARENA.inset)) {
        explode(s, b.pos, b.owner, b.splash, b.damage); b.ttl = 0;
      }
    }
  }
  s.projectiles = s.projectiles.filter(b => b.ttl > 0 && b.pos.x > 0 && b.pos.y > 0 && b.pos.x < ARENA.width && b.pos.y < ARENA.height);
  s.enemies = s.enemies.filter(e => e.hp > 0);
  for (const item of s.pickups) {
    item.ttl -= dt;
    const p = s.players.find(p => p.hp > 0 && distance(p.pos, item.pos) < 28 && (item.kind === 'ammo' || p.hp < p.maxHp));
    if (!p) continue;
    if (item.kind === 'medkit') p.hp = Math.min(p.maxHp, p.hp + 25);
    else for (const w of WEAPON_IDS) {
      const inv = p.inventory[w], spec = WEAPONS[w];
      if (inv.reserve >= 0 && spec.unlock <= s.wave) inv.reserve = Math.min(spec.reserve, inv.reserve + spec.magazine * 2);
    }
    item.ttl = 0; event(s, 'pickup', item.pos);
  }
  s.pickups = s.pickups.filter(p => p.ttl > 0);
}
