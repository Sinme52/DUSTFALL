// Battle renderer with a shared world-to-clip transform. IDs 0,1,2 = player, tank, drone.
// IDs 3..12 are unique stage machines. All translations use original GLB units.
const flight=(()=>{
 const canvas=document.getElementById('flight');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,stencil:true,premultipliedAlpha:true});
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 xyz;
 layout(location=1) in vec3 norm;
 layout(location=2) in float lamp;
 layout(location=3) in vec4 paint;
 layout(location=4) in vec2 tag;
 uniform mat4 bones[16],pose,camera;
 uniform vec2 eye;
 uniform float shadowPlane;
 uniform vec4 placement,flash;
 uniform vec3 center;
 uniform vec2 effect;
 out vec4 shade;
 void main(){
  mat4 bone=bones[int(tag.x)];
  vec3 p=(pose*vec4((bone*vec4(xyz/1024.,1.)).xyz-center,1.)).xyz;
  vec3 n=normalize(mat3(pose)*mat3(bone)*norm);
  vec2 screen=placement.xy+vec2(p.x,-p.y)*placement.z;
  float warmth=0.;
  if(placement.w<0.)gl_Position=vec4(screen/vec2(360.,-480.)+vec2(-1.,1.),-.0008*p.z*placement.z,1.);
  else {
   vec3 point=vec3(placement.x,placement.w,placement.y)+p*placement.z;
   // A negative effect marks a burned hull. Lower its profile after impact.
   if(effect.x<-.7)point.y=max(1.,placement.w+p.y*placement.z*.64);
   if(shadowPlane>0.){
    point.xz+=vec2(.38,.26)*max(0.,point.y-shadowPlane);point.y=shadowPlane;
    gl_Position=camera*vec4(point,1.);
    shade=vec4(.09,.062,.04,.36);return;
   }
   gl_Position=camera*vec4(point,1.);
   if(flash.w>0.){
    vec3 delta=flash.xyz-point;
    float power=max(0.,1.-length(delta)/flash.w);
    warmth=power*power*(.42+max(0.,dot(n,normalize(delta))));
   }
   float c=cos(eye.x),s=sin(eye.x),a=cos(eye.y),b=sin(eye.y),z=c*n.z-s*n.x;
   n=vec3(c*n.x+s*n.z,a*n.y-b*z,b*n.y+a*z);
  }
  vec3 light=normalize(vec3(-.58,.74,.42));
  float key=max(dot(n,light),0.);
  float rim=pow(max(0.,1.-abs(n.z)),3.);
  float glint=pow(max(dot(n,normalize(light+vec3(0,0,1))),0.),19.);
  vec3 rgb=paint.rgb*(vec3(.61,.65,.73)+vec3(.69,.61,.49)*key+.09*n.y);
  rgb+=paint.w*(vec3(.63,.59,.50)*glint+vec3(.15,.22,.31)*rim);
  rgb+=vec3(.3,.16,.05)*max(0.,dot(n,vec3(.9,.2,-.2)))*rim;
  rgb=mix(rgb,paint.rgb*1.55+.08,lamp);
  if(effect.x<0.){
   float ash=dot(rgb,vec3(.30,.60,.10));
   rgb=mix(rgb,vec3(ash*.32+.048,ash*.26+.032,ash*.22+.022),-effect.x);
  }else rgb=mix(rgb,vec3(1.0,.86,.69),effect.x);
  rgb+=vec3(1.,.46,.13)*warmth;
  shade=vec4(rgb,tag.y/255.*effect.y);
 }`;
 const fs=`#version 300 es
 precision mediump float;
 in vec4 shade;
 out vec4 pixel;
 void main(){pixel=vec4(shade.rgb*shade.a,shade.a);}`;
 let program,uniforms,ready=false,landscape,drawClouds,drawCombat;
 function initialize(){
  if(!gl||!window.DecompressionStream)return;
  program=gl.createProgram();
  for(let [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s)
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  uniforms=Object.fromEntries(['bones','pose','placement','center','effect','camera','eye','shadowPlane','flash'].map(n=>[n,gl.getUniformLocation(program,n)]));
  if(typeof createStage==="function")landscape=createStage(gl);
  drawClouds=createPlumePass(gl);
  drawCombat=createCombatPass(gl);
  ready=true
 }
 function init(){try{initialize()}catch(e){console.warn('3D',e)}}
 init();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;canvas.hidden=true});
 canvas.addEventListener('webglcontextrestored',()=>{for(const m of fleet){m.vao=null;m.pending=null}init();if(ready)prepare(save?.stage||0)});
 async function load(m){
  const zipped=Uint8Array.from(atob(m.data),c=>c.charCodeAt(0));
  const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw=await new Response(stream).arrayBuffer();
  if(!ready)return;
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  for(const [target,bytes] of [[gl.ARRAY_BUFFER,new Uint8Array(raw,0,m.n*16)],[gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(raw,m.n*16)]]){
   gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,bytes,gl.STATIC_DRAW)
  }
  const attr=(i,size,type,norm,off)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,type,norm,16,off)};
  attr(0,3,gl.SHORT,false,0);attr(1,3,gl.BYTE,true,6);attr(2,1,gl.UNSIGNED_BYTE,true,9);
  attr(3,4,gl.UNSIGNED_BYTE,true,10);attr(4,2,gl.UNSIGNED_BYTE,false,14);
  m.vao=vao
 }
 function prepare(stage){
  if(!ready)return Promise.resolve();
  return Promise.all([0,1,2,stage+3].map(i=>{
   const m=fleet[i];return m.pending??=load(m).catch(e=>{console.warn(e);ready=false})
  }))
 }
 const bones=new Float32Array(16*16),pose=new Float32Array(16);
 // Extrinsic XYZ rotations about a joint followed by a translation.
 function matrix(arr,j,x,y,z,ax=0,ay=0,az=0,tx=0,ty=0,tz=0){
  const a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az),k=j*16;
  arr[k]=e*c;arr[k+1]=f*c;arr[k+2]=-d;arr[k+3]=0;
  arr[k+4]=e*d*b-f*a;arr[k+5]=f*d*b+e*a;arr[k+6]=c*b;arr[k+7]=0;
  arr[k+8]=e*d*a+f*b;arr[k+9]=f*d*a-e*b;arr[k+10]=c*a;arr[k+11]=0;
  arr[k+12]=tx+x-arr[k]*x-arr[k+4]*y-arr[k+8]*z;
  arr[k+13]=ty+y-arr[k+1]*x-arr[k+5]*y-arr[k+9]*z;
  arr[k+14]=tz+z-arr[k+2]*x-arr[k+6]*y-arr[k+10]*z;arr[k+15]=1
 }
 function animate(id,t,turn,speed,burst,poseOnly){
  const {parts}=fleet[id],wave=Math.sin(t*4);
  for(let j=0;j<parts.length;j++){
   const name=parts[j],side=/Left|Port| L| -1$|Minor/.test(name)?-1:1;
   matrix(bones,j,0,0,0);
   if(poseOnly)continue;
   if(id===0){
    // The selected arm assembly shares the torso animation.
    // Pivot the upper body together, keeping both hands connected as it moves.
    if(j===1||j===2)matrix(bones,j,2*side,6.3,0,.23*speed+.059*side*wave,0,-turn*.09);
    else matrix(bones,j,0,6.35,0,-.019*burst+.006*wave,0,0,0,0,-.13*burst);
   }else if(id===1&&j>=3)matrix(bones,j,0,2,-1,0,turn,0,0,0,j===4?-.32*burst:0);
   else if(id===2&&j)matrix(bones,j,side*1.2,1,0,.1*wave,0,-side*.09*wave);
   else if(/wing/.test(name))matrix(bones,j,side*.7,id===7?3.5:1.8,1,0,0,side*(id===7?.48*Math.sin(33*t)-.19:.15*wave));
   else if(/Walking/.test(name)){
    const step=t*8+Number(name.at(-1))*2.6+side*1.5;
    matrix(bones,j,side*1.6,2.7,0,0,.075*Math.sin(step),side*.071*Math.max(0,Math.cos(step)))
   }else if(/chela/i.test(name))matrix(bones,j,side*1.6,2.5,-.6,-.13*wave-.19*burst,side*(.105*wave+.09*burst));
   else if(name==='Metasoma')matrix(bones,j,0,2,-4,.13*wave+.16*burst,0,.21*Math.sin(t*3));
   else if(/Fore|Hind/.test(name)){
    const a=t*(speed?14:6)+(name.startsWith('Hind')?Math.PI:0);
    matrix(bones,j,0,3.7,name.startsWith('Hind')?-3:1.3,side*Math.sin(a)*(speed?.29:.11))
   }else if(name==='Segmented tail')matrix(bones,j,1.4,3.4,-3,0,.27*wave);
   else if(name==='Striped abdomen')matrix(bones,j,0,3,0,.15*wave);
   else if(/visor|Horned/.test(name))matrix(bones,j,0,3,1.5,.07*wave+.16*speed)
  }
 }
 // Yaw in world space, then pitch the orthographic camera.
 function orient(yaw,elevation,roll){
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(elevation),b=Math.sin(elevation),r=Math.cos(roll),q=Math.sin(roll);
  pose.set([c*r,a*q+b*s*r,b*q-a*s*r,0, -c*q,a*r-b*s*q,b*r+a*s*q,0,s,-b*c,a*c,0,0,0,0,1])
 }
 function render(id,x,y,scale,yaw,elevation,roll,t,turn,speed,burst,hit,opacity,portrait=false,height=-1,kit=0){
  const m=fleet[id];
  animate(id,t,turn,speed,burst,portrait);orient(yaw,elevation,roll);
  gl.bindVertexArray(m.vao);
  gl.uniformMatrix4fv(uniforms.pose,false,pose);gl.uniformMatrix4fv(uniforms.bones,false,bones);
  gl.uniform3fv(uniforms.center,m.center);
  gl.uniform4f(uniforms.placement,x,y,scale,height);gl.uniform2f(uniforms.effect,hit,opacity);
  const type=m.n<65536?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
  if(id===0){
   const r=m.ranges,j=3+kit;
   gl.drawElements(gl.TRIANGLES,r[3],type,0);
   gl.drawElements(gl.TRIANGLES,r[j+1]-r[j],type,r[j]*(m.n<65536?2:4))
  }else gl.drawElements(gl.TRIANGLES,m.tri*3,type,0)
 }
 const sizes=[8,8.8,9.5,19.7,17.6,18.8,20,19.8,19.7,14.4,17.8,19.8,18.9];
 function unitSize(id,boss){return sizes[id]*(id>=3&&!boss?.48:1)}
 function loaded(n){return !!(ready&&fleet[0].vao&&fleet[1].vao&&fleet[2].vao&&fleet[n+3].vao)}
 function begin(stage,on){
  const active=on&&loaded(stage);
  canvas.hidden=!active;
  if(active)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
  return active
 }
 function battlefield(g,cam,plan,clouds){
  landscape(g,cam,plan);
  gl.useProgram(program);
  gl.uniform4fv(uniforms.flash,g.flash);
  gl.uniformMatrix4fv(uniforms.camera,false,cam.mat);
  gl.uniform2f(uniforms.eye,cam.yaw,cam.pitch);
  // Stencil limits the planar shadow to one translucent layer per pixel.
  gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
  gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(uniforms.shadowPlane,plan.player.y>945?14:2);
  hulls();actors();
  gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
  // Keep the terrain and deck depth for every solid object in this frame.
  gl.uniform1f(uniforms.shadowPlane,0);
  hulls();
  actors();
  drawClouds(clouds);
  drawCombat(g,cam,plan);
  function hulls(){
   for(const d of g.wrecks){
    const y=d.z+g.scroll;
    if(y>1190||y<-250)continue;
    render(d.id,d.x,y*cam.aspect,unitSize(d.id,d.boss),d.yaw,0,d.roll,0,0,0,0,d.landed?-.94:-.48,1,true,d.height,d.kit)
   }
  }
  function actors(){
  for(const a of g.enemies){
   const e=a.boss?plan.boss:a;
   if(!e||e.y<-170&&!e.boss)continue;
   if(g.scene?.boss&&!e.boss&&g.scene.time/g.scene.length<.87)continue;
   const id=e.id<3?e.id:g.n+3,air=[2,4,7,9].includes(id);
   const t=e.age+e.phase,bank=air?(id===2?.24*Math.cos(e.age*2+e.phase):.21*Math.cos(e.age*1.3)):0;
   const scale=unitSize(id,e.boss);
   const h=e.height??50;
   const altitude=h+(air?32+3*Math.sin(4*t):fleet[id].size[1]*scale*.5-51);
   const center=cam.place(e.x,e.y,h,altitude);
   render(id,center.x,center.y*cam.aspect,scale,id===1?-e.angle*.37:-e.angle,0,bank+(e.bank||0),
    t,-e.angle*.63,e.charge>0?1:0,e.pulse||0,e.hit>0?.34:0,1,false,altitude)
  }
  if(g.down)return;
  const p=plan.player,v=Math.hypot(p.vx,p.vy)/410;
  render(0,p.x,p.y*cam.aspect,sizes[0],Math.PI-p.angle,0,p.vx*.00054,plan.time,p.vx/420,v,
    g.scene?0:+firing(g),0,p.immune>0&&Math.floor(p.immune*13)%2?.44:1,false,(p.height??50)+Math.sin(plan.time*7)*2,save.load[g.gun])
  }
 }
 // Render the chosen pose directly into the archive without advancing combat.
 function inspect(id,kit,yaw,elevation,zoom,ctx){
  const m=fleet[id];
  if(!ready||!m.vao)return false;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  gl.uniform1f(uniforms.shadowPlane,0);
  const size=id?Math.max(...m.size):[18,15,17,19,15,16][kit];
  const factor=588/size*zoom;
  const offset=id?0:[3.6,1.9,1,4,.9,2.2][kit];
  const left=offset*Math.sin(yaw)*factor;
  render(id,360-left,480-offset*Math.cos(yaw)*Math.sin(elevation)*factor,factor,yaw,elevation,0,0,0,0,0,0,1,true,-1,kit);
  ctx.drawImage(canvas,0,120,720,720,0,0,ctx.canvas.width,ctx.canvas.height);
  return true
 }
 return {begin,prepare,battlefield,unitSize,loaded,inspect,available:()=>ready}
})();
