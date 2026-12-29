import { DT, MAX_PLAYERS } from './config.ts';
import { createPlayer, EMPTY_COMMAND, updatePlayer } from './players.ts';
import { fire, updateCombat } from './combat.ts';
import { updateEnemies } from './enemies.ts';
import { startWave, updateWaves } from './waves.ts';
import type { Command, GameState } from './types.ts';
/** A server can construct this state and process commands from up to five clients. */
export function createGame(playerIds: string[] = ['local'], seed = 0x743c9b2d): GameState {
  if (!playerIds.length || playerIds.length > MAX_PLAYERS || new Set(playerIds).size !== playerIds.length) throw new RangeError('Expected 1–5 unique player IDs');
  const s: GameState = {
    tick: 0, seed: seed >>> 0 || 1, nextId: 1, phase: 'playing', wave: 0, waveDelay: 0,
    spawnRemaining: 0, spawnTimer: 0, players: playerIds.map((id, i) => createPlayer(id, i, playerIds.length)),
    enemies: [], projectiles: [], pickups: [], mines: [], events: []
  };
  startWave(s);
  return s;
}
/** Advance exactly one deterministic tick; no DOM, timers, storage or network. */
export function step(s: GameState, inputs: ReadonlyMap<string, Command>): void {
  s.events = [];
  if (s.phase !== 'playing') return;
  s.tick++;
  for (const p of s.players) {
    const input = inputs.get(p.id) ?? { ...EMPTY_COMMAND, aim: p.aim };
    updatePlayer(s, p, input, DT);
    if (input.fire) fire(s, p);
  }
  updateWaves(s, DT);
  updateEnemies(s, DT);
  updateCombat(s, DT);
  if (s.spawnRemaining === 0 && s.enemies.length === 0 && s.waveDelay <= 0) s.waveDelay = 3.2;
  if (s.players.every(p => p.hp <= 0)) s.phase = 'over';
}
export function snapshot(s: GameState): GameState { return structuredClone(s); }
