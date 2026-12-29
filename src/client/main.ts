import './style.css';
import { DT, WEAPON_IDS, WEAPONS } from '../core/index.ts';
import { Renderer } from './renderer.ts';
import { Input } from './input.ts';
import { Sound } from './audio.ts';
import { LocalSession, type GameSession } from './session.ts';
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=el<HTMLCanvasElement>('arena'), renderer=new Renderer(canvas), input=new Input(canvas), sound=new Sound();
let session:GameSession=new LocalSession(), game=session.state, mode:'menu'|'active'|'paused'|'over'='menu', acc=0, last=performance.now(), toastTime=0;
let best=0;try{best=Math.max(0,Number(localStorage.getItem('breach.best'))||0);sound.muted=localStorage.getItem('breach.muted')==='true';}catch{}
const overlay=el('overlay'), start=el<HTMLButtonElement>('start'), pause=el<HTMLButtonElement>('pause'), soundBtn=el<HTMLButtonElement>('sound'), charge=el<HTMLButtonElement>('charge');
const weaponButtons=WEAPON_IDS.map((id,i)=>{
  const b=document.createElement('button');b.className='weapon';b.type='button';
  const barrels=['M8 5h39v7H28v11H17l3-12H8z','M5 6h64v5H42v12H30l2-12H16v6H6z','M3 7h78v6H40l-5 10H22l6-10H3z','M5 5h73v11H44v6H29v-6H5z'];
  b.innerHTML='<span class="slot">'+(i+1)+'</span><svg class="weapon-art" viewBox="0 0 90 26" aria-hidden="true"><path fill="currentColor" d="'+barrels[i]+'"/></svg><b>'+WEAPONS[id].name+'</b><small></small>';
  b.addEventListener('click',()=>input.select(id));el('weapons').append(b);return b;
});
function showMode(next:typeof mode){
  mode=next;input.clear();acc=0;overlay.hidden=next==='active';pause.disabled=next==='menu'||next==='over';pause.textContent=next==='paused'?'Resume':'Pause';el('touch-controls').classList.toggle('active',next==='active');
  if(next==='paused'){el('overlay-kicker').textContent='SHIFT PAUSED';el('overlay-title').textContent='TAKE A BREATH.';el('overlay-desc').textContent='Your run is on hold. Resume whenever you are ready.';start.innerHTML='Resume shift <span>→</span>';el('overlay-hint').textContent='Press Esc to resume';}
  if(next==='over'){el('overlay-kicker').textContent='SHIFT COMPLETE';el('overlay-title').textContent='OVERRUN.';const p=game.players[0]!;el('overlay-desc').textContent='Wave '+game.wave+' · '+p.kills+' eliminated · '+p.score.toLocaleString()+' points';start.innerHTML='Try again <span>→</span>';el('overlay-hint').textContent='New run, same dock.';}
}
function togglePause(){if(mode==='active')showMode('paused');else if(mode==='paused')showMode('active');}
input.onPause=togglePause;pause.addEventListener('click',togglePause);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='active')showMode('paused');});
window.addEventListener('blur',()=>{if(mode==='active')showMode('paused');});
function toast(w:number){el('wave-toast').textContent='WAVE '+String(w).padStart(2,'0')+' INCOMING';el('wave-toast').hidden=false;toastTime=2;}
start.addEventListener('click',()=>{sound.unlock();if(mode==='paused'){showMode('active');return;}session=new LocalSession(crypto.getRandomValues(new Uint32Array(1))[0]);game=session.state;renderer.clear();showMode('active');toast(game.wave);});
function syncSound(){soundBtn.textContent=sound.muted?'Sound off':'Sound on';soundBtn.setAttribute('aria-pressed',String(sound.muted));}
soundBtn.addEventListener('click',()=>{sound.muted=!sound.muted;if(!sound.muted)sound.unlock();syncSound();try{localStorage.setItem('breach.muted',String(sound.muted));}catch{}});syncSound();
charge.addEventListener('click',()=>input.deploy());
function hud(){
  const p=game.players[0]!,inv=p.inventory[p.weapon],spec=WEAPONS[p.weapon];
  el('wave').textContent=String(game.wave).padStart(2,'0');
  el('remaining').textContent=game.spawnRemaining+game.enemies.length===0?'Next wave in '+Math.ceil(game.waveDelay)+'s':(game.spawnRemaining+game.enemies.length)+' incoming';
  el('health').textContent=String(Math.ceil(p.hp));el('health-bar').style.width=(p.hp/p.maxHp*100)+'%';el('health-bar').style.background=p.hp<30?'#ff8b6a':'#d4ff79';
  el('score').textContent=String(p.score).padStart(6,'0');
  if(p.score>best){best=p.score;try{localStorage.setItem('breach.best',String(best));}catch{}}
  el('best').textContent=String(best).padStart(6,'0');el('streak').textContent='×'+Math.min(5,1+Math.floor(Math.max(0,p.streak-1)/4))+' multiplier'+(p.streak?' · '+p.streak+' streak':'');
  el('ammo').textContent=String(inv.rounds).padStart(2,'0');el('reserve').textContent=inv.reserve<0?'∞':String(inv.reserve);
  el('reload-state').textContent=p.reload>0?'Reloading…':inv.rounds===0?'Reload [R]':'Ready';(el('reload-progress').firstElementChild as HTMLElement).style.width=(p.reload>0?(1-p.reload/spec.reload)*100:0)+'%';
  el('charges').textContent=String(p.charges);charge.disabled=mode!=='active'||p.charges===0||p.chargeCooldown>0;
  const sec=Math.floor(game.tick*DT);el('clock').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  WEAPON_IDS.forEach((id,i)=>{const b=weaponButtons[i]!,locked=WEAPONS[id].unlock>game.wave;b.disabled=locked||mode!=='active';b.classList.toggle('active',p.weapon===id);b.setAttribute('aria-pressed',String(p.weapon===id));b.querySelector('small')!.textContent=locked?'Wave '+WEAPONS[id].unlock:p.inventory[id].rounds+' / '+(p.inventory[id].reserve===-1?'∞':p.inventory[id].reserve);});
}
function frame(now:number){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(mode==='active'){
    acc+=dt;
    while(acc>=DT){const wave=game.wave;session.advance(input.sample(game));game=session.state;renderer.onEvents(game.events);sound.play(game.events);acc-=DT;if(game.wave!==wave)toast(game.wave);if(game.phase==='over'){showMode('over');break;}}
    toastTime-=dt;if(toastTime<=0)el('wave-toast').hidden=true;
  }
  renderer.render(game,mode==='active'?dt:0);hud();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
