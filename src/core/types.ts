export type Vec = { x: number; y: number };
export type WeaponId = 'sidearm' | 'repeater' | 'scatter' | 'launcher';
export type EnemyKind = 'walker' | 'spitter';
export type Command = {
  move: Vec; aim: Vec; fire: boolean; reload: boolean;
  weapon?: WeaponId; charge?: boolean;
};
export type Inventory = { rounds: number; reserve: number };
export type Player = {
  id: string; pos: Vec; aim: Vec; hp: number; maxHp: number; weapon: WeaponId;
  inventory: Record<WeaponId, Inventory>; cooldown: number; reload: number;
  chargeCooldown: number; charges: number; kills: number; score: number;
  streak: number; streakTime: number; hurt: number;
};
export type Enemy = {
  id: number; kind: EnemyKind; pos: Vec; hp: number; maxHp: number;
  speed: number; radius: number; attack: number; hurt: number;
};
export type Projectile = {
  id: number; owner: string; hostile: boolean; kind: 'bullet' | 'rocket' | 'acid';
  pos: Vec; vel: Vec; radius: number; damage: number; ttl: number; splash: number;
};
export type Pickup = { id: number; pos: Vec; kind: 'medkit' | 'ammo'; ttl: number };
export type Mine = { id: number; pos: Vec; owner: string; arm: number };
export type GameEvent = { type: 'shot' | 'hurt' | 'kill' | 'blast' | 'pickup' | 'wave' | 'reload' | 'charge'; pos: Vec; weapon?: WeaponId; hostile?: boolean; amount?: number };
export type GameState = {
  tick: number; seed: number; nextId: number; phase: 'playing' | 'over';
  wave: number; waveDelay: number; spawnRemaining: number; spawnTimer: number;
  players: Player[]; enemies: Enemy[]; projectiles: Projectile[]; pickups: Pickup[]; mines: Mine[];
  events: GameEvent[];
};
