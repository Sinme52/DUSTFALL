// The first sixteen tiles are successive temperatures of the same turbulent
// volume. The rest are separate columns of smoke, sand and mineral dust.
const plumes=new Image();
plumes.src='assets/plumes.webp';
function cloudTile(pen,i,x,y,w,h,angle,opacity){
 if(!plumes.naturalWidth||opacity<=0)return;
 pen.save();pen.translate(x,y);pen.rotate(angle);pen.globalAlpha=opacity;
 pen.drawImage(plumes,(i%8)*192,Math.floor(i/8)*192,192,192,-w,-h,w*2,h*2);
 pen.restore()
}
const effects=(()=>{
 const limit=620;
 const sandy=n=>[0,2,5,8].includes(n);
 // Anchor emissions to the passing terrain, including the braking phase at a boss.
 function emit(kind,x,y,h,vx,vz,vy,size,life,opacity=1){
  const list=run.particles;
  if(list.length>=limit)list.splice(0,32);
  const p={kind,x,z:y-run.scroll,h,vx,vz,vy,size,life,age:0,opacity,
   angle:range(-.42,.42),spin:range(-.78,.78)};
  list.push(p);
  return p
 }
 function dust(x,y,vx,vz,r,a){
  const p=emit('dust',x,y,range(3,8),vx,vz,range(17,47),r,range(.64,1.18),a);
  p.tile=(sandy(run.n)?20:26)+Math.floor(Math.random()*6);
  p.stretch=range(.58,.84);
  p.angle*=.4;p.spin*=.55
 }
 function wash(g,p,dt,power=0){
  const travel=g.scene?0:g.boss?bossSpeed:approachSpeed;
  const vx=p.vx,vz=p.vy-travel;
  const speed=Math.min(1,Math.hypot(vx,vz)/425+power*.55);
  const sand=sandy(g.n),density=sand?1:g.n===3?.78:.42;
  g.wash=(g.wash||0)+dt*density*(10+48*speed);
  while(g.wash>=1){
   g.wash--;
   const side=g.left?-1:1;g.left=!g.left;
   const sideX=side*Math.cos(p.angle),sideZ=side*Math.sin(p.angle);
   const x=p.x+sideX*24+range(-7,7),y=p.y+sideZ*16+range(-4,7);
   const spread=range(87,159)*(.54+speed*.8);
   const dx=sideX*spread-vx*.18,dz=sideZ*spread*.61-vz*.07;
   dust(x,y,dx,dz,range(41,66)*(.72+.66*speed),range(.38,.64)*(.68+speed*.38));
   if(speed>.42){
    const grain=emit('grit',x,y,5,dx*1.6,dz*1.6,range(27,108),range(.55,1.65),.42);
    grain.color=sand?(side>0?'#ffda99':'#8c542f'):'#b6aca0'
   }
  }
 }
 function kick(x,y,k){
  const count=Math.ceil(9+4*k);
  for(let i=0;i<count;i++){
   const angle=TAU*(i+Math.random())/count,v=range(125,242)*k;
   const c=Math.cos(angle),s=Math.sin(angle)*.7;
   dust(x+13*k*c,y+13*k*s,v*c,v*s,range(28,55)*k,.58)
  }
 }
 function wreck(d,y){
  const k=Math.sqrt(d.scale),hot=d.age<1.6;
  const p=emit('smoke',d.x+range(-6,6),y,d.height+10*k,d.vx*.25+range(-22,7),d.vz*.18,range(65,99),range(25,41)*k,range(1.05,1.58),hot?.89:.68);
  p.tile=16+Math.floor(Math.random()*4);
  if(hot){
   const ember=emit('spark',d.x,y,d.height+6,range(-41,25),range(-23,20),range(63,153),range(.75,1.6),.52);
   ember.gravity=156;
   if(d.landed&&Math.random()<.43){
    const f=emit('fire',d.x+range(-12,12)*k,y,d.height+9,-10,0,47,range(12,19)*k,.37,.88);
    f.phase=.27
   }
  }
 }
 function burst(x,y,count,k=1,h=50){
  const strength=Math.sqrt(k);
  if(count>=12){
   const n=k>2?11:k>1?7:4;
   for(let i=0;i<n;i++){
    const a=i*2.4+range(-.35,.35),v=i?range(49,119)*k:0;
    const p=emit('fire',x,y,h,Math.cos(a)*v,Math.sin(a)*v*.61,range(34,111)*strength,
     (i?range(26,48):66)*k,range(.53,.88)*strength);
    p.age=i?-range(0,.112):0;
    p.angle=range(-Math.PI,Math.PI);
    if(!i)p.core=true
   }
   if(k>=1&&h<=54)kick(x,y,k*.82)
  }
  for(let i=0;i<count;i++){
   const a=range(0,TAU),v=range(54,419)*strength;
   const chip=count>10&&i%6===0;
   const p=emit(chip?'chip':'spark',x,y,h,Math.cos(a)*v,Math.sin(a)*v*.7,range(-82,294)*strength,
    chip?range(1.4,3.85)*strength:range(.48,1.38),range(.24,.84)*(count<10?.48:1));
   if(chip)p.spin*=19
  }
 }
 function trail(x,y){
  const p=emit('smoke',x,y,50,0,15,8,9,.25,.28);
  p.tile=27
 }
 function leaves(x,y){
  for(let j=0;j<14;j++){
   const p=emit('grit',x,y,23,range(-90,90),range(-100,40),range(18,108),3,range(.22,.65));
   p.color=j%2?'#352e14':'#888340'
  }
 }
 function advance(g,dt){
  let n=0;
  for(const p of g.particles){
   p.age+=dt;
   if(p.age>=p.life)continue;
   if(p.age>=0){
    const kind=p.kind,solid=kind==='spark'||kind==='grit'||kind==='chip';
    const drag=Math.exp(-dt*(solid?1.47:kind==='dust'?2.8:2.2));
    p.vx*=drag;p.vz*=drag;
    if(solid)p.vy-=(p.gravity||570)*dt;
    else p.vx-=dt*(kind==='smoke'?63:29);
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.h+=p.vy*dt;p.angle+=p.spin*dt;
    if(p.h<1){
     if(p.bounced||kind==='grit')continue;
     p.bounced=true;p.h=1;p.vy*=-.31;p.vx*=.67;p.vz*=.67
    }
   }
   g.particles[n++]=p
  }
  g.particles.length=n
 }
 // One nearby, short-lived light, shared by the landscape and model shaders.
 function light(g,cam){
  const out=g.flash||(g.flash=new Float32Array(4));
  out.fill(0);
  for(const p of g.particles){
   if(!p.core||p.age>.36)continue;
   const radius=p.size*3.85*(1-p.age/.36);
   if(radius>out[3]){
    out[0]=p.x;out[1]=p.h;out[2]=(p.z+g.scroll)*cam.aspect;out[3]=radius
   }
  }
 }
 function project(g,cam){
  const clouds=[],bits=[];
  const at=cam?cam.project:(x,y,h)=>({x,y:y-(h-50)*.48,s:1});
  for(const p of g.particles){
   if(p.age<0)continue;
   const y=p.z+g.scroll,q=at(p.x,y,p.h);
   if(q.s<=0||q.s>6)continue;
   const t=p.age/p.life,r=p.size*q.s;
   if(q.x<-r-50||q.x>770+r||q.y<-r-50||q.y>1010+r)continue;
   if(p.kind==='grit'||p.kind==='chip'||p.kind==='spark'){
    const dt=p.kind==='spark'?.032:.009;
    const tail=at(p.x-p.vx*dt,y-p.vz*dt,p.h-p.vy*dt);
    if(tail.s>0)bits.push({p,q,tail,t,r});
    continue
   }
   let tile=p.tile,w=r,h=r,alpha=p.opacity;
   if(p.kind==='fire'){
    const f=p.phase||0;
    tile=Math.min(15,Math.floor(16*(f+(1-f)*t)));
    w=h=r*(.21+.86*(1-Math.exp(-7*t)));
    alpha*=1-ease((t-.61)/.39)
   }else{
    w=r*(.29+1.02*Math.sqrt(t));h=w*(p.stretch||1);
    alpha*=(1-ease((t-.15)/.85))*ease((p.age+.02)/.08);
    if(p.kind==='dust'&&g.view===chaseView&&cam)alpha*=1-ease((q.s-3.15)/2)
   }
   if(alpha<.009)continue;
   const depth=cam?cam.depth(p.x,y,p.h):y;
   clouds.push({x:q.x,y:q.y,tile,w,h,alpha,angle:p.angle,depth})
  }
  clouds.sort(cam?(a,b)=>b.depth-a.depth:(a,b)=>a.depth-b.depth);
  return {clouds,bits}
 }
 function details(frame,flat=false){
  ctx.save();
  if(flat)for(const a of frame.clouds)cloudTile(ctx,a.tile,a.x,a.y,a.w,a.h,a.angle,a.alpha);
  for(const {q,p,r,tail,t} of frame.bits){
   ctx.globalAlpha=1-t*t;
   if(p.kind==='spark'){
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.33;
    line(q.x,q.y,tail.x,tail.y,'#ff5407',r*3.1);
    ctx.globalAlpha=1-t*t;
    line(q.x,q.y,tail.x,tail.y,t<.37?'#fff7b8':'#ffab38',r*1.25);
    ctx.globalCompositeOperation='source-over' 
   }else if(p.kind==='chip'){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(p.angle);
    ctx.scale(1,.53+.47*Math.sin(p.angle)**2);
    ctx.fillStyle=t<.25?'#b54c18':'#32241f';ctx.beginPath();
    ctx.moveTo(-r,-r*.63);ctx.lineTo(r*.48,-r*.39);ctx.lineTo(r,r*.22);
    ctx.lineTo(-r*.59,r*.62);ctx.closePath();ctx.fill();
    line(-r,-r*.63,r*.48,-r*.39,t<.45?'#ffc365':'#926352',r*.3);ctx.restore()
   }else{ctx.globalAlpha*=.66;line(q.x,q.y,tail.x,tail.y,p.color,r)}
  }
  ctx.restore()
 }
 return {wash,kick,burst,wreck,trail,leaves,advance,project,details,light,limit}
})();

