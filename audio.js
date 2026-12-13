// All routing stays local. Decoding and playback start on a user gesture.
const score=(()=>{
 let a,master,music,fx,limiter,nowPlaying=null,hover,bank,desired='',serial=0,muted=true;
 const pending=new Map(),recent=new Map();
 function bus(to,level=1){
  const g=a.createGain();g.gain.value=level;g.connect(to);return g
 }
 function decode(name){
  if(pending.has(name))return pending.get(name);
  const bytes=Uint8Array.from(atob(soundAssets[name]),v=>v.charCodeAt(0));
  const load=a.decodeAudioData(bytes.buffer).catch(err=>{console.warn('Sound unavailable',name,err);return null});
  pending.set(name,load);return load
 }
 function start(){
  if(!window.AudioContext)return;
  if(!a){
   try{a=new AudioContext({latencyHint:'interactive'})}catch{return}
   limiter=a.createDynamicsCompressor();
   limiter.threshold.value=-10;limiter.knee.value=9;limiter.ratio.value=7;
   limiter.attack.value=.004;limiter.release.value=.21;limiter.connect(a.destination);
   master=bus(limiter,0);music=bus(master,0);fx=bus(master,0);
   decode('effects').then(buffer=>{bank=buffer});
   setInterval(update,80)
  }
  if(a.state==='suspended')a.resume().catch(()=>{});
  update()
 }
 function ramp(param,value,speed=.035){
  param.setTargetAtTime(value,a.currentTime,speed)
 }
 function voice(buffer,to,volume,pan=0,rate=1){
  const src=a.createBufferSource(),gain=bus(to,volume);
  src.buffer=buffer;src.playbackRate.value=rate;
  let pos;
  if(a.createStereoPanner){
   pos=a.createStereoPanner();pos.pan.value=clamp(pan,-1,1);src.connect(pos).connect(gain)
  }else src.connect(gain);
  src.onended=()=>{src.disconnect();pos?.disconnect();gain.disconnect()};
  return {src,gain,pos}
 }
 function stop(v,time){
  if(!v)return;
  ramp(v.gain.gain,0,time/4);v.src.stop(a.currentTime+time)
 }
 function choose(){
  if(state==='settings'&&$('audition')?.value)return $('audition').value;
  if(state==='play')return run?.won?'return':run?.boss?'titan':[3,5,6,7].includes(run?.n)?'night':'road';
  if(state==='shop'||state==='archive')return 'garage';
  if(state==='won'||state==='end')return 'return';
  if(state==='pause'||(back==='pause'&&['settings','help'].includes(state)))return desired;
  return 'link'
 }
 async function change(name){
  desired=name;
  const token=++serial,buffer=await decode(name);
  if(token!==serial||!buffer)return;
  const prev=nowPlaying;
  const v=voice(buffer,music,0);
  v.src.loop=true;v.src.start();ramp(v.gain.gain,1,.17);
  nowPlaying=v;stop(prev,.82);
  // Release decoded long tracks after the crossfade.
  for(const key of pending.keys())if(key!=='effects'&&key!==name)pending.delete(key)
 }
 function update(){
  if(!a)return;
  const on=settings.sound&&!document.hidden;
  const paused=state==='pause'||back==='pause'&&['settings','help'].includes(state)&&!$('audition')?.value;
  if(muted!==!on){muted=!on;ramp(master.gain,on?.97:0,.014)}
  ramp(music.gain,settings.music/100*(paused?.24:state==='brief'||state==='end'?.76:1.04));
  ramp(fx.gain,settings.fx/100*(paused?.36:1));
  if(!on)return;
  const name=choose();
  if(name!==desired)change(name);
  const flying=state==='play'&&run&&!run.won&&!run.down;
  if(flying&&bank){
   if(!hover){
    hover=voice(bank,fx,0);
    const [s,d]=cueTimes.hover;
    hover.src.loop=true;hover.src.loopStart=s+.16;hover.src.loopEnd=s+d-.16;
    hover.src.start(0,s+.16)
   }
   const p=run.p,v=Math.min(1,Math.hypot(p.vx,p.vy)/400);
   ramp(hover.src.playbackRate,.72+.62*v,.12);
   ramp(hover.gain.gain,.102+.21*v,.08);
   if(hover.pos)ramp(hover.pos.pan,(p.x-360)/1080,.1)
  }else if(hover){stop(hover,.25);hover=null}
 }
 function cue(name,volume=.55,x=360,rate=1){
  if(!a||!settings.sound||!settings.fx||document.hidden||!cueTimes[name])return;
  if(!bank){
   const stamp=performance.now();
   decode('effects').then(b=>{if(b&&performance.now()-stamp<550){bank=b;cue(name,volume,x,rate)}});
   return
  }
  const gap=name==='hit'?.055:name==='lock'?.29:name==='enemy'?.072:.024;
  if(a.currentTime-(recent.get(name)??-1)<gap)return;
  recent.set(name,a.currentTime);
  const [offset,duration]=cueTimes[name];
  const v=voice(bank,fx,volume,(x-360)/510,rate);
  v.src.start(0,offset,duration)
 }
 return {start,update,cue}
})();
function sfx(name,volume,x,rate){score.cue(name,volume,x,rate)}
document.addEventListener('visibilitychange',score.update);
