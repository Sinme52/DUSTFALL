const $=id=>document.getElementById(id);
const paths={
 archive:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14M5 9h4m-4 4h4m6-4h4m-4 4h4"/>',
 play:'<path fill="currentColor" stroke="none" d="M5 2 21 12 5 22Z"/>',
 arrow:'<path d="m8 5 7 7-7 7"/>',
 go:'<path stroke-width="2.8" d="m3 5 7 7-7 7m9-14 7 7-7 7"/>',
 game:'<path d="M8 5h8c4 0 5 4 6 11 .4 4-2.5 5-5 2l-2-2H9l-2 2c-2.5 3-5.4 2-5-2C3 9 4 5 8 5Z"/><path d="M6 11h4m-2-2v4m7-1h.2m2.4-2.5h.2"/>',
 settings:'<path d="m10 2-.7 2.3-2.1.9-2.3-1-2 3.5L4.6 10v4L3 16.3l2 3.5 2.3-1 2 .9L10 22h4l.7-2.3 2-.9 2.3 1 2-3.5-1.6-2.3v-4L21 7.7l-2-3.5-2.3 1-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.5"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 shrink:'<path d="M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3"/>',
 pause:'<path stroke-width="4" d="M8 4v16m8 0V4"/>',close:'<path d="m5 5 14 14m0-14L5 19"/>',
 swap:'<path d="M3 7h17l-4-4m5 14H4l4 4"/>',
 restart:'<path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
function logo(){
 const ctx=$('logo').getContext('2d');
 ctx.setTransform(3,0,-.39,3,62,6);
 ctx.fillStyle='#191a18';
 const letters=[
 [0,'M0 0H73L94 21V123L70 148H0Z M34 29V119H54L60 113V35L54 29Z'],
 [101,'M0 0H34V114L39 119H56L61 114V0H95V127L74 148H21L0 127Z'],
 [203,'M21 0H93V30H39L34 35V52L40 58H75L94 77V127L73 148H0V118H55L60 113V94L54 88H20L0 68V21Z'],
 [303,'M0 0H96V31H66V148H31V31H0Z'],
 [405,'M0 0H86V30H34V61H76V91H34V148H0Z'],
 [469,'M0 148L34 0H78L111 148H76L72 125H39L35 148Z M44 96H67L56 36Z'],
 [585,'M0 0H34V117H76V148H0Z'],
 [668,'M0 0H34V117H76L63 148H0Z']
 ];
 for(const [x,d] of letters){ctx.save();ctx.translate(x,0);ctx.fill(new Path2D(d),'evenodd');ctx.restore()}
 ctx.globalCompositeOperation='destination-out';
 // Pitted paint and elongated scratches across the stencil.
 let seed=762;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<19500;i++){
  const x=random()*745,y=random()*148;
  ctx.globalAlpha=.18+random()*.8;
  ctx.fillRect(x,y,random()**5*1.6+.13,random()*.83+.1);
  if(i%38===0) for(let j=0;j<12;j++)ctx.fillRect(x+random()*7,y+random()*3,random()*1.8,random()*.84);
 }
 for(let i=0;i<135;i++){
  ctx.save();ctx.translate(random()*745,random()*148);ctx.rotate(random()*.3-.32);
  ctx.fillRect(0,0,random()*18,.18+random()*.37);ctx.restore()
 }
}
function read(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
function write(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
let settings=read('dust-sortie-settings',{sound:true,music:42,fx:65,shake:true});
let save=read('dust-sortie-1',null),state='home',slot=0,back='home';
if(save&&!save.ranks)save.ranks=weapons.map(()=>0);
function fresh(){return {ranks:weapons.map(()=>0),stage:0,money:0,owned:[0,1],load:[0,1],hp:0,speed:0,cleared:false}}
function persist(){write('dust-sortie-1',save)}
const square=(act,name,label)=>`<button class="square" data-do="${act}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
const bar=(act,name,label,hot=false)=>`<button class="bar ${hot?'primary':''}" data-do="${act}">${icon(name)}${label}${icon(hot?'go':'arrow')}</button>`;
const button=(act,label,hot=false)=>`<button class="action ${hot?'primary':''}" data-do="${act}">${label}${hot?icon('go'):''}</button>`;
function utilities(){
 $('utility').innerHTML=square('sound',settings.sound?'sound':'mute',settings.sound?'消音':'音声をオン')+(document.fullscreenEnabled?square('full',document.fullscreenElement?'shrink':'full','全画面切替'):'')
}
function showScreen(name){
 disconnect();
 state=name;
 const fight=['play','pause','lost'].includes(name)||(['settings','help'].includes(name)&&back==='pause');
 $('field').hidden=!fight;
 $('home').hidden=fight;
 document.querySelector('header').hidden=fight;
 $('overlay').hidden=['home','play'].includes(name);
 if($('overlay').hidden)$('overlay').innerHTML='';
 if($('overlay').hidden){document.querySelector("header").inert=false;$("home").inert=false;$("field").inert=false}
}
function home(){
 opening.reset();back='home';showScreen('home');
 $('menu').innerHTML=(save?bar('continue','play',save.cleared?'エンディング':'続きから',true)+bar('new','restart','はじめから'):bar('new','play','ゲーム開始',true))+bar('archive','archive','機体図鑑')+bar('help','game','操作方法')+bar('settings','settings','設定');
}
function panel(name,en,ja,content,cls='',close=''){
 const offset=name==='shop'&&state==='shop'?$('overlay').scrollTop:0;
 showScreen(name);
 $('overlay').innerHTML=`<section role="dialog" aria-modal="true" aria-label="${ja}" class="panel ${cls}"><div class="paneltop"><div><div class="eyebrow">${en}</div><h2>${ja}</h2></div>${close?square(close,'close','閉じる'):''}</div>${content}</section>`;
 $('overlay').scrollTop=offset;
 document.querySelector('header').inert=true;$('home').inert=true;$('field').inert=true;
}
function options(){
 panel('settings','SETTINGS','設定',`
 <label class="row"><strong>サウンド</strong><input type="checkbox" id="sound" ${settings.sound?'checked':''}></label>
 ${[['music','BGM'],['fx','効果音']].map(([key,label])=>`<label class="row"><strong>${label}</strong><input type="range" id="${key}" value="${settings[key]}"><span>${settings[key]}%</span></label>`).join('')}
 <details class="audition"><summary>サウンド試聴</summary>
 <label>BGM<select id="audition"><option value="">通常再生</option>${[['link','通信 ─ 砂海の呼び声'],['garage','武器庫 ─ 07号機'],['road','道中 ─ 砂塵の契約'],['night','道中 ─ 夜間送水路'],['titan','ボス ─ 鋼の獣'],['return','帰還 ─ アキの子守歌']].map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')}</select></label>
 <label>効果音<select id="sampleFx">${[...weapons.map(([name],i)=>['fire'+i,name]),['lift','発進'],['switch','装備切替'],['arrival','ボス登場'],['shatter','大型機撃破'],['connect','通信接続'],['upgrade','強化完了']].map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')}</select><button data-do="listen">▶ 再生</button></label>
 <p>サウンドをオンにしてお試しください。</p></details>
 <label class="row"><strong>リアルタイム3D</strong><input type="checkbox" id="models" ${flight.available()?(settings.models===false?'':'checked'):'disabled'}></label>
 <p>${flight.available()?'オフにすると軽量な見下ろし表示に固定され、タイトル・出撃・ボス演出も省略されます。':'この環境では3Dモデルから作成した画像を使用します。'}</p>
 <label class="row"><strong>タイトル・出撃・ボス演出</strong><input type="checkbox" id="movies" ${settings.movies!==false?'checked':''}></label>
 <label class="row"><strong>画面の振動</strong><input type="checkbox" id="shake" ${settings.shake?'checked':''}></label>
 <div class="actions">${button('back','戻る',true)}</div>`,'','back')
}
function help(){
 panel('help','CONTROLS','操作方法',`
 <div class="row"><strong>ホバー移動</strong><span><kbd>W A S D</kbd> / <kbd>↑ ← ↓ →</kbd></span></div>
 <div class="row"><strong>武器切替</strong><span><kbd>Space</kbd> / <kbd>Q</kbd></span></div>
 <div class="row"><strong>視点切替</strong><span><kbd>V</kbd> または <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd></span></div>
 <div class="row"><strong>演出スキップ</strong><kbd>Enter</kbd></div>
 <div class="row"><strong>一時停止</strong><span><kbd>Esc</kbd> / <kbd>P</kbd></span></div>
 <div class="row"><strong>ロックオン・射撃</strong><span>最も近い敵を自動攻撃</span></div>
 <p>4 キーで自機の背後から追従します。右上のレーダーは上が進行方向です。画面をドラッグしても移動できます。右下のボタンで武器を切り替え、赤い敵弾を避けましょう。撃破報酬は即座に所持金へ加算されます。武器庫で装備を購入したり、武器や機体を強化できます。</p>
 <div class="actions">${button('back','戻る',true)}</div>`,'','back')
}
function brief(){videoCall('brief',save.stage)}
function won(kills,bounty){
 const n=save.stage,contract=400+n*110;
 save.money+=contract;
 if(n===9)save.cleared=true;else save.stage++;
 persist();sfx('victory',.66);
 videoCall('won',n,`<div class="settlement">
  <div>撃破 ${kills}機<b>+${credits(bounty)}</b></div><div>契約達成<b>+${credits(contract)}</b></div>
  <div>今回の収入<b>${credits(bounty+contract)}</b></div><div>所持金<b>${credits(save.money)}</b></div>
 </div>`)
}
function pause(){
 if(state!=='play'&&state!=='settings'&&state!=='help')return;
 clearInput();back='pause';
 panel('pause','MISSION '+pad(save.stage+1),'一時停止',`<div class="row"><strong>所持金</strong><b class="number">${credits(save.money)}</b></div><div class="story">${button('resume','戦闘に戻る',true)}${button('help','操作方法')}${button('settings','設定')}${button('home','タイトルへ')}</div>`)
}
function lost(){
 sfx('lost',.68);
 panel('lost','SIGNAL LOST','機体大破','<p>撃破報酬 ＋'+credits(run.bounty)+'　／　所持金 '+credits(save.money)+'</p><p>獲得した報酬を武器庫で使用できます。</p><div class="actions">'+button('shop','武器庫へ')+button('launch','再出撃',true)+'</div>','loss')
}
function act(key){
 score.start();
 const [a,n]=key.split(':');
 switch(a){
 case 'new':if(save)panel('confirm','NEW GAME','はじめから','<p>保存されている進行状況と機体装備をリセットしますか？</p><div class="actions">'+button('home','キャンセル')+button('start','開始する',true)+'</div>');else act('start');break;
 case 'listen':sfx($('sampleFx').value,.64);return;
 case 'archive':openArchive();break;
 case 'depart-skip':opening.finish();break;
 case 'start':save=fresh();persist();slot=0;opening.launch(brief);break;
 case 'continue':if(save.cleared)act('end');else opening.launch(()=>act(save.stage?'shop':'brief'));break;
 case 'end':videoCall('end',9);break;
 case 'call':callAction(n);break;
 case 'brief':brief();break;
 case 'shop':shop();break;
 case 'slot':case 'page':case 'up':case 'equip':case 'tune':case 'preview':refit(a,n);break;
 case 'home':home();break;
 case 'back':back==='pause'?pause():home();break;
 case 'launch':showScreen('play');startBattle();break;
 case 'view':changeView();break;
 case 'skip':if(state==='play')endScene();break;
 case 'pause':pause();break;
 case 'resume':showScreen('play');break;
 case 'weapon':if(run.gun===+n)break;
 case 'switch':switchWeapon();break;
 case 'settings':options();break;
 case 'help':help();break;
 case 'sound':settings.sound=!settings.sound;write('dust-sortie-settings',settings);utilities();break;
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});break;
 }
 score.update();
 if(!['switch','weapon','view','launch','new','start','continue','brief','end','call'].includes(a))sfx('select',.23)
}
document.addEventListener('click',e=>{let b=e.target.closest('button[data-do]');if(b)act(b.dataset.do)});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.tagName==='SELECT'){score.start();return}
 settings[el.id]=el.type==='checkbox'?el.checked:+el.value;
 if(el.type==='range')el.nextElementSibling.textContent=el.value+'%';
 score.start();score.update();write('dust-sortie-settings',settings);utilities();
});
document.addEventListener('fullscreenchange',utilities);
document.addEventListener('keydown',e=>{
 if(e.repeat||$('app').inert)return;
 if(state==='archive'){archiveKey(e);return}
 if(callSession&&state!=='won'){
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'||(['Enter','Space'].includes(e.code)&&!e.target.closest('button,input'))){
   e.preventDefault();act('call:'+(e.code==='ArrowLeft'?'prev':'next'));return
  }
 }
 if(state==='depart'){if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();opening.finish()}return}
 if(state==='play'&&run.scene&&['Enter','Space'].includes(e.code)){e.preventDefault();endScene();return}
 if(state==='play'&&['KeyV','Digit1','Digit2','Digit3','Digit4'].includes(e.code)){
  e.preventDefault();changeView(e.code==='KeyV'?undefined:Number(e.code.slice(-1))-1);return
 }
 if(e.key==='Escape'){
  if(state==='play')pause();else if(state==='pause')act('resume');
  else if(['help','settings'].includes(state))act('back');
  else if(['brief','confirm','shop','end'].includes(state))home()
 }else if(e.code==='KeyP'&&['play','pause'].includes(state))act(state==='play'?'pause':'resume');
 else if(state==='play'&&['Space','KeyQ'].includes(e.code)){e.preventDefault();switchWeapon()}
 else if(e.key==='Enter'&&state!=='play'&&state!=='confirm'&&!e.target.closest('button,input'))document.querySelector(state==='home'?'#menu .primary':'#overlay .primary')?.click();
});
window.addEventListener('blur',()=>{clearInput();if(state==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});
logo();utilities();home();flight.prepare(save?.stage||0);
async function boot(){
 const app=$('app'),nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 app.inert=true;
 try{
  await nextFrame();
  await Promise.all([$('dunes').decode(),plumes.decode().catch(()=>{})]);
  opening.init();
 }catch(err){console.warn('Landscape unavailable',err)}
 if(!document.body.classList.contains('live-cover')){
  const cover=new Image();cover.src='assets/cover.webp';await cover.decode().catch(()=>{});
 }
 // Allow both decoded image and WebGL canvas to be composited behind the curtain.
 await nextFrame();await nextFrame();
 app.inert=false;app.classList.remove('booting')
}
boot();