// Sorted camera-facing quads, one instanced draw, depth tested against the
// player. The same tile sequence and motion are used by the canvas renderer.
function createPlumePass(gl){
 const program=gl.createProgram();
 function attach(type,source){
  const s=gl.createShader(type);
  gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec4 rect;
 layout(location=1) in vec4 param;
 out vec2 uv;
 out float opacity;
 void main(){
  vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1);
  float c=cos(param.z),s=sin(param.z);
  vec2 xy=rect.xy+mat2(c,s,-s,c)*((2.*v-1.)*rect.zw);
  gl_Position=vec4(xy/vec2(360.,-480.)+vec2(-1.,1.),param.w,1.);
  uv=(vec2(mod(param.x,8.),floor(param.x/8.))+v*.992+.004)/vec2(8.,4.);
  opacity=param.y;
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision mediump float;
 uniform sampler2D sheet;
 in vec2 uv;
 in float opacity;
 out vec4 pixel;
 void main(){
  pixel=texture(sheet,uv)*opacity;
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),sheet=gl.createTexture();
 const data=new Float32Array(effects.limit*8);
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 for(let k=0;k<2;k++){
  gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,k*16);
  gl.vertexAttribDivisor(k,1)
 }
 let loaded=false;
 return function drawClouds(clouds){
  if(!clouds.length||!plumes.naturalWidth)return;
  gl.bindTexture(gl.TEXTURE_2D,sheet);
  if(!loaded){
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plumes);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3);
   gl.generateMipmap(gl.TEXTURE_2D);loaded=true
  }
  let n=0;
  for(const c of clouds){
   data[n++]=c.x;data[n++]=c.y;data[n++]=c.w;data[n++]=c.h;
   data[n++]=c.tile;data[n++]=c.alpha;data[n++]=c.angle;data[n++]=c.depth
  }
  gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n);
  gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,clouds.length);
  gl.disable(gl.BLEND);gl.depthMask(true)
 }
}

