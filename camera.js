// The combat plane is shared by targeting, projectiles and camera controls.
// Coordinates are logical field pixels. Height is positive above the road.
const cameraModes=['見下ろし','クォーター','パース','追従'];
const chaseView=3;
let previewView=location.hash==='#chase'?chaseView:null;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
// Follow is expressed in world units. Keep the inverse drag mapping in sync.
const panX=(view,y)=>view===0?.23:view===1?.30:.28+.235*ease((y-480)/392);
const panY=view=>[.16,.12,.09][view];
const skew=(view,y)=>view===1?.315*(y-480):0;
function cameraPreset(n,p){
 // Match the hover craft's translation while keeping the camera facing up the route.
 // A little horizontal travel and screen-space lead retain a sense of steering.
 if(n===chaseView)return [0,.31,2.28,1/553,360+(p.x-360)*.895,p.y,180+(p.y-480)*.11,1.52,50];
 const cx=360+(p.x-360)*panX(n,p.y)+skew(n,p.y),cy=panY(n)*(p.y-480);
 // yaw, elevation, zoom, inverse camera distance, aim x/y, horizon shift, z scale, aim height
 return [
  [0,.80,1.14,0,cx,480+cy,0,1.395,50],
  [.505,.724,.808,0,cx,480+cy,18,1.52,50],
  [0,.468,1.06,1/1560,cx,493+cy,-94,1.8,50]
 ][n]
}
function blendView(a,b,t){return a.map((v,i)=>mix(v,b[i],t))}
function changeView(n){
 if(state!=='play'||run.scene||run.down||settings.models===false||!flight.available())return;
 n=n??(run.view+1)%cameraModes.length;
 if(n===run.view&&previewView===null)return;
 run.from=run.lens.slice();run.view=n;run.transition=0;
 previewView=null;settings.view=n;write('dust-sortie-settings',settings);
 clearDrag();sfx('select',.33,360,.79)
}
function clearDrag(){drag=null}
function beginScene(g,boss){
 clearInput();
 if(boss){
  g.boss.y=273;
  g.shots=[];g.bullets=[];g.arcs=[];g.aim=null;
  g.p.vx=g.p.vy=0;g.p.cd=0;
 }
 if(settings.movies===false||settings.models===false||!flight.available())return;
 g.particles.length=0;
 g.scene={boss,time:0,length:boss?3.85:4.25};
 sfx(boss?'arrival':'lift',.9)
}
function endScene(){
 if(!run?.scene)return;
 run.scene=null;clearInput();run.transition=1;
 run.lens=cameraPreset(run.view,run.p);
 if(run.boss)run.p.immune=Math.max(.55,run.p.immune);
}
function advanceCamera(g,dt){
 if(!g.scene){
  g.transition=Math.min(1,g.transition+dt/.54);
  const dest=cameraPreset(g.view,g.p),t=ease(g.transition);
  g.lens=blendView(g.from,dest,t);
  // Keep the player framed even when the two cameras have different focal distances.
  if(t<1){
   const p=g.p,source=makeCamera(g.from).project(p.x,p.y);
   const end=makeCamera(dest).project(p.x,p.y),now=makeCamera(g.lens).project(p.x,p.y);
   if(source.s>0&&now.s>0)g.lens[6]+=mix(clamp(source.y,125,846),end.y,t)-now.y
  }
  return false
 }
 if(settings.models===false||settings.movies===false||!flight.available()){endScene();return false}
 const s=g.scene;
 if(!flight.loaded(g.n))return true;
 const previous=s.time/s.length;
 s.time+=dt;
 if(previous<.41&&s.time/s.length>=.41){
  sfx(s.boss?'crash':'lift',.82,360,s.boss?.65:1.36)
 }
 effects.advance(g,dt);
 const u=s.time/s.length;
 if(s.boss){
  if(previous<.46&&u>=.46&&![1,4,6].includes(g.n))effects.kick(g.boss.x,g.boss.y,2.6)
 }else if(u>.1){
  const plan=shotPlan(g);
  effects.wash(g,plan.player,dt,plan.boost)
 }
 if(s.time>=s.length)endScene();
 return true
}
function shotPlan(g){
 const s=g.scene,u=s?s.time/s.length:0,plan={lens:g.lens,player:g.p,boss:g.boss,time:g.t,boost:0,impact:0};
 if(g.down){
  const d=g.down,f=ease(d.age/1.21);
  plan.lens=blendView(g.lens,[.34*d.spin,.58,2.52,1/755,d.x,d.z+g.scroll,-107,1.45,22],f);
  return plan
 }
 if(!s)return plan;
 plan.time=g.t+s.time;
 if(!s.boss){
  const push=ease((u-.39)/.52),hover=ease((u-.10)/.33);
  const y=mix(1130,g.p.y,push),height=mix(69,89,hover)-39*ease((u-.6)/.4);
  const orbit=ease((u-.06)/.69),out=ease((u-.65)/.35);
  plan.player={...g.p,y,height,angle:.14*Math.sin(u*Math.PI),vx:0,vy:-440*Math.sin(push*Math.PI)};
  plan.boost=hover*(1-ease((u-.72)/.28));
  const pitch=.20+.23*orbit+.075*Math.sin(orbit*Math.PI);
  plan.lens=blendView([2.53*(1-orbit),pitch,3.86-orbit*1.37,1/465,360+30*Math.sin(plan.player.angle),y-22,0,1.395,height],g.lens,out)
 }else{
  const air=[1,4,6].includes(g.n),entry=ease((u-.05)/.405),arrival=1-entry;
  const hit=Math.max(0,1-Math.abs(u-.46)*10);
  const y=273-arrival*(air?428:182),height=50+(air?125*arrival:Math.sin(entry*Math.PI)*62);
  const x=360+(air?arrival*(g.n===6?315:-264):0);
  plan.impact=air?0:hit;
  plan.boss={...g.boss,x,y,height,age:s.time,bank:air?.64*arrival:0,angle:(air?-.73:.24)*arrival,pulse:hit,charge:air?0:arrival};
  const target=[-.72+ease(u)*1.19,.28+.11*Math.cos(u*6.28),[2.06,1.87,2.05,2.36,2,1.94,1.92,2,2.36,2.24][g.n],
   1/840,x,y,0,1.395,height+7];
  plan.lens=blendView(g.lens,target,ease(u/.35)*(1-ease((u-.71)/.29)))
 }
 return plan
}
function makeCamera(lens,dx=0,dy=0){
 const [yaw,pitch,zoom,k,x0,z0,shift,aspect,h0]=lens;
 const c=Math.cos(yaw),s=Math.sin(yaw),b=Math.sin(pitch),a=Math.cos(pitch);
 const mat=new Float32Array(16);
 // Input is in true world units (x, height, longitudinal distance).
 for(let j=0;j<4;j++){
  const x=[1,0,0,-x0][j],h=[0,1,0,-h0][j],z=[0,0,1,-z0*aspect][j];
  const w=j===3?1:0,side=c*x+s*z,along=-s*x+c*z;
  const depth=a*along+b*h,q=w-k*depth;
  mat.set([(side*zoom+dx*q)/360,((a*h-b*along)*zoom-(dy+shift)*q)/480,-depth*.00034,q],4*j)
 }
 function project(x,y,h=50){
  const z=y*aspect,w=mat[3]*x+mat[7]*h+mat[11]*z+mat[15];
  return {x:360+360*(mat[0]*x+mat[4]*h+mat[8]*z+mat[12])/w,
          y:480-480*(mat[1]*x+mat[5]*h+mat[9]*z+mat[13])/w,s:zoom/w}
 }
 function unproject(u,v){
  const f=(v-480-dy-shift)/zoom,along=f/(b+f*k*a);
  const side=(u-360-dx)*(1-k*a*along)/zoom;
  return {x:x0+side*c-along*s,y:z0+(side*s+along*c)/aspect}
 }
 // Slide a model along its sightline until its feet touch the ground,
 // keeping its projected center coincident with the collision plane.
 function place(x,y,h,altitude){
  const step=(altitude-h)/(b-k*(h-h0));
  return {x:x-step*(k*(x-x0)+s*a),y:y-step*(k*(y-z0)-c*a/aspect)}
 }
 const horizon=k?480+dy+shift-zoom*Math.tan(pitch)/k:-Infinity;
 function depth(x,y,h){
  const z=y*aspect;
  return (mat[2]*x+mat[6]*h+mat[10]*z+mat[14])/(mat[3]*x+mat[7]*h+mat[11]*z+mat[15])
 }
 return {mat,aspect,yaw,pitch,project,unproject,place,horizon,depth}
}
function steer(x,y,dx,dy){
 if(!run.camera)return [dx/(1.14*(1-panX(0,y))),dy/(1.14*(1-panY(0)))];
 if(run.view===chaseView)return [dx,dy];
 const {project,unproject}=run.camera,p=project(x,y),q=unproject(p.x+dx,p.y+dy);
 // Off-axis camera follow shifts the optical center as the player moves.
 // Solve for world travel that includes that pan, even at the screen edges.
 if(run.transition<1)return [q.x-x,q.y-y];
 const n=run.view,ny=y+(q.y-y)/(1-panY(n));
 const u=(x-360)*(1-panX(n,y))-skew(n,y)+q.x-x;
 return [(u+skew(n,ny))/(1-panX(n,ny))+360-x,ny-y]
}
