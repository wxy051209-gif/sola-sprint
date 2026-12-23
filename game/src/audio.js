'use strict';
// Single continuous motor and filtered tyre noise; cues use short envelopes.
class MotorAudio {
  constructor(music) {
    this.music=music;
    music.volume=.32;
    this.muted=false;
    this.paused=false;
    this.night=false;
    this.riso=false;
  }
  setTheme(theme) {
    this.night=!!theme.night;
    this.riso=!!theme.riso;
    if(this.night||this.riso) this.music.pause();
  }
  unlock() {
    if(!this.ctx) {
      const ctx=this.ctx=new AudioContext();
      this.out=ctx.createGain();this.out.connect(ctx.destination);
      this.motor=ctx.createOscillator(); this.motor.type='triangle';
      this.rpm=ctx.createOscillator();this.rpm.type='sine';
      this.motorGain=ctx.createGain();this.motorGain.gain.value=0;
      this.motor.connect(this.motorGain);this.rpm.connect(this.motorGain);
      this.motorGain.connect(this.out);
      this.motor.start();this.rpm.start();
      // Subtle dark telemetry sub-pad for Midnight theme (no extra audio file needed)
      this.pad=ctx.createOscillator();this.pad.type='sawtooth';this.pad.frequency.value=55;
      this.padFilter=ctx.createBiquadFilter();this.padFilter.type='lowpass';this.padFilter.frequency.value=210;
      this.padGain=ctx.createGain();this.padGain.gain.value=0;
      this.pad.connect(this.padFilter);this.padFilter.connect(this.padGain);this.padGain.connect(this.out);
      this.pad.start();
      const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=1460;
      this.tyres=ctx.createGain();this.tyres.gain.value=0;
      source.connect(filter);filter.connect(this.tyres);this.tyres.connect(this.out);
      source.start();
    }
    this.ctx.resume().catch(()=>{});
    this.sync();
  }
  sync() {
    if(!this.ctx)return;
    const on=!this.muted && !this.paused;
    this.out.gain.setTargetAtTime(on?.76:0,this.ctx.currentTime,.015);
    if(on && !this.night && !this.riso) this.music.play().catch(()=>{});
    else this.music.pause();
  }
  tone(hz,to,time,volume,delay=0,wave='sine') {
    const a=this.ctx,osc=a.createOscillator(),gain=a.createGain(),t=a.currentTime+delay;
    osc.type=wave;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+time);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+time);
    osc.connect(gain);gain.connect(this.out);osc.start(t);osc.stop(t+time+.01);
  }
  event(event) {
    if(!this.ctx||this.muted)return;
    const notes={count:[523],go:[1047,1568],pickup:[740,988,1480],use:[880,1320],lap:[784,1047,1318],finish:[523,659,784,1047,1318,1568,2093]};
    if(notes[event]) notes[event].forEach((n,i)=>this.tone(n,n*1.013,event==='finish'?.69:.36,.224,i*(event==='finish'?.106:.067),'triangle'));
    if(event==='burst') this.tone(138,945,.54,.097,0,'sawtooth');
    if(event==='hit'||event==='tap') this.tone(155,30,.27,event==='hit'?.32:.13,0,'triangle');
  }
  update(race) {
    if(!this.ctx)return;
    const c=race.player,t=this.ctx.currentTime,live=race.phase==='race';
    const pitch=47+c.v*3.23-14*Math.floor(c.v/12)+(c.boost?20:0);
    this.motor.frequency.setTargetAtTime(pitch,t,.07);
    this.rpm.frequency.setTargetAtTime(pitch*1.98+Math.sin(22*t)*2.8,t,.046);
    this.motorGain.gain.setTargetAtTime(live?.034+c.v*.00082:0,t,.08);
    this.tyres.gain.setTargetAtTime(live && (c.drift||c.spin)?.112:0,t,.043);
    if(this.padGain) {
      const synth=this.night||this.riso;
      const pulse=synth && live ? (this.riso ? .026+.012*Math.sin(t*13) : .032+.014*Math.sin(t*10.5)) : 0;
      const notes=this.riso?[110,130.8,146.8,130.8,98,110]:[55,55,65.4,49];
      this.pad.frequency.setTargetAtTime(notes[Math.floor(t*(this.riso?1.6:.75))%notes.length],t,this.riso?.06:.08);
      this.padFilter.frequency.setTargetAtTime((this.riso?360:180)+c.v*5.5,t,.08);
      this.padGain.gain.setTargetAtTime(pulse,t,.06);
    }
  }
}
