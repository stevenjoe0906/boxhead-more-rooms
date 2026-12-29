import type { WeaponId, Vec } from './types.ts';
export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;
export const MAX_PLAYERS = 5;
export const ARENA = { width: 960, height: 600, inset: 36, playerRadius: 15 };
export const GATES: Vec[] = [
  { x: 290, y: ARENA.inset + 18 },
  { x: 690, y: ARENA.height - ARENA.inset - 18 }
];
export const WEAPON_IDS: WeaponId[] = ['sidearm', 'repeater', 'scatter', 'launcher'];
export const WEAPONS = {
  sidearm: { name: 'SIDEARM', unlock: 1, magazine: 12, reserve: -1, damage: 30, interval: .22, reload: .85, speed: 750, pellets: 1, spread: .035, splash: 0 },
  repeater: { name: 'REPEATER', unlock: 2, magazine: 32, reserve: 96, damage: 16, interval: .085, reload: 1.15, speed: 800, pellets: 1, spread: .09, splash: 0 },
  scatter: { name: 'SCATTERGUN', unlock: 3, magazine: 6, reserve: 30, damage: 23, interval: .66, reload: 1.4, speed: 680, pellets: 7, spread: .48, splash: 0 },
  launcher: { name: 'LAUNCHER', unlock: 5, magazine: 3, reserve: 9, damage: 100, interval: .95, reload: 1.8, speed: 430, pellets: 1, spread: .018, splash: 86 }
} satisfies Record<WeaponId, {name:string; unlock:number; magazine:number; reserve:number; damage:number; interval:number; reload:number; speed:number; pellets:number; spread:number; splash:number}>;
