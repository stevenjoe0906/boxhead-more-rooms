import { ARENA, WEAPON_IDS } from '../core/config.ts';
import { toward, unit } from '../core/math.ts';
import type { Command, GameState, Vec, WeaponId } from '../core/types.ts';
export class Input {
  private keys=new Set<string>();
  private mouse: Vec | null=null;
  private shooting=false;
  private weapon?:WeaponId;
  private reload=false;
  private charge=false;
  private moveTouch:Vec={x:0,y:0};
  private aimTouch:Vec={x:0,y:0};
  private touchFire=false;
  onPause=()=>{};
  constructor(private canvas:HTMLCanvasElement) {
    window.addEventListener('keydown',e=>{
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
      if(e.code==='Escape'&&!e.repeat){this.onPause();return;}
      this.keys.add(e.code);
      if(!e.repeat){ if(e.code==='KeyR')this.reload=true; if(e.code==='KeyF')this.charge=true; if(/^Digit[1-4]$/.test(e.code))this.weapon=WEAPON_IDS[Number(e.code.slice(-1))-1]; }
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>this.clear());
    canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')this.mouse=this.position(e);});
    canvas.addEventListener('pointerdown',e=>{if(e.button===0&&e.pointerType!=='touch'){this.mouse=this.position(e);this.shooting=true;canvas.setPointerCapture(e.pointerId);}});
    canvas.addEventListener('pointerup',()=>this.shooting=false);canvas.addEventListener('pointercancel',()=>this.shooting=false);
    this.stick('move-stick',v=>this.moveTouch=v);
    this.stick('aim-stick',v=>{this.aimTouch=v;this.touchFire=!!(v.x||v.y);});
  }
  private position(e:PointerEvent){const r=this.canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*ARENA.width,y:(e.clientY-r.top)/r.height*ARENA.height};}
  private stick(id:string,update:(v:Vec)=>void){
    const el=document.getElementById(id)!,knob=el.firstElementChild as HTMLElement;let pointer:number|null=null;
    const move=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,mag=Math.hypot(x,y),range=r.width*.34;const u=mag>5?unit({x,y}):{x:0,y:0};knob.style.transform='translate('+u.x*Math.min(mag,range)+'px,'+u.y*Math.min(mag,range)+'px)';update(u);};
    el.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;el.setPointerCapture(pointer);move(e);});
    el.addEventListener('pointermove',move);const end=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;pointer=null;knob.style.transform='';update({x:0,y:0});};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
  }
  select(w:WeaponId){this.weapon=w;}
  deploy(){this.charge=true;}
  clear(){this.keys.clear();this.shooting=false;this.touchFire=false;this.moveTouch={x:0,y:0};this.aimTouch={x:0,y:0};this.reload=false;this.charge=false;this.weapon=undefined;}
  sample(s:GameState):Command {
    const p=s.players[0]!,has=(...k:string[])=>k.some(a=>this.keys.has(a));
    const move={x:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'))+this.moveTouch.x,y:Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp'))+this.moveTouch.y};
    let aim=this.mouse?toward(p.pos,this.mouse):p.aim;
    if(this.aimTouch.x||this.aimTouch.y)aim=this.aimTouch;
    else if(!this.mouse){const e=s.enemies.reduce<typeof s.enemies[number]|undefined>((a,b)=>!a||Math.hypot(b.pos.x-p.pos.x,b.pos.y-p.pos.y)<Math.hypot(a.pos.x-p.pos.x,a.pos.y-p.pos.y)?b:a,undefined);if(e)aim=toward(p.pos,e.pos);}
    const command={move,aim,fire:this.shooting||this.touchFire||has('Space'),reload:this.reload,weapon:this.weapon,charge:this.charge};
    this.weapon=undefined;this.reload=false;this.charge=false;return command;
  }
}
