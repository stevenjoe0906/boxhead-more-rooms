import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, snapshot, ARENA, WEAPONS } from '../src/core/index.ts';
import { EMPTY_COMMAND } from '../src/core/players.ts';
import type { Command, GameState } from '../src/core/index.ts';
const idle = () => new Map<string,Command>();
function ticks(s:GameState,n:number,command:Partial<Command>={}) {
  for(let i=0;i<n;i++) step(s,new Map([['local',{...EMPTY_COMMAND,...command}]]));
}
test('creates up to five uniquely identified players',()=>{
  const s=createGame(['a','b','c','d','e']);assert.equal(s.players.length,5);assert.equal(s.spawnRemaining,60);
  assert.throws(()=>createGame([]));assert.throws(()=>createGame(['a','a']));assert.throws(()=>createGame(['1','2','3','4','5','6']));
});
test('same seed and commands produce identical simulation snapshots',()=>{
  const a=createGame(['local'],123),b=createGame(['local'],123);
  for(let i=0;i<600;i++){
    const commands=new Map([['local',{...EMPTY_COMMAND,move:{x:i%120<60?1:-1,y:0},aim:{x:0,y:-1},fire:i%100<80}]]);
    step(a,commands);step(b,commands);
  }
  assert.deepEqual(a,b);assert.deepEqual(JSON.parse(JSON.stringify(snapshot(a))),a);
  const c=snapshot(a);c.players[0]!.hp=1;assert.notEqual(c.players[0]!.hp,a.players[0]!.hp);
});
test('movement is normalized and constrained to arena',()=>{
  const s=createGame();const p=s.players[0]!;
  ticks(s,60,{move:{x:1,y:1}});
  assert.ok(Math.abs(Math.hypot(p.pos.x-480,p.pos.y-300)-230)<1);
  ticks(s,240,{move:{x:1,y:1}});
  assert.ok(p.pos.x<=ARENA.width-ARENA.inset-ARENA.playerRadius);
  assert.ok(p.pos.y<=ARENA.height-ARENA.inset-ARENA.playerRadius);
});
test('shooting, cooldown, and reload consume ammunition correctly',()=>{
  const s=createGame(),p=s.players[0]!;
  ticks(s,1,{fire:true});assert.equal(p.inventory.sidearm.rounds,11);
  ticks(s,1,{fire:true});assert.equal(p.inventory.sidearm.rounds,11);
  ticks(s,1,{reload:true});assert.ok(p.reload>0);
  ticks(s,60);assert.equal(p.inventory.sidearm.rounds,12);assert.equal(p.inventory.sidearm.reserve,-1);
  ticks(s,1,{weapon:'launcher'});assert.equal(p.weapon,'sidearm');
});
test('projectile damage counts kills and awards score',()=>{
  const s=createGame(),p=s.players[0]!;s.spawnRemaining=4;s.spawnTimer=999;
  s.enemies=[{id:100,kind:'walker',pos:{x:p.pos.x,y:p.pos.y-70},hp:20,maxHp:20,radius:16,speed:0,attack:999,hurt:0}];
  ticks(s,20,{fire:true});assert.equal(p.kills,1);assert.equal(p.score,100);
});
test('when enemies are cleared, the next wave unlocks a weapon',()=>{
  const s=createGame();s.spawnRemaining=0;s.enemies=[];s.waveDelay=.1;
  ticks(s,10);assert.equal(s.wave,2);assert.equal(s.players[0]!.weapon,'repeater');
});
test('mines arm, detonate near hostile enemies, and credit kills',()=>{
  const s=createGame(),p=s.players[0]!;s.spawnTimer=999;
  const before=p.charges;ticks(s,1,{charge:true});assert.equal(p.charges,before-1);assert.equal(s.mines.length,1);
  s.enemies=[{id:100,kind:'walker',pos:{x:p.pos.x+45,y:p.pos.y},hp:40,maxHp:40,radius:16,speed:0,attack:999,hurt:0}];
  ticks(s,35);assert.equal(s.mines.length,0);assert.equal(p.kills,1);
});
test('finite-ammo reload respects reserve and magazine size',()=>{
  const s=createGame(),p=s.players[0]!;s.wave=3;p.weapon='scatter';p.inventory.scatter={rounds:1,reserve:2};
  ticks(s,1,{reload:true});ticks(s,Math.ceil(WEAPONS.scatter.reload*60)+1);
  assert.equal(p.inventory.scatter.rounds,3);assert.equal(p.inventory.scatter.reserve,0);
});
test('party simulation accepts independent inputs and ends only if all players die',()=>{
  const s=createGame(['a','b']);const [a,b]=s.players;
  step(s,new Map([['a',{...EMPTY_COMMAND,move:{x:-1,y:0}}],['b',{...EMPTY_COMMAND,move:{x:1,y:0}}]]));
  assert.ok(a!.pos.x<461);assert.ok(b!.pos.x>499);a!.hp=0;step(s,idle());assert.equal(s.phase,'playing');
  b!.hp=0;step(s,idle());assert.equal(s.phase,'over');const tick=s.tick;step(s,idle());assert.equal(s.tick,tick);
});
