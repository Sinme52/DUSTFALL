// The title is deliberately still until launch. Only redraw when resized.
const opening=(()=>{
 const hero=document.getElementById('hero'),screen=document.getElementById('ash');
 let stage=null,pending=null,start=0,elapsed=0,seed=1781;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grains=Array.from({length:560},()=>[rand(),rand(),rand(),rand()]);
 function paint(t){
  if(!stage)return;
  const {x,y,span,depth,coreX,coreY}=stage.frame(t);
  const w=innerWidth,h=innerHeight;
  if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h}
  const pen=screen.getContext('2d');pen.clearRect(0,0,w,h);
  const lift=Math.min(1,t*5.4),fade=1-Math.max(0,(t-.72)/.28);
  function puff(x,y,r,a,i){
   if(plumes.naturalWidth){
    cloudTile(pen,20+i%6,x,y,r*1.5,r*1.14,.47*Math.sin(i*7)+t*.42,a*1.38);
    return
   }
   const g=pen.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(255,164,71,'+a+')');g.addColorStop(.53,'rgba(230,123,39,'+a*.49+')');g.addColorStop(1,'rgba(198,82,25,0)');
   pen.fillStyle=g;pen.fillRect(x-r,y-r,2*r,2*r);
  }
  const mobile=w/h<=.9,cx=w*(mobile?.57:w/h<1.2?.731:.742),by=h*(mobile?.61:.885);
  for(let i=0;i<grains.length;i++){
   const [u,v,r,a]=grains[i],k=i%3===0?1:0;
   const drift=k?depth*u:0,scale=k?span*(.74+drift*3):span;
   const px=x+(cx-x)*drift+(u-.54)*scale*(1.29+lift*1.16);
   const py=y+(by-y)*drift+(v-.58)*scale*(.25+lift*.28);
   if(i<70)puff(px,py,scale*(.028+r*.154),(.13+.12*lift)*fade,i);
   else{
    pen.fillStyle=i%4?'#ffb865':'#321907';pen.globalAlpha=(.24+.54*a)*fade;
    pen.fillRect(px,py,scale*.0045*r,scale*.0026*r)
   }
  }
  pen.globalAlpha=1;
  if(t>0){
   for(let i=0;i<68;i++){
    const [u,v,r]=grains[i],d=Math.min(1,depth*1.4)*u;
    puff(cx+(x-cx)*u+(v-.5)*w*.28*(1-d),by+(y-by)*u-r*h*.11*(1-d),
     h*(.035+.14*r)*(1-d*.77),.09*lift*fade,i)
   }
  }
  // The model stays opaque at its full travel distance. A foreground bank of
  // windblown sand rises across the projected silhouette, including the jets.
  const cloud=ease((t-.68)/.3);
  if(cloud>0){
   const unit=Math.max(span*.68,h*.045);
   for(let i=0;i<145;i++){
    const [u,v,r,a]=grains[175+i],loft=cloud*(.42+.82*v);
    const px=coreX+(u-.45)*unit*(2.3+cloud*2.4)-unit*cloud*.31;
    const py=coreY+unit*(1.12-loft*1.48+(r-.5)*.55);
    const radius=unit*(.32+.62*a)*(.52+.65*cloud);
    if(plumes.naturalWidth){
     cloudTile(pen,20+i%6,px,py,radius*1.55,radius*1.43,.48*Math.sin(i*3.1)+t*.72,cloud*.71);
     continue
    }
    const g=pen.createRadialGradient(px,py,0,px,py,radius);
    const color=v>.53?'255,198,118':'211,124,55';
    g.addColorStop(0,'rgba('+color+','+cloud*.71+')');
    g.addColorStop(.49,'rgba('+color+','+cloud*.39+')');
    g.addColorStop(1,'rgba('+color+',0)');
    pen.fillStyle=g;pen.fillRect(px-radius,py-radius,radius*2,radius*2)
   }
  }
 }
 function init(){
  if(!flight.available())return;
  try{stage=createCover();paint(0);if(stage)document.body.classList.add('live-cover')}
  catch(error){stage=null;console.warn('Title',error)}
 }
 function reset(){
  if(!pending&&!document.body.classList.contains('departed'))return;
  pending=null;elapsed=0;document.body.classList.remove('leaving','departed');paint(0)
 }
 function finish(){
  if(!pending)return;
  const fn=pending;pending=null;
  document.body.classList.remove('leaving');document.body.classList.add('departed');
  fn()
 }
 function tick(now){
  if(!pending)return;
  elapsed+=Math.min(225,now-start);start=now;
  paint(Math.min(1,elapsed/3300));
  if(elapsed>=3300)finish();else requestAnimationFrame(tick)
 }
 function launch(fn){
  if(!stage||settings.movies===false||settings.models===false||matchMedia('(prefers-reduced-motion: reduce)').matches){fn();return}
  if(pending)return;
  showScreen('home');state='depart';
  $('home').inert=true;document.querySelector('header').inert=true;document.body.classList.add('leaving');
  elapsed=0;start=performance.now();pending=fn;
  sfx('lift',1);
  requestAnimationFrame(tick)
 }
 window.addEventListener('resize',()=>{if(stage){stage.resize();paint(Math.min(1,elapsed/3300))}});
 hero.addEventListener('webglcontextlost',e=>{e.preventDefault();stage=null;document.body.classList.remove('live-cover');finish()});
 hero.addEventListener('webglcontextrestored',init);
 return {init,reset,finish,launch}
})();
