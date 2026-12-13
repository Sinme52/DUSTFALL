// Sample in terrain space so surface marks and settled hulls never slide on camera pans.
function stampTrail(g){
 if(![0,2,3,5,8].includes(g.n))return;
 const p=g.p,t=g.trail,prev=t.at(-1),x=p.x,z=p.y-g.scroll;
 if(prev&&Math.hypot(x-prev.x,z-prev.z)<5)return;
 const drift=clamp(p.vx/410,-1,1);
 t.push({x,z,width:range(.86,1.18),pressure:range(.65,1),dx:16*Math.cos(drift*.68),dz:10*Math.sin(drift*.68)});
 while(t.length>460||t[0].z+g.scroll>1340)t.shift()
}
// The player's hull keeps the selected assembly and its momentum at signal loss.
function downPlayer(g){
 clearInput();
 const p=g.p,spin=Math.sign(p.vx)||1;
 g.aim=null;g.shots=[];g.arcs=[];g.shake=15;
 g.down={id:0,kit:save.load[g.gun],x:p.x,z:p.y-g.scroll,
  vx:clamp(p.vx*.74,-195,195),vz:clamp(p.vy*.66-(g.boss?bossSpeed:approachSpeed),-196,126),
  age:0,spin,scale:1.5,roll:p.vx*.00054,yaw:Math.PI-p.angle,
  height:50,rest:21,vy:58,landed:false,smoke:0};
 g.wrecks.push(g.down);
 effects.burst(p.x,p.y,60,1.86);
 sfx('shatter',1,p.x,.94)
}
function crash(g,e){
 const id=e.id<3?e.id:g.n+3,air=[2,4,7,9].includes(id);
 const scale=e.boss?2.9:e.id>2?1.46:1;
 const height=air?82:Math.max(12,fleet[id].size[1]*flight.unitSize(id,e.boss)*.5-1);
 const origin=g.camera?.place(e.x,e.y,50,height)||e;
 effects.burst(origin.x,origin.y,e.boss?75:19,e.boss?2.8:scale,height);
 const spin=Math.sign(e.vx||Math.cos(e.phase))||1;
 g.wrecks.push({id,boss:e.boss,air,scale,x:origin.x,z:origin.y-g.scroll,
  vx:clamp(e.vx||0,-240,240)+spin*range(19,46),vz:(e.vy||70)-(g.boss?bossSpeed:approachSpeed),
  age:0,spin,roll:air?.20*Math.cos(e.age*2+e.phase):0,yaw:id===1?-e.angle*.37:-e.angle,
  height,rest:Math.max(4,Math.min(33,scale*7)),vy:air?19:72,landed:false,smoke:0})
}
function advanceWrecks(g,dt){
 for(const d of g.wrecks){
  d.age+=dt;
  const k=d.scale,friction=d.landed?7:d.air?.43:2.7;
  d.x+=dt*d.vx;d.z+=dt*d.vz;
  d.vx*=Math.exp(-dt*friction);d.vz*=Math.exp(-dt*friction);
  const y=d.z+g.scroll;
  if(!d.landed){
   d.vy-=dt*(d.air?325:518);
   d.height+=dt*d.vy;d.roll+=dt*d.spin*(d===g.down?2.36:d.air?3.95:1.18);
   d.yaw+=dt*d.spin*(d.air?2.55:.91);
   if(d.height<=d.rest){
    d.height=d.rest;d.landed=true;d.impact=d.age;
    g.scars.push({x:d.x,y,r:42*k});
    effects.burst(d.x,y,Math.round(11*k)+2,.68*k,d.height);
    effects.kick(d.x,y,k);
    if(d===g.down)g.shake=8;
    sfx('crash',d===g.down?.85:.53,d.x,1/d.scale**.33)
   }
  }else{
   d.roll+=(d.spin*(d===g.down?1.43:d.air?3.42:.32)-d.roll)*dt*10;
   d.yaw+=d.spin*dt*.8*Math.exp(-6*(d.age-d.impact));
   if(d.age-d.impact>1.35){d.vx=0;d.vz=0}
  }
  if(d.age<3.4&&(d.smoke-=dt)<=0){
   d.smoke=d.landed?.082:.044;
   effects.wreck(d,y)
  }
 }
 g.wrecks=g.wrecks.filter(d=>d.z+g.scroll<1380&&d.age<32);
 g.scars=g.scars.filter(d=>d.y<1360);
 g.credits=g.credits.filter(c=>(c.life-=dt)>0)
}
function drawCredits(g,cam){
 for(const c of g.credits){
  const p=cam?cam.project(c.x,c.y):c;
  if(p.s<=0||p.y>1030)continue;
  const x=clamp(p.x,59,661),y=clamp(p.y-17-48*(1-c.life),107,855);
  ctx.globalAlpha=Math.min(1,c.life*3.5);
  ctx.shadowColor='#200e04';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
  label('+'+c.cash+' CR',x,y,20,'#ffeb9a','center');
  ctx.shadowBlur=ctx.shadowOffsetY=0;ctx.globalAlpha=1
 }
}
function flatWrecks(g){
 for(let i=1;i<g.trail.length;i++){
  const a=g.trail[i-1],b=g.trail[i];
  for(const sign of [-1,1]){
   const x=a.x+a.dx*sign,y=a.z+g.scroll+a.dz*sign;
   const u=b.x+b.dx*sign,v=b.z+g.scroll+b.dz*sign;
   ctx.globalAlpha=a.pressure;line(x,y,u,v,'#643b206e',12*a.width);line(x+6,y,u+6,v,'#ffdf9b61',4*a.width);ctx.globalAlpha=1
  }
 }
 for(const d of g.wrecks){
  ctx.save();ctx.translate(d.x,d.z+g.scroll);
  shadow(0,5,36*d.scale,19*d.scale);ctx.translate(0,-d.height*.48);
  ctx.rotate(d===g.down?Math.PI-d.yaw:-d.yaw);ctx.scale(1,d.landed?.62:.68+.3*Math.cos(d.roll));
  ctx.filter=d.landed?'brightness(.37) grayscale(.73)':'brightness(.68)';
  if(d===g.down)paintUnit(ctx,d.kit?22+2*d.kit:0,0,0,spriteWidths[d.kit]);
  else paintUnit(ctx,d.id,0,0,85*d.scale);
  ctx.restore()
 }
}
