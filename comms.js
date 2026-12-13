// Scripted two-way calls. Portrait sheets contain resting, talking and blink cels.
const commFaces=new Image();commFaces.src='assets/comm.webp';
const callers={
 'ミナ':{id:'MINA',title:'作戦管制',station:'RAVEN / CONTROL',row:0},
 'リク':{id:'RIKU',title:'ケストレル搭乗員',station:'HV-07 / COCKPIT',row:1},
 'アキ':{id:'AKI',title:'元偵察隊員',station:'YURA / CLINIC',row:2},
 'ノア':{id:'NOAH',title:'自律生産AI',station:'NOAH / CORE',row:3},
 '記録':{id:'LOG',title:'作戦記録',station:'RAVEN / LOG'}
};
const reports=[
 ['ミナ','峠を越えたって。浄水器は無事よ。……リク、あの蟹から出た暗号鍵、うちの部隊のものだわ。'],
 ['リク','撃墜した機体の記録を再生してくれ。今の声、姉貴だ。「ここにはまだ人がいる」って……。'],
 ['ミナ','地図にない街へ水が送られてる。最終更新は今朝の六時よ。今も、誰かがいるの。'],
 ['ミナ','「水をありがとう」って……聞こえた？　向こうで子供が笑ってた。'],
 ['アキ','リク。……リク、聞こえる？　私だよ。'],
 ['リク','追手は振り切った。昨日までの味方を相手にするのは、思ったよりきついな。'],
 ['ミナ','見て、送水管の先。みんな灯りを持って道を教えてくれてる。あれがユラよ。'],
 ['アキ','もちろん、飛び方は覚えてるよ。……今のメロディー、ノアが流したの？'],
 ['リク','管制塔の灯りが消えた。……白い獣だ。あいつ、俺と同じ間合いで浮いてる。'],
 ['アキ','リク、聞こえる？　この音。水よ。下から、水道管を震わせて水が昇ってくる。']
];
function noah(p,w,h,t,power){
 const d=Math.min(w,h),r=d*.248;
 p.fillStyle='#071a23';p.fillRect(0,0,w,h);
 p.save();p.translate(w/2,h*.485);
 p.strokeStyle='#22404a';p.lineWidth=1;
 for(let i=-13;i<14;i++){p.beginPath();p.moveTo(i*24,-h);p.lineTo(i*24,h);p.moveTo(-w,i*24);p.lineTo(w,i*24);p.stroke()}
 const glow=p.createRadialGradient(0,0,0,0,0,d*.5);
 glow.addColorStop(0,'#d0ffff');glow.addColorStop(.15,'#49ebff99');glow.addColorStop(1,'#189fcd00');
 p.fillStyle=glow;p.fillRect(-w,-h,w*2,h*2);
 for(let i=0;i<16;i++){
  p.rotate(.15+.04*Math.cos(t+i));p.beginPath();
  p.ellipse(0,0,r*(.91+power*.12),r*(.56+.42*Math.sin(t+i*.7)),t*.25,0,TAU);
  p.strokeStyle=i%3?'#62fafa9a':'#ebfffc';p.lineWidth=d/310;p.stroke()
 }
 p.fillStyle='#f4ffff';p.beginPath();p.arc(0,0,r*(.13+power*.11),0,TAU);p.fill();p.restore()
}
function feed(p,who,x,y,w,h,t,voice,blink){
 const row=callers[who].row;
 p.save();p.translate(x,y);p.beginPath();p.rect(0,0,w,h);p.clip();
 if(row===3)noah(p,w,h,t,voice);
 else if(commFaces.naturalWidth){
  const cel=commFaces.naturalWidth/3,sz=cel-4,aspect=w/h;
  const sw=sz*Math.min(1,aspect),sh=sz/Math.max(1,aspect),sx=2+(sz-sw)/2,sy=row*cel+2+(sz-sh)*.395;
  const frame=blink?2:voice>.39?1:0;
  p.drawImage(commFaces,cel*frame+sx,sy,sw,sh,0,0,w,h)
 }
 p.restore()
}
// A single timeline drives captions, face animation and the radio waveform.
// Keep each reveal boundary at a full code point and pause after punctuation.
function captionTrack(text){
 let at=0;
 const marks=[0],ends=[0],chars=Array.from(text);
 for(let i=0;i<chars.length;i++){
  const c=chars[i];
  ends.push(ends[i]+c.length);
  at+=.073;
  if(/[。！？!?]/.test(c))at+=.42;
  else if(c==='…'&&chars[i+1]!=='…')at+=.26;
  else if(c==='、')at+=.105;
  marks.push(at)
 }
 return {text,marks,ends,duration:marks[chars.length-1]}
}
function captionAt(track,elapsed){
 const {marks,ends,text}=track;
 let i=1;
 while(i<marks.length-1&&marks[i]<=elapsed)i++;
 const words=text.slice(0,ends[i]);
 const talking=elapsed<marks[i]&&!/[。、「」！？…　]/.test(text[ends[i-1]]);
 return {words,talking}
}
const radioTracks=missions.map(m=>{
 const [who,line]=m[5].split('　');
 return {who,...captionTrack(line)}
});
// Optional on-device speech. Avoid sending the dialogue or any game data to a speech service.
const synth=window.speechSynthesis;
const localVoices=()=>synth?.getVoices().filter(v=>v.localService&&/^ja([-_]|$)/i.test(v.lang))||[];
let callSession=null;
function disconnect(){
 if(!callSession)return;
 cancelAnimationFrame(callSession.frame);
 if(callSession.utter)synth?.cancel();
 callSession=null
}
function videoCall(kind,n,summary=''){
 const isEnd=kind==='end',debrief=kind==='won';
 const [name,place,,boss,script]=missions[n];
 const lines=debrief?[reports[n]]:[...(isEnd?ending:script)];
 const openingNote=lines[0][0]==='記録'?lines.shift()[1]:'';
 panel(kind,isEnd?'RAVEN  /  EPILOGUE':'MISSION '+pad(n+1)+'  /  '+(debrief?'CLEAR':place),isEnd?'水の音':debrief?'作戦完了':name,`
 <div class="linkStatus"><i></i> 接続中 <time id="callTime">00:00</time><b>▂▄▆█</b></div>
 ${openingNote?'<div class="archiveNote">'+openingNote+'</div>':''}
 <div class="feeds">
  <div class="feed remote"><canvas id="remoteCam" width="720" height="500"></canvas>
    <div class="channel"><i></i><span id="remoteLabel"></span></div><b id="remoteName"></b>
  </div>
  <div class="localStack">
   <div class="feed local"><canvas id="localCam" width="420" height="290"></canvas>
    <div class="channel"><i></i> HV-07</div><b>リク</b>
   </div>
   <div class="callTarget">${isEnd?'<div class="endmark">RAVEN <small>SECTOR 07 / 2100</small></div>':'<canvas id="target" width="270" height="180"></canvas><div><small>'+(debrief?'撃破確認':'討伐目標')+'</small>'+boss+'</div>'}</div>
  </div>
 </div>
 <div class="subtitle" aria-live="polite"><div class="byline"><strong id="talker"></strong><span id="job"></span><canvas width="136" height="27" id="signal"></canvas><span id="position"></span></div><p class="caption"><span id="spokenLine"></span><span aria-hidden="true" id="words"></span></p></div>
 ${summary}
 <div class="callBar">
 ${debrief?'':`<div class="callNav"><button data-do="call:prev" aria-label="前の台詞" id="callPrev">‹</button><button data-do="call:auto" id="autoCall" aria-pressed="false">自動</button><button data-do="call:voice" id="readCall" hidden>読上げ</button></div>`}
 <div class="callActions">${debrief?button('home','タイトルへ')+button(save.cleared?'end':'shop',save.cleared?'その後へ':'武器庫へ',true):''}
 ${kind==='brief'?button('shop','武器庫'):''}
 ${!debrief?'<button id="callSkip" class="action" data-do="'+(isEnd?'home':'launch')+'">'+(isEnd?'終了':'出撃')+'</button>'+button('call:next','次へ',true):''}
 </div></div>`,'comms '+(debrief?'aftercall':''),debrief?'':'home');
 const s=callSession={kind,n,lines,idx:0,auto:false,started:performance.now(),peer:'ミナ'};
 if(!isEnd){
  const dest=$('target');
  sprites.decode().then(()=>paintUnit(dest.getContext('2d'),14+n,135,90,191)).catch(()=>{});
  flight.prepare(n)
 }
 $('words').addEventListener('click',()=>revealLine(s));
 sfx('connect',.41);
 showLine(s);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let last=0;
 function refresh(now){
  if(callSession!==s)return;
  s.frame=requestAnimationFrame(refresh);
  if(now-last<48||document.hidden)return;
  last=now;
  const seconds=(now-s.started)*.001,elapsed=(now-s.since)*.001;
  $('callTime').textContent=pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds)%60);
  const [who]=s.lines[s.idx];
  const frame=captionAt(s.track,elapsed);
  if(!s.revealed&&frame.words!==s.visible){
   s.visible=frame.words;
   $('words').textContent=s.visible;
   if(s.visible===s.track.text)revealLine(s)
  }
  const active=!s.revealed&&frame.talking&&(!s.utter||s.speaking);
  const power=active?Math.abs(Math.sin(18*elapsed)+.26*Math.sin(29*elapsed)):0;
  for(const [id,person,offset] of [['remoteCam',s.peer,0],['localCam','リク',1.49]]){
   const el=$(id),pen=el.getContext('2d'),talk=person===who?power:0;
   const blink=(seconds+offset)%3.89>3.75||(seconds+offset)%9.34>9.22;
   feed(pen,person,0,0,el.width,el.height,reduced?0:seconds,reduced?0:talk,!reduced&&blink)
  }
  const sig=$('signal'),pen=sig.getContext('2d');pen.clearRect(0,0,136,27);
  pen.fillStyle='#73e2cc';
  for(let k=0;k<34;k++){
   const h=2+(reduced?3:power*17)*(.45+.55*Math.sin(seconds*21+k*1.85))**2;
   pen.fillRect(4*k,13.5-h/2,2.5,h)
  }
  if(s.auto&&s.revealed&&!s.speaking&&now>=s.advanceAt){
   if(s.idx<s.lines.length-1){s.idx++;showLine(s)}else toggleAuto(s,false)
  }
 }
 refresh(performance.now())
}
function lineButton(s){
 const next=document.querySelector('[data-do="call:next"]');
 if(!next)return;
 const final=s.idx===s.lines.length-1;
 const label=!s.revealed?'全文表示':final?(s.kind==='end'?'タイトルへ':'出撃する'):'次へ';
 next.innerHTML=label+icon('go')
}
function revealLine(s){
 if(s.revealed)return;
 s.revealed=true;
 s.advanceAt=performance.now()+1450;
 $('words').textContent=s.track.text;
 lineButton(s)
}
function showLine(s){
 if(s.utter){synth.cancel();s.utter=null}
 const [who,words]=s.lines[s.idx];
 s.since=performance.now();s.speaking=false;
 s.track=captionTrack(words);s.visible=captionAt(s.track,0).words;s.revealed=false;
 s.peer=s.lines.slice(0,s.idx+1).reverse().find(([x])=>x!=='記録'&&x!=='リク')?.[0]||s.lines.find(([x])=>x!=='リク'&&x!=='記録')?.[0]||'ミナ';
 $('remoteLabel').textContent=callers[s.peer].station;
 $('remoteName').textContent=s.peer;
 $('remoteCam').parentElement.classList.toggle('talking',s.peer===who);
 $('localCam').parentElement.classList.toggle('talking',who==='リク');
 $('talker').textContent=who;$('job').textContent=callers[who].title;
 $('spokenLine').textContent=words;
 $('words').textContent=s.visible;
 $('position').textContent=pad(s.idx+1)+' / '+pad(s.lines.length);
 if($('callPrev')){
  const final=s.idx===s.lines.length-1;
  $('callPrev').disabled=!s.idx;
  $('callSkip').hidden=final;
  lineButton(s)
 }
 refreshVoiceControl();
 if(settings.narrate)readLine(s)
}
function refreshVoiceControl(){
 const btn=document.getElementById('readCall');if(!btn)return;
 btn.hidden=!localVoices().length||!settings.sound;
 btn.setAttribute('aria-pressed',!!settings.narrate)
}
synth?.addEventListener('voiceschanged',refreshVoiceControl);
function readLine(s){
 const voices=localVoices();if(!voices.length||!settings.sound)return;
 const [who,words]=s.lines[s.idx],u=new SpeechSynthesisUtterance(words);
 const row=callers[who].row??0;
 u.voice=voices[row%voices.length];u.lang='ja-JP';u.rate=.98;u.volume=Math.min(1,settings.fx/70);
 u.pitch=[1.07,.8,.99,.83][row];s.utter=u;s.speaking=true;
 u.onend=u.onerror=()=>{
  if(s.utter!==u)return;
  s.speaking=false;
  if(s.revealed)s.advanceAt=Math.max(s.advanceAt,performance.now()+650)
 };
 synth.speak(u)
}
function toggleAuto(s,on){
 s.auto=on;$('autoCall').setAttribute('aria-pressed',on)
}
function callAction(action){
 const s=callSession;if(!s||s.kind==='won')return;
 if(action==='voice'){
  settings.narrate=!settings.narrate;write('dust-sortie-settings',settings);
  refreshVoiceControl();
  if(settings.narrate)showLine(s);else{synth?.cancel();s.utter=null;s.speaking=false}
  return
 }
 if(action==='auto'){toggleAuto(s,!s.auto);sfx('select',.23);return}
 if(action==='next'&&!s.revealed){revealLine(s);return}
 if(action==='next'&&s.idx===s.lines.length-1){act(s.kind==='end'?'home':'launch');return}
 s.idx=clamp(s.idx+(action==='prev'?-1:1),0,s.lines.length-1);
 sfx('radio',.27);showLine(s)
}
function combatCall(g){
 const track=radioTracks[g.n],who=track.who;
 const t=g.t-g.duration*.47;
 const frame=captionAt(track,t);
 const voice=frame.talking?Math.abs(Math.sin(19*t)):0;
 const width=g.camera&&g.view===chaseView?553:690;
 box(15,94,width,86,'#091317ed');box(15,94,3,86,'#54e5cf');
 feed(ctx,who,21,98,78,78,t,voice,t>2&&t<2.15);
 label(who,114,124,20,'#80eed7');label(frame.words,114,157,Math.min(20,(width-111)/track.text.length),'white');
}
