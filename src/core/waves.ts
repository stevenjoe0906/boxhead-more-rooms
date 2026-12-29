import { ARENA, GATES, WEAPONS, WEAPON_IDS } from './config.ts';
import { clamp, event, random } from './math.ts';
import type { GameState } from './types.ts';
export function startWave(s: GameState) {
  s.wave++;
  s.spawnRemaining = Math.min(110, (7 + s.wave * 5) * Math.max(1, s.players.length));
  s.spawnTimer = .15; s.waveDelay = 0;
  for (const p of s.players) {
    if (p.hp <= 0) continue;
    p.charges = Math.min(4, p.charges + 1);
    for (const w of WEAPON_IDS) if (WEAPONS[w].unlock === s.wave && w !== 'sidearm') { p.weapon = w; p.reload = 0; }
  }
  event(s, 'wave', { x: ARENA.width / 2, y: ARENA.height / 2 }, { amount: s.wave });
}
export function updateWaves(s: GameState, dt: number) {
  if (s.spawnRemaining === 0 && s.enemies.length === 0) {
    s.waveDelay -= dt;
    if (s.waveDelay <= 0) startWave(s);
    return;
  }
  if (!s.spawnRemaining || s.enemies.length >= 100) return;
  s.spawnTimer -= dt;
  if (s.spawnTimer > 0) return;
  const gate = GATES[Math.floor(random(s) * GATES.length)]!;
  const kind = s.wave >= 2 && random(s) < Math.min(.25, .075 + s.wave * .012) ? 'spitter' : 'walker';
  const hp = kind === 'walker' ? 50 + Math.min(70, (s.wave - 1) * 5) : 150 + Math.min(160, (s.wave - 2) * 12);
  s.enemies.push({
    id: s.nextId++, kind, pos: { x: gate.x + (random(s) - .5) * 100, y: gate.y },
    hp, maxHp: hp, radius: kind === 'walker' ? 16 : 23,
    speed: kind === 'walker' ? 70 + random(s)*28 + Math.min(50,s.wave*3) : 54 + Math.min(32,s.wave*2),
    attack: kind === 'walker' ? 0 : 1.4, hurt: 0
  });
  s.spawnRemaining--; s.spawnTimer = clamp(.65 - .035 * s.wave, .18, .65) / Math.sqrt(s.players.length);
}
