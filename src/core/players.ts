import { ARENA, WEAPONS, WEAPON_IDS } from './config.ts';
import { event, insideArena, unit } from './math.ts';
import type { Command, GameState, Player, WeaponId } from './types.ts';
export const EMPTY_COMMAND: Command = { move: { x: 0, y: 0 }, aim: { x: 0, y: -1 }, fire: false, reload: false };
export function createPlayer(id: string, index: number, count: number): Player {
  return {
    id, pos: { x: ARENA.width / 2 + (index - (count - 1) / 2) * 38, y: ARENA.height / 2 },
    aim: { x: 0, y: -1 }, hp: 100, maxHp: 100, weapon: 'sidearm',
    inventory: Object.fromEntries(WEAPON_IDS.map(w => [w, { rounds: WEAPONS[w].magazine, reserve: WEAPONS[w].reserve }])) as Player['inventory'],
    cooldown: 0, reload: 0, chargeCooldown: 0, charges: 2, kills: 0, score: 0, streak: 0, streakTime: 0, hurt: 0
  };
}
export function updatePlayer(s: GameState, p: Player, input: Command, dt: number) {
  if (p.hp <= 0) return;
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.chargeCooldown = Math.max(0, p.chargeCooldown - dt);
  p.hurt = Math.max(0, p.hurt - dt);
  p.streakTime = Math.max(0, p.streakTime - dt);
  if (!p.streakTime) p.streak = 0;
  const move = unit(input.move), aim = unit(input.aim);
  if (aim.x || aim.y) p.aim = aim;
  const speed = 230;
  p.pos = insideArena({ x: p.pos.x + move.x * speed * dt, y: p.pos.y + move.y * speed * dt }, ARENA.playerRadius, ARENA.width, ARENA.height, ARENA.inset);
  if (input.weapon && WEAPON_IDS.includes(input.weapon) && input.weapon !== p.weapon && WEAPONS[input.weapon].unlock <= s.wave) {
    p.weapon = input.weapon as WeaponId; p.reload = 0;
  }
  const spec = WEAPONS[p.weapon], inv = p.inventory[p.weapon];
  if (p.reload > 0) {
    p.reload -= dt;
    if (p.reload <= 0) {
      const amount = inv.reserve === -1 ? spec.magazine - inv.rounds : Math.min(spec.magazine - inv.rounds, inv.reserve);
      inv.rounds += amount; if (inv.reserve >= 0) inv.reserve -= amount;
      p.reload = 0;
    }
  }
  if ((input.reload || (input.fire && inv.rounds === 0)) && !p.reload && inv.rounds < spec.magazine && inv.reserve !== 0) {
    p.reload = spec.reload; event(s, 'reload', p.pos);
  }
  if (input.charge && p.charges > 0 && p.chargeCooldown <= 0) {
    s.mines.push({ id: s.nextId++, pos: { ...p.pos }, owner: p.id, arm: .5 });
    p.charges--; p.chargeCooldown = .8; event(s, 'charge', p.pos);
  }
}
