import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {build,ankles} from './pilot.js';
// This scene is rendered once as a still, then simulated on the same camera.
window.createCover=function(){
 const canvas=document.getElementById('hero'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.97;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.15,8000);
 const pm=new T.PMREMGenerator(renderer),env=new RoomEnvironment();
 scene.environment=pm.fromScene(env,.035).texture;scene.environmentIntensity=.29;pm.dispose();env.dispose();
 const {root,nozzles,plasma}=build(0);scene.add(root);
 const kit=root.getObjectByName('Pose 0'),legs=[root.getObjectByName('Port leg'),root.getObjectByName('Starboard leg')];
 const ambient=new T.HemisphereLight(0xffdbc0,0xd77639,.5);scene.add(ambient);
 const lights=[];
 function light(x,y,z,tone,intensity){
  const l=new T.DirectionalLight(tone,intensity);l.position.set(x,y,z);
  lights.push([l,l.position.clone()]);scene.add(l);l.target=root;return l
 }
 const sun=light(17,12,11,0xffd089,4.47);
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:56});
 sun.shadow.normalBias=.03;sun.shadow.bias=-.00014;
 light(10,4,4,0xff812b,3.12);light(-9,9,-6,0xffd1a3,1.43);light(2,-3,-8,0xff9145,.65);
 function haze(col){
  const c=document.createElement('canvas');c.width=c.height=128;const p=c.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64);
  for(let [k,a] of [[0,1],[.13,.93],[.33,.42],[.62,.11],[1,0]])g.addColorStop(k,'rgba('+col+','+a+')');
  p.fillStyle=g;p.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
 }
 const fire=haze('255,85,12'),hot=haze('255,231,146');
 const jets=[];
 for(const v of nozzles)for(let j=0;j<14;j++){
  const s=new T.Sprite(new T.SpriteMaterial({map:j<3?hot:fire,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  root.add(s);jets.push({v,j,s})
 }
 for(let [x,y,z] of ankles){
  const glow=new T.Sprite(new T.SpriteMaterial({map:fire,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  root.add(glow);glow.position.set(x,-.09,z);glow.scale.set(6,2.3,1)
 }
 const wash=new T.Mesh(new T.PlaneGeometry(23,17),new T.MeshBasicMaterial({map:haze('14,5,3'),transparent:true,depthWrite:false,opacity:.79}));
 wash.rotation.x=-Math.PI*.5;scene.add(wash);
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>{const t=sat(x);return t*t*(3-2*t)};
 let w,h,cx,horizon,span,groundRange;
 function resize(){
  w=innerWidth;h=innerHeight;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2100000/(w*h))));
  renderer.setSize(w,h,false);
  const portrait=w/h<=.90;
  cx=portrait?.57:w/h<1.2?.731:.742;horizon=portrait?.537:.674;
  const scale=portrait?Math.min(.36,w/h*.707):Math.min(.78,.55*w/h);
  span=scale*h;
  groundRange=12.8/(scale*2*Math.tan(13*Math.PI/180));
  camera.position.set(0,portrait?2.75:3.43,-groundRange);
  camera.lookAt(0,camera.position.y,0);
  camera.aspect=w/h;camera.setViewOffset(w,h,(.5-cx)*w,(.5-horizon)*h,w,h);
  camera.updateProjectionMatrix()
 }
 function poseAt(node,x,y,z,a){
  const pivot=new T.Vector3(x,y,z);node.rotation.x=a;
  node.position.copy(pivot).sub(pivot.clone().applyQuaternion(node.quaternion))
 }
 function frame(t){
  const lift=smooth(t/.24),dash=sat((t-.166)/.71),accel=smooth(dash/.4);
  const depth=groundRange*(.54*dash+11.5*dash*dash)*dash;
  const progress=depth/(depth+groundRange);
  const target=w/h<=.9?.31:.337;
  const slope=(cx-target)*w/h*2*Math.tan(13*Math.PI/180);
  const x=depth*(slope+.094*(1-progress));
  root.position.set(x,.15+lift*(1.26+accel*.72)+Math.sin(dash*16)*.13*lift,depth);
  root.rotation.set(.038+lift*.11+accel*.135,.52+lift*.14-.50*accel,-.025-.092*lift+.13*accel,'YXZ');
  poseAt(kit,0,8.45,1.11,.23-.16*lift);
  for(let i=0;i<2;i++)poseAt(legs[i],i?2:-2,6.33,0,lift*(i?.23:.34)+Math.sin(14*dash+3*i)*.045*accel);
  for(const [l,at] of lights)l.position.copy(at).add(root.position);
  wash.position.set(x,0,depth);wash.material.opacity=.85-.41*lift;
  plasma.emissiveIntensity=.49+2.9*lift;
  for(const {v,j,s} of jets){
   const d=j*(.14+.33*lift);s.position.copy(v);s.position.z-=d*.735;s.position.y-=d*.68;
   s.scale.setScalar((j===0?1.8:1.25+j*.13)*(1+lift*.31));
   s.material.opacity=(.17+lift*.81)*Math.pow(1-j/14,1.31)
  }
  const follow=(w/h<=.9?.025:.085)*lift*(1-progress);
  camera.setViewOffset(w,h,(.5-cx)*w,(.5-horizon-follow)*h,w,h);
  renderer.render(scene,camera);
  const core=new T.Vector3(0,6.5,0).applyMatrix4(root.matrixWorld).project(camera);
  return {coreX:(1+core.x)*w/2,coreY:(1-core.y)*h/2,x:cx*w-(cx-target)*w*progress-(.094/(2*Math.tan(13*Math.PI/180)))*h*progress*(1-progress),
   y:(horizon+follow)*h+camera.position.y*span*(1-progress)/12.8,span:span*(1-progress),depth:progress}
 }
 resize();return {frame,resize}
}