// Depth-tested lights and projectiles. Screen-space widths keep distant rounds
// legible. Each endpoint carries the same clip depth as the solid geometry.
function createCombatPass(gl){
 const program=gl.createProgram();
 function attach(type,source){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec4 start;
 layout(location=1) in vec4 finish;
 layout(location=2) in vec4 color;
 out vec2 uv;
 flat out vec4 tint;
 flat out float radius;
 flat out int kind;
 void main(){
  float t=float(gl_VertexID&1),v=float(gl_VertexID>>1)*2.-1.;
  kind=int(finish.w);radius=start.w;tint=color;
  vec3 p=mix(start.xyz,finish.xyz,t);
  vec2 delta=finish.xy-start.xy;
  if(kind==0||kind==1){
   uv=vec2(t*2.-1.,v);
   p.xy+=uv*radius;
  }else{
   uv=vec2(t,v);
   p.xy+=v*radius*vec2(-delta.y,delta.x)/max(length(delta),.01);
  }
  gl_Position=vec4(p.xy/vec2(360.,-480.)+vec2(-1.,1.),p.z,1.);
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;
 flat in vec4 tint;
 flat in float radius;
 flat in int kind;
 out vec4 pixel;
 void main(){
  float d=length(uv);
  if(kind==0){
   float r=radius-6.,x=d*radius;
   if(x>radius)discard;
   vec4 c=mix(vec4(1.,.97,.73,1.),vec4(1.,.086,.196,1.),smoothstep(.55*r-.5,.55*r+.5,x));
   c=mix(c,vec4(.46,.03,.106,1.),smoothstep(r-.5,r+.5,x));
   pixel=mix(c,vec4(.3,.018,.007,.30),smoothstep(r+1.5,r+2.5,x));
  }else if(kind==1){
   // Zero alpha with premultiplied blending adds the glow to visible surfaces.
   vec3 c=mix(vec3(1.,1.,.86),tint.rgb,smoothstep(0.,.48,d));
   pixel=vec4(c*tint.a*max(0.,1.-d*d)*(1.-smoothstep(.35,1.,d)),0.);
  }else if(kind==2){
   vec3 c=mix(vec3(1.,.97,.77),tint.rgb,smoothstep(0.,.45,uv.x));
   pixel=vec4(c*tint.a*(1.-uv.x)*(1.-smoothstep(.45,1.,abs(uv.y))),0.);
  }else{
   vec3 c=mix(vec3(1.),tint.rgb,smoothstep(.18,.39,abs(uv.y)));
   float a=1.-smoothstep(.75,1.,abs(uv.y));
   pixel=vec4(c*a,a);
  }
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let k=0;k<3;k++){
  gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,48,k*16);
  gl.vertexAttribDivisor(k,1)
 }
 let data=new Float32Array(12*128);
 return function drawCombat(g,cam,plan){
  if(g.down||g.scene?.boss)return;
  let count=0;
  function point(x,y,h=50){
   const q=cam.project(x,y,h);
   q.z=cam.depth(x,y,h);
   return q
  }
  function add(kind,a,b,r,color=0,alpha=1){
   if(a.s<=0||b.s<=0||r<=0)return;
   if(count===data.length){
    const larger=new Float32Array(data.length*2);larger.set(data);data=larger
   }
   data[count++]=a.x;data[count++]=a.y;data[count++]=a.z;data[count++]=r;
   data[count++]=b.x;data[count++]=b.y;data[count++]=b.z;data[count++]=kind;
   data[count++]=(color>>16)/255;data[count++]=(color>>8&255)/255;
   data[count++]=(color&255)/255;data[count++]=alpha
  }
  const p=plan.player,h=p.height??50,c=Math.cos(p.angle),s=Math.sin(p.angle);
  const nozzle=(side,fwd,height)=>point(p.x+side*c+fwd*s,p.y+(side*s-fwd*c)/cam.aspect,height);
  const power=plan.boost+.43*Math.min(1,Math.hypot(p.vx,p.vy)/370);
  const rear=Math.cos(cam.yaw-p.angle);
  for(const side of [-1,1]){
   const k=.81+.12*Math.sin(38*plan.time+side);
   const tip=nozzle(side*26,-12,h-44),floor=nozzle(side*26,-15,p.y-g.scroll>945?15:4);
   add(1,floor,floor,(14+power*12)*floor.s*k,0xf78024,.82);
   add(1,tip,tip,10*tip.s*k,0xff790c);
   if(rear<.14)continue;
   const a=nozzle(13*side,-32,h+11),b=nozzle(13*side,-58-power*50,h-12-power*10);
   add(2,a,b,5*a.s*k,0xff710e,rear*.76);
   add(1,a,a,12*a.s*k,0xff640a,rear*.85)
  }
  if(!g.scene){
   if(firing(g)){
    const q=point(...muzzle(p).world);
    add(1,q,q,16*q.s,0xffa516)
   }
   for(const shot of g.shots){
    const length=Math.min(shot.travel,shot.id===3?85:26);
    const head=Math.max(0,1-shot.travel/shot.converge),tail=Math.max(0,1-(shot.travel-length)/shot.converge);
    const a=point(shot.x+head*shot.offsetX,shot.y+head*shot.offsetY);
    const b=point(shot.x-Math.cos(shot.a)*length+tail*shot.offsetX,shot.y-Math.sin(shot.a)*length+tail*shot.offsetY);
    const r=shot.r*Math.max(.74,a.s),color=parseInt(shot.color.slice(1),16);
    add(3,a,b,r,color);add(1,a,a,r*1.25,color)
   }
   for(const arc of g.arcs)add(3,point(arc.x,arc.y),point(arc.tx,arc.ty),4,0x8725fb);
   for(const b of g.bullets){
    const q=point(b.x,b.y);
    add(0,q,q,Math.max(5.8,b.r*q.s)+6)
   }
  }
  if(!count)return;
  gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW,0,count);
  gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count/12);
  gl.disable(gl.BLEND);gl.depthMask(true)
 }
}
