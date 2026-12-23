'use strict';
// Continuous motor, filtered tyre noise, SFX cues, and 3 distinct offline scene BGMs.
class MotorAudio {
  constructor(music) {
    this.music=music;
    let saved=.75;
    try {
      const raw=localStorage.getItem('sola-sprint-volume');
      if(raw!==null && isFinite(Number(raw))) saved=clamp(Number(raw),0,1);
    } catch {}
    this.volume=saved;
    music.volume=.34*this.volume;
    this.muted=this.volume<=.001;
    this.paused=false;
    this.night=false;
    this.riso=false;
    this.themeId='solar';
    this.stepIdx=0;
    this.nextAt=0;
    this.live=false;
    this.speedNorm=0;
  }
  setVolume(v) {
    this.volume=clamp(Number(v)||0,0,1);
    this.muted=this.volume<=.001;
    this.music.volume=.34*this.volume;
    try { localStorage.setItem('sola-sprint-volume',String(Math.round(this.volume*100)/100)); } catch {}
    this.sync();
    return Math.round(this.volume*100);
  }
  stepVolume(delta) {
    const next=Math.round(clamp(this.volume+delta,0,1)*20)/20;
    return this.setVolume(next);
  }
  setTheme(theme) {
    this.night=!!theme.night;
    this.riso=!!theme.riso;
    this.themeId=theme.id||(this.night?'midnight':this.riso?'riso':'solar');
    this.stepIdx=0;
    if(this.ctx) {
      this.nextAt=this.ctx.currentTime+.04;
      this.sync();
    } else if(this.night||this.riso) {
      this.music.pause();
    }
  }
  unlock() {
    if(!this.ctx) {
      const ctx=this.ctx=new AudioContext();
      this.out=ctx.createGain();this.out.connect(ctx.destination);
      this.bgmBus=ctx.createGain();this.bgmBus.gain.value=.58;this.bgmBus.connect(this.out);
      this.motor=ctx.createOscillator(); this.motor.type='triangle';
      this.rpm=ctx.createOscillator();this.rpm.type='sine';
      this.motorGain=ctx.createGain();this.motorGain.gain.value=0;
      this.motor.connect(this.motorGain);this.rpm.connect(this.motorGain);
      this.motorGain.connect(this.out);
      this.motor.start();this.rpm.start();
      // Shared noise buffer for tyres & synthesized drums/claps
      const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      this.noiseBuf=noise;
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=1460;
      this.tyres=ctx.createGain();this.tyres.gain.value=0;
      source.connect(filter);filter.connect(this.tyres);this.tyres.connect(this.out);
      source.start();
      this.nextAt=ctx.currentTime+.05;
    }
    this.ctx.resume().catch(()=>{});
    this.sync();
  }
  sync() {
    this.music.volume=.34*this.volume;
    if(!this.ctx)return;
    const on=!this.muted && !this.paused && this.volume>.001;
    this.out.gain.setTargetAtTime(on?.82*this.volume:0,this.ctx.currentTime,.015);
    if(on && this.themeId==='solar') this.music.play().catch(()=>{});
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
  // Procedural synth voices for the 3 scene BGMs (all 100% offline Web Audio)
  voice(t,hz,dur,vol,wave='triangle',cutoff=2200,dest=this.bgmBus,detune=0) {
    const a=this.ctx, osc=a.createOscillator(), flt=a.createBiquadFilter(), g=a.createGain();
    osc.type=wave; osc.frequency.setValueAtTime(hz,t); if(detune) osc.detune.setValueAtTime(detune,t);
    flt.type='lowpass'; flt.frequency.setValueAtTime(cutoff,t);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+Math.min(.014,dur*.22));
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    osc.connect(flt); flt.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t+dur+.02);
  }
  kick(t,vol=.16,startHz=138,endHz=42) {
    const a=this.ctx, osc=a.createOscillator(), g=a.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(startHz,t);
    osc.frequency.exponentialRampToValueAtTime(endHz,t+.11);
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+.16);
    osc.connect(g); g.connect(this.bgmBus);
    osc.start(t); osc.stop(t+.18);
  }
  perc(t,dur,vol,freq,type='bandpass',q=1.8) {
    const a=this.ctx, src=a.createBufferSource(), flt=a.createBiquadFilter(), g=a.createGain();
    src.buffer=this.noiseBuf;
    flt.type=type; flt.frequency.setValueAtTime(freq,t); flt.Q.setValueAtTime(q,t);
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    src.connect(flt); flt.connect(g); g.connect(this.bgmBus);
    src.start(t); src.stop(t+dur+.02);
  }
  scheduleStep(t,step) {
    const s16=step%16, bar=Math.floor(step/16)%4;
    const energy=this.live?1:.55;
    if(this.themeId==='solar') {
      // Warm sunlit coastal rhythm accent layered over bgm-solar.mp3: marimba + handclap + bright brass
      if(!this.live) return;
      const marimba=[523.25,0,659.25,783.99,0,659.25,880,783.99,587.33,0,739.99,880,0,783.99,659.25,587.33];
      const note=marimba[s16];
      if(note) this.voice(t,note*(bar===3?1.122:1),.11,.036,'sine',2800);
      if(s16===4||s16===12) this.perc(t,.08,.045,1650,'bandpass',1.4);
      if(s16===0||s16===6||s16===10) this.perc(t,.03,.018,6400,'highpass',.9);
      if(s16===0 && bar%2===0) {
        for(const h of [523.25,659.25,783.99]) this.voice(t,h,.18,.018,'sawtooth',1600);
      }
      return;
    }
    if(this.themeId==='midnight') {
      // Solemn, deep, high-tension nocturnal synthwave/telemetry pulse (138 BPM, D minor)
      const roots=[73.42,73.42,58.27,65.41]; // D2, D2, Bb1, C2
      const root=roots[bar];
      const bassMult=[1,1,2,1, 1.5,1,2,1.189, 1,1,2,1, 1.5,1.335,1.189,1][s16];
      const cut=320+this.speedNorm*540+(s16%4===0?240:0);
      this.voice(t,root*bassMult,.13,.095*energy,'sawtooth',cut);
      if(s16%4===0) this.kick(t,.18*energy,128,38);
      if(s16%2===1) this.perc(t,.035,.032*energy,7200,'highpass',1.2);
      if(s16===4||s16===12) this.perc(t,.09,.042*energy,2100,'bandpass',1.8);
      // Solemn detuned string pad on bar downbeat
      if(s16===0) {
        const chords=[
          [293.66,349.23,440.00], // Dm
          [233.08,293.66,349.23], // Bb
          [196.00,293.66,392.00], // Gm
          [220.00,277.18,329.63]  // A
        ][bar];
        for(const hz of chords) {
          this.voice(t,hz,1.55,.024*energy,'sawtooth',880,this.bgmBus,-6);
          this.voice(t,hz,1.55,.022*energy,'sawtooth',880,this.bgmBus,6);
        }
      }
      // Crisp telemetry synth pulse arpeggio on beats
      const arp=[587.33,0,698.46,0,880,0,659.25,587.33][s16%8];
      if(arp && this.live) this.voice(t,arp,.09,.028,'square',1900);
      return;
    }
    // 1970s Riso Grand Prix — Funk / Big-Band Brass & Drum Groove (132 BPM, E Dorian)
    const funkBass=[82.41,0,82.41,98.00, 110.00,0,123.47,0, 82.41,0,146.83,123.47, 110.00,98.00,82.41,73.42];
    const bNote=funkBass[s16]*(bar===2?1.335:bar===3?1.498:1);
    if(bNote) this.voice(t,bNote,.14,.105*energy,'sawtooth',520+this.speedNorm*340);
    // Acoustic-style 70s funk drum kit
    if(s16===0||s16===7||s16===10) this.kick(t,.17*energy,150,48);
    if(s16===4||s16===12) {
      this.perc(t,.11,.085*energy,1950,'bandpass',1.1);
      this.voice(t,190,.06,.045*energy,'triangle',800);
    }
    if(s16%2===0) this.perc(t,.04,.026*energy,5800,'highpass',1.0);
    else if(s16%4===3) this.perc(t,.055,.022*energy,4900,'highpass',.8);
    // Punchy stacked 1970s big-band brass horn riff stabs!
    const hornHits={
      0:[329.63,415.30,493.88,659.25], // E7 bright stab
      3:[329.63,415.30,493.88],
      6:[369.99,440.00,554.37],
      10:[392.00,493.88,587.33],
      14:[440.00,554.37,659.25]
    };
    const riff=hornHits[s16];
    if(riff && (bar%2===0 || s16===0 || s16===10)) {
      const mul=bar===2?1.122:1;
      for(const hz of riff) {
        this.voice(t,hz*mul,s16===0?.24:.13,.026*energy,'sawtooth',2100,this.bgmBus,-5);
        this.voice(t,hz*mul,s16===0?.24:.13,.024*energy,'sawtooth',1950,this.bgmBus,5);
      }
    }
  }
  update(race) {
    if(!this.ctx)return;
    const c=race.player,c2=race.player2,t=this.ctx.currentTime,live=race.phase==='race';
    this.live=live;
    const topV=c2?Math.max(c.v,c2.v):c.v;
    const anyBoost=c.boost>0||(c2&&c2.boost>0);
    const anyDrift=(c.drift||c.spin)||(c2&&(c2.drift||c2.spin));
    this.speedNorm=clamp(topV/42,0,1);
    const pitch=47+topV*3.23-14*Math.floor(topV/12)+(anyBoost?20:0);
    this.motor.frequency.setTargetAtTime(pitch,t,.07);
    this.rpm.frequency.setTargetAtTime(pitch*1.98+Math.sin(22*t)*2.8,t,.046);
    this.motorGain.gain.setTargetAtTime(live?.034+topV*.00082:0,t,.08);
    this.tyres.gain.setTargetAtTime(live && anyDrift?.112:0,t,.043);
    // Drive offline lookahead BGM sequencer when unmuted & unpaused
    if(!this.muted && !this.paused && this.ctx.state==='running') {
      const bpm=this.themeId==='midnight'?138:this.themeId==='riso'?132:128;
      const stepDur=60/bpm/4;
      if(this.nextAt<t-.15) this.nextAt=t+.02;
      while(this.nextAt<t+.12) {
        this.scheduleStep(this.nextAt,this.stepIdx++);
        this.nextAt+=stepDur;
      }
    }
  }
}
