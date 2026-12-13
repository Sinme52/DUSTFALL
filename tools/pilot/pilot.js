import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const pi=Math.PI,tau=2*pi,V=T.Vector3;
let seed=6473;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
function canvas(w,h,draw) {
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;
 m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m
}
const wear=canvas(1024,1024,(c,w,h)=>{
 c.fillStyle='#faf6f2';c.fillRect(0,0,w,h);
 for(let i=0;i<4900;i++){
  let x=rand()*w,y=rand()*h;
  c.fillStyle='rgba(54,40,31,'+rand()*.035+')';
  c.beginPath();c.arc(x,y,rand()**4*66,0,tau);c.fill();
 }
 for(let i=0;i<6300;i++){
  let x=rand()*w,y=rand()*h,r=rand()**5*3.4+.14;
  c.fillStyle='rgba(36,28,25,'+rand()*.8+')';
  for(let j=0;j<8;j++)c.fillRect(x+rand()*r*3,y+rand()*r*2,rand()*r,rand()*r);
  if(i%9===0){c.fillStyle='#452c193d';c.fillRect(x,y,.5,rand()*45)}
 }
 for(let i=0;i<270;i++){
   let x=rand()*w,y=rand()*h;
   c.save();c.translate(x,y);c.rotate((rand()-.5)*.15+(rand()<.45?0:1.57));
   for(let j=0;j<5;j++){
    let dx=rand()*11,dy=rand()*44,len=rand()*58;
    c.fillStyle='rgba(31,24,22,'+rand()*.44+')';c.fillRect(dx,dy,rand()*1.5,len);
    c.fillStyle='rgba(251,240,216,.3)';c.fillRect(dx+2,dy,1,len*.8)
   }
   c.restore();
 }
 const d=c.getImageData(0,0,w,h);
 for(let i=0;i<d.data.length;i+=4){let n=rand()*43-22;for(let j=0;j<3;j++)d.data[i+j]+=n}
 c.putImageData(d,0,0)
});
function mat(name,color,metalness=.45,roughness=.46,map=null,emissive=0){
 return new T.MeshStandardMaterial({name,color,roughness,metalness,map,emissive,emissiveIntensity:2.4})
}
const hull=mat('Limestone ceramic',0xd9cbb3,.24,.55,wear),tan=mat('Khaki',0xb5a58b,.38,.55,wear),
 orange=mat('Signal orange',0xff8307,.29,.42,wear),black=mat('Carbon',0x242322,.32,.61),
 slate=mat('Basalt',0x494440,.52,.42,wear),iron=mat('Forged metal',0x81786e,.66,.44,wear),
 steel=mat('Titanium',0xbdbab1,.85,.25),copper=mat('Copper',0xa05b32,.64,.47),
 seam=mat('Recess',0x090c10,.12,.72),light=mat('Beacon',0xffaf32,.2,.36,null,0xff5a02),
 optic=mat('Optics',0xbbffff,.28,.23,null,0x20d9ff),plasma=mat('Ion emitters',0xe57215,.3,.25,null,0xff4401);
