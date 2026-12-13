// The same CR balance pays for equipment, individual weapon ranks and chassis work.
const credits=n=>n.toLocaleString('ja-JP')+' CR';
const rank=id=>save.ranks[id];
const weaponDamage=(id,level=rank(id))=>Math.round(weapons[id][4]*(1+.15*level));
const weaponCost=id=>400+rank(id)*300;
const upgradeCost=key=>500+save[key]*300;
const meter=(level,max)=>'<span class="levelbar">'+Array.from({length:max},(_,i)=>'<i class="'+(i<level?'filled':'')+'"></i>').join('')+'</span>';
const op=(act,text,disabled=false)=>'<button class="refit" data-do="'+act+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
let armory;
function shop(){
 slot=0;
 armory={kit:save.load[0],page:'weapon',yaw:.75};
 panel('shop','RAVEN  /  ARMORY    ·    MISSION '+pad(save.stage+1),'武器庫',`
  <div id="funds"></div>
  <div class="hangar">
   <div class="bay">
    <div class="bayScene">
     <div class="bayTag">HV-07　/　KESTREL</div>
     <canvas id="hangarUnit" width="900" height="900" aria-label="ケストレルの装備プレビュー"></canvas>
     <div id="bayWeapon"></div>
    </div>
    <div class="slots" id="mounts"></div>
   </div>
   <div class="bench">
    <div class="tabs">${op('page:weapon','武器・装備')}${op('page:body','機体強化')}</div>
    <div id="work">
     <div id="weaponWork"></div>
     <div id="bodyWork" inert></div>
    </div>
   </div>
  </div>
  <div id="notice" role="status"></div>
  <div class="actions">${button('home','タイトルへ')}${button('brief',save.stage?'次の作戦へ':'作戦説明へ',true)}</div>`,'shop');
 const canvas=$('hangarUnit');
 let px=null;
 canvas.onpointerdown=e=>{px=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onlostpointercapture=()=>px=null;
 canvas.onpointermove=e=>{
  if(px===null)return;
  armory.yaw+=(e.clientX-px)*.013;px=e.clientX;drawPreview()
 };
 canvas.ondblclick=()=>{armory.yaw=.75;drawPreview()};
 renderShop('装備枠と武器を選択してください。機体をドラッグすると回転します。');
 flight.prepare(save.stage).then(drawPreview);
 sprites.decode().then(drawPreview).catch(()=>{})
}
function drawPreview(){
 if(state!=='shop')return;
 const canvas=$('hangarUnit'),pen=canvas.getContext('2d'),id=armory.kit;
 armory.previewKit=id;
 pen.clearRect(0,0,900,900);
 if(!flight.inspect(0,id,armory.yaw,.30,1.08,pen))paintUnit(pen,id?23+2*id:13,450,450,789)
}
// Switching tabs only changes visibility. Both panels stay in the same grid cell.
function selectBench(page){
 armory.page=page;
 for(const name of ['weapon','body']){
  const active=page===name;
  $(name+'Work').inert=!active;
  document.querySelector('.tabs [data-do="page:'+name+'"]').setAttribute('aria-pressed',active)
 }
}
function renderShop(message=''){
 const id=armory.kit;
 $('funds').innerHTML='<small>所持金</small>'+credits(save.money);
 $('mounts').innerHTML=save.load.map((w,i)=>`<button data-do="slot:${i}" class="${slot===i?'active':''}"><span class="number">0${i+1}</span><div>${weapons[w][0]}<small>Lv.${rank(w)+1}</small></div></button>`).join('');
 $('bayWeapon').textContent=(save.load[slot]===id?'装備中':'試着中')+'　'+weapons[id][0];
 selectBench(armory.page);
 $('notice').textContent=message;
 $('bodyWork').innerHTML='<p>機体の強化はすべての装備に適用されます。</p>'+['hp','speed'].map((key,i)=>{
  const lv=save[key],cost=upgradeCost(key),max=lv===5;
  const value=l=>i?(100+l*10)+'%':(100+l*20)+' HP';
  return `<div class="bodyPart"><div class="between"><strong>${i?'移動速度':'耐久力'}</strong><b>Lv.${lv+1}</b></div>${meter(lv+1,6)}
   <div class="between"><span>${value(lv)}${max?'':' → '+value(lv+1)}</span>${op('up:'+key,max?'最大強化':'強化　'+credits(cost),max||save.money<cost)}</div></div>`
 }).join('')
 const [name,desc,price]=weapons[id],owned=save.owned.includes(id),pos=save.load.indexOf(id),lv=rank(id),max=lv===4;
 const list=weapons.map(([title,,cost],i)=>{
  const ix=save.load.indexOf(i);
  return `<button data-do="preview:${i}" aria-pressed="${id===i}"><span>${title}</span><small>${ix<0?'':'装備 0'+(ix+1)}</small><b>${save.owned.includes(i)?'Lv.'+(rank(i)+1):credits(cost)}</b></button>`
 }).join('');
 const action=op('equip:'+id,owned?(pos===slot?'装備中':pos<0?'装備する':'枠を入替'):'購入・装備　'+credits(price),slot===pos||!owned&&save.money<price);
 $('weaponWork').innerHTML=`<div class="rack">${list}</div>
  <div class="refitDetail"><div class="between"><strong>${name}</strong><span>Lv.${lv+1} ${meter(lv+1,5)}</span></div>
  <p>${desc}</p><div class="strength">威力　${weaponDamage(id)}${owned&&!max?' → <b>'+weaponDamage(id,lv+1)+'</b>':''}</div>
  <div class="between">${action}${owned?op('tune:'+id,max?'最大強化':'強化　'+credits(weaponCost(id)),max||save.money<weaponCost(id)):''}</div></div>`
 if(armory.previewKit!==id)drawPreview()
}
function refit(action,value){
 if(state!=='shop')return;
 const id=Number(value);
 if(action==='page'){selectBench(value);return}
 if(action==='slot'){
  slot=id;
  armory.page='weapon';armory.kit=save.load[slot];
  renderShop();return
 }
 if(action==='up'){
  if(!['hp','speed'].includes(value)||save[value]>=5||save.money<upgradeCost(value))return;
  save.money-=upgradeCost(value);save[value]++;
  persist();sfx('upgrade',.51);renderShop((value==='hp'?'耐久力':'移動速度')+'を強化しました。');return
 }
 if(!weapons[id])return;
 if(action==='preview'){armory.kit=id;renderShop();return}
 if(armory.kit!==id)return;
 const [name,,cost]=weapons[id],owned=save.owned.includes(id);
 if(action==='tune'){
  if(!owned||rank(id)>=4||save.money<weaponCost(id))return;
  save.money-=weaponCost(id);save.ranks[id]++;
  persist();sfx('upgrade',.51);renderShop(name+'を Lv.'+(rank(id)+1)+' に強化しました。')
 }else if(action==='equip'){
  const pos=save.load.indexOf(id);
  if(pos===slot)return;
  if(!owned){
   if(save.money<cost)return;
   save.money-=cost;save.owned.push(id)
  }
  if(pos>=0)save.load[pos]=save.load[slot];
  save.load[slot]=id;persist();sfx(owned?'switch':'upgrade',.51);renderShop(name+'を'+(owned?'':'購入し、')+'装備しました。')
 }
}
