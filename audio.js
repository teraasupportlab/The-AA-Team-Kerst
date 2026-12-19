'use strict';
// Speler, tijdelijke beat, muziekanalyse en stadionrumoer.
const Sound={ctx:null,buf:null,src:null,playing:false,off:0,at:0,info:null,demo:true,muted:false,
 init(){if(this.ctx)return;this.ctx=new (window.AudioContext||webkitAudioContext)();const c=this.ctx;this.out=c.createGain();this.out.connect(c.destination);
  const n=c.createBuffer(1,c.sampleRate*5,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const fade=c.sampleRate*.3|0;for(let i=0;i<fade;i++)d[i]=d[i]*i/fade+d[d.length-fade+i]*(1-i/fade);
  this.roar=c.createGain();this.roar.gain.value=0;this.roar.connect(this.out);
  for(const [f,q,g] of [[520,.7,.7],[1150,.9,.5],[2500,1.2,.16]]){const s=c.createBufferSource();s.buffer=n;s.loop=true;s.loopEnd=5-.3;s.playbackRate.value=.8+Math.random()*.4;const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;const a=c.createGain();a.gain.value=g;s.connect(b).connect(a).connect(this.roar);s.start()}
 },
 time(){if(!this.playing)return this.off;return Math.min(this.buf.duration,this.off+Math.max(0,this.ctx.currentTime-this.at))},
 start(t=this.off){this.init();this.ctx.resume();this.stop();if(t>=this.buf.duration-.05)t=0;const s=this.ctx.createBufferSource();s.buffer=this.buf;s.connect(this.out);this.off=t;this.at=this.ctx.currentTime+.04;s.start(this.at,t);this.src=s;this.playing=true},
 stop(){if(this.playing)this.off=this.time();this.playing=false;if(this.src){try{this.src.stop()}catch(e){}this.src=null}},
 seek(t){const p=this.playing;this.stop();this.off=t;if(p)this.start(t)},
 crowd(v){if(this.ctx)this.roar.gain.setTargetAtTime(v,this.ctx.currentTime,.25)},
 mute(m){this.muted=m;if(this.ctx)this.out.gain.setTargetAtTime(m?0:1,this.ctx.currentTime,.03)},
 async loadBytes(bytes){const b=knip(await new OfflineAudioContext(2,1,44100).decodeAudioData(bytes));this.stop();this.off=0;this.buf=b;this.demo=false;this.info=analyse(b)},
 async loadDemo(){this.buf=await makeDemo();this.off=0;this.demo=true;this.info=analyse(this.buf);this.info.beats=Array.from({length:Math.ceil(this.buf.duration*BPM/60)+2},(_,i)=>i*60/BPM)}
};
// Per deel van het lied berekenen en daarna aan elkaar plakken: veel sneller dan alles in één keer.
async function makeDemo(){
 const sr=22050,B=240/BPM,uit=new AudioBuffer({length:Math.ceil((BARS*B+2)*sr),sampleRate:sr,numberOfChannels:1}),delen=[];for(const s of SONG)delen.push(await demoDeel(s)); // na elkaar: tegelijk is juist veel trager
 delen.forEach((b,i)=>{uit.copyToChannel(b.getChannelData(0),0,Math.round(SONG[i].start*B*sr))});return uit;
}
// Haalt het stuk tussen KNIP[0] en KNIP[1] eruit, met een overvloeiing van 50 ms.
function knip(b){
 if(!KNIP)return b;const sr=b.sampleRate,a=Math.round(KNIP[0]*sr),z=Math.round(KNIP[1]*sr),f=Math.round(.025*sr),u=new AudioBuffer({length:b.length-(z-a),sampleRate:sr,numberOfChannels:b.numberOfChannels});
 for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=u.getChannelData(c);d.set(s.subarray(0,a-f));for(let i=-f;i<f;i++){const w=(i+f)/(2*f)*Math.PI/2;d[a+i]=s[a+i]*Math.cos(w)+s[z+i]*Math.sin(w)}d.set(s.subarray(z+f),a+f)}
 return u;
}
async function demoDeel(s){
 const beat=60/BPM,B=beat*4,len=s.bars*B,sr=22050,c=new OfflineAudioContext(1,Math.ceil(len*sr),sr);
 const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.connect(c.destination);const main=c.createGain();main.gain.value=.62;main.connect(comp);
 const noise=c.createBuffer(1,sr,sr),nd=noise.getChannelData(0);for(let i=0;i<sr;i++)nd[i]=Math.random()*2-1;
 const hz=m=>440*2**((m-69)/12);
 const env=(t,a,peak,d)=>{const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(main);return g};
 const nz=(t,type,f,peak,d)=>{const s=c.createBufferSource();s.buffer=noise;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;s.connect(b).connect(env(t,.002,peak,d));s.start(t,Math.random()*.4,d+.05)};
 const kick=(t,v=.95)=>{const o=c.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(44,t+.11);o.connect(env(t,.002,v,.26));o.start(t);o.stop(t+.32)};
 const clap=(t,v=.5)=>{nz(t,'bandpass',1500,v,.14);nz(t+.012,'bandpass',1900,v*.7,.1)};
 const tone=(t,m,d,v,type,cut,det=0)=>{const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(Math.max(160,cut*.35),t+d);const g=env(t,.008,v,d);f.connect(g);for(const x of det?[-det,det]:[0]){const o=c.createOscillator();o.type=type;o.frequency.value=hz(m);o.detune.value=x;o.connect(f);o.start(t);o.stop(t+d+.05)}};
 const V=[[57,0],[53,1],[48,1],[55,1]],R=[[48,1],[55,1],[57,0],[53,1]]; // grondtoon, majeur?
 const hook=[[0,76],[1,79],[1.5,79],[2,81],[3,79],[4,74],[5,79],[5.5,79],[6,76],[7,74],[8,76],[9,81],[9.5,81],[10,84],[11,81],[12,81],[13,79],[13.5,77],[14,76],[15,74]];
 const calmTune=[[0,76],[1.5,74],[3,72],[4,72],[6,69],[8,67],[9.5,69],[11,72],[12,74],[14,71]];
 for(let b=0;b<s.bars;b++){
  const t=b*B,ch=/refrein|slot/.test(s.id),soft=/brug|boodschap|vers1/.test(s.id),chant=/kreet|outro/.test(s.id),build=/pre|aftellen/.test(s.id),intro=s.id==='intro',prog=ch||chant?R:V,[root,maj]=prog[b%4];
  if(intro||chant){kick(t);kick(t+beat*.5*1);clap(t+beat);kick(t+2*beat);kick(t+2.5*beat);clap(t+3*beat)}
  else if(build){const n=s.id==='aftellen'?[2,4]:[4,8];const k=n[Math.min(1,b/(s.bars/2)|0)];for(let i=0;i<k;i++){clap(t+i*B/k,.2+.3*b/s.bars);kick(t+i*B/k,.5)}}
  else if(!soft)for(let i=0;i<4;i++){kick(t+i*beat);if(i%2)clap(t+i*beat);nz(t+(i+.5)*beat,'highpass',7500,ch?.3:.17,.06);if(ch){nz(t+i*beat,'highpass',9000,.12,.03)}}
  if(!intro||b>3)for(const x of [0,maj?4:3,7])tone(t,root+12+x,soft?B*1.1:B*.95,soft?.13:.085,soft?'triangle':'sawtooth',ch?3200:1300,9);
  if(!soft&&s.id!=='aftellen'&&(!intro||b>3))for(let i=0;i<8;i++)if(i%2||!ch)tone(t+i*beat/2,root-12,.2,.3,'sawtooth',700);
  if((ch||s.id==='kreet1'||(s.id==='outro'&&b<4))&&b%4===0)for(const [x,m] of hook){tone(t+x*beat,m,.34,.15,'sawtooth',4200,7);tone(t+x*beat,m-12,.3,.09,'square',2200)}
  if(/vers|brug/.test(s.id)&&b%4===0)for(const [x,m] of calmTune)tone(t+x*beat,m,soft?1.1:.5,soft?.2:.12,'triangle',3000);
  if(ch&&b===0)nz(t,'highpass',4000,.4,1.6);
  if(build&&b===s.bars-1){const n=c.createBufferSource();n.buffer=noise;n.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(7000,t+B);const g=c.createGain();g.gain.setValueAtTime(.01,t);g.gain.linearRampToValueAtTime(.3,t+B);g.gain.setValueAtTime(0,t+B);n.connect(f).connect(g).connect(main);n.start(t);n.stop(t+B)}
 }
 return c.startRendering();
}
function analyse(buf){
 const sr=buf.sampleRate,H=Math.round(sr/100),a=buf.getChannelData(0),b=buf.numberOfChannels>1?buf.getChannelData(1):a,N=Math.floor(a.length/H);
 const low=new Float32Array(N),mid=new Float32Array(N),high=new Float32Array(N),k1=1-Math.exp(-2*Math.PI*150/sr),k2=1-Math.exp(-2*Math.PI*2200/sr);let l1=0,l2=0,p=0;
 for(let i=0;i<N;i++){let x=0,y=0,z=0;for(let j=0;j<H;j++,p++){const v=(a[p]+b[p])*.5;l1+=k1*(v-l1);l2+=k2*(v-l2);x+=l1*l1;y+=(l2-l1)**2;z+=(v-l2)**2}low[i]=Math.sqrt(x/H);mid[i]=Math.sqrt(y/H);high[i]=Math.sqrt(z/H)}
 const norm=f=>{const s=Float32Array.from(f).sort(),m=s[Math.floor(N*.97)]||1;for(let i=0;i<N;i++)f[i]=Math.min(1,f[i]/(m+1e-6))};[low,mid,high].forEach(norm);
 const on=new Float32Array(N);for(let i=3;i<N;i++)on[i]=Math.max(0,low[i]-low[i-3])+.6*Math.max(0,high[i]-high[i-3])+.3*Math.max(0,mid[i]-mid[i-3]);
 const hits=[];let last=-99;for(let i=2;i<N-2;i++)if(on[i]>.22&&on[i]>=on[i-1]&&on[i]>=on[i+1]&&i-last>9){hits.push([i/100,Math.min(100,Math.round(45+on[i]*45)),high[i]>low[i]?1:0]);last=i}
 if(!hits.length)hits.push([0,0,0]);
 // tempo: kam-filter over de aanzetten, eerst grof en dan fijn
 const score=(bpm,steps)=>{const T=6000/bpm;let best=[-1,0];for(let k=0;k<steps;k++){const o=k/steps*T;let s=0,n=0;for(let x=o;x<N-1;x+=T,n++){const i=Math.round(x);s+=on[i]+.5*((on[i-1]||0)+(on[i+1]||0))}if(s/n>best[0])best=[s/n,o/100]}return best};
 let best=[-1,0,120];for(let q=80;q<165;q+=.25){const s=score(q,16),w=s[0]*Math.exp(-(((q-124)/55)**2));if(w>best[0])best=[w,s[1],q]}
 const c=best[2];best=[-1,0,c];for(let q=c-.3;q<=c+.3;q+=.01){const s=score(q,40);if(s[0]>best[0])best=[s[0],s[1],q]}
 // Elke tel apart volgen (dynamisch programmeren), want het tempo van de opname schuift.
 let q=best[2];if(q<100)q*=2;const T=6000/q,sc=new Float32Array(N),from=new Int32Array(N).fill(-1);let top=0;for(const v of on)top=Math.max(top,v);
 for(let i=0;i<N;i++){let b=0,f=-1;for(let d=Math.round(T*.75);d<=T*1.3;d++){const j=i-d;if(j<0)break;const x=sc[j]-9*Math.log(d/T)**2;if(x>b){b=x;f=j}}sc[i]=b+on[i]/top;from[i]=f}
 let z=N-1;for(let i=Math.max(0,N-Math.round(T*1.5));i<N;i++)if(sc[i]>sc[z])z=i;const beats=[];for(;z>=0;z=from[z])beats.unshift(z/100);while(beats[0]>T/100)beats.unshift(beats[0]-T/100);while(beats.at(-1)<N/100+1)beats.push(beats.at(-1)+T/100);
 return {bands:[low,mid,high],hits,bpm:q,beats,
  at(t){const i=Math.max(0,Math.min(N-1,Math.floor(t*100)));const f=x=>{let m=0;for(let k=Math.max(0,i-7);k<=i;k++)m=Math.max(m,x[k]*(1-(i-k)*.1));return m};return [f(low),f(mid),f(high)]}};
}