function group(p,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 const a=new T.Group();p.add(a);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);return a
}
function mesh(p,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);p.add(a);return a
}
// Chamfered, tapered panel with an offset upper face.
function plate(p,m,x,y,z,w,h,d,b=.08,tw=1,td=1,dx=0,dz=0){
 const vertices=[],k=Math.min(h*.2,b*.34,w*.1,d*.1),rings=[];
 for(let [t,s] of [[0,k],[k/h,0],[1-k/h,0],[1,k]]){
  let a=w*.5*(1+(tw-1)*t)-s,c=d*.5*(1+(td-1)*t)-s,l=Math.min(b,a*.7,c*.7);
  rings.push([[-a+l,c],[a-l,c],[a,c-l],[a,-c+l],[a-l,-c],[-a+l,-c],[-a,-c+l],[-a,c-l]].map(([u,v])=>[u+dx*t,h*(t-.5),v+dz*t]))
 }
 for(let n=0;n<3;n++)for(let j=0;j<8;j++){
  const i=(j+1)%8,a=rings[n],c=rings[n+1];
  vertices.push(...a[j],...a[i],...c[i],...c[i],...c[j],...a[j]);
 }
 for(let j=1;j<7;j++)vertices.push(...rings[0][0],...rings[0][j+1],...rings[0][j],...rings[3][0],...rings[3][j],...rings[3][j+1]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
 return mesh(p,geo,m,x,y,z)
}
function box(p,m,x,y,z,w,h,d){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(p,m,x,y,z,r,h,n=24,rt=r,axis='y'){
 return mesh(p,new T.CylinderGeometry(rt,r,h,n),m,x,y,z,axis==='z'?pi*.5:0,0,axis==='x'?-pi*.5:0)
}
function ring(p,m,y,r,h,n=48,rt=r){return cyl(p,m,0,y,0,r,h,n,rt)}
function orbit(p,r,y,a){return group(p,r*Math.sin(a),y,r*Math.cos(a),0,a)}
function pipe(p,m,r,coords){
 const curve=new T.CatmullRomCurve3(coords.map(x=>new V(...x)));
 return mesh(p,new T.TubeGeometry(curve,Math.max(12,coords.length*4),r,8,false),m)
}
function strut(p,m,r,a,b,n=10){
 const l=new V(...a),v=new V(...b).sub(l),mid=l.clone().addScaledVector(v,.5);
 let part=cyl(p,m,...mid.toArray(),r,v.length(),n);
 part.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return part
}
function bolt(p,x,y,z,r=.058,axis='z'){
 cyl(p,black,x,y,z,r,.036,8,r,axis);
 const v=new V(x,y,z);v[axis]+=.024;
 cyl(p,iron,...v.toArray(),r*.62,.035,6,r*.62,axis)
}
function studs(p,w,h,z,r=.052){
 for(const i of [-1,1])for(const j of [-1,1])bolt(p,i*w/2,j*h/2,z,r)
}
function grille(p,x,y,z,w,h,n=6){
 const l=group(p,x,y,z);
 plate(l,slate,0,0,0,w,h,.13,.06);
 box(l,seam,0,0,.065,w*.87,h*.82,.04);
 for(let i=0;i<n;i++)box(l,iron,0,((i+.5)/n-.5)*h*.8,.1,w*.8,h*.34/n,.09).rotation.x=-.28;
 return l
}
function stencil(text,bg='#faf2df'){
 const map=canvas(512,256,(c,w,h)=>{
  c.fillStyle=bg;c.textAlign='center';c.translate(256,128);c.transform(1,-.0,-.12,1,0,0);
  c.font='1000 274px Arial,sans-serif';c.scale(450/c.measureText(text).width,1);
  if(text==='07'){
   c.setTransform(1,0,-.14,1,23,0);
   c.fill(new Path2D('M70 21H218L254 57V197L222 235H60L26 196V55Z M100 59V197H180V59Z M273 21H493V67L386 236H305L413 67H273Z'),'evenodd');
   c.clearRect(137,0,6,256);c.clearRect(328,0,6,58)
  }else c.fillText(text,0,98);
  c.globalCompositeOperation='destination-out';c.fillRect(-4,-110,8,230);
  for(let i=0;i<3400;i++)c.fillRect(rand()*580-290,rand()*256-128,rand()*4,rand()*3)
 });
 return new T.MeshStandardMaterial({name:text,map,alphaTest:.48,roughness:.62})
}
const num=stencil('07'),unit=stencil('HV-07','#212321'),raven=stencil('RAVEN','#282726');
function tag(p,m,x,y,z,w,h){return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)}
function band(p,m,y,r,top,h,a,span){
 const count=Math.max(2,Math.ceil(span*15));
 const g=new T.CylinderGeometry(top,r,h,count,1,true,a-span*.5,span);
 const part=mesh(p,g,m,0,y,0);
 return part
}
function drum(p){
 // Underframe and rotating waist
 for(const [m,y,r,h,t] of [[black,6.98,1.44,.78],[iron,7.05,1.6,.14],[slate,7.38,1.72,.32,1.93],[seam,7.72,2.04,.37],[tan,7.92,2.04,.36,2.24],[black,9.36,2.205,2.81],[black,10.91,2.28,.6],[hull,11.33,2.32,.48,1.95],[slate,11.59,1.7,.13],[hull,11.72,1.55,.16,1.46],[iron,11.81,1.26,.064],[tan,11.875,1.17,.07]])ring(p,m,y,r,h,64,t);
 for(let i=0;i<24;i++){
  let a=i*tau/24;
  box(orbit(p,1.51,6.84,a),slate,0,0,0,.21,.24,.09);
  const t=orbit(p,1.37,11.825,a);
  bolt(t,0,0,0,.059,'y');
  if(i%4===1)box(orbit(p,1.72,11.603,a),iron,0,0,0,.35,.16,.16)
 }
 for(let i=0;i<12;i++){
  let a=i*tau/12;
  let t=orbit(p,1.89,7.64,a);
  plate(t,iron,0,0,0,.72,.26,.27,.05);
  for(let x of [-.23,.23])bolt(t,x,0,.144);
  band(p,i%4===2?tan:hull,8.75,2.26,2.33,1.31,a,pi/6-.014);
  band(p,hull,10.35,2.36,2.32,1.54,a,pi/6-.014);
  band(p,tan,11.34,2.335,1.967,.46,a,pi/6-.024);
  const q=orbit(p,2.33,10.36,a);
  for(let s of [-1,1]){
   bolt(q,s*.46,.51,-.035);
   bolt(q,s*.46,-.52,0)
  }
  if(i===2||i===10||i===5||i===7)grille(q,0,0,.02,.82,.81);
 }
 for(const [y,b,t,h] of [[8.76,2.275,2.345,1.26],[10.35,2.375,2.335,1.5],[11.34,2.35,1.986,.46]]){
  for(let a of [-.49,pi-.32])band(p,orange,y,b,t,h,a,.23)
 }
 // An inset sensor bank, deliberately below the flat upper deck.
 const visor=group(p,0,9.54,2.26);
 plate(visor,slate,0,0,0,2.56,.67,.45,.19,.88,.95);
 plate(visor,seam,0,0,.22,2.18,.42,.18,.08);
 box(visor,optic,-.13,0,.323,1.19,.082,.024);
 for(let s of [-1,1])box(visor,iron,s*.95,0,.33,.035,.32,.04);
 for(let [x,r] of [[.69,.176],[-.82,.11]]){
  cyl(visor,iron,x,0,.33,r,.08,16,r,'z');cyl(visor,black,x,0,.38,r*.83,.04,20,r*.83,'z');cyl(visor,x<0?light:optic,x,0,.405,r*.57,.03,20,r*.57,'z')
 }
 for(let s of [-1,1]){
  const cap=orbit(p,2.275,10.852,s*1.18);
  for(let x of [-.107,.107])box(cap,slate,x,0,.097,.082,.42,.098);
  const cup=orbit(p,2.277,8.29,s*1.12);
  plate(cup,slate,0,0,0,.37,.22,.15,.06);
  bolt(cup,0,0,.088,.066);
  const bar=orbit(p,2.185,8.02,s*.907);
  box(bar,orange,0,0,.045,.81,.12,.094);
  const corner=orbit(p,2.325,10.832,s*.353);
  plate(corner,iron,0,0,0,.116,.389,.085,.023);
  for(let a of [-.123,.123])bolt(corner,0,a,.042,.043);
 }
 const bow=group(p,0,8.63,2.24);
 plate(bow,hull,0,0,0,1.26,1.02,.44,.15,1.26,1.14,0,.05);
 grille(bow,0,-.12,.315,.9,.43,4);
 tag(bow,unit,0,.269,.32,.7,.16);
 for(let s of [-1,1]){
  const g=orbit(p,2.283,8.66,s*.87);
  plate(g,tan,0,0,0,.7,.86,.21,.1);
  grille(g,0,.05,.09,.61,.55,5);
  const v=orbit(p,2.364,10.6,s*.85);
  plate(v,black,0,0,0,.73,.34,.15,.05);box(v,light,0,0,.084,.47,.106,.05);
  const l=orbit(p,2.19,11.4,s*.65);
  pipe(l,slate,.045,[[-.25,0,0],[-.25,.18,.17],[.25,.18,.17],[.25,0,0]]);
  const a=group(p,s*1.66,11.24,-1.1);
  cyl(a,slate,0,0,0,.16,.6,10);cyl(a,steel,0,.43,0,.072,.4,10);
  cyl(a,black,0,.88,0,.029,s<0?1.818:1.172,8)
 }
 tag(p,raven,.04,10.37,2.372,.94,.215);
 for(let x of [-.75,.75])plate(p,iron,x,11.93,0,.18,.074,.42,.035);
 plate(p,slate,0,11.95,0,.65,.1,.26,.07);
}
// Field-refitted shell: each large plate has a folded lip, countersunk
// fasteners, and a scattering of bare metal along its exposed edges.
const paint=mat('Patinated ceramic',0xcbbda4,.29,.48,wear);
const dark=mat('Charcoal enamel',0x5c5148,.22,.58,wear);
const hot=mat('Burnished lip',0x998779,.68,.38,wear);
const burnt=mat('Heat tarnish',0x473932,.45,.48,wear);
const ochre=mat('Faded amber',0xdb5214,.35,.53,wear);
const sides=[-1,1];
function shell(p,m,path,depth,b=.035,z=0,wearEdges=true){
 const shape=new T.Shape(path.map(a=>new T.Vector2(...a)));
 let g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,bevelSize:b,bevelThickness:b,curveSegments:1});
 const obj=mesh(p,g,m,0,0,z-depth-b);
 if(!wearEdges)return obj;
 const chips=[];
 for(let j=0;j<path.length;j++){
  let [x,y]=path[j], [u,v]=path[(j+1)%path.length];
  let a=u-x,c=v-y,d=Math.hypot(a,c);
  for(let i=0;i<d*9;i++){
   let t=rand(),l=.014+rand()**2*.094;
   let px=x+t*a,py=y+t*c;
   for(let k=0;k<4;k++){
    let dx=px+rand()*.06-.03,dy=py+rand()*.06-.03;
    chips.push(dx,dy,z+.002,dx+a*l/d,dy+c*l/d,z+.002,dx+(rand()-.5)*.067,dy+(rand()-.5)*.065,z+.002);
   }
  }
 }
 g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(chips,3));g.computeVertexNormals();
 mesh(p,g,m===dark?hot:burnt);return obj
}
function lug(g,x,y,z,w,h,m=iron){
 let v=group(g,x,y,z);
 plate(v,m,0,0,0,w,h,.09,.033);
 for(let j of sides)bolt(v,0,h*.32*j,.05,Math.min(.055,w*.26));
 return v
}
function hose(p,coords,r,m=black,loops=6){
 let c=pipe(p,m,r,coords).geometry.parameters.path;
 for(let i=0;i<loops;i++){
  let t=(i+.4)/loops;
  strut(p,iron,r*1.13,c.getPointAt(t-.013).toArray(),c.getPointAt(t+.013).toArray(),10)
 }
}
function manifold(p){
 const a=group(p,0,10.739,-2.323,0,pi);
 a.rotation.order='YXZ';a.rotation.x=-.286;
 plate(a,slate,0,-.64,-.25,4.34,2.39,1.1,.37,.9);
 const sh=[[-2.18,-.92],[-1.45,-.8],[-.78,-.61],[.8,-.61],[2.13,-.95],[2.17,-.65],[1.95,.18],[1.64,.54],[1.12,.64],[-1.22,.64],[-1.84,.46],[-2.19,-.41]];
 shell(a,hull,sh,.446,.05,.326);
 shell(a,orange,[[-1.39,-.72],[-.962,-.617],[-.529,.61],[-.937,.61]],.024,.007,.343);
 for(let d of sides){
  const rib=group(a,d*1.69,-.14,.33);
  for(let y of [-.32,.04,.315])bolt(rib,0,y,0,.046);
  lug(a,d*1.92,-.58,.33,.165,.466,iron);
  const bay=group(a,1.13*d,.412,.334);
  box(bay,iron,0,0,0,.334,.067,.056);
  for(let x of [-.147,.147])bolt(bay,x,0,.035,.044);
  const vent=grille(a,d*.343+.295,.119,.454,.567,.724,7);
  for(let x of [-.088,.091])box(vent,iron,x,0,.15,.026,.54,.055);
  let b=group(p,d*.244,9.21,-2.72,0,pi);
  plate(b,burnt,0,0,0,.448,.69,.58,.079);
  plate(b,tan,0,-.04,.317,.373,.614,.159,.049);studs(b,.28,.46,.401,.041);
  for(let x of [-.1,.1])cyl(b,iron,x,.384,.193,.068,.199,8);
  hose(p,[[d*.244,9,-2.91],[d*.331,8.44,-2.99],[d*.468,7.85,-2.82],[d*1.02,7.34,-1.39]],.098,black,8);
  let q=group(p,d*1.857,10.76,-1.56,.11);
  ring(q,slate,.346,.14,.78,10);
  ring(q,iron,.795,.092,.274,10);
  ring(q,black,1.288,.043,.879,9);
  for(let i=0;i<5;i++)ring(q,tan,.675+i*.081,.114,.041,9);
  plate(q,iron,.048,.074,0,.195,.349,.246,.056);
  ring(q,iron,1.464,.03,1.65,8);
  for(let v=0;v<4;v++)box(q,tan,0,.13+v*.104,.145,.18,.06,.08)
 }
}
function boosters(p,s){
 const a=group(p,1.25*s,9.68,-2.087,.9,0,s*.034);
 const rings=[
  [slate,.434,1.08,1.019,.818],[black,.05,1.125,.412],[burnt,-.244,1.186,.37,1.153],
  [iron,-.421,1.172,.085],[slate,-.553,1.108,.236],[black,-.851,1.05,.4],
  [iron,-1.058,1.08,.128],[iron,-1.42,1.025,.724,1.07],
  [burnt,-1.817,1.029,.146],[iron,-1.973,.954,.24,1.015],[seam,-2.087,.905,.051],
  [hot,-2.114,.933,.117],[slate,-2.205,.892,.132],[burnt,-2.302,.855,.116],
  [iron,-2.379,.855,.047],[seam,-2.419,.786,.076],
  [copper,-2.462,.659,.031],[burnt,-2.488,.574,.078],[plasma,-2.55,.264,.13],[light,-2.61,.144,.112]];
 for(let [m,y,r,h,t] of rings)ring(a,m,y,r,h,56,t);
 for(let i=0;i<8;i++){
  const mount=orbit(a,1.065,.204,i*tau/8);
  lug(mount,0,0,.062,.184,.197,burnt);
  for(let n of [-1,1])bolt(mount,.138*n,-.134,.105,.041)
 }
 for(let y of [-1.17,-1.715,-1.809,-1.956,-2.379])ring(a,burnt,y,y<-2?.863:y<-1.934?1.01:y<-1.715?1.05:1.088,.027,48);
 for(let j=0;j<24;j++){
  const angle=tau*j/24;
  const lip=orbit(a,.876,-2.281,angle);
  box(lip,iron,0,0,0,.173,.15,.05);
  const vane=orbit(a,.475,-2.546,angle);
  box(vane,j%2?copper:iron,0,0,0,.045,.1,.388).rotation.y=.31;
  const rib=orbit(a,1.065,-.814,angle);
  box(rib,iron,0,0,0,.176,.298,.053);
  box(rib,black,0,0,.03,.071,.245,.015);
  const pin=orbit(a,1.196,-.21,angle);
  bolt(pin,0,0,0,.042);
  if(j%2)continue;
  const panel=orbit(a,1.038,-1.416,angle);
  const brace=orbit(a,1.077,-.679,angle);
  box(brace,hot,0,0,0,.128,.056,.048);
  band(a,j%6===0?hot:iron,-1.424,1.053,1.096,.657,angle,.508);
  if(j%4===2)lug(panel,0,-.298,.036,.113,.219);
  box(panel,burnt,0,-.215,.018,.5,.01,.013);
  for(let m of [-.181,.17])bolt(panel,m,-.168,.024,.028)
  for(let d of sides)bolt(panel,d*.203,.204,.027,.033);
  box(orbit(a,1.002,-1.932,angle),slate,0,0,0,.31,.156,.068);
  box(orbit(a,1.113,-.544,angle),hot,0,0,0,.48,.158,.043);
  const l=orbit(a,1.077,.17,angle);
  plate(l,slate,0,0,0,.219,.497,.143,.023,1,.71,0,-.087);
  for(let u of [-.08,.08])box(l,black,u,0,.081,.019,.365,.033)
 }
 for(let j of [0,1,2]){
  const pts=[[s*(1.75+j*.127),9.72,-1.231],[s*(2.23+j*.154),8.537,-1.728],[s*(2.214+j*.147),8.002-j*.193,-2.296],[s*1.494,8.45-j*.16,-2.3]];
  hose(p,pts,j===2?.095:.083,j===1?burnt:black,8)
 }
 return a.localToWorld(new V(0,-2.68,0))
}
function pivot(p,x,y,z,r,s){
 let g=group(p,x,y,z,0,s*pi/2);
 for(let [m,w,d] of [[slate,1,0],[iron,.83,.11],[black,.69,.18],[steel,.47,.21],[slate,.39,.25]])cyl(g,m,0,0,d,r*w,.138,20,r*w,'z');
 for(let j=0;j<6;j++)bolt(g,Math.sin(j*pi/3)*r*.75,Math.cos(j*pi/3)*r*.75,.2,.049);
}
function shoulder(p,s){
 // Skew the shoulder shell over the bearing. The rear skirt is cut
 // higher on the inboard edge for clearance above the thrusters.
 const block=group(p,s*3.805,s>0?10.517:10.782,.038,.045,-.054*s,-s*.12);
 block.scale.set(1.117,1.032,1.109);
 cyl(block,black,-s*.52,-.16,0,.99,2.47,32,.99,'x');
 for(let j=0;j<5;j++)cyl(block,j%2?iron:slate,s*(-1.482+j*.124),-.16,0,1.014,.105,32,1.014,'x');
 plate(block,black,0,-.1,0,2.752,1.914,2.57,.522,.734,.73,-s*.262);
 plate(block,tan,0,.157,0,2.923,2.025,2.604,.39,.697,.69,-s*.334);
 plate(block,paint,-s*.25,1.176,0,1.878,.19,1.595,.326,.806,.812);
 for(let dir of sides){
  let f=group(block,0,.024,dir*1.31,0,dir===1?0:pi);
  f.rotation.order='YXZ';f.rotation.x=-.375;
  const sign=-s*dir,flip=path=>path.map(([x,y])=>[x*sign,y]);
  const profile=flip([[-1.483,-1.14],[-1.385,-.639],[-1.133,-.146],[-.704,.697],[-.171,1.174],[.947,1.154],[1.046,.971],[1.153,-.653],[.882,-.815],[-.033,-.839]]);
  shell(f,slate,profile,.305,.056,.019);
  shell(f,s===1?dark:hull,profile,.126,.024,.197);
  if(s===1){
   const signboard=group(f,-.025,-.07,.208);signboard.rotation.z=.036*sign;
   tag(signboard,num,.026,.039,.002,1.692,1.022);
   shell(f,iron,flip([[.464,.853],[.598,.99],[.941,.99],[.991,.851],[.899,.795],[.546,.795]]),.036,.018,.263);
   box(f,seam,.754*sign,.894,.29,.346,.104,.018);
   for(let a of [-1,1])bolt(f,a*.081+.211*sign,.967,.2,.048)
  }else{
   shell(f,orange,flip([[-1.402,-.763],[-.956,-.537],[1.064,.514],[1.061,.969],[.887,1.103],[-1.274,-.124]]),.02,.01,.221);
   const patch=group(f,.403*sign,-.41,.211);
   grille(patch,.119*sign,.027,.032,.712,.467,4);
   box(f,black,.015,.96,.22,.378,.07,.03)
  }
  for(let [x,y] of [[-.774,.381],[-1.236,-.763],[-.312,.838],[.073,1.059],[.971,.623],[.984,-.559],[.481,-.705],[-.724,-.768]])bolt(f,sign*x,y,.218,.061);
  lug(f,.856*sign,-.791,.19,.128,.294);
  lug(f,-.647*sign,.662,.221,.132,.217);
  for(let i=0;i<4;i++){
   let x=(.96-.448*i)*sign;
   box(f,black,x,-.747,.205,.033,.134,.018);
   bolt(f,x,-.638,.209,.033)
  }
  let low=group(f,-.723*sign,-1.026,-.233);
  plate(low,slate,0,0,0,.739,.201,.732,.057);
  box(low,light,0,-.122,.17,.28,.076,.114);
 }
 const hood=group(block,s*1.257,.055,0,0,s*pi/2);
 hood.rotation.order='YXZ';hood.rotation.x=-.451;
 const outer=[[-1.281,-1.007],[-1.21,.364],[-.715,1.123],[.743,1.123],[1.283,.484],[1.404,-1.041],[1.089,-1.218],[-.892,-1.186]];
 shell(hood,iron,outer,.389,.064,.099);
 shell(hood,orange,outer,.17,.043,.327);
 const sidecover=group(hood,0,.218,.346);
 plate(sidecover,iron,0,0,0,1.375,.437,.147,.094);
 box(sidecover,slate,0,0,.084,1.024,.241,.052);
 for(let t of sides){
  lug(sidecover,.693*t,0,.127,.121,.39);
  box(sidecover,iron,.371*t,.063,.099,.341,.042,.043);
 }
 shell(hood,paint,[[-1.216,-1.017],[-1.126,-.524],[1.254,.174],[1.27,-.38]],.025,.012,.351);
 const fin=grille(hood,.063,.757,.377,.948,.485,5);
 for(let d of sides){
  box(fin,iron,d*.184,0,.14,.025,.501,.04);
  lug(hood,d*.941,-.557,.391,.179,.646,slate);
  bolt(hood,d*.767,.638,.371,.067);
  pipe(block,slate,.052,[[s*.178,1.229,d*.56],[s*.23,1.409,d*.56],[s*.534,1.404,d*.56],[s*.644,1.136,d*.56]]);
  const top=group(block,-.66*s,1.273,d*.343);
  box(top,iron,0,0,0,.57,.083,.44);
  for(let j=0;j<6;j++)box(top,black,j*.083-.219,.05,0,.058,.059,.361)
 }
}
function fingers(f,s){
 const g=group(f,0,-2.997,0,.021,s*.693,0);
 g.scale.set(1.086,1.046,1.079);
 plate(g,black,0,0,0,1.042,.743,1.239,.217);
 const back=group(g,0,-.015,-.572,0,pi);
 plate(back,paint,0,0,0,.884,.671,.258,.085);studs(back,.631,.443,.137,.047);
 for(let i of sides){
  plate(back,burnt,.236*i,-.43,.112,.419,.369,.364,.101);
  cyl(back,iron,i*.234,-.626,.31,.157,.063,9,.157,'z');
  bolt(back,.234*i,-.626,.361,.094);
 }
 const palm=group(g,s*.442,.023,0,0,s*pi*.5);
 shell(palm,paint,[[-.583,-.326],[-.6,.146],[-.395,.355],[.444,.355],[.622,.157],[.598,-.347]],.151,.05,.163);
 studs(palm,.895,.441,.17,.057);
 for(let j=0;j<4;j++){
  const k=group(g,0,0,(j-1.5)*.342,.06*(j-1.5),0,s*(.026*j-.052));
  plate(k,iron,s*.364,-.463,0,.407,.522,.309,.109).rotation.z=-s*.21;
  plate(k,burnt,s*.118,-.799,0,.469,.332,.316,.089).rotation.z=s*.345;
  plate(k,slate,-s*.243,-.727,0,.319,.321,.293,.055).rotation.z=s*.686;
  for(let [x,y] of [[.423,-.316],[.303,-.659],[-.093,-.837]]){
   cyl(k,black,s*x,y,0,.151,.331,10,.151,'z');
   cyl(k,iron,s*x,y,0,.088,.345,8,.088,'z')
  }
 }
 plate(g,slate,-s*.523,-.152,.294,.451,.452,.639,.09).rotation.z=s*.292;
 plate(g,iron,-s*.593,-.443,.056,.348,.398,.418,.082).rotation.x=.48;
}
// Shoulder shells stay on the torso. Each rigid link is oriented between
// its two joint centers, with independent wrist and palm orientation.
// Pose library in Kestrel's local coordinates. The contact markers stay
// attached to the same arm assembly in the studio and on the field.
function outfit(index) {
 const hand=(elbow,palm)=>({elbow,palm});
 const variants=[
  [hand([-2.61,8.00,1.97],[.74,6.08,4.18]),hand([4.37,7.97,.14],[3.03,5.94,2.46])],
  [hand([-4.44,8.1,1.0],[-2.54,7.35,3.52]),hand([2.88,8.36,2.58],[-.16,7.43,5.11])],
  [hand([-4.95,8.37,-.43],[-5.21,5.78,1.36]),hand([5.76,8.51,.53],[6.17,9.37,3.37])],
  [hand([-2.75,8.52,2.52],[.37,8.6,5.26]),hand([4.84,8.31,.47],[2.71,8.53,3.28])],
  [hand([-4.62,8.38,.93],[-4.68,7.81,4.19]),hand([4.83,8.03,.33],[4.57,6.69,3.46])],
  [hand([-4.39,7.93,1.55],[-1.92,6.68,4.53]),hand([4.38,7.81,1.47],[1.92,6.68,4.53])]
 ];
 const hands=variants[index];
 hands[0].shoulder=[-3.76,10.62,.10];hands[1].shoulder=[3.76,10.38,.10];
 return hands
}
function equipment(p,index,holds){
 if(!index){rifle(group(p,1.94,6.14,2.94));}
 else if(index===1){
  const g=group(p,-1.34,7.59,3.99);
  plate(g,black,0,0,1,1.61,1.48,4.27,.25);
  plate(g,tan,0,.63,.91,1.73,.52,3.46,.14);
  for(const s of sides){
   plate(g,orange,.84*s,.08,1.53,.22,.95,2.19,.12);
   cyl(g,slate,.493*s,-.04,3.55,.49,2.2,10,.486,'z');
   cyl(g,iron,.493*s,-.04,4.54,.52,.41,10,.525,'z');
   cyl(g,seam,.493*s,-.04,4.76,.392,.045,12,.392,'z');
   for(let j=0;j<5;j++)plate(g,black,s*.9,.16,.99+j*.26,.16,.5,.115,.036)
  }
  for(let j=0;j<5;j++)box(g,slate,0,.92,.13+j*.42,1.22,.105,.204)
 }else if(index===2){
  const g=group(p,6.24,10.85,1.45);
  plate(g,iron,-.63,.16,-1.23,1.94,1.76,2.13,.2);
  plate(g,slate,0,0,0,2.47,2.59,5.2,.41);
  plate(g,tan,0,0,.18,2.68,2.73,3.43,.36);
  for(let d of [-1.39,1.43])plate(g,orange,0,0,d,2.77,2.79,.325,.37);
  for(const x of [-.63,.63])for(const y of [-.63,.63]){
   cyl(g,iron,x,y,2.61,.559,.24,12,.56,'z');
   cyl(g,seam,x,y,2.75,.46,.08,12,.46,'z');
   cyl(g,light,x,y,2.81,.216,.05,10,.21,'z')
  }
  for(let j=0;j<6;j++)box(g,black,1.35,0,-.94+j*.376,.09,1.23,.19)
 }else if(index===3){
  const g=group(p,1.55,8.84,3.8);
  plate(g,slate,0,0,1.32,1.42,1.37,4.35,.23);
  plate(g,hull,0,.53,1.15,1.32,.63,3.55,.15);
  for(let s of sides){
   plate(g,iron,.44*s,0,6.87,.41,.72,7.38,.13);
   plate(g,optic,.384*s,.38,6.98,.12,.055,6.67,.02);
   plate(g,orange,.5*s,0,9.68,.534,.766,.46,.11);
   for(let j=0;j<7;j++)box(g,black,.681*s,0,4.22+j*.7,.096,.77,.232)
  }
  plate(g,black,0,.85,1.28,.56,.43,2.25,.11);
  box(g,optic,0,.88,2.43,.34,.17,.04)
 }else if(index===4){
  for(let i=0;i<2;i++){
   const [x,y,z]=holds[i].palm,g=group(p,x,y+.36,z+.66);
   plate(g,black,0,0,1.06,1.41,1.41,2.07,.24);
   cyl(g,slate,0,0,2.14,.72,2.55,12,.62,'z');
   for(let j=0;j<5;j++)cyl(g,j%2?optic:steel,0,0,1.96+j*.31,.756,.185,12,.754,'z');
   for(const s of sides)plate(g,hull,.7*s,.1,1.36,.34,1.44,2.91,.154);
   cyl(g,optic,0,0,3.47,.39,.16,12,.32,'z');
  }
 }else{
  const g=group(p,0,6.96,4.04);
  cyl(g,black,0,0,1.61,1.56,3.7,16,1.46,'z');
  for(let j=0;j<5;j++)cyl(g,j%2?optic:iron,0,0,3.46+j*.31,1.36,.28,16,1.27,'z');
  for(let j=0;j<8;j++){
   const q=orbitZ(g,2.74,j*pi/4);
   plate(q,j%2?tan:hull,0,1.33,0,.91,.471,4.17,.16);
   box(q,orange,0,1.58,.94,.8,.08,.34)
  }
  cyl(g,slate,0,0,5,1.19,.37,16,1.1,'z');
  cyl(g,optic,0,0,5.24,.79,.27,16,.7,'z')
 }
 for(const [i,{palm:[x,y,z]}] of holds.entries()){
  if(index===2&&!i)continue;
  const s=i?1:-1;
  plate(p,iron,x,y-.41,z,.61,.46,.74,.12);
  if(index===2)plate(p,slate,x,y+.47,z,.41,1.47,.53,.07);
  else if(index!==4){
   plate(p,black,x-s*.48,y-.14,z,.79,.91,.84,.13);
   plate(p,iron,x-s*.27,y-.87,z,.8,.18,.76,.044);
   plate(p,ochre,x-s*.53,y+.29,z,.45,.15,.73,.04)
  }
 }
}
function link(root,start,end,up){
 const node=group(root,...start);
 const v=new V(...end).sub(new V(...start));
 const a=v.length();
 node.quaternion.setFromUnitVectors(new V(0,up,0),v.normalize());
 return {node,a}
}
function arm(p,s,holds){
 const {shoulder:socket,elbow,palm}=holds[(s+1)/2];
 const {node:j,a:length}=link(p,elbow,socket,1);
 j.scale.set(.941,length/2.22,.976);
 ring(j,black,1.043,.749,2.128,24);
 for(let i=0;i<10;i++){
  const bearing=orbit(j,.718,0,tau*i/10);
  box(bearing,iron,0,0,0,.199,1.563,.131).rotation.z=1.57
 }
 for(let q of [-1,1]){
  pipe(j,black,.123,[[q*.51,1.432,.71],[q*.684,1.025,.832],[q*.681,.219,.614],[q*.685,-.38,.36]])
 }
 ring(j,iron,.955,.812,1.246,20,.884);
 plate(j,paint,0,1.029,0,1.586,1.162,1.593,.37,1.154,1.154);
 for(let [m,y,r,h] of [[burnt,.278,.73,.337],[steel,.46,.742,.052],[slate,1.583,.929,.146]])ring(j,m,y,r,h,24);
 for(let t of sides){
  let patch=group(j,.042,.93,t*.838,0,t===1?0:pi);
  plate(patch,hull,0,0,0,1.074,.844,.124,.084);studs(patch,.807,.581,.069,.052);
  box(patch,slate,0,-.256,.079,.403,.06,.056);
  hose(j,[[t*.41,1.838,-.549],[t*.54,1.592,-.835],[t*.516,.509,-.84],[t*.441,-.409,-.461]],.067,black)
 }
 cyl(j,black,0,0,0,.719,1.693,28,.719,'x');
 for(let u of [-.42,-.31,0,.31,.42]){
  cyl(j,slate,u,0,0,.731,.056,28,.731,'x');
 }
 for(let i=0;i<7;i++){
  let a=i*.294+2.554;
  let o=group(j,0,.72*Math.cos(a),.72*Math.sin(a),a);
  box(o,burnt,0,0,0,.667,.072,.123);
  if(i%2===0)box(o,hot,0,.04,0,.531,.018,.039)
 }
 for(let sign of sides){
  for(let i=0;i<4;i++)cyl(j,i%2?slate:iron,sign*(.471+.1*i),0,0,.774,.081,24,.774,'x');
  pivot(j,sign*.851,0,0,.67,sign)
 }
 const elbowGuard=group(j,0,.59,-.844,0,pi);
 elbowGuard.rotation.order='YXZ';elbowGuard.rotation.x=-.095;
 shell(elbowGuard,paint,[[-.695,-.284],[-.341,-.48],[.55,-.457],[.723,-.184],[.652,.484],[-.582,.554]],.272,.054,.132);
 for(let a of sides){
  lug(elbowGuard,.49*a,.144,.171,.158,.433,tan);
  bolt(elbowGuard,.35*a,-.251,.141,.047);
  box(elbowGuard,iron,.12*a,.012,.142,.228,.026,.028)
 }
 plate(elbowGuard,slate,.062,-.357,.141,.42,.065,.077,.027);
 const {node:f,a:reach}=link(p,elbow,palm,-1);
 f.scale.set(1.078,(reach-.31)/2.79,1.056);
 ring(f,black,-1.35,.606,2.5,16);
 plate(f,tan,0,-1.382,.027,1.235,1.664,1.443,.278,1.334,1.186);
 for(let sign of sides){
  const guard=group(f,0,-1.407,sign*.802,0,sign>0?0:pi);
  guard.rotation.order='YXZ';guard.rotation.x=-.069;
  const outline=[[-.488,-.819],[-.606,.276],[-.359,.827],[.42,.842],[.64,.399],[.533,-.64],[.35,-.816]];
  shell(guard,hull,outline,.168,.038,.081);
  box(guard,iron,0,-.051,.092,1.033,.019,.012);studs(guard,.78,1.238,.091,.047);
  lug(guard,-.341,.291,.129,.125,.325,tan);
  plate(guard,slate,.151,.574,.123,.228,.093,.044,.016)
 }
 const outside=group(f,.716*s,-1.321,0,0,s*pi/2);
 outside.rotation.order='YXZ';outside.rotation.x=-.137;
 plate(outside,paint,0,0,0,1.145,1.209,.204,.116);
 studs(outside,.928,.98,.118,.046);
 grille(outside,.031,.131,.103,.783,.659,7);
 for(let [m,y,r,h] of [[iron,-2.113,.679,.107],[black,-2.235,.659,.187],[steel,-2.361,.526,.149],[slate,-2.557,.622,.212]]){
  ring(f,m,y,r,h,24)
 }
 for(let i=0;i<12;i++)box(orbit(f,.591,-2.528,i*tau/12),iron,0,0,0,.177,.121,.11);
 ring(f,black,-2.79,.433,.63,20);
 const hand=group(p,palm[0],palm[1]+2.997,palm[2],0,-s*.693,0);
 fingers(hand,s)
}
// The calf is built as adjacent folded faces, starting on the inboard
// bevel and going around the back to the outside. u goes from 0 to 1.
function folded(g,s,A,B,y){
 const dx=B[0]-A[0],dz=B[1]-A[1],w=Math.hypot(dx,dz);
 const p=group(g,s*(A[0]+B[0])*.5,y,(A[1]+B[1])*.5,0,Math.atan2(s*dz,-dx));
 const X=u=>s*(.5-u)*w;
 function skin(m,xy,d=.13,z=.06,b=.019){
  shell(p,m,xy.map(([u,h])=>[X(u),h]),d,b,z)
 }
 return {p,w,X,skin}
}
const ankles=[[-3.813,.074,-1.075],[3.979,.074,1.514]];
const footYaw=.246;
const fanOffsets=[-.846,1.326];
const fans=[-1,1].flatMap(s=>{
 const [x,y,z]=ankles[(s+1)/2];
 return fanOffsets.map(d=>[x+Math.sin(s*footYaw)*d,y-.158,z+Math.cos(footYaw)*d])
});
function hoverFoot(p,s){
 const f=group(p,...ankles[(s+1)/2],0,s*footYaw);
 // The hover deck disappears into the armoured sole. The forward plate
 // projects past the ankle, while the heel is cut back for clearance.
 plate(f,black,0,.148,.345,3.069,.454,4.491,.602,.992,.988);
 plate(f,iron,0,.364,.334,3.096,.118,4.527,.616,.994,.996);
 plate(f,slate,0,.531,.333,3.031,.251,4.451,.604,.954,.972);
 for(const z of fanOffsets){
  const fan=group(f,0,.033,z);
  ring(fan,iron,-.069,.998,.098,32);
  ring(fan,black,-.115,.908,.057,32);
  ring(fan,plasma,-.152,.794,.047,32);
  ring(fan,seam,-.167,.589,.038,32);
  ring(fan,plasma,-.191,.27,.017,24);
  for(let j=0;j<18;j++){
   const vane=orbit(fan,.675,-.184,j*tau/18);
   box(vane,iron,0,0,0,.068,.026,.275).rotation.y=.39
  }
 }
 // Twin contact rails either side of the recessed fans.
 for(let t of sides){
  for(let j=0;j<5;j++){
   let shoe=group(f,t*1.235,-.043,-1.046+j*.677);
   plate(shoe,black,0,0,0,.421,.263,.626,.092);
   box(shoe,slate,t*.223,.095,0,.077,.118,.388)
  }
  const edge=group(f,t*1.469,.488,.269,0,t*pi/2);
  const sidepath=[[-1.573,-.143],[-1.49,.199],[-.99,.326],[-.766,.685],[-.377,.813],[.687,.627],[1.444,.141],[1.566,-.143]];
  const outline=sidepath.map(([x,y])=>[x*t,y]);
  shell(edge,slate,outline,.24,.036,.008);
  shell(edge,tan,outline.map(([x,y])=>[x*.98,y*.941+.015]),.098,.028,.126);
  let socket=group(edge,.364*t,.338,.162);
  cyl(socket,iron,0,0,0,.389,.124,16,.389,'z');
  cyl(socket,black,0,0,.083,.307,.084,16,.307,'z');
  cyl(socket,hot,0,0,.127,.226,.048,12,.226,'z');
  for(let j of sides)bolt(socket,j*.139,0,.153,.04);
  for(let j=0;j<3;j++)box(edge,slate,-t*(.654+j*.108),.207,.137,.066,.289,.05).rotation.z=-t*.381;
  for(let j of sides)bolt(edge,j*1.249,.034,.142,.058)
 }
 // Low sloping instep with a two-piece nose and inset hot strip.
 plate(f,slate,0,.907,1.282,2.792,.786,2.493,.423,.836,.692,-s*.109,-.468);
 plate(f,paint,0,.844,1.661,2.887,.696,1.872,.372,.894,.54,-s*.036,-.236);
 const toe=group(f,0,.917,2.264,-.722);
 for(let t of sides){
  const cheek=group(toe,t*.613,0,0);
  const outline=[[-.535,-.394],[.326,-.394],[.599,-.17],[.516,.391],[.389,.493],[-.535,.493]].map(([x,y])=>[x*t,y]);
  shell(cheek,hull,outline,.172,.028,.121);
  bolt(cheek,t*.349,-.15,.143,.044);
  bolt(cheek,t*.284,.326,.143,.045);
  box(cheek,iron,t*.04,-.208,.127,.392,.047,.017)
 }
 box(f,black,0,.488,2.574,1.637,.207,.097);
 box(f,ochre,0,.506,2.629,1.173,.103,.027);
 for(let j of sides)box(f,light,j*.459,.5,2.648,.166,.037,.021);
 // A wide layered ankle yoke takes up the full volume between shin and foot.
 plate(f,black,0,1.068,-.093,2.744,1.596,2.855,.55,.923,.809,-s*.46,.143);
 for(let j=0;j<6;j++){
  plate(f,j%2?slate:iron,-s*(.07+j*.094),.746+j*.179,-.067+j*.016,2.736-j*.061,.117,3.026-j*.095,.515,.988,1,-s*.036)
 }
 // Split heel armour frames a recessed vertical exhaust grille.
 const heel=group(f,0,.816,-1.649,0,pi);
 plate(heel,slate,0,.036,-.198,2.478,.943,.848,.255,.879,.852,s*.223,-.095);
 grille(heel,s*.119,.026,.243,1.123,.718,5);
 // Sloping overlapping scales on the upper heel follow the leg lean.
 for(let j=0;j<4;j++){
  let lip=group(heel,s*(.143+.051*j),.449+j*.112,.173-j*.107,-.173);
  plate(lip,j===0?iron:slate,0,0,-.196,1.219,.139,.641,.05,.955,.989);
  box(lip,j===0?hot:iron,0,.039,.126,.876,.045,.053);
  for(const t of sides)bolt(lip,.514*t,0,.124,.041)
 }
 box(heel,seam,0,-.531,.267,1.452,.132,.061);
 for(let t of sides){
  const yoke=group(heel,t*.929,.013,.014);
  let outline=[[-.297,-.324],[.213,-.324],[.464,-.132],[.459,.385],[.161,.761],[-.232,.593],[-.319,.248]].map(([x,y])=>[x*t+s*(y+.26)*.197,y]);
  shell(yoke,iron,outline,.5,.052,.161);
  shell(yoke,paint,outline.map(([x,y])=>[x*.945,y*.931+.017]),.107,.028,.271);
  lug(yoke,t*.113,.172,.303,.183,.388,iron);
  bolt(yoke,-t*.154,-.163,.276,.056);
  box(heel,ochre,t*.527,-.528,.304,.349,.054,.024);
 }
}
function leg(p,s){
 hoverFoot(p,s);
 const g=group(p,...ankles[(s+1)/2],s>0?-.188:.054,s>0?.251:-.166,s>0?.327:-.329);
 g.rotation.order='YXZ';
 // Dark mechanical core visible through the rear opening and above the fan.
 ring(g,slate,1.439,1.145,1.073,18,1.25);
 for(let j=0;j<6;j++)ring(g,j%2?iron:black,1.128+j*.144,1.17+.011*j,.099,18);
 plate(g,black,0,2.942,0,1.848,3.58,1.91,.391,1.18,1.146);
 plate(g,slate,0,3.172,0,2.193,2.794,2.171,.41,1.048,1.062);
 for(const t of sides){
  strut(g,iron,.114,[t*.548,1.369,-.746],[t*.601,4.296,-.864]);
  strut(g,black,.183,[t*.57,1.975,-.816],[t*.61,4.119,-.907]);
 }
 // A continuous orange sash traverses three changes in the surface normal.
 const rim=[[-1.31,.786],[-1.31,-.771],[-.788,-1.294],[-.014,-1.294],[.804,-1.294],[1.391,-.707],[1.391,.82],[.79,1.297],[-.79,1.297],[-1.31,.786]];
 const low=[-1.219,-1.251,-1.259,-1.339,-1.502,-1.903,-2.055,-1.846,-1.447,-1.219];
 const hi=[.772,1.16,2.272,2.395,2.385,1.796,.664,.881,.881,.772].map(h=>h-(s<0?.499:0));
 const sash=[0,0,0,s>0?1.796:1.29,1.122,.316,-.826,-1.077,0,0];
 for(let i=0;i<9;i++){
  let {p:q,skin,X,w}=folded(g,s,rim[i],rim[i+1],3.022);
  let a=low[i],b=low[i+1],c=hi[i],d=hi[i+1];
  const slope=(u)=>a*(1-u)+b*u;
  const cap=(u)=>c*(1-u)+d*u;
  // The lower edges meet the heel collar even with the leg canted out.
  q.rotation.order='YXZ';q.rotation.x=.004;
  skin(slate,[[0,a+.014],[1,b+.014],[1,d],[0,c]],.255,-.031,.027);
  if(i===2){
   skin(black,[[0,a],[1,b],[1,d-.64],[0,c-.64]],.127,.029);
   for(let j=0;j<14;j++){
    let l=c-.79-j*(c-.84-a)/14;
    let rr=group(q,0,l,.061,-.32);
    box(rr,j%3?burnt:iron,0,0,0,.63,.083,.139);
    box(rr,iron,0,.04,.064,.546,.031,.04)
   }
   for(const t of sides){
    box(q,slate,t*.347,(a+c-.62)*.5,.102,.072,c-.61-a,.136);
    for(let k=0;k<4;k++)bolt(q,t*.344,c-.82-k*(c-1.04-a)/3,.174,.035)
   }
  } else {
   skin(i===0||i===8?tan:hull,[[.029,a+.052],[.96,b+.042],[.98,d-.69],[.018,c-.69]],.156,.13,.023);
   if(i>=3&&i<=6){
    let l=sash[i],r=sash[i+1];
    const h=u=>l*(1-u)+r*u;
    skin(orange,[[.01,h(.01)-.496],[.988,h(.988)-.496],[.988,Math.min(h(.988),cap(.988)-.694)],[.01,Math.min(h(.01),cap(.01)-.694)]],.007,.142,.004)
   }
   for(let u of [.095,.905]){
    bolt(q,X(u),slope(u)+.194,.144,.049);
    bolt(q,X(u),cap(u)-.805,.144,.048);
    bolt(q,X(u),-.322,.143,.038)
   }
   if(i===3||i===7){
    const vent=group(q,0,(a+b)*.5+.245,.134);
    grille(vent,0,0,0,.58,.143,2).scale.z=.32
   }
  }
  skin(i===5||i===1?paint:hull,[[.02,c-.629],[.98,d-.629],[.963,d-.02],[.032,c-.02]],.21,.133,.027);
  for(let u of [.135,.86])bolt(q,X(u),cap(u)-.525,.146,.045);
  if(i===2||i===3||i===7){
   let label=group(q,0,(c+d)*.5-.333,.136);
   box(label,iron,0,0,0,.376,.147,.019);
   box(label,slate,0,.014,.012,.326,.089,.017);
   for(let t of sides)lug(q,t*w*.35,(c+d)*.5-.185,.172,.119,.221,tan)
  }
  if(i===5||i===0){
   let latch=group(q,.147*s,.238,.177,0,0,-s*.097);
   shell(latch,iron,[[-.445,-.462],[-.52,.334],[-.35,.568],[.277,.568],[.468,.356],[.408,-.35],[.191,-.56]],.185,.039,.146);
   grille(latch,0,.023,.19,.68,.776,6);
   for(let j of sides)lug(latch,j*.364,.162,.222,.144,.378,tan)
  }
 }
 // Shape the entire cuff, including the seams and sash, in shin space.
 // Work in place before batching so the exporter and viewer use the same mesh.
 const cuff=group(g);
 // The long shin plates terminate in a flared band following the
 // lower edge of each facet, with an articulated collar behind it.
 plate(cuff,slate,0,1.471,0,2.607,1.107,2.572,.484,1.044,1.033);
 for(let i=0;i<9;i++){
  const {p:q,skin,X}=folded(cuff,s,rim[i],rim[i+1],3.022);
  let a=low[i],b=low[i+1];
  skin(slate,[[0,a-.263],[1,b-.263],[1,b+.015],[0,a+.015]],.231,.081,.027);
  skin(iron,[[.014,a-.119],[.986,b-.119],[.986,b-.017],[.014,a-.017]],.041,.126,.013);
  if(i===2)continue;
  if(i===1||i===3||i===5||i===7){
   for(let u of [.18,.82])bolt(q,X(u),a*(1-u)+b*u-.187,.098,.043)
  }
 }
 g.updateMatrixWorld(true);
 const inv=g.matrixWorld.clone().invert();
 g.traverse(o=>{
  if(!o.isMesh)return;
  const toShin=inv.clone().multiply(o.matrixWorld),fromShin=toShin.clone().invert();
  const v=new V(),pos=o.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(toShin);
   const k=T.MathUtils.smoothstep(4.58-v.y,0,3.51);
   v.x*=1.021+.055*k;v.z*=1.031+.026*k;
   v.applyMatrix4(fromShin);pos.setXYZ(i,v.x,v.y,v.z)
  }
  o.geometry.computeVertexNormals()
 });
 // Exposed knee drums and ribbed shock absorber sheltered by the hip skirt.
 cyl(g,black,0,4.56,.203,.822,2.389,36,.822,'x');
 for(let t of sides){
  for(let i=0;i<4;i++)cyl(g,i%2?slate:iron,t*(.931+i*.099),4.582,.217,.737,.077,32,.737,'x');
  pivot(g,t*1.379,4.57,.186,.531,t);
  hose(g,[[t*.803,4.254,-.504],[t*.826,4.651,-.644],[t*.69,5.356,-.811],[t*.671,6.067,-.536]],.106,black,8);
  strut(g,steel,.134,[t*.557,4.166,-.854],[t*.496,5.923,-.68]);
  strut(g,iron,.183,[t*.542,4.885,-.774],[t*.494,6.011,-.715])
 }
 // Faceted kneecap over the forward part of the bearing.
 const knee=group(g,0,4.483,.961,-.119);
 const capOutline=[[-.92,-.415],[-.794,.398],[-.562,.636],[.562,.636],[.794,.398],[.92,-.415],[.523,-.612],[-.523,-.612]];
 shell(knee,slate,capOutline,.293,.049,.181);
 shell(knee,paint,capOutline.map(([x,y])=>[x*.906,y*.873]),.152,.042,.316);
 grille(knee,0,.088,.339,.756,.297,3);
 for(let d of sides){
  lug(knee,d*.574,.014,.344,.151,.38,iron);
  bolt(knee,d*.451,-.369,.317,.047)
 }
 box(knee,ochre,0,-.349,.328,.497,.097,.018);
 ring(g,black,5.416,.893,1.817,20,.931);
 for(let t of sides){
  hose(g,[[t*.712,4.603,-.719],[t*.797,5.146,-.861],[t*.845,5.73,-.887],[t*.714,6.214,-.733]],.121,burnt,8)
 }
 for(let i=0;i<8;i++){
  let y=4.576+i*.165;
  plate(g,i%2?slate:burnt,0,y,-.869,.802,.138,.32,.059);
  box(g,iron,0,y+.042,-1.027,.523,.032,.026)
 }
 for(let j=0;j<5;j++)ring(g,j%2?slate:iron,4.78+.216*j,.911,.095,24);
 // The upper fairing has a high cut-out between two hanging cheeks.
 const hip=group(p,s>0?1.926:-2.108,6.333,s>0?.395:-.976,.041,s>0?.126:-.112,s*.12);
 hip.rotation.order='YXZ';
 plate(hip,slate,0,.131,0,2.315,1.698,2.184,.477,1.015);
 plate(hip,black,0,.815,0,2.195,.575,2.168,.553,.887);
 cyl(hip,iron,-s*.824,.381,0,.763,2.128,24,.843,'x');
 const wings=[[-1.348,.762],[-1.348,-.812],[-.717,-1.296],[.717,-1.296],[1.348,-.812],[1.348,.762],[.775,1.299],[-.775,1.299],[-1.348,.762]];
 const lips=[-1.197,-1.346,-.263,-.263,-1.346,-1.197,-.865,-.865,-1.197];
 const crown=[.782,.893,1.038,1.038,.893,.782,.939,.939,.782];
 for(let i=0;i<8;i++){
  const {p:q,skin,w,X}=folded(hip,s,wings[i],wings[i+1],0);
  const a=lips[i],b=lips[i+1],c=crown[i],d=crown[i+1];
  q.rotation.order='YXZ';q.rotation.x=-.047;
  skin(iron,[[0,a],[1,b],[1,d],[0,c]],.266,-.036,.028);
  skin(i===4?paint:hull,[[.039,a+.057],[.96,b+.057],[.98,d-.136],[.861,d-.031],[.147,c-.032],[.024,c-.164]],.186,.135,.034);
  for(let u of [.132,.874]){
   let v=a*(1-u)+b*u;
   bolt(q,X(u),v+.19,.149,.061);
   bolt(q,X(u),.638,.149,.049);
   if(i!==2)lug(q,X(u),-.129,.149,.103,.291,iron)
  }
  if(i===2||i===6){
   const m=group(q,0,0,.136);
   skin(paint,[[.173,a+.175],[.82,b+.175],[.891,.662],[.788,.824],[.206,.824],[.119,.631]],.076,.202,.018);
   box(m,ochre,0,a+.172,.073,.881,.186,.047);
   box(m,slate,0,.415,.078,.951,.025,.018);
   for(let t of sides){
    lug(m,t*.452,.688,.107,.164,.277,iron);
    bolt(m,t*.414,a+.182,.115,.05)
   }
  }else if(i===4||i===0){
   let hatch=group(q,0,-.202,.164);
   shell(hatch,tan,[[-.571,-.584],[-.514,.526],[-.327,.708],[.505,.694],[.578,-.399],[.387,-.601]],.076,.029,.071);
   grille(hatch,0,.249,.122,.701,.398,4);
   for(let j of sides)lug(hatch,j*.407,-.384,.136,.134,.35)
  }
 }
}
function rifle(p){
 const h=group(p,0,.717,0);
 const g=group(h,0,-.717,0);g.scale.set(1,.987,1.016);
 plate(g,slate,0,0,.849,1.063,1.154,3.677,.174);
 for(let s of sides){
  let c=group(g,s*.401,.68,1.241);
  plate(c,iron,0,0,0,.106,.181,1.572,.049);
  for(let j=0;j<8;j++)box(c,black,0,.118,-.61+.173*j,.113,.164,.068);
  let plateSide=group(g,s*.456,-.211,5.443,0,s*pi/2);
  plate(plateSide,iron,0,0,0,1.339,.239,.121,.04);
  for(let j=0;j<3;j++)bolt(plateSide,j*.452-.452,0,.075,.061)
 }
 plate(g,black,0,0,3.463,.849,.874,2.533,.147);
 plate(g,iron,0,-.032,5.259,.787,.824,1.537,.127);
 for(let d of sides){
  const l=group(g,.41*d,-.033,5.189,0,d*pi/2);
  plate(l,slate,0,0,0,1.439,.588,.127,.085);
  studs(l,1.201,.438,.077,.045);
  for(let i=0;i<4;i++)box(l,black,.268*i-.397,0,.077,.172,.185,.016);
  box(g,iron,.315*d,.296,6.025,.082,.149,1.354);
 }
 for(let i=0;i<5;i++)cyl(g,slate,0,0,6.678+i*.179,.281,.057,16,.281,'z');
 for(let d of sides){
  let q=group(g,.543*d,0,.478,0,d*pi/2);
  plate(q,iron,0,0,0,2.625,.756,.121,.035);
  box(q,ochre,0,0,.083,.373,.732,.029).rotation.z=.321;
  studs(q,2.311,.569,.087,.065);
  grille(q,-2.618*d,0,-.125,1.093,.569,6);
  plate(q,slate,-3.825*d,-.059,-.092,1.567,.632,.151,.046);
  for(let i=0;i<4;i++)box(q,seam,-d*(3.301+i*.34),-.061,-.004,.238,.231,.06);
  for(let [x,z] of [[-.397,.0],[.439,.047]])lug(q,-d*(4.831+x),z,-.147,.165,.67);
  plate(g,slate,.427*d,.206,4.7,.124,.127,3.12,.028)
 }
 box(g,iron,0,.512,3.106,.388,.17,4.982);
 for(let i=0;i<13;i++)box(g,slate,0,.655,1.031+i*.351,.378,.174,.277);
 for(let [m,z,r,len] of [[slate,6.005,.403,.362],[iron,6.554,.267,.89],[black,7.782,.229,1.778],[iron,8.886,.341,.749],[slate,9.261,.366,.112],[seam,9.335,.279,.04]])cyl(g,m,0,0,z,r,len,18,r,'z');
 for(let z of [6.214,6.873,7.146,8.293,8.607])cyl(g,iron,0,0,z,.297,.128,18,.297,'z');
 for(let i=0;i<6;i++)box(orbitZ(g,8.879,i*tau/6),seam,0,.333,0,.148,.045,.317);
 plate(g,black,0,.64,2.223,.421,.642,1.262,.098);
 cyl(g,slate,0,1.027,2.52,.238,1.321,12,.238,'z');
 for(let z of [1.961,2.34,3.15])cyl(g,iron,0,1.027,z,.261,.108,12,.261,'z');

}
function orbitZ(p,z,a){return group(p,0,0,z,0,0,a)}
function build(kit=0){
 const root=new T.Group();root.name='HV-07  KESTREL';
 const nozzles=[];
 for(const [name,fn] of [
  ['Core',p=>{
   plate(p,slate,0,6.35,0,3.58,.98,2.681,.58);
   plate(p,burnt,0,6.858,0,3.34,.36,2.994,.674);
   for(let s of sides){
    hose(p,[[s*1.082,6.541,-1.431],[s*1.594,7.308,-1.518],[s*1.689,7.63,-1.292],[s*1.758,8.157,-1.39]],.165,black);
    plate(p,slate,s*1.146,6.468,-1.241,.793,.891,.527,.188)
   }
   plate(p,black,0,5.94,0,1.396,1.52,2.29,.351);
   plate(p,tan,0,6.164,1.23,.731,.986,.54,.096,1.54);
   grille(p,0,6.2,1.52,.646,.49,4);
   for(let d of [-1,1]){
    const l=group(p,d*1.12,6.487,1.296);
    plate(l,iron,0,0,0,1.052,.466,.23,.072);studs(l,.785,.212,.118);
    const a=group(p,d*.674,6.299,-1.53,0,pi);
    plate(a,slate,0,0,0,1.135,.814,.273,.09);
    studs(a,.944,.633,.147);
    grille(a,0,0,.16,.779,.489,4)
   }
   let cabin=group(p,0,8.712,0,-.071);let drumRoot=group(cabin,0,-8.201,0);
   drumRoot.scale.set(1.055,.952,1.06);drum(drumRoot);manifold(p);
   for(let s of sides){
    const v=group(p,1.623*s,10.36,-2.356,0,pi);
    plate(v,iron,0,0,0,.437,.301,.299,.054);studs(v,.336,.159,.154,.035)
   }
   for(let s of sides){nozzles.push(boosters(p,s));shoulder(p,s)}
  }],
  ['Port leg',p=>leg(p,-1)],['Starboard leg',p=>leg(p,1)],
  ...(kit===-1?[0,1,2,3,4,5]:[kit]).map(i=>['Pose '+i,p=>{
   const hands=outfit(i);
   for(const s of sides)arm(p,s,hands);
   equipment(p,i,hands)
  }])
 ]){
  const temp=new T.Group(),out=group(root);out.name=name;fn(temp);temp.updateMatrixWorld(true);
  const batches=new Map();
  temp.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material,g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
   g.applyMatrix4(o.matrixWorld);
   if(m.map===wear){
    const {position:q,normal:n}=g.attributes,uv=new T.BufferAttribute(new Float32Array(q.count*2),2);
    for(let i=0;i<q.count;i+=3){
     const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));
     for(let j=i;j<i+3;j++)uv.setXY(j,(a>c&&a>b?q.getZ(j):q.getX(j))*.47,(b>c&&b>a?q.getZ(j):q.getY(j))*.47)
    }g.setAttribute('uv',uv)
   }else if(!m.map)g.deleteAttribute('uv');
   if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)
  });
  for(let [m,parts] of batches){
   const piece=mesh(out,mergeGeometries(parts),m);piece.name=m.name;piece.castShadow=true;piece.receiveShadow=true;
   for(let z of parts)z.dispose()
  }
 }
 // One world unit is one metre. Height is measured to the hatch, excluding aerials.
 root.position.y=.101;
 if(kit===-1){
  occlude(root,0);
  for(let index=1;index<6;index++)occlude(root,index)
 }else occlude(root);
 return {root,nozzles,plasma}
}
export {build,ankles,fans,footYaw};

