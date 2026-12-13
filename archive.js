const library=[
 {id:'HV-07',name:'ケストレル',label:'RAVEN    /    07',type:'全高 12 m　・　ホバー機',place:'傭兵隊レイヴン',text:'リクが駆る無頭の人型機。背中の双発推進器と足裏のホバー機構で砂の上を滑走する。'},

  {
    "id": "E01-tank",
    "name": "無人戦車",
    "label": "UNIT 01",
    "place": "全ステージ",
    "mission": "通常敵",
    "type": "装軌型",
    "text": "低い車体を砂のうねりに隠しながら、輸送路を横切る。砂煙の奥で赤い光が一つ、先にこちらを向く。"
  },
  {
    "id": "E02-drone",
    "name": "双発ドローン",
    "label": "UNIT 02",
    "place": "全ステージ",
    "mission": "通常敵",
    "type": "飛行型",
    "text": "機体の両脇に大きなファンを備える。地上の戦車を追い越し、隊列を組んで機体の左右に回り込む。"
  },
  {
    "id": "B01-shiomaneki",
    "name": "シオマネキ",
    "label": "BOSS 01",
    "place": "カラ砂海・第七輸送路",
    "mission": "砂塵の契約",
    "type": "シオマネキ型",
    "text": "砂海に沈む旧道をまたぐ、真紅のはさみ。砂に足を取られる輸送車の横を、横歩きで難なく通り抜ける。"
  },
  {
    "id": "B02-hayabusa",
    "name": "ハヤブサ",
    "label": "BOSS 02",
    "place": "廃線高架・東回廊",
    "mission": "空の足跡",
    "type": "ハヤブサ型",
    "text": "途切れた高架をなぞって飛ぶ。左に旋回する直前に一度だけ翼を畳む癖に、リクは見覚えがあった。"
  },
  {
    "id": "B03-sasori",
    "name": "サソリ",
    "label": "BOSS 03",
    "place": "赤砂渓谷・採掘区",
    "mission": "毒針の谷",
    "type": "サソリ型",
    "text": "赤砂の谷に潜む機体。谷底から見上げると、尾の先に灯った赤い光だけが稜線を越えて動いていく。"
  },
  {
    "id": "B04-sai",
    "name": "サイ",
    "label": "BOSS 04",
    "place": "塩湖跡・北方堤防",
    "mission": "白い貯水池",
    "type": "サイ型",
    "text": "塩の白い結晶をまとい、浅瀬の向こうでじっと水門を守っている。最初の一歩で鏡のような水面が割れる。"
  },
  {
    "id": "B05-suzumebachi",
    "name": "スズメバチ",
    "label": "BOSS 05",
    "place": "南部自律生産区",
    "mission": "翅音の工場",
    "type": "スズメバチ型",
    "text": "工場にこだまする翅音に、やがて小さな羽音が重なる。琥珀色の翅の下から、次々とドローンが現れる。"
  },
  {
    "id": "B06-benishio",
    "name": "ベニシオ",
    "label": "BOSS 06",
    "place": "夕照平原・西ゲート",
    "mission": "帰還命令",
    "type": "シオマネキ型・派生機",
    "text": "夕照平原を横切る、かつて砂海で対峙した機体の同型機。青緑に光る装甲の向こうには、西ゲートが見える。"
  },
  {
    "id": "B07-yotaka",
    "name": "ヨタカ",
    "label": "BOSS 07",
    "place": "夜間送水幹線",
    "mission": "夜の渡り鳥",
    "type": "ハヤブサ型・派生機",
    "text": "送水管のすぐ上を、翼を広げたまま滑るように進む。眼下の街明かりが一瞬ずつ消え、機体の輪郭を描く。"
  },
  {
    "id": "B08-oo-sasori",
    "name": "オオサソリ",
    "label": "BOSS 08",
    "place": "第零整備廠",
    "mission": "鋼の脱皮",
    "type": "サソリ型・派生機",
    "text": "整備廠の天井に届くほどの尾が持ち上がる。床に散らばる古い装甲は、脱ぎ捨てられた殻のようだ。"
  },
  {
    "id": "B09-kurogane",
    "name": "クロガネ",
    "label": "BOSS 09",
    "place": "中央管制塔・外郭",
    "mission": "最後の防壁",
    "type": "サイ型・派生機",
    "text": "幾重にも重なる黒い装甲が、管制塔の外壁に溶け込む。雨水を蹴立てて突進する姿は、動き出した城壁を思わせる。"
  },
  {
    "id": "B10-fenrir",
    "name": "フェンリル",
    "label": "BOSS 10",
    "place": "ユラ・中央管制塔",
    "mission": "砂塵の向こう",
    "type": "オオカミ型",
    "text": "夜明け前の管制塔で静かに浮かび上がる白い狼。リクがケストレルを一歩引くと、狼も同じだけ間合いを取った。"
  }
];
const stances=[
 '右腰で構え、左腕を胴の前に回して支える。',
 '左の胸元に抱え、両肘を開いた姿勢で突進する。',
 '右肩の上に装備を載せ、空いた左腕で姿勢を取る。',
 '右肩の高さまで引き上げ、左手を前に伸ばして支える。',
 '左右に一基ずつ。左腕を前に出し、交互に光を放つ。',
 '両腕を低く広げ、重い発光ユニットを正面に抱え込む。'
];
let book;
function archiveKey(e){
 if(e.key==='Escape'){act('home');return}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();chooseEntry(book.index+(e.key==='ArrowLeft'?-1:1))
 }else if(e.code==='KeyR')book.reset();
 else if(e.code==='Equal'||e.code==='Minus')book.zoomBy(e.code==='Equal'?1.15:1/1.15);
 else if(/Digit[1-6]/.test(e.code)&&book.index===0)setKit(Number(e.code.slice(-1))-1)
}
function setKit(kit){
 book.kit=kit;
 $('kitDesc').textContent=stances[kit];
 for(const [i,el] of Array.from($('kits').children).entries())el.setAttribute('aria-pressed',i===kit);
 book.invalidate()
}
function chooseEntry(n){
 const b=book;
 n=b.index=(n+library.length)%library.length;
 const data=library[n];
 $('entryName').textContent=data.name;
 $('entryCode').textContent=n?data.label+'   /   '+data.id.toUpperCase():data.label;
 $('entrySub').textContent=data.type;
 $('entryStory').textContent=data.text;
 $('entrySector').textContent=n>2?'MISSION '+pad(n-2)+'　'+data.place:data.place;
 $('kitBox').hidden=n!==0;
 $('counter').textContent=pad(n+1)+' / '+library.length;
 for(let i=0;i<library.length;i++)$('entryList').children[i].setAttribute('aria-current',i===n);
 $('entryList').children[n].scrollIntoView({behavior:'instant',inline:'nearest',block:'nearest'});
 $('specimen').setAttribute('aria-label',data.name+'の機体モデル');
 b.reset();
 flight.prepare(Math.max(0,n-3)).then(()=>{if(state==='archive'&&b===book)b.invalidate()})
}
function openArchive(){
 showScreen('archive');
 $('home').inert=true;document.querySelector('header').inert=true;
 $('overlay').innerHTML=`<article id="archive" role="dialog" aria-modal="true" aria-label="機体図鑑">
 <div class="bookhead"><h2>機体図鑑</h2><span>RAVEN　/　ARCHIVE</span><div class="booknav"><button id="prev" aria-label="前の機体">‹</button><b id="counter"></b><button id="next" aria-label="次の機体">›</button></div>${square('home','close','タイトルへ')}</div>
 <div class="bookmain">
  <section class="turntable">
   <canvas id="specimen" width="900" height="900"></canvas>
   <div id="cameraHelp">ドラッグで回転　 /　 スクロールで拡大</div>
   <div id="camtools"><button id="bookplus" aria-label="拡大">＋</button><button id="bookminus" aria-label="縮小">−</button><button id="bookreset" aria-label="視点を戻す">↺</button><button id="bookspin" aria-label="自動回転" aria-pressed="false">自動</button></div>
  </section>
  <section class="bookinfo">
   <div class="eyebrow" id="entryCode"></div><h2 id="entryName"></h2><strong id="entrySub"></strong>
   <p id="entryStory"></p><div id="entrySector"></div>
   <div id="kitBox"><h3>装備プレビュー</h3><div id="kits">${weapons.map(([name])=>'<button>'+name+'</button>').join('')}</div><p id="kitDesc"></p></div>
  </section>
 </div>
 <nav id="entryList" aria-label="収録機体">${library.map((item,i)=>'<button aria-label="'+item.name+'"><canvas width="176" height="124"></canvas><span>'+item.name+'</span></button>').join('')}</nav></article>`;
 const canvas=$('specimen'),ctx=canvas.getContext('2d');
 const b=book={index:0,kit:0,spin:false,queued:false};
 const pointers=new Map();
 function frame(now){
  b.queued=false;
  if(state!=='archive'||b!==book)return;
  if(b.spin){b.yaw+=Math.min(.06,(now-b.last)*.001)*.66;b.last=now}
  const n=b.index;
  ctx.clearRect(0,0,900,900);
  const real=flight.inspect(n,b.kit,b.yaw,b.tilt,b.zoom,ctx);
  if(!real){
   const slot=n===0?(b.kit?23+2*b.kit:13):n<=2?n:n+11;
   paintUnit(ctx,slot,450,450,715*b.zoom)
  }
  $('camtools').hidden=!flight.available();
  $('cameraHelp').textContent=real?(matchMedia('(pointer:coarse)').matches?'ドラッグで回転　 /　 ピンチで拡大':'ドラッグで回転　 /　 ホイールで拡大'):(flight.available()?'モデル読込中':'軽量表示');
  if(b.spin)b.invalidate()
 }
 b.invalidate=()=>{if(!b.queued){b.queued=true;requestAnimationFrame(frame)}};
 function spin(on){b.spin=on;b.last=performance.now();$('bookspin').setAttribute('aria-pressed',on);b.invalidate()}
 b.reset=()=>{
  b.yaw=[.75,.66,.45,-.30,.2,.50,.71,.46,-.35,.18,-.47,.60,-.95][b.index];
  b.tilt=b.index===2?.63:.32;b.zoom=1;spin(false)
 };
 b.zoomBy=f=>{b.zoom=clamp(b.zoom*f,.6,2.6);b.invalidate()};
 $('prev').onclick=()=>chooseEntry(b.index-1);$('next').onclick=()=>chooseEntry(b.index+1);
 $('bookreset').onclick=b.reset;
 $('bookplus').onclick=()=>b.zoomBy(1.18);$('bookminus').onclick=()=>b.zoomBy(1/1.18);
 $('bookspin').onclick=()=>spin(!b.spin);
 Array.from($('kits').children).forEach((btn,i)=>btn.onclick=()=>setKit(i));
 const rail=$('entryList');
 Array.from(rail.children).forEach((btn,i)=>{
  btn.onclick=()=>chooseEntry(i);
  const pen=btn.querySelector('canvas').getContext('2d');
  sprites.decode().then(()=>{paintUnit(pen,i===0?13:i<3?i:i+11,88,62,[2,3,4,7,8,9,12].includes(i)?170:126);b.invalidate()})
 });
 rail.onwheel=e=>{if(rail.scrollWidth>rail.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();rail.scrollLeft+=e.deltaY}};
 canvas.onwheel=e=>{e.preventDefault();b.zoomBy(Math.exp(-e.deltaY*.001))};
 canvas.onpointerdown=e=>{spin(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  if(pointers.size===1){
   b.yaw+=(e.clientX-prev.clientX)*.011;b.tilt=clamp(b.tilt+(e.clientY-prev.clientY)*.009,-1.54,1.54)
  }else{
   const other=[...pointers.values()].find(v=>v.pointerId!==e.pointerId);
   b.zoomBy(distance(e,other)/Math.max(1,distance(prev,other)))
  }
  pointers.set(e.pointerId,e);b.invalidate()
 };
 setKit(0);chooseEntry(0);
}
