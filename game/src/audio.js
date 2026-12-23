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
    osc.type=wave;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+time);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+time);
    osc.connect(gain);gain.connect(this.out);osc.start(t);osc.stop(t+time+.012);
  }
  sfxNoise(dur,vol,freq,endFreq,type='bandpass',q=1.6,delay=0) {
    const a=this.ctx,t=a.currentTime+delay;
    const src=a.createBufferSource(),flt=a.createBiquadFilter(),g=a.createGain();
    src.buffer=this.noiseBuf;
    flt.type=type; flt.frequency.setValueAtTime(freq,t);
    if(endFreq && endFreq!==freq) flt.frequency.exponentialRampToValueAtTime(Math.max(40,endFreq),t+dur);
    flt.Q.setValueAtTime(q,t);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+Math.min(.012,dur*.2));
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    src.connect(flt);flt.connect(g);g.connect(this.out);
    src.start(t);src.stop(t+dur+.02);
  }
  event(event,detail=-1) {
    if(!this.ctx||this.muted||this.volume<=.001)return;
    // Distinct per-item pickup chimes (0:boost, 1:shield, 2:trap, 3:magnet)
    if(event==='pickup') {
      if(detail===0) {
        [587.3,880,1318.5].forEach((n,i)=>this.tone(n,n*1.04,.16,.18,i*.048,'sawtooth'));
        this.tone(1760,2093,.22,.12,.11,'triangle');
      } else if(detail===1) {
        [659.3,987.8,1480,1975.5].forEach((n,i)=>this.tone(n,n*1.008,.28,.16,i*.042,'sine'));
      } else if(detail===2) {
        this.tone(493.9,370,.11,.19,0,'square');
        this.tone(370,554.4,.16,.19,.075,'triangle');
        this.tone(659.3,587.3,.12,.13,.15,'square');
      } else if(detail===3) {
        [440,659.3,1174.7].forEach((n,i)=>{
          this.tone(n,n*1.12,.2,.14,i*.052,'triangle');
          this.tone(n*1.01,n*1.14,.2,.1,i*.052,'sine');
        });
      } else {
        [740,988,1480].forEach((n,i)=>this.tone(n,n*1.013,.28,.2,i*.06,'triangle'));
      }
      return;
    }
    // Distinct per-item activation SFX
    if(event==='use') {
      if(detail===0) {
        // Turbo jet boost ignition
        this.tone(145,980,.46,.14,0,'sawtooth');
        this.tone(290,1320,.34,.11,.03,'triangle');
        this.sfxNoise(.42,.17,620,2900,'bandpass',1.1,0);
      } else if(detail===1) {
        // Energy shield dome deploy
        this.tone(392,784,.36,.16,0,'sine');
        this.tone(587.3,1174.7,.4,.14,.04,'triangle');
        this.tone(1174.7,1568,.44,.1,.09,'sine');
      } else if(detail===2) {
        // Mechanical trap drop behind kart
        this.tone(340,128,.16,.22,0,'triangle');
        this.tone(620,240,.09,.12,.02,'square');
        this.sfxNoise(.08,.11,1400,450,'bandpass',2.2,0);
      } else if(detail===3) {
        // Electromagnetic signal-lock / draft tow pulse
        [523.3,698.5,1046.5].forEach((n,i)=>this.tone(n,n*1.26,.19,.13,i*.055,'triangle'));
        this.tone(165,246.9,.38,.12,0,'sawtooth');
      } else {
        [880,1320].forEach((n,i)=>this.tone(n,n*1.01,.28,.18,i*.06,'triangle'));
      }
      return;
    }
    // Item hit & shield deflection
    if(event==='trapHit') {
      this.sfxNoise(.28,.2,2500,820,'bandpass',2.4,0);
      this.tone(390,74,.38,.26,0,'sawtooth');
      this.tone(220,52,.34,.22,.05,'triangle');
      return;
    }
    if(event==='shieldBlock') {
      this.tone(1568,2093,.24,.18,0,'sine');
      this.tone(1046.5,1318.5,.3,.16,.03,'triangle');
      this.sfxNoise(.12,.09,3200,5400,'highpass',1.2,0);
      return;
    }
    // Kart-to-kart bumper collision vs wall scrape
    if(event==='bump'||event==='tap') {
      this.tone(195,58,.15,.26,0,'sine');
      this.tone(760,410,.09,.12,0,'triangle');
      this.sfxNoise(.07,.13,1200,520,'bandpass',1.8,0);
      return;
    }
    if(event==='wall'||event==='hit') {
      this.tone(150,34,.26,.3,0,'sawtooth');
      this.sfxNoise(.2,.18,1180,420,'bandpass',1.3,0);
      return;
    }
    // Drift initiation, charge tier dings, drift/super/pad/launch boosts
    if(event==='slide') {
      this.sfxNoise(.08,.09,920,1480,'bandpass',2.2,0);
      return;
    }
    if(event==='charge1') {
      this.tone(698.5,880,.12,.11,0,'sine');
      return;
    }
    if(event==='charge2') {
      this.tone(987.8,1318.5,.15,.14,0,'triangle');
      this.tone(1318.5,1760,.16,.1,.035,'sine');
      return;
    }
    if(event==='driftBoost'||event==='burst') {
      this.tone(160,820,.36,.11,0,'sawtooth');
      this.sfxNoise(.28,.13,700,2200,'bandpass',1.1,0);
      return;
    }
    if(event==='superBoost') {
      this.tone(145,1040,.5,.14,0,'sawtooth');
      this.tone(290,1480,.42,.11,.03,'triangle');
      this.sfxNoise(.42,.18,640,3100,'bandpass',1.0,0);
      return;
    }
    if(event==='slipstream') {
      this.tone(320,1240,.32,.11,0,'triangle');
      this.sfxNoise(.26,.12,1100,3400,'bandpass',1.4,0);
      return;
    }
    if(event==='launch') {
      this.tone(240,1180,.36,.13,0,'sawtooth');
      this.sfxNoise(.26,.12,900,2800,'bandpass',1.2,0);
      return;
    }
    // Countdown, GO, Lap, Final Lap, Finish fanfare
    if(event==='count') {
      const base=detail===1?622.3:detail===2?554.4:523.3;
      this.tone(base,base*1.008,.26,.22,0,'triangle');
      this.tone(base*2,base*2.01,.18,.08,0,'sine');
      return;
    }
    if(event==='go') {
      [1046.5,1568,2093].forEach((n,i)=>this.tone(n,n*1.015,.44,.2,i*.035,'triangle'));
      this.tone(523.3,523.3,.46,.14,0,'sawtooth');
      return;
    }
    if(event==='lap') {
      [784,1046.5,1318.5].forEach((n,i)=>this.tone(n,n*1.01,.32,.2,i*.065,'triangle'));
      return;
    }
    if(event==='finalLap') {
      [880,1046.5,1318.5,1760].forEach((n,i)=>this.tone(n,n*1.015,.36,.22,i*.062,'sawtooth'));
      return;
    }
    if(event==='finish') {
      [523.3,659.3,784,1046.5,1318.5,1568,2093].forEach((n,i)=>this.tone(n,n*1.013,.68,.21,i*.092,'triangle'));
      this.tone(261.6,261.6,.85,.12,.15,'sine');
    }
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