// Bake soft contact shading into the GLB as well as the viewer. This grid is
// transient. Surface probes are evaluated only once per model construction.
function occlude(root,variant=null){
 const D=216,DD=D*D,grid=new Uint8Array(DD*D);
 const parts=[];root.traverse(o=>{
  if(o.isMesh&&(variant===null||!o.parent.name.startsWith('Pose ')||o.parent.name==='Pose '+variant))parts.push(o)
 });
 const factor=10, ox=64,oy=16,oz=66;
 for(const o of parts){
  const p=o.geometry.attributes.position.array;
  for(let i=0;i<p.length;i+=9){
   let x=p[i]*factor+ox,y=p[i+1]*factor+oy,z=p[i+2]*factor+oz;
   let u=p[i+3]*factor+ox-x,v=p[i+4]*factor+oy-y,w=p[i+5]*factor+oz-z;
   let a=p[i+6]*factor+ox-x,b=p[i+7]*factor+oy-y,c=p[i+8]*factor+oz-z;
   const n=Math.max(1,Math.ceil(Math.sqrt(Math.max(u*u+v*v+w*w,a*a+b*b+c*c))*1.25));
   for(let q=0;q<=n;q++)for(let k=0;k+q<=n;k++){
    const X=x+(q*u+k*a)/n,Y=y+(q*v+k*b)/n,Z=z+(q*w+k*c)/n;
    grid[(X|0)+D*(Y|0)+DD*(Z|0)]=1
   }
  }
 }
 const dirs=[];
 for(let i=0;i<24;i++){
  const y=(i+.5)/12-1,r=Math.sqrt(1-y*y);
  dirs.push([Math.cos(i*2.39996)*r,y,Math.sin(i*2.39996)*r])
 }
 for(const o of parts){
  if(variant>0&&o.parent.name!=='Pose '+variant)continue;
  const m=o.material;
  if(m.emissive.getHex()||m.alphaTest)continue;
  const p=o.geometry.attributes.position.array,n=o.geometry.attributes.normal.array,col=new Float32Array(p.length);
  for(let i=0;i<p.length;i+=3){
   const X=p[i]*factor+ox+n[i]*.84,Y=p[i+1]*factor+oy+n[i+1]*.84,Z=p[i+2]*factor+oz+n[i+2]*.84;
   let shade=0;
   for(let j=0;j<dirs.length;j++){
    const a=dirs[j],x=a[0],y=a[1],z=a[2],d=x*n[i]+y*n[i+1]+z*n[i+2];
    if(d<.12)continue;
    for(let t=1.3;t<14;t=t*1.51+.4){
     if(grid[((X+x*t)|0)+D*((Y+y*t)|0)+DD*((Z+z*t)|0)]){
      shade+=d*(1-t*.059);break;
     }
    }
   }
   const light=Math.max(.29,1.035-shade*.155);
   col[i]=light;col[i+1]=light*.989;col[i+2]=light*.971
  }
  o.geometry.setAttribute('color',new T.BufferAttribute(col,3));m.vertexColors=true
 }
}
