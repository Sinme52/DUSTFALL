// Stream adjacent stretches of the route. Recycle GPU buffers as the camera advances.
function createStage(gl){
 const program=gl.createProgram();
 function shader(kind,src){
  const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec4 color;
 layout(location=2) in vec2 uv;
 uniform mat4 camera;
 uniform vec2 scroll;
 out vec4 shade;
 out vec2 tex;
 out float depth;
 out vec3 stone;
 void main(){
  vec3 p=pos;p.z=(pos.z+scroll.x)*scroll.y;
  gl_Position=camera*vec4(p,1.);
  tex=uv;shade=color;depth=gl_Position.z;stone=pos;
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D atlas,skyMap;
 uniform vec3 skyOffset;
 uniform vec3 haze,skyTint;
 uniform vec4 flash;
 uniform vec2 scroll;
 in vec3 stone;
 in vec4 shade;
 in vec2 tex;
 in float depth;
 out vec4 pixel;
 void main(){
  vec3 rgb=shade.rgb;
  if(tex.y>-8.)rgb*=texture(atlas,tex).rgb;
  else if(shade.a>.99 && max(max(rgb.r,rgb.g),rgb.b)<.96){
   vec2 at=vec2(stone.x+.8*stone.z,stone.y+.33*stone.z)*.003;
   float grain=dot(texture(atlas,at).rgb,vec3(.37,.40,.23));
   rgb*=clamp(.70+.51*grain,.72,1.10);
   rgb*=.68+.32*smoothstep(-8.,48.,stone.y);
  }
  if(flash.w>0.){
   vec3 p=vec3(stone.xy,(stone.z+scroll.x)*scroll.y);
   float power=max(0.,1.-distance(p,flash.xyz)/flash.w);
   rgb+=vec3(1.,.48,.11)*power*power;
  }
  float fog=smoothstep(.109,.82,depth);
  vec3 horizon=mix(skyTint,haze,clamp((960.-gl_FragCoord.y)/314.,0.,1.));
  if(skyOffset.z>0. && fog>0.){
   vec2 uv=(vec2(gl_FragCoord.x,960.-gl_FragCoord.y)-skyOffset.xy)/vec2(832.,540.);
   vec4 layer=texture(skyMap,uv);
   horizon=mix(horizon,layer.rgb,layer.a*skyOffset.z);
  }
  pixel=vec4(mix(rgb,horizon,fog),shade.a);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc=n=>gl.getUniformLocation(program,n),camera=loc('camera'),scroll=loc('scroll'),haze=loc('haze'),skyTint=loc('skyTint');
 const light=loc('flash'),tex=gl.createTexture(),skyTexture=gl.createTexture(),layerOffset=loc('skyOffset');
 gl.useProgram(program);gl.uniform1i(loc('skyMap'),1);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,skyTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.activeTexture(gl.TEXTURE0);
 function buffer(){
  const vao=gl.createVertexArray(),vbo=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  for(const [i,size,start] of [[0,3,0],[1,4,12],[2,2,28]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,start)
  }
  return {vao,vbo,count:0}
 }
 const sections=Array.from({length:4},buffer),objects=buffer(),pad=buffer();
 let batch=[],seed=1,stage=-1,fog,sky,textureReady=false;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const rgb=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255];
 function vertex(p,col,f,alpha=1,u=-10,v=-10){
  batch.push(...p,col[0]*f,col[1]*f,col[2]*f,alpha,u,v)
 }
 function face(a,b,c,d,col,light){
  const tint=rgb(col);
  for(let p of [a,b,c,c,d,a])vertex(p,tint,light)
 }
 function upload(buf,dynamic=false){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.vbo);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(batch),dynamic?gl.STREAM_DRAW:gl.STATIC_DRAW);
  buf.count=batch.length/9;batch=[]
 }
 function draw(buf,y=0){
  gl.bindVertexArray(buf.vao);gl.uniform2f(scroll,y,cam.aspect);gl.drawArrays(gl.TRIANGLES,0,buf.count)
 }
 function block(x,h,z,w,height,length,col){
  const a=x-w/2,b=x+w/2,l=z-length/2,r=z+length/2,t=h+height;
  const A=[a,t,l],B=[b,t,l],C=[b,t,r],D=[a,t,r];
  face(A,B,C,D,col,1.13);
  face(A,D,[a,h,r],[a,h,l],col,.94);face(D,C,[b,h,r],[a,h,r],col,.70);
  face(C,B,[b,h,l],[b,h,r],col,.49);face(B,A,[a,h,l],[b,h,l],col,.59)
 }
 function cylinder(x,h,z,r,height,col,n=10,taper=1,rough=0){
  const points=[];
  for(let j=0;j<n;j++){
   const a=j*6.2831853/n,rad=r*(1-rough*rnd()),u=Math.cos(a)*rad,v=Math.sin(a)*rad;
   points.push([[x+u,h,z+v],[x+u*taper,h+height*(1-rnd()*rough*.56),z+v*taper]])
  }
  for(let j=0;j<n;j++){
   const [a,b]=points[j],[c,d]=points[(j+1)%n];
   face(a,b,d,c,col,.76-.28*Math.cos((j+.5)*6.2831853/n+.32));
   const tint=rgb(col);for(let v of [b,d,[x,h+height,z]])vertex(v,tint,1.13)
  }
 }
 function spot(x,z,h,w,l,col,opacity){
  const tint=rgb(col);
  for(let j=0;j<18;j++){
   vertex([x,h,z],tint,1,opacity);
   for(let i=j;i<j+2;i++)vertex([x+w*Math.cos(i*Math.PI/9),h,z+l*Math.sin(i*Math.PI/9)],tint,1,0)
  }
 }
 const palettes=[
 // ground tint, sky, fog, rock, structures, trim, beacon
 [0xfff8ed,0x748c9c,0xfadcac,0xb77347,0x77675a,0xcf5721,0xffce74],
 [0xc9c6bb,0x697e91,0xd5d2c5,0x64574d,0x676766,0xb47535,0xff9645],
 [0xfdb493,0x935d4c,0xfabe81,0x963e26,0x6e4b42,0xff9e3d,0xffcc67],
 [0xd0eeff,0x498ba6,0xedffff,0xdfddcb,0x8d9896,0x348896,0x84f5ff],
 [0xa1b8a5,0x4c706e,0xb4c7ac,0x475a55,0x52615b,0xd28b28,0x8affde],
 [0xff9979,0x6c4855,0xff9964,0x974b33,0x744b41,0xbc3928,0xffbb56],
 [0x455c8c,0x10152c,0x424f7a,0x263451,0x344460,0x4275a3,0x74eaff],
 [0x9694ab,0x524e61,0xbeb2af,0x584955,0x555563,0xc65333,0xff994a],
 [0xca917a,0x583937,0xf19654,0x713934,0x684a45,0xc25431,0xffc657],
 [0xffdec8,0x523841,0xf6b77e,0x69524c,0x666267,0xc55534,0xff6447]];
 function section(n,tile){
  const surface=sections[(tile%4+4)%4];
  if(surface.tile===tile&&surface.stage===n)return surface;
  surface.tile=tile;surface.stage=n;
  seed=536+n*4756+Math.imul(tile,1876319);
  const profile=(tile%5+5)%5;
  const [ground,s,horizon,rock,steel,accent,light]=palettes[n];
  const wild=[0,2,3,5].includes(n),dark=n===6,quarry=n===2;
  fog=rgb(horizon);sky=rgb(s);
  const tint=rgb(ground);
  function terrainPoint(x,z){
   const side=Math.abs(x-360),k=Math.max(0,(side-276)/124),a=Math.min(1,k);
   const phase=z%2160;
   const h=-5+(wild?5:1.4)*Math.sin(x*.022+phase*.011)*Math.cos(phase*.018)
      +a*(wild?(quarry?64:23):8)*(1+Math.sin(x*.018+Math.cos(phase*.009))*Math.cos(phase*.014))
      +Math.min(1,k*.3)*Math.max(0,side-450)*(.14+.17*Math.cos(phase*.009+x*.012));
   const f=1-a*.26+.058*Math.sin(phase*Math.PI/2160)*Math.sin(.009*x+tile*2);
   return [[x,h,z],f,x/720,z/1080]
  }
  let prev;
  for(let j=0;j<=72;j++){
   const row=[];
   for(let i=-36;i<=36;i++){
    const x=360+(Math.abs(i)<16?i*30:Math.sign(i)*(480+(Math.abs(i)-16)*113));
    row.push(terrainPoint(x,30*j))
   }
   if(prev)for(let i=1;i<row.length;i++){
    for(let a of [row[i-1],prev[i-1],prev[i],prev[i],row[i],row[i-1]])vertex(a[0],tint,a[1],1,a[2],a[3])
   }
   prev=row
  }
  function mast(x,z,height){
   block(x,0,z,26,16,26,steel);
   cylinder(x,16,z,5,height,steel,6,.54);
   block(x,height,z,32,6,5,accent);block(x,height+7,z,6,16,6,0x373534);
   block(x,height+23,z,5,5,5,light)
  }
  function refinery(x,z,r){
   cylinder(x,0,z,r+7,24,0x393737);
   cylinder(x,24,z,r,91,steel,14);
   for(let t of [28,47,95,114])cylinder(x,t,z,r+2,5,t===95?accent:0x343337,14);
   cylinder(x,119,z,r,9,steel,14,.74);
   cylinder(x,128,z,r*.36,5,0x343239,10);
   for(let j=0;j<10;j++){
    const a=j*Math.PI*.2;
    block(x+Math.cos(a)*r,29,z+Math.sin(a)*r,3,84,3,0x3c3b37)
   }
   cylinder(x,133,z,r*.24,2,accent);
   mast(x+r*.63,z,131)
  }
  function plant(x,z,w,h,d){
   block(x,0,z,w+12,19,d+9,0x414040);block(x,16,z,w,h,d,steel);
   block(x,h+14,z,w+5,7,d+5,0x383735);
   block(x,h+21,z,w-8,4,d-7,steel);
   const side=x>360?-1:1;
   for(let j=-1;j<=1;j++){
    block(x+side*w*.5,17,z+j*d*.34,7,h,6,accent);
    block(x+side*(w*.5+2),h-2,z+j*d*.34+11,3,6,12,light)
   }
   block(x,h+25,z,w*.66,4,d*.63,0x2c2d2f);
   for(let j=-3;j<=3;j++)block(x,h+29,z+j*d*.082,w*.6,3,d*.042,steel);
   for(let j=0;j<3;j++){
    const v=x+(j-1)*w*.29;
    block(v,23,z+d*.5,w*.25,h*.64,4,0x363433);
    block(v,24,z+d*.5+2,w*.21,h*.54,3,steel);
    block(v,26+h*.58,z+d*.5+3,w*.14,3,2,light)
   }
   if(h>145)mast(x+w*.26,z+d*.32,h+66)
  }
  for(let side of [-1,1]){
   const at=r=>360+side*r;
   for(let i=0;i<18;i++){
    const z=60+120*i,x=at(433+100*rnd());
    if(wild){
     const h=(quarry?232:n===3?48:110)*(.37+.88*rnd())*[1,.52,1.42,.79,1.32][profile];
     for(let j=0;j<3;j++)cylinder(j===0?x:at(720+430*rnd()),-24,z+28*rnd(),75+j*72,h*(1+j*.86),rock,7,.53,.4);
     if((i+profile)%[5,7,4,6,3][profile]===0){
      if(profile===2||profile===3)plant(at(434),z,114,58+74*rnd(),96);
      else refinery(at(398),z,42+10*rnd());
     }
     for(let j=0;j<5;j++){
      const r=7+rnd()*20;
      cylinder(at(293+rnd()*117),-6,z+rnd()*111,r,r*(1+rnd()),rock,6,.52,.46)
     }
    }else{
     plant(at(540+100*rnd()),z,124,100+210*rnd(),106);
     if((i+profile)%2===0&&(n===4||n===7||profile===3))refinery(at(409),z,51);
     else if(i%3)plant(at(416),z,94,32+92*rnd(),85);
     if(i%2===0)plant(at(880+rnd()*240),z,215,228+rnd()*475,156)
    }
    if((i+profile)%3===0)mast(at(352),z,67+39*rnd());
    if(i===8&&tile>0){
     // Passing pairs of beacons break up the longer approach.
     for(let d of [-1,1]){
      block(at(355),0,z+31*d,16,124,14,steel);
      block(at(355),93,z+31*d,17,19,15,accent);
      block(at(355),123,z+31*d,14,6,12,light)
     }
     block(at(355),74,z,19,18,77,steel);
     for(let j=0;j<profile+1;j++)block(at(344),76,z-26+j*12,4,13,6,light)
    }
    // Edge posts, reflectors and guide lines define the traversable strip.
    block(at(334),0,z,14,19,31,steel);
    block(at(334),19,z,15,5,29,accent);
    block(at(334),24,z,11,2,15,light);
    if(!wild||n===3){
     block(at(322),3,z,4,3,86,accent);
     block(at(310),3,z,1.8,2,115,light)
    }
    if([1,6,7,9].includes(n)){
     block(at(375),0,z,33,108,28,steel);
     block(at(375),103,z,61,19,120,0x2e3036);
     for(let k of [-1,1])block(at(375+k*19),121,z,9,8,120,accent);
     block(at(344),112,z,4,5,77,light)
    }else if([0,3,4,5,8].includes(n)){
     block(at(382),31,z,23,21,120,0x454141);
     block(at(381),49,z,19,5,120,steel);
     block(at(381),26,z,30,32,9,accent)
    }
    if(n===9||n===8){
     if(i%3===0)plant(at(673),z,188,340+200*rnd(),235);
     block(at(124),0,z,3,2,52,accent)
    }
    if(dark)block(at(338),28,z,6,8,62,light);
   }
  }
  upload(surface);
  if(stage===n)return surface;
  // Embarkation deck, running lights and blast shields.
  block(360,-8,1225,429,17,570,0x302f31);
  for(let j=-3;j<=3;j++){
   for(let i=0;i<10;i++)block(360+j*58,9,970+i*55,56,4,53,(j+i)%2?0x615f59:0x6a655c)
  }
  for(let side of [-1,1]){
   const x=360+side*190;
   block(x,12,1224,5,2,550,0xe99138);
   block(x+side*20,12,1224,23,7,550,0x303337);
   for(let i=0;i<15;i++){
    block(x+side*20,19,968+i*36,10,2,23,0xffdd85);
    block(360+side*75,13,969+i*36,7,1,17,0xffbc5b)
   }
   for(let j=0;j<3;j++)plant(x+side*90,1037+j*202,119,108+j*41,144);
  }
  upload(pad);
  stage=n;textureReady=false;return surface
 }
 // Cache the painted horizon once per terrain palette. The road and structures
 // retain their 3D parallax, while the far skyline tracks the projected horizon.
 let skyline,skyStage=-1;
 function backdrop(g,cam){
  const image=document.getElementById('dunes');
  gl.uniform3f(layerOffset,0,0,0);
  if(cam.horizon<0||!image.naturalWidth)return;
  if(skyStage!==g.n){
   skyStage=g.n;
   skyline=document.createElement('canvas');skyline.width=832;skyline.height=540;
   const pen=skyline.getContext('2d');
   pen.filter=['none','saturate(.32)','saturate(1.25) hue-rotate(-18deg)','grayscale(.92) brightness(1.1)',
    'saturate(.25)','hue-rotate(-28deg)','grayscale(1) brightness(.56)','saturate(.23)','saturate(.6)','hue-rotate(-18deg)'][g.n];
   // Restrict the backdrop to the empty sky and skyline east of the title flight.
   pen.drawImage(image,image.naturalWidth*.425,0,image.naturalWidth*.575,image.naturalHeight*.78,0,0,832,540);pen.filter='none';
   if(g.n===3||g.n===6||g.n===7){
    pen.globalCompositeOperation='multiply';
    pen.fillStyle=['#c0e3ff','#537dc6','#a5b7e0'][[3,6,7].indexOf(g.n)];
    pen.fillRect(0,0,832,540)
   }
   pen.globalCompositeOperation='destination-in';
   const falloff=pen.createLinearGradient(0,316,0,499);
   falloff.addColorStop(0,'#fff');falloff.addColorStop(1,'#fff0');
   pen.fillStyle=falloff;pen.fillRect(0,0,832,540)
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,skyTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,skyline);
   gl.activeTexture(gl.TEXTURE0)
  }
  const left=-56-(g.p.x-360)*.05,top=cam.horizon-391,alpha=ease(cam.horizon/175)*.95;
  gl.uniform3f(layerOffset,left,top,alpha);
  ground.save();ground.globalAlpha=alpha;
  ground.drawImage(skyline,left,top);
  ground.restore()
 }
 let cam;
 function drawStage(g,view,plan){
  cam=view;
  const current=Math.floor(g.scroll/2160);
  if(stage!==g.n)section(g.n,current);
  gl.useProgram(program);gl.uniformMatrix4fv(camera,false,cam.mat);gl.uniform3fv(haze,fog);gl.uniform3fv(skyTint,sky);
  gl.uniform4fv(light,g.flash);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  if(!textureReady){
   const area=[0,2,0,0,1,0,2,1,2,1][g.n],map=area?sector:desert;
   if(map.naturalWidth){
    const c=document.createElement('canvas');c.width=768;c.height=1080;
    c.getContext('2d').drawImage(map,area===2?782:0,0,area?745:map.naturalWidth,map.naturalHeight,0,0,768,1080);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);
    for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT);
    gl.generateMipmap(gl.TEXTURE_2D);textureReady=true
   }
  }
  const top=ground.createLinearGradient(0,0,0,480);
  top.addColorStop(0,'rgb('+sky.map(x=>Math.round(x*255)).join(',')+')');
  top.addColorStop(.66,'rgb('+fog.map(x=>Math.round(x*255)).join(',')+')');
  ground.fillStyle=top;ground.fillRect(0,0,720,960);
  backdrop(g,cam);
  const y=g.scroll%2160;
  for(let k=-2;k<=1;k++){
   const offset=y+k*2160;
   if(offset<-3630||offset>2440)continue;
   if(!g.scene&&(offset+2160<-965||offset>1930))continue;
   draw(section(g.n,current-k),offset)
  }
  if(g.scroll<1100)draw(pad,g.scroll);
  seed=786;
  for(const tr of g.trees){
   const x=tr.x,z=tr.y,d=tr.down,h=tr.r*1.58*(1-d),r=tr.r;
   const tx=x+d*34*Math.cos(tr.a),tz=z+d*34*Math.sin(tr.a);
   cylinder(x,-5,z,2,h+8,0x513b28,5,.68);
   cylinder(tx,h*.59-4,tz,r*.89,1.35*r,0x53592d,7,.56,.42);
   cylinder(tx,h*.6+r*.68,tz,r*.77,r*1.16,0x8c8740,7,.30,.44);
   for(let i=0;i<4;i++)cylinder(tx+r*.65*Math.sin(i*1.57),h*.59,tz+r*.46*Math.cos(i*1.57),r*.53,r*(.87+.42*Math.sin(i*3+z)),i%2?0x74752a:0x646429,6,.46,.48)
  }
  upload(objects,true);draw(objects);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  // Joined twin ribbons: a compressed groove and pale raised edges.
  const profile=[[-13,0],[-8,.29],[-4,.43],[3,.41],[8,.36],[14,0]];
  const dark=rgb(0x592f18),sand=rgb(0xffdf99);
  for(let i=1;i<g.trail.length;i++){
   const a=g.trail[i-1],b=g.trail[i];
   for(const side of [-1,1]){
    function edge(p,j){
     const [offset,alpha]=profile[j],x=p.x+(p.dx+offset*p.width)*side;
     const h=2+Math.max(0,Math.abs(x-360)-275)*.28;
     return [[x,h,p.z+g.scroll+p.dz*side],j===1||j===4?sand:dark,1,alpha*p.pressure]
    }
    let u=edge(a,0),v=edge(b,0);
    for(let j=1;j<profile.length;j++){
     const r=edge(a,j),s=edge(b,j);
     vertex(...u);vertex(...v);vertex(...s);vertex(...s);vertex(...r);vertex(...u);u=r;v=s
    }
   }
  }
  for(const t of g.trees)spot(t.x+6,t.y+4,1,t.r*1.89,t.r*1.46,0x392519,.69);
  for(const d of g.scars)spot(d.x,d.y,3,d.r*1.6,d.r*1.4,0x201810,.89);
  for(const e of g.enemies){
   const actor=e.boss?plan.boss:e;
   const r=e.boss?152:e.id===2?37:e.r*2;
   const center=cam.place(actor.x,actor.y,actor.height??50,(actor.height??50)+(e.id===1?-32:0));
   spot(center.x+8,center.y+5,4,r,r*.78,0x1e1410,.69)
  }
  if(!g.down){
   const p=plan.player;
   spot(p.x+9,p.y+9,16,69,48,0x131517,.83);
   spot(p.x,p.y+12,17,51,26,0xff8024,.39+plan.boost*.49)
  }
  upload(objects,true);draw(objects);gl.depthMask(true);gl.disable(gl.BLEND)
 }
 return drawStage
}
