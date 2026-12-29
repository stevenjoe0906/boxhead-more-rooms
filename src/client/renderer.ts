import { ARENA, GATES, WEAPONS } from '../core/config.ts';
import type { GameEvent, GameState, Vec } from '../core/types.ts';
type Particle = { x:number; y:number; vx:number; vy:number; life:number; max:number; size:number; color:string };
type Ring = { pos:Vec; radius:number; life:number; max:number };
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private floor: HTMLCanvasElement;
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private shake = 0;
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.floor = document.createElement('canvas');
    this.floor.width = ARENA.width; this.floor.height = ARENA.height;
    this.drawFloor(this.floor.getContext('2d')!);
  }
  clear() { this.particles = []; this.rings = []; this.shake = 0; }
  private drawFloor(c:CanvasRenderingContext2D) {
    const { width:w,height:h,inset:i } = ARENA;
    c.fillStyle='#111c21';c.fillRect(0,0,w,h);
    c.fillStyle='#28373a'; c.fillRect(i,i,w-i*2,h-i*2);
    // Industrial plates, corner chamfers and asymmetrical loading gates.
    for(let y=i;y<h-i;y+=44) for(let x=i;x<w-i;x+=44){
      c.fillStyle=(Math.floor((x-i)/44)+Math.floor((y-i)/44))%2?'#29383a':'#2b393b';
      c.fillRect(x,y,Math.min(43,w-i-x),Math.min(43,h-i-y));
      c.fillStyle='#ffffff0a';c.fillRect(x+3,y+3,1,1);
    }
    const grd=c.createRadialGradient(w/2,h/2,50,w/2,h/2,530);grd.addColorStop(0,'#94ceb40a');grd.addColorStop(1,'#0e191f65');c.fillStyle=grd;c.fillRect(i,i,w-2*i,h-2*i);
    c.strokeStyle='#7d969050';c.lineWidth=1;c.setLineDash([12,10]);c.strokeRect(i+18,i+18,w-2*i-36,h-2*i-36);c.setLineDash([]);
    c.strokeStyle='#8caaa338';c.lineWidth=2;c.beginPath();c.arc(w/2,h/2,75,0,Math.PI*2);c.stroke();c.beginPath();c.arc(w/2,h/2,42,0,Math.PI*2);c.stroke();
    c.font='800 16px monospace';c.textAlign='center';c.fillStyle='#aac5b72b';c.fillText('04',w/2,h/2+6);
    c.lineWidth=6;c.strokeStyle='#131f21';c.strokeRect(i-3,i-3,w-2*i+6,h-2*i+6);
    c.fillStyle='#41504e';c.fillRect(i-14,i-14, w-2*i+28,12);c.fillRect(i-14,h-i+2,w-2*i+28,12);
    c.fillRect(i-14,i-2,12,h-2*i+4);c.fillRect(w-i+2,i-2,12,h-2*i+4);
    // Distinct off-center illuminated loading lanes.
    GATES.forEach((g,n)=>{
      const y=n===0?i-16:h-i-2;
      c.fillStyle='#111b1f';c.fillRect(g.x-68,y,136,18);
      c.fillStyle='#c9a65a';for(let j=-64;j<64;j+=14)c.fillRect(g.x+j,y+3,6,12);
      c.fillStyle='#152224';c.fillRect(g.x-47,y-2,94,22);
      c.fillStyle='#789151';c.fillRect(g.x-44,y+7,88,3);
      c.fillStyle='#d4ff79';c.fillRect(g.x-66,y+2,5,14);c.fillRect(g.x+61,y+2,5,14);
      c.font='10px monospace';c.textAlign='center';c.fillStyle='#b9ccae88';c.fillText(n===0?'INLET A':'INLET B',g.x,n===0?i+33:h-i-25);
    });
    c.fillStyle='#152225';for(const [x,y] of [[i,i],[w-i,i],[i,h-i],[w-i,h-i]]){c.beginPath();c.arc(x,y,12,0,7);c.fill();}
  }
  onEvents(events:GameEvent[]) {
    for(const ev of events) {
      if(ev.type==='blast'){this.rings.push({pos:ev.pos,radius:ev.amount??80,life:.36,max:.36});this.shake=Math.max(this.shake,5);this.sparks(ev.pos,24,'#ffe39a',.6,155);}
      else if(ev.type==='kill')this.sparks(ev.pos,13,'#819d64',.55,110);
      else if(ev.type==='hurt') { this.sparks(ev.pos,ev.hostile?9:4,ev.hostile?'#f08f6b':'#c3dca1',.28,85);if(ev.hostile)this.shake=3; }
      else if(ev.type==='shot'&&!ev.hostile)this.sparks(ev.pos,3,'#e5eab9',.12,35);
      else if(ev.type==='pickup')this.rings.push({pos:ev.pos,radius:36,life:.3,max:.3});
    }
  }
  private sparks(p:Vec,n:number,color:string,max:number,speed:number){
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(Math.random()*.75+.25)*speed,life=max*(.4+Math.random()*.6);
      this.particles.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,size:Math.random()*3+1,color});}
  }
  render(s:GameState,dt:number){
    const c=this.ctx,{width:w,height:h}=ARENA;
    c.clearRect(0,0,w,h);c.save();
    if(this.shake>0){c.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake);this.shake=Math.max(0,this.shake-dt*28);}
    c.drawImage(this.floor,0,0);
    for(const item of s.pickups){
      const q= item.kind==='medkit'?'#86e9a1':'#efd47e';
      c.save();c.translate(item.pos.x,item.pos.y);c.globalAlpha=item.ttl<3?.45+.5*Math.abs(Math.sin(s.tick*.15)):1;
      c.shadowColor=q;c.shadowBlur=12;c.fillStyle='#142a25';c.strokeStyle=q;c.lineWidth=1.5;c.beginPath();c.roundRect(-11,-11,22,22,4);c.fill();c.stroke();c.shadowBlur=0;c.fillStyle=q;
      if(item.kind==='medkit'){c.fillRect(-2,-7,4,14);c.fillRect(-7,-2,14,4);}else{c.fillRect(-6,-6,3,12);c.fillRect(-1,-6,3,12);c.fillRect(4,-6,3,12);} c.restore();
    }
    for(const m of s.mines){c.save();c.translate(m.pos.x,m.pos.y);c.fillStyle='#142122';c.strokeStyle='#98a883';c.lineWidth=2;c.beginPath();c.arc(0,0,10,0,7);c.fill();c.stroke();c.fillStyle=m.arm>0?'#68766b':s.tick%24<12?'#ffc062':'#a77b32';c.fillRect(-3,-3,6,6);c.restore();}
    for(const e of s.enemies){
      const target=s.players.filter(p=>p.hp>0).sort((a,b)=>Math.hypot(a.pos.x-e.pos.x,a.pos.y-e.pos.y)-Math.hypot(b.pos.x-e.pos.x,b.pos.y-e.pos.y))[0];
      const a=target?Math.atan2(target.pos.y-e.pos.y,target.pos.x-e.pos.x):0;
      c.save();c.translate(e.pos.x,e.pos.y);c.rotate(a);
      c.fillStyle='#0c161b75';c.beginPath();c.ellipse(3,4,e.radius+3,e.radius,0,0,7);c.fill();
      if(e.kind==='walker'){
        const stride=Math.sin(s.tick*.12+e.id)*3;c.fillStyle='#627452';c.beginPath();c.ellipse(-5,8+stride,11,6,0,0,7);c.ellipse(-5,-8-stride,11,6,0,0,7);c.fill();
        c.fillStyle=e.hurt?'#edf6d1':'#78936a';c.strokeStyle='#3e543d';c.lineWidth=2;c.beginPath();c.ellipse(-4,0,12,13,0,0,7);c.fill();c.stroke();
        c.fillStyle=e.hurt?'#fff5b9':'#a9b88c';c.beginPath();c.arc(7,0,9,0,7);c.fill();c.fillStyle='#d6ff96';c.fillRect(11,-5,2,3);c.fillRect(11,2,2,3);
      }else{
        c.fillStyle=e.hurt?'#fff0c1':'#966a49';c.strokeStyle='#4d3529';c.lineWidth=3;c.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4;const r=j%2?19:24;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.stroke();
        c.fillStyle='#e7a458';c.beginPath();c.arc(8,0,12,0,7);c.fill();c.fillStyle='#3c261f';c.fillRect(12,-5,5,10);c.fillStyle='#ffe18c';c.fillRect(15,-3,2,6);
      }
      c.restore();
      if(e.hp<e.maxHp||e.kind==='spitter'){c.fillStyle='#142322';c.fillRect(e.pos.x-16,e.pos.y-e.radius-8,32,3);c.fillStyle=e.kind==='spitter'?'#f2ad65':'#96c986';c.fillRect(e.pos.x-16,e.pos.y-e.radius-8,32*Math.max(0,e.hp/e.maxHp),3);}
    }
    for(const b of s.projectiles){c.fillStyle=b.hostile?'#f2bd66':b.kind==='rocket'?'#ffca73':'#eaffb2';c.shadowColor=c.fillStyle;c.shadowBlur=b.kind==='bullet'?5:10;c.beginPath();c.arc(b.pos.x,b.pos.y,b.radius,0,7);c.fill();c.shadowBlur=0;}
    for(const p of s.players){
      c.save();c.translate(p.pos.x,p.pos.y);
      if(p.hp<=0){c.fillStyle='#64716d';c.beginPath();c.ellipse(0,0,17,9,.5,0,7);c.fill();c.restore();continue;}
      c.strokeStyle='#d4ff7988';c.lineWidth=1;c.beginPath();c.arc(0,0,21,0,7);c.stroke();
      c.rotate(Math.atan2(p.aim.y,p.aim.x));c.fillStyle='#0b1318aa';c.beginPath();c.ellipse(2,5,18,16,0,0,7);c.fill();
      c.fillStyle=p.hurt?'#ffad8b':'#789b9b';c.strokeStyle='#20353a';c.lineWidth=2;c.beginPath();c.roundRect(-13,-12,24,24,8);c.fill();c.stroke();
      c.fillStyle='#b8dbce';c.beginPath();c.arc(0,0,9,0,7);c.fill();c.fillStyle='#304d49';c.beginPath();c.roundRect(2,-7,5,14,2);c.fill();
      c.fillStyle='#111f24';c.fillRect(7,5,p.weapon==='launcher'?24:20,p.weapon==='launcher'?9:5);c.fillStyle='#b6c8c0';c.fillRect(11,5,p.weapon==='sidearm'?12:19,3);
      if(p.cooldown>WEAPONS[p.weapon].interval-.045){c.fillStyle='#f6e8aa';c.beginPath();c.moveTo(30,7);c.lineTo(39,1);c.lineTo(35,7);c.lineTo(39,13);c.closePath();c.fill();}
      c.restore();
    }
    this.particles=this.particles.filter(p=>p.life>0);for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.globalAlpha=Math.max(0,p.life/p.max);c.fillStyle=p.color;c.fillRect(p.x,p.y,p.size,p.size);}c.globalAlpha=1;
    this.rings=this.rings.filter(r=>r.life>0);for(const r of this.rings){r.life-=dt;c.globalAlpha=Math.max(0,r.life/r.max);c.strokeStyle='#ffde8a';c.lineWidth=3;c.beginPath();c.arc(r.pos.x,r.pos.y,Math.max(1,r.radius*(1-r.life/r.max)),0,7);c.stroke();}c.globalAlpha=1;c.restore();
    if(s.players[0]?.hurt>0){const g=c.createRadialGradient(w/2,h/2,220,w/2,h/2,500);g.addColorStop(0,'#ff553300');g.addColorStop(1,'#ff553344');c.fillStyle=g;c.fillRect(0,0,w,h);}
  }
}
