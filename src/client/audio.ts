import type { GameEvent } from '../core/types.ts';
export class Sound {
  muted = false;
  private ctx?: AudioContext;
  private noise?: AudioBuffer;
  unlock(){ if (!this.ctx) {
    try{this.ctx=new AudioContext();this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate);const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}catch{return;}
  } if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{}); }
  play(events:GameEvent[]) {
    const c=this.ctx;if(!c||!this.noise||this.muted||c.state!=='running')return;
    for(const e of events.slice(0,10)){
      if(e.type==='shot'&&!e.hostile||e.type==='blast'||e.type==='hurt'&&e.hostile){
        const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=this.noise;filter.type='lowpass';filter.frequency.value=e.type==='blast'?340:e.weapon==='scatter'?1000:2400;
        const now=c.currentTime, duration=e.type==='blast'?.42:e.weapon==='scatter'?.18:.085;gain.gain.setValueAtTime(e.type==='blast'?.18:.058,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);src.connect(filter).connect(gain).connect(c.destination);src.start();src.stop(now+duration);
      } else if(e.type==='pickup'||e.type==='wave'||e.type==='reload'||e.type==='charge'){
        const o=c.createOscillator(),g=c.createGain(),now=c.currentTime;o.type='sine';o.frequency.setValueAtTime(e.type==='wave'?660:370,now);o.frequency.exponentialRampToValueAtTime(e.type==='reload'?220:780,now+.12);g.gain.setValueAtTime(.035,now);g.gain.exponentialRampToValueAtTime(.001,now+.16);o.connect(g).connect(c.destination);o.start();o.stop(now+.16);
      }
    }
  }
}
