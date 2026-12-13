function combatUI(active){
 const g=run,scene=!!g.scene,mode=$('viewmode');
 $('skip').hidden=!scene;$('switch').hidden=scene||!!g.down;
 $('pause').hidden=!!g.down;
 mode.hidden=scene||!!g.down||!active;

 if(mode.dataset.view!==String(g.view)){
  mode.dataset.view=g.view;
  mode.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 8 12 3 22 8 12 13Z M2 12 12 17 22 12 M2 16 12 21 22 16"/></svg>'+cameraModes[g.view];
  mode.title='視点切替（V）　'+cameraModes[(g.view+1)%cameraModes.length]+'へ'
 }
}
function glow(x,y,r,tint){
 if(r<=0||!isFinite(r))return;
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,'#fffeda');grad.addColorStop(.18,'#fff1aa');grad.addColorStop(.43,tint+'c4');grad.addColorStop(1,tint+'00');circle(x,y,r,grad)
}
function boost(plan,cam){
 const p=plan.player,h=p.height??50,t=plan.time;
 if(run.scene?.boss)return;
 const power=plan.boost+.43*Math.min(1,Math.hypot(p.vx,p.vy)/370),a=p.angle;
 const point=(side,fwd,up)=>cam.project(p.x+side*Math.cos(a)+fwd*Math.sin(a),p.y+(side*Math.sin(a)-fwd*Math.cos(a))/cam.aspect,h+up);
 const rear=Math.cos(cam.yaw-p.angle);
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let side of [-1,1]){
  const k=.81+.12*Math.sin(38*t+side),tip=point(side*26,-12,-44),floor=point(side*26,-15,4-h);
  glow(floor.x,floor.y,(14+power*12)*floor.s*k,'#f78024');
  if(tip.s>0)glow(tip.x,tip.y,10*tip.s*k,'#ff790c');
  if(rear<.14)continue;
  const u=point(13*side,-32,11),v=point(13*side,-58-power*50,-12-power*10);
  if(u.s<=0||v.s<=0)continue;
  ctx.globalAlpha=clamp(rear,.25,1)*.76;
  const trail=ctx.createLinearGradient(u.x,u.y,v.x,v.y);
  trail.addColorStop(0,'#fff7c8');trail.addColorStop(.41,'#ff802899');trail.addColorStop(1,'#ff531000');
  line(u.x,u.y,v.x,v.y,trail,9*u.s*k);glow(u.x,u.y,12*u.s*k,'#ff640a')
 }
 ctx.restore()
}
function sceneOverlay(g,cam,plan){
 const s=g.scene,t=s.time/s.length,b=s.boss,n=g.n;
 const alpha=ease(t/.09)*(1-ease(b?(t-.81)/.19:(t-.62)/.17));
 ctx.save();ctx.globalAlpha=alpha;
 fade(0,210,'#0c0b0ae8','#11121400');fade(614,346,'#14171900','#07090cff');
 box(0,0,W,36,'#101115');box(0,895,W,65,'#101115');
 const c=b?'#ff694b':'#ff9547';
 label(b?'NOAH     /     TARGET  LOCK':'RAVEN     /     SORTIE',39,86,19,c,'left','monospace');
 const title=b?missions[n][3]:'KESTREL';
 const slip=28*(1-ease(t/.2));
 ctx.translate(-slip,0);
 box(42,719,5,127,c);
 label((b?'BOSS  '+pad(n+1):'HV-07')+'    /    '+(b?'HOSTILE':'DEPLOYMENT'),66,739,21,c,'left','monospace');
 label(title,63,803,54,'#fffaf3');
 label('MISSION  '+pad(n+1)+'     '+missions[n][1],67,843,20,'#ede5da');
 box(0,889,720*t,4,c);ctx.restore()
}
// A fixed north-up view of the playable strip, independent of auto-lock yaw.
function chaseRadar(g){
 const size=117,x=720-size-20,y=143;
 ctx.save();ctx.translate(x,y);
 box(0,0,size,size,'#071418b8');
 ctx.strokeStyle='#bce4e780';ctx.lineWidth=1.5;ctx.strokeRect(0,0,size,size);
 for(let i=1;i<=3;i++){
  line(0,i*size/4,size,i*size/4,'#b9e5ec35',1);
  line(i*size/4,0,i*size/4,size,'#b9e5ec35',1)
 }
 const pos=(v,max)=>8+clamp(v/max,0,1)*(size-16);
 const px=pos(g.p.x,W),py=pos(g.p.y,H);
 ctx.save();ctx.beginPath();ctx.rect(1,1,size-2,size-2);ctx.clip();
 ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-py*.72-16,0);ctx.lineTo(px+py*.72+16,0);ctx.closePath();
 ctx.fillStyle='#65eafa2e';ctx.fill();ctx.restore();
 for(const e of g.enemies){
  if(e.hp<=0||e.y<0||e.y>H)continue;
  const u=pos(e.x,W),v=pos(e.y,H),r=e.boss?7:4;
  if(e===g.aim){ctx.strokeStyle='#73faff';ctx.strokeRect(u-r-3,v-r-3,2*r+6,2*r+6)}
  circle(u,v,r,e.boss?'#ff4930':'#ff9255')
 }
 for(const b of g.bullets)circle(pos(b.x,W),pos(b.y,H),2,'#ff5050');
 ctx.translate(px,py);
 ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();
 ctx.fillStyle='#85ffff';ctx.fill();ctx.restore()
}
function combatOverlay(g,cam){
 const at=cam.project;
 for(const e of g.enemies){
  const p=at(e.x,e.y);
  if(p.s<=0||p.y>915){
   if(g.view===chaseView&&e.y>g.p.y&&e.y<H&&e.hp>0){
    const x=clamp(360+(e.x-g.p.x)*1.15,24,696);
    const ink=e===g.aim?'#7ffaff':'#ff9f56';
    line(x-10,839,x,849,ink,5);line(x+10,839,x,849,ink,5)
   }
   continue
  }
  // Mark threats beyond the sloping sides of the camera frustum.
  if(e.y>38&&e.y<905&&(p.x<0||p.x>720)){
   const side=p.x<0?-1:1,x=side<0?13:707,y=clamp(p.y,112,867);
   ctx.save();ctx.translate(x,y);ctx.scale(side,1);
   for(let k of [-1,1]){
    line(4,0,-7,10*k,'#431a16',8);line(4,0,-7,10*k,e===g.aim?'#66f6ff':'#ff6939',4)
   }
   ctx.restore()
  }
  if(e.charge>1.16){
   const end=cam.horizon>0?Math.min(e.y+625,cam.unproject(360,1070).y):e.y+625;
   const path=[at(e.x-81,e.y),at(e.x+81,e.y),at(e.x+81,end),at(e.x-81,end)];
   ctx.fillStyle='#ff22154a';ctx.beginPath();for(const u of path)ctx.lineTo(u.x,u.y);ctx.closePath();ctx.fill();
   const q=at(e.x,end);line(p.x,p.y,q.x,q.y,'#ff4017',3)
  }
  if(!e.boss&&e.hp<e.max&&e.hp>0){
   const y=p.y-e.r*p.s-16;
   box(p.x-20,y,40,5,'#221a13');box(p.x-20,y,e.hp/e.max*40,5,'#ff5133')
  }
 }
 if(g.aim?.hp>0){
  const p=at(g.aim.x,g.aim.y);
  if(p.s>0&&p.y<915)reticle({x:p.x,y:p.y,boss:g.aim.boss,r:g.aim.r*p.s},g.t)
 }
 const p=g.p,center=at(p.x,p.y);
 for(let s of [-1,1]){
  const x=center.x,y=center.y,r=center.s;
  line(x+s*25*r,y+51*r,x+s*36*r,y+42*r,'#13353a',6);
  line(x+s*25*r,y+51*r,x+s*36*r,y+42*r,'#62f5ff',3)
 }
 if(firing(g)){
  const m=muzzle(p),q=at(p.x+m.x,p.y+m.y);
  glow(q.x,q.y,16*q.s,'#ffa516')
 }
 for(const b of g.shots){
  const l=Math.min(b.travel,b.id===3?85:26);
  const f=Math.max(0,1-b.travel/b.converge),prev=Math.max(0,1-(b.travel-l)/b.converge);
  const q=at(b.x+f*b.offsetX,b.y+f*b.offsetY);
  const w=at(b.x-Math.cos(b.a)*l+prev*b.offsetX,b.y-Math.sin(b.a)*l+prev*b.offsetY);
  if(q.s<=0||w.s<=0||q.y>1150||w.y>1150)continue;
  const r=b.r*Math.max(.74,q.s);
  line(q.x,q.y,w.x,w.y,'#193a5288',r*2.2);line(q.x,q.y,w.x,w.y,b.color,r*1.55);
  line(q.x,q.y,w.x,w.y,'#fff',r*.6);circle(q.x,q.y,r,b.color)
 }
 for(const a of g.arcs){
  const u=at(a.x,a.y),v=at(a.tx,a.ty);
  if(u.s<=0||v.s<=0)continue;
  line(u.x,u.y,v.x,v.y,'#8725fb',7);line(u.x,u.y,v.x,v.y,'#fff',3)
 }
 for(const b of g.bullets){
  const u=at(b.x,b.y),r=Math.max(5.8,b.r*u.s);
  if(u.s<=0||u.y>1040)continue;
  circle(u.x,u.y,r+6,'#ff10064d');circle(u.x,u.y,r+2,'#75081b');
  circle(u.x,u.y,r,'#ff1632');circle(u.x,u.y,r*.55,'#fff7ba')
 }
}
function draw(){
 const g=run,active=flight.begin(g.n,settings.models!==false);
 combatUI(active);
 if(!active){
  g.camera=null;drawFlat();
  if(g.scene){box(0,0,W,H,'#121417f5');label('機体と地形を準備中',360,486,23,'#ffb380','center')}
  return
 }
 const plan=shotPlan(g),s=settings.shake?g.shake+plan.impact*7:0;
 const cam=makeCamera(plan.lens,range(-s,s),range(-s,s));
 g.camera=cam;
 effects.light(g,cam);
 const frame=effects.project(g,cam);
 flight.battlefield(g,cam,plan,frame.clouds);
 ctx=overlay;ctx.clearRect(0,0,W,H);
 if(!g.down)boost(plan,cam);
 if(g.scene){sceneOverlay(g,cam,plan);return}
 effects.details(frame);
 if(g.down)return;
 combatOverlay(g,cam);
 if(g.view===chaseView&&!g.won)chaseRadar(g);
 hud(g)
}
