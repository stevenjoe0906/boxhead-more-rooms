import { createGame, step } from '../core/index.ts';
import type { Command, GameState } from '../core/index.ts';

/** Client-side boundary. A future remote session can submit commands and consume
 * authoritative state without coupling the renderer or input to the transport. */
export interface GameSession {
  readonly state: GameState;
  readonly playerId: string;
  advance(command: Command): void;
}

export class LocalSession implements GameSession {
  readonly playerId = 'local';
  readonly state: GameState;
  constructor(seed?: number) {
    this.state = createGame([this.playerId], seed);
  }
  advance(command: Command) {
    step(this.state, new Map([[this.playerId, command]]));
  }
}
