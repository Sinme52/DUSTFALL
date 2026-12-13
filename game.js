const sprites=new Image(),desert=new Image(),sector=new Image();
sector.src='assets/sector.webp';
sprites.src='assets/models.webp';desert.src='assets/desert.webp';
function paintUnit(ctx,id,x,y,size,a=0,flash=false){
 if(!sprites.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(a);
 if(flash)ctx.filter='brightness(2)';
 ctx.drawImage(sprites,(id%4)*360,Math.floor(id/4)*360,360,360,-size/2,-size/2,size,size);
 ctx.restore()
}
const world=document.getElementById('world'),overlay=world.getContext('2d'),ground=document.getElementById('ground').getContext('2d');
let ctx=overlay;
const W=720,H=960,TAU=Math.PI*2;
const range=(a,b)=>a+Math.random()*(b-a);
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const heading=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
let run,keys=new Set(),drag=null;
function clearInput(){keys.clear();drag=null}
document.addEventListener('keydown',e=>{if(state==='play')keys.add(e.code)});
document.addEventListener('keyup',e=>keys.delete(e.code));
world.addEventListener('pointerdown',e=>{
 if(state!=='play'||drag||run.scene||run.down)return;
 world.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:run.p.x,ty:run.p.y}
});
world.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const [dx,dy]=steer(drag.tx,drag.ty,(e.clientX-drag.x)*W/world.clientWidth*1.22,(e.clientY-drag.y)*H/world.clientHeight*1.22);
 drag.tx=clamp(drag.tx+dx,34,W-34);
 drag.ty=clamp(drag.ty+dy,110,H-88);
 drag.x=e.clientX;drag.y=e.clientY
});
world.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null});
function switchWeapon(){
 if(state!=='play')return;
 if(run.scene||run.down)return;
 run.gun=1-run.gun;updateSwitch();sfx('switch',.59)
}
function instruments(){
 $('missions').innerHTML=document.querySelector('.brand').outerHTML+
  '<h3 class="eyebrow">CAMPAIGN</h3>'+missions.map(([name],i)=>
  '<div class="mission '+(i===run.n?'here':i<run.n?'done':'')+'"><span>'+pad(i+1)+'</span>'+name+'</div>').join('');
 $('mech').innerHTML='<h3 class="eyebrow">HV-07</h3><h2>KESTREL</h2>'+
  '<div class="blueprint"><canvas id="diagram" width="340" height="330"></canvas></div>'+
  '<div class="spec"><span>全高 12.0 m</span><span>ホバー機動</span></div><div id="equipped"></div>'+
  '<div class="hints"><div>移動 <kbd>W A S D</kbd></div><div>武器切替 <kbd>SPACE</kbd></div><div>視点切替 <kbd>V</kbd></div><div>一時停止 <kbd>ESC</kbd></div></div>';

}
function updateSwitch(){
 const diagram=$('diagram'),kit=save.load[run.gun];
 sprites.decode().then(()=>{
  const pen=diagram.getContext('2d');pen.clearRect(0,0,340,330);
  paintUnit(pen,kit?23+2*kit:13,170,165,322)
 });
 $('equipped').innerHTML=save.load.map((id,i)=>'<button data-do="weapon:'+i+'" class="mission '+(i===run.gun?'here':'')+'"><span>0'+(i+1)+'</span>'+weapons[id][0]+'</button>').join('');
 $('switch').innerHTML=icon('swap')+'<span>0'+(run.gun+1)+'</span>'+weapons[save.load[run.gun]][0];
}
const approachSpeed=87*3,bossSpeed=34;
function stageRoute(n){
 const distance=87*(28+2*n)*6;
 return {distance,duration:distance/approachSpeed}
}
function startBattle(){
 clearInput();
 const n=save.stage,max=100+20*save.hp;
 run={n,t:0,scroll:0,gun:0,wave:0,next:1.9,...stageRoute(n),boss:null,won:0,
  enemies:[],bullets:[],shots:[],particles:[],trees:[],trail:[],wrecks:[],credits:[],bounty:0,scars:[],arcs:[],
  shake:0,kills:0,nextTree:0,aim:null,
  p:{x:360,y:755,vx:0,vy:0,hp:max,max,immune:0,cd:0,angle:0}
 };
 run.view=previewView??(Number.isInteger(settings.view)&&cameraModes[settings.view]?settings.view:chaseView);
 run.transition=1;run.lens=run.from=cameraPreset(run.view,run.p);
 flight.prepare(n);beginScene(run,false);
 for(let i=0;i<([4,7,9].includes(n)?4:15);i++)tree(range(-50,960));
 for(let x of [180,360,540])spawn(x,x===360?145:215,x===360?1:2);
 $('pause').innerHTML=icon('pause');instruments();updateSwitch();draw();
}
function tree(y){
 run.trees.push({x:range(68,652),y,r:range(8,17),a:range(0,TAU),down:0})
}
function spawn(x,y,id,boss=false){
 const n=run.n;
 const hp=boss?1250+270*n:([0,47,23][id]||140)*(1+n*.075);
 const e={id,x,y,ox:x,hp,max:hp,age:0,boss,phase:range(0,TAU),hit:0,
  r:boss?85:id===1?24:id===2?18:40,size:boss?(id===4||id===7?264:224):id===1?72:id===2?60:109,
  cd:boss?2:range(.9,1.8),salvo:0,angle:0};
 run.enemies.push(e);
 if(boss)run.boss=e
}
function wave(){
 const g=run,k=g.wave++,n=g.n,form=(k+n)%5;
 const count=2+Math.floor(n/4)+(form===1?2:form===3?1:0);
 const center=range(248,472);
 for(let i=0;i<count;i++){
  const offset=i-(count-1)*.5;
  const x=clamp(form===1?center+offset*83:110+500*(i+.2)/(count-.6)+range(-50,50),67,653);
  spawn(x,-40-Math.abs(offset)*57,form===1||form===3?2:form===0||i%2?1:2)
 }
 if(k%4===2)spawn(center,-235,missions[n][2]);
 // Alternating flanking flights enter from the sides at different depths.
 if(form===3){
  const side=(k+n)%2?1:-1;
  for(const e of g.enemies.slice(-count)){
   if(e.id!==2)continue;
   e.side=side;e.y=range(80,285);e.x=side<0?-52:772;e.ox=360+side*range(-105,100)
  }
 }
 g.next+=[2.32,3.44,2.18,3.18,2.63][form]-n*.055+range(-.23,.23)
}
function hurt(damage){
 const g=run,p=g.p;
 if(p.immune>0||g.won||g.down)return;
 p.hp=Math.max(0,p.hp-damage);p.immune=1.12;g.shake=9;
 if(!p.hp)return downPlayer(g);
 effects.burst(p.x,p.y,10,.71);sfx('hurt',.84,p.x);
}
function hit(e,damage,x,y){
 if(e.hp<=0)return;
 const g=run;
 e.hp-=damage;e.hit=.055;
 effects.burst(x,y,4,.65);
 if(e.hp>0){sfx('hit',.21,e.x,range(.85,1.18));return}
 g.kills++;
 sfx(e.boss?'shatter':'boom',e.boss?1.14:.87,e.x,range(.88,1.12));
 g.shake=e.boss?14:3;
 crash(g,e);
 const cash=e.boss?250+50*g.n:e.id===1?25:e.id===2?18:75;
 g.bounty+=cash;save.money+=cash;persist();
 g.credits.push({x:e.x,y:e.y,cash,life:1});
 if(e.boss){
  g.won=2.65;g.bullets=[];g.enemies=[];g.shots=[];g.aim=null;
 }
}
function nearest(pos,exclude=null){
 let min=Infinity,best=null;
 for(const e of run.enemies){
  if(e===exclude||e.x<0||e.x>W||e.y<15||e.y>H-25||e.hp<=0)continue;
  let d=distance(e,pos);if(d<min){min=d;best=e}
 }
 return best;
}
// Each skin has a local effect marker. Project it with the pose used for drawing.
const emitters=[[1.94,6.14,12.44],[-1.34,7.59,8.75],[6.24,10.85,4.26],[1.55,8.84,14.36],[-4.68,8.17,8.4],[0,6.96,9.42]];
function muzzle(p){
 const c=Math.cos(p.angle),s=Math.sin(p.angle),id=save.load[run.gun];
 const [x,y,z]=(id===4&&p.hand)?[4.57,7.05,7.68]:emitters[id];
 const kick=+firing(run),pitch=-.019*kick+.006*Math.sin(run.t*4);
 const forward=((y-6.35)*Math.sin(pitch)+z*Math.cos(pitch)-.13*kick)*8;
 const up=(6.35+(y-6.35)*Math.cos(pitch)-z*Math.sin(pitch)-fleet[0].center[1])*8;
 if(run.camera){
  const cam=run.camera,roll=p.vx*.00054;
  const side=up*Math.sin(roll)-8*x*Math.cos(roll);
  const at=cam.project(p.x+side*c+forward*s,p.y+(side*s-forward*c)/cam.aspect,
   50+up*Math.cos(roll)+8*x*Math.sin(roll)+Math.sin(run.t*7)*2);
  const origin=cam.unproject(at.x,at.y);
  return {x:origin.x-p.x,y:origin.y-p.y}
 }
 const top=forward*.696+up*.718;
 return {x:-8*x*c+top*s,y:-8*x*s-top*c}
}
function fire(e){
 const g=run,p=g.p,id=save.load[g.gun],w=weapons[id];
 let angle=heading(p,e);
 // Lead small, fast drones to reduce misses at long range.
 if(e.id===2 && !e.side && id!==2){
  const t=e.age+Math.min(.37,distance(p,e)/1550);
  angle=heading(p,{x:clamp(e.ox+90*Math.sin(t*2+e.phase),35,W-35),y:e.y+120*(t-e.age)})
 }
 p.lastKit=id;p.cd+=w[3];
 if(id===4)p.hand=!p.hand;
 const start=muzzle(p),dx=Math.cos(angle)*24,dy=Math.sin(angle)*24;
 const converge=clamp(distance(p,e)-e.r-40,10,260);
 for(let i=id===1?-2:0;i<=(id===1?2:0);i++){
  let a=angle+i*.125;
  g.shots.push({x:p.x+dx,y:p.y+dy,a,id,
   offsetX:start.x-dx,offsetY:start.y-dy,travel:0,converge,
   speed:[1180,1020,680,1780,1280,760][id],life:id===1?.62:1.6,r:[4,5,9,7,6,16][id],
   target:e,hit:new Set(),color:w[5],damage:weaponDamage(id)})
 }
 sfx('fire'+id,[.39,.69,.56,.68,.41,.62][id],p.x,range(.96,1.04));
}
function updateShots(dt){
 const g=run;
 for(let b of g.shots){
  b.life-=dt;b.travel+=b.speed*dt;
  if(b.id===2){
   if(b.target.hp<=0||b.target.y>H)b.target=nearest(b)||b.target;
   b.a=heading(b,b.target);
   effects.trail(b.x,b.y)
  }
  b.x+=Math.cos(b.a)*b.speed*dt;b.y+=Math.sin(b.a)*b.speed*dt;
  for(let e of g.enemies){
   if(e.hp<=0||b.hit.has(e)||distance(b,e)>e.r+b.r)continue;
   hit(e,b.damage,b.x,b.y);b.hit.add(e);
   if(b.id===3)continue;
   if(b.id===2||b.id===5){
    if(e.hp>0)effects.burst(b.x,b.y,14,.84);
    for(let x of g.enemies)if(x!==e&&distance(x,b)<118)hit(x,b.damage*.65,x.x,x.y)
   }else if(b.id===4){
    let x=nearest(e,e);
    if(x&&distance(e,x)<255){g.arcs.push({x:e.x,y:e.y,tx:x.x,ty:x.y,life:.15});hit(x,b.damage*.8,x.x,x.y)}
   }
   b.life=0;break
  }
 }
 g.shots=g.shots.filter(b=>b.life>0&&b.x>-30&&b.x<750);
 g.arcs=g.arcs.filter(a=>(a.life-=dt)>0)
}
function volley(e,angle,count,gap,speed,r=7){
 const g=run;
 for(let i=0;i<count;i++){
  const a=angle+(i-(count-1)/2)*gap;
  g.bullets.push({x:e.x+Math.cos(a)*e.r*.72,y:e.y+Math.sin(a)*e.r*.72,
   vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r})
 }
}
function bossAttack(e){
 const g=run,k=e.salvo++,a=heading(e,g.p),n=g.n,v=178+n*9;
 const fan=(count=5,gap=.24)=>volley(e,a,count,gap,v);
 const ring=(count=14)=>volley(e,k*.28,count,TAU/count,v*.72);
 e.cd=(e.hp<e.max*.45?.99:1.29)-n*.024;
 switch(n){
 case 0:fan(k%2?5:3);break;
 case 1:volley(e,Math.PI/2+Math.cos(k)*.5,7,.21,v);break;
 case 2:if(k%3===0)ring();else fan(3,.15);break;
 case 3:fan(4,.31);if(k%3===2)e.charge=1.85;break;
 case 4:if(k%3===1)spawn(e.x,e.y,2);else ring(13);fan(2,.14);break;
 case 5:fan(7,.18);if(k%2)volley(e,Math.PI/2,6,.39,v*.64,10);break;
 case 6:volley(e,1.5+Math.sin(k)*.7,11,.17,v);if(k%3===0)fan(3);break;
 case 7:ring(17);fan(3,.26);break;
 case 8:fan(7,.26);if(k%3===1)e.charge=1.85;else ring();break;
 case 9:if(k%4===3)e.charge=1.85;else if(k%2)ring(20);else{fan(9,.19);volley(e,a,3,.44,v*1.32,10)}break;
 }
 sfx('enemy',.49,e.x,.67)
}
function updateEnemies(dt){
 const g=run,p=g.p;
 for(const e of g.enemies){
  if(e.hp<=0)continue;
  const oldX=e.x,oldY=e.y;
  e.age+=dt;e.hit-=dt;e.pulse=Math.max(0,(e.pulse||0)-dt*6);
  if(e.boss){
   const t=e.age;
   const sweep=([4,7].includes(e.id)?1.32:.8)+g.n*.022;
   let tx=360+214*Math.sin(t*sweep),ty=288+Math.sin(t*1.6)*40;
   if(e.charge>0){
    e.charge-=dt;tx=e.x;
    if(e.charge<1.16)ty+=453*Math.sin(Math.PI*e.charge/1.16)
   }
   e.x+=(tx-e.x)*dt*3.1;e.y+=(ty-e.y)*dt*(e.charge>0?9:2.1);

  }else{
   const drone=e.id===2;
   e.y+=dt*(drone?137+g.n*4:e.id===1?76:64);
   e.x=clamp(e.ox+(drone?90:24)*Math.sin(e.age*(drone?2:1)+e.phase),35,W-35);
  }
  if(e.side){e.x=mix(e.side<0?-52:772,e.x,ease(e.age/1.56));if(e.age>=1.56)e.side=0}
  e.vx=clamp((e.x-oldX)/dt,-370,370);e.vy=clamp((e.y-oldY)/dt,-380,380);
  e.angle=clamp(Math.atan2(e.x-p.x,Math.max(100,p.y-e.y)),-.55,.55);
  if(e.x>0&&e.x<W&&e.y>75&&e.y<895&&(e.cd-=dt)<=0){
   e.pulse=1;
   if(e.boss)bossAttack(e);
   else{
    sfx('enemy',.27,e.x,e.id===2?1.13:.91);
    volley(e,heading(e,p),e.id>2?3:1,.27,176+g.n*9,e.id===1?9:7);
    e.cd=e.id===2?2.25:1.95-g.n*.048;
   }
  }
  if(distance(e,p)<e.r+17)hurt(e.boss?24:16);
  if(g.down)return
 }
 g.enemies=g.enemies.filter(e=>e.y<H+60&&e.hp>0);
 g.bullets=g.bullets.filter(b=>{
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(distance(b,p)<b.r+13){hurt(10+Math.floor(g.n*.6));return false}
  return b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20
 });
}
function move(dt){
 const g=run,p=g.p;
 let dx=+!!(keys.has('KeyD')||keys.has('ArrowRight'))-!!(keys.has('KeyA')||keys.has('ArrowLeft'));
 let dy=+!!(keys.has('KeyS')||keys.has('ArrowDown'))-!!(keys.has('KeyW')||keys.has('ArrowUp'));
 if(drag){dx=(drag.tx-p.x)/46;dy=(drag.ty-p.y)/46}
 else if(run.camera&&(dx||dy)){
  [dx,dy]=steer(p.x,p.y,dx,dy);
  const unit=Math.hypot(dx,dy);dx/=unit;dy/=unit
 }
 const mag=Math.max(1,Math.hypot(dx,dy)),speed=365*(1+save.speed*.1);
 p.vx+=(dx/mag*speed-p.vx)*dt*13;p.vy+=(dy/mag*speed-p.vy)*dt*13;
 p.x=clamp(p.x+p.vx*dt,34,W-34);p.y=clamp(p.y+p.vy*dt,110,H-88);
 p.immune-=dt;
 effects.wash(g,p,dt);
 for(const tr of g.trees){
  if(tr.down){tr.down=Math.min(1,tr.down+dt*4);continue}
  if(distance(tr,p)<tr.r+29){
   tr.down=.02;tr.a=Math.atan2(p.vy-70,p.vx);
   effects.leaves(tr.x,tr.y);
   sfx('brush',.42,tr.x)
  }
 }
 const prior=g.aim;g.aim=nearest(p);
 if(g.aim&&g.aim!==prior)sfx('lock',.12,g.aim.x);
 const targetAngle=g.aim?heading(p,g.aim)+Math.PI/2:p.vx*.0007;
 p.angle+=Math.atan2(Math.sin(targetAngle-p.angle),Math.cos(targetAngle-p.angle))*dt*18;
 p.cd=Math.max(0,p.cd-dt);
 if(g.aim&&!p.cd&&!g.won)fire(g.aim)
}
function advanceEffects(g,dt){
 effects.advance(g,dt);
 advanceWrecks(g,dt)
}
function update(dt){
 const g=run;
 if(advanceCamera(g,dt))return;
 g.t+=dt;g.shake=Math.max(0,g.shake-dt*35);
 if(g.down){
  advanceEffects(g,dt);
  if(g.down.age>=2.55)lost();
  return
 }
 const previous=g.scroll;
 g.scroll=g.boss?previous+dt*bossSpeed:Math.min(g.distance,approachSpeed*g.t);
 const scroll=g.scroll-previous;
 g.nextTree-=scroll;
 if(g.nextTree<=0){tree(-40);g.nextTree=[4,7,9].includes(g.n)?range(175,365):range(48,110)}
 for(let list of [g.scars,g.trees]){
  for(let obj of list)obj.y+=scroll;
  while(list.length&&list[0].y>1050)list.shift();
 }
 g.trees=g.trees.filter(o=>o.y<=1050);
 advanceEffects(g,dt);
 if(g.won){
  if((g.won-=dt)<=0)won(g.kills,g.bounty);
  return
 }
 if(!g.transmitted&&g.t>g.duration*.47){g.transmitted=true;sfx('connect',.44)}
 if(!g.warned&&g.t>g.duration-2.7){g.warned=true;sfx('alarm',.51)}
 if(g.t>g.next&&g.next<g.duration-4)wave();
 if(!g.boss&&g.t>=g.duration-1e-8){
  g.scroll=g.distance;
  spawn(360,-100,missions[g.n][2],true);beginScene(g,true);return
 }
 move(dt);stampTrail(g);updateEnemies(dt);
 if(!g.down)updateShots(dt)
}
function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function circle(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
}
function line(x,y,u,v,color,width=2){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
}
function label(str,x,y,size,color='#fff',align='left',font='Arial, "Noto Sans CJK JP", sans-serif'){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.font='bold '+size+'px '+font;ctx.fillText(str,x,y)
}
function fade(y,h,top,bottom){
 let grad=ctx.createLinearGradient(0,y,0,y+h);
 grad.addColorStop(0,top);grad.addColorStop(1,bottom);box(0,y,W,h,grad)
}
function shadow(x,y,w,h){
 ctx.fillStyle='#26190f70';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill()
}
// Cache irregular tree crowns so the leaves stay still while scrolling.
function makeCrown(index){
 const c=document.createElement('canvas');c.width=c.height=100;
 const brush=c.getContext('2d');
 for(let i=0;i<46;i++){
  const a=i*2.4,d=32*(1-i/46),x=50+Math.cos(a)*d,y=50+Math.sin(a)*d;
  for(let j=0;j<24;j++){
   const u=x+range(-9,9),v=y+range(-10,10);
   const light=24+(100-u-v)*.15+j*.87;
   brush.fillStyle='hsl('+(49+index*6)+' 39% '+light+'%)';
   brush.beginPath();brush.arc(u,v-j*.24,range(1,6),0,TAU);brush.fill();
  }
 }
 return c
}
const crowns=[0,1,2,3].map(makeCrown);
function drawTree(t){
 const d=t.down,r=t.r,x=d*37*Math.cos(t.a),y=d*37*Math.sin(t.a);
 shadow(t.x+10+x,t.y+12+y,r*.93,r*.73);
 line(t.x,t.y,t.x+x,t.y+y,'#45290f',5);
 line(t.x-1,t.y-1,t.x+x-1,t.y+y-1,'#be9156',2);
 ctx.save();ctx.translate(t.x+x,t.y+y);ctx.rotate(t.a);ctx.scale(1-d*.25,1-d*.45);
 ctx.drawImage(crowns[Math.floor(r)%4],-r*1.3,-r*1.3,r*2.6,r*2.6);
 ctx.restore()
}
function terrain(g){
 if(desert.naturalWidth){
  const s=Math.floor(g.scroll);
  for(let i=0;i<2;i++){
   let row=Math.floor(s/1080)+i,y=s-row*1080;
   ctx.save();ctx.translate(0,y);
   if(row%2){ctx.translate(0,1080);ctx.scale(1,-1)}
   const sectorId=[0,2,0,0,1,0,2,1,2,1][g.n];
   if(sectorId&&sector.naturalWidth)ctx.drawImage(sector,sectorId===1?0:782,0,745,1024,0,0,720,1080);
   else ctx.drawImage(desert,0,0,720,1080);
   ctx.restore()
  }
 }else box(0,0,W,H,'#d69358');
 box(0,0,W,H,['#62472917','#63584950','#90382350','#cee5e970','#39605055','#a5241666','#051733bf','#56526778','#4b211394','#d16e4140'][g.n]);
 // Wreckage and scars move with the terrain.
 for(let s of g.scars){
  const mark=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r*1.25);
  mark.addColorStop(0,'#1d1713ac');mark.addColorStop(.5,'#361e1161');mark.addColorStop(1,'#45291d00');
  circle(s.x,s.y,s.r*1.25,mark);
  for(let i=1;i<=16;i++){
   let a=i*7.57+s.x,r=s.r*(.65+Math.sin(a*4)*.45);
   line(s.x+Math.cos(a)*r,s.y+Math.sin(a)*r,s.x+Math.cos(a)*(r+i*.42),s.y+Math.sin(a)*(r+i*.42),'#36211478',i%3+1)
  }
 }
 flatWrecks(g);
 for(let t of g.trees)drawTree(t)
}
function reticle(e,t){
 ctx.save();ctx.translate(e.x,e.y);
 let r=e.r+(e.boss?25:13)+2*Math.sin(t*9);
 ctx.rotate(t*.85);
 for(let j=0;j<4;j++){
  ctx.rotate(Math.PI/2);
  ctx.beginPath();ctx.arc(0,0,r,e.boss?.56:.29,e.boss?1.01:1.28);ctx.strokeStyle='#002b31bb';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='#61f9ff';ctx.lineWidth=2.4;ctx.stroke();
  line(r-4,0,r+8,0,'#023237',5);line(r-4,0,r+8,0,'#73ffff',2.5)
 }
 ctx.restore()
}
function drawMech(g,active){
 const p=g.p;
 shadow(p.x+9,p.y+24,45,31);
 ctx.save();ctx.translate(p.x,p.y+Math.sin(g.t*7)*2);ctx.rotate(p.angle);
 if(p.immune>0&&Math.floor(p.immune*13)%2)ctx.globalAlpha=.45;
 for(let x of [-1,1]){
  let len=range(42,64)+Math.min(24,Math.hypot(p.vx,p.vy)*.05);
  const jet=ctx.createRadialGradient(x*19,49,0,x*19,49,15);
  jet.addColorStop(0,'#fffbab');jet.addColorStop(.38,'#ff9513bb');jet.addColorStop(1,'#ff450000');
  circle(x*19,49,15,jet);
  for(const [w,color,extent] of [[8,'#ff59128a',len+5],[5,'#ffb521',len],[3,'#fffbd2',len-8]]){
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x*14-w,10);
   ctx.lineTo(x*14+w,10);ctx.lineTo(x*21,extent);ctx.fill()
  }
 }
 if(!active){
  const kit=save.load[g.gun];paintUnit(ctx,kit?22+kit*2:0,0,0,spriteWidths[kit])
 }
 ctx.restore()
}
function firing(g){return g.p.lastKit===save.load[g.gun]&&g.p.cd>weapons[g.p.lastKit][3]-.055}
function drawShots(g){
 for(let b of g.shots){
  const length=Math.min(b.travel,b.id===3?85:26);
  const f=Math.max(0,1-b.travel/b.converge),prev=Math.max(0,1-(b.travel-length)/b.converge);
  const u=b.x+f*b.offsetX,v=b.y+f*b.offsetY;
  const x=b.x-Math.cos(b.a)*length+prev*b.offsetX,y=b.y-Math.sin(b.a)*length+prev*b.offsetY;
  line(u,v,x,y,'#193a5288',b.r*2.2);line(u,v,x,y,b.color,b.r*1.55);
  line(u,v,x,y,'#fff',b.r*.6);circle(u,v,b.r,b.color)
 }
 for(let a of g.arcs){line(a.x,a.y,a.tx,a.ty,'#8725fb',7);line(a.x,a.y,a.tx,a.ty,'#fff',3)}
 for(let b of g.bullets){
  circle(b.x,b.y,b.r+6,'#ff10064d');circle(b.x,b.y,b.r+2,'#75081b');
  circle(b.x,b.y,b.r,'#ff1632');circle(b.x,b.y,b.r*.55,'#fff7ba')
 }
}
function hud(g){
 const p=g.p,n=g.n,e=g.boss;
 fade(0,140,'#0b0e11ed','#0b0e1100');
 fade(835,125,'#0b0e1100','#0b0e11ee');
 label('MISSION  '+pad(n+1),21,33,21,'#ff8848');
 label(missions[n][0],21,64,23);
 drawCredits(g,g.camera||{project:(x,y)=>({x:360+(x-360-(p.x-360)*panX(0,p.y))*1.14,y:480+(y-480-(p.y-480)*panY(0))*1.14})});
 label('撃破  '+pad(g.kills),620,31,17,'#fff','right');
 label('+'+g.bounty.toLocaleString()+' CR',620,59,19,'#ffca75','right');
 const progress=e?1:clamp(g.scroll/g.distance,0,1);
 box(22,80,676,4,'#0007');box(22,80,676*progress,4,'#ff792a');
 if(e&&e.hp>0){
  box(216,15,287,54,'#141314bb');
  label('BOSS   /   '+missions[n][3],228,42,18,'#fff');
  label(Math.ceil(e.hp/e.max*100)+'%',495,42,18,'#ff8176','right');
  box(228,51,262,7,'#ffffff35');box(228,51,262*e.hp/e.max,7,'#ff4b44')
 }
 if(g.t<3.4){
  box(0,85,W,41,'#131613ca');label('近くの敵に自動射撃　 /　移動で敵弾を回避',360,113,20,'#fff2dc','center');
 }else if(g.t>g.duration*.47&&g.t<g.duration*.47+Math.max(4.7,radioTracks[g.n].duration+2))combatCall(g);
 if(!g.boss&&g.t>g.duration-2.7||g.won&&g.won<1.58){
  box(0,404,W,96,'#111316e6');
  label(g.won?'MISSION CLEAR':'⚠   BOSS APPROACHING',360,466,35,g.won?'#ff9a45':'#ff6651','center')
 }
 label('ARMOR',23,906,18,'#ff9658');label(p.hp+' / '+p.max,301,906,24,'#fff','right');
 box(22,917,280,17,'#151618');
 box(25,920,274*p.hp/p.max,11,p.hp<=30?'#ff4437':'#ff7627');
 for(let i=1;i<10;i++)box(25+27.4*i,920,2,11,'#111314');
 if(p.immune>.87){
  ctx.strokeStyle='#ff391581';ctx.lineWidth=22;ctx.strokeRect(0,0,W,H)
 }
}
function drawFlat(){
 const g=run,active=false;
 const dx=settings.shake?range(-g.shake,g.shake):0,dy=settings.shake?range(-g.shake,g.shake):0;
 function frame(){
  const d=g.down,f=d?ease(d.age/1.16):0,zoom=1.14+f*.61;
  ctx.save();ctx.translate(dx+360,dy+480-f*120);ctx.scale(zoom,zoom);
  ctx.translate(-mix(360+(g.p.x-360)*panX(0,g.p.y),d?.x??0,f),
   -mix(480+(g.p.y-480)*panY(0),d?d.z+g.scroll:0,f))
 }
 ctx=ground;frame();
 terrain(g);
 for(let e of g.enemies){
  if(e.y<-156)continue;
  if(!g.down&&e.charge>1.16){box(e.x-81,e.y,162,625,'#ff22154a');line(e.x,e.y,e.x,e.y+625,'#ff3217',3)}
  const id=e.id<3?e.id:g.n+3,air=[2,4,7,9].includes(id),h=air?e.r*.55:e.r*.22;
  ctx.save();ctx.translate(e.x+h*.58,e.y+h);ctx.rotate(e.angle);
  ctx.globalAlpha=air?.46:.68;
  const w=e.boss?[111,136,93,68,110,112,140,98,74,66][g.n]:e.id===1?27:e.id===2?34:49;
  const l=e.boss?[83,44,89,105,72,91,41,91,105,112][g.n]:e.id===1?33:e.id===2?13:37;
  shadow(0,0,w,l);shadow(0,0,w*.79,l*.8);ctx.restore();
  paintUnit(ctx,id,e.x,e.y,e.boss?[270,300,246,250,278,278,307,258,256,287][g.n]:e.id===1?88:e.id===2?74:125,e.angle,e.hit>0)
 }
 effects.details(effects.project(g,null),true);
 if(!g.down)drawMech(g,active);

 ctx.restore();
 ctx=overlay;ctx.clearRect(0,0,W,H);
 if(g.down)return;
 frame();
 for(let e of g.enemies)if(!e.boss&&e.hp<e.max&&e.hp>0){
  box(e.x-20,e.y-e.r-16,40,5,'#221a13');box(e.x-20,e.y-e.r-16,e.hp/e.max*40,5,'#ff5133')
 }
 if(g.aim&&g.aim.hp>0)reticle(g.aim,g.t);
 const p=g.p;
 if(firing(g)){
  const origin=muzzle(p),x=p.x+origin.x,y=p.y+origin.y;
  const flare=ctx.createRadialGradient(x,y,0,x,y,17);
  flare.addColorStop(0,'#fff');flare.addColorStop(.24,'#fff7b3');flare.addColorStop(1,'#ff801100');
  circle(x,y,17,flare)
 }
 for(let s of [-1,1]){
  line(p.x+s*25,p.y+51,p.x+s*36,p.y+42,'#13353a',6);
  line(p.x+s*25,p.y+51,p.x+s*36,p.y+42,'#62f5ff',3)
 }
 drawShots(g);
 ctx.restore();hud(g)
}
let lastFrame=0,accum=0;
function loop(time){
 const elapsed=Math.min(run?.scene?.time > 0 ? .16 : .08,(time-lastFrame)*.001);lastFrame=time;
 if(state==='play'){
  accum+=elapsed;
  while(accum>=1/90&&state==='play'){update(1/90);accum-=1/90}
  draw()
 }
 requestAnimationFrame(loop)
}
window.addEventListener('load',()=>requestAnimationFrame(loop));
