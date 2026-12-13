// Convert the unposed, world-space meshes in the DUSTFALL glTF exports to battle LODs.
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {MeshoptSimplifier as opt} from 'meshoptimizer';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
await opt.ready;
const dir=path.dirname(fileURLToPath(import.meta.url)),base=process.argv[2]||path.resolve(dir,'..');
const enemies=fs.readdirSync(base+'/NOAH/models').filter(s=>s.endsWith('.glb')).sort();
const paths=['KESTREL-VI.glb', ...[...enemies.slice(10),...enemies.slice(0,10)].map(f=>'NOAH/models/'+f)];
function pack(f,id){
 const b=fs.readFileSync(base+'/'+f),end=20+b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,end)),bin=end+8;
 function attr(k){
  const a=g.accessors[k],v=g.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];
  if(v.byteStride&&v.byteStride!==T.BYTES_PER_ELEMENT*({VEC3:3,VEC2:2,VEC4:4,SCALAR:1}[a.type]))throw Error('Unexpected interleaved input');
  return new T(b.buffer,b.byteOffset+bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC4:4,VEC3:3,VEC2:2,SCALAR:1}[a.type]))
 }
 const groups=g.nodes.filter(o=>o.children&&o.children.every(i=>g.nodes[i].mesh!==undefined));
 const verts=[],index=[],unique=new Map(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 let before=0;
 const byte=x=>Math.min(255,Math.max(0,Math.round(x*255)));
 const ranges=[];
 for(const [j,group] of groups.entries()){
  ranges.push(index.length);
  for(const k of group.children){
  const mesh=g.meshes[g.nodes[k].mesh];
  for(const p of mesh.primitives){
   const m=g.materials[p.material],a=p.attributes,q=attr(a.POSITION),n=attr(a.NORMAL),oc=a.COLOR_0!==undefined?attr(a.COLOR_0):null;
   let inds=p.indices!==undefined?new Uint32Array(attr(p.indices)):Uint32Array.from({length:q.length/3},(_,i)=>i);
   before+=inds.length/3;
   if(m.alphaMode==='MASK'||m.name==='Exposed primer')continue;
   const {baseColorFactor:color=[1,1,1,1],metallicFactor:metal=1}=m.pbrMetallicRoughness;
   const glow=m.emissiveFactor;
   // Preserve the hard surface normals while allowing tiny bevels to collapse.
   if(inds.length>60){
    const ratio=id===0?.13:id<3?.095:.31;
    const [lod]=opt.simplifyWithAttributes(inds,q,3,n,3,[.008,.008,.008],null,Math.floor(inds.length*ratio/3)*3,id<3?.036:.016,['Permissive','Prune','ErrorAbsolute']);
    inds=lod
   }
   for(let i of inds){
    const v=Buffer.alloc(16);
    for(let d=0;d<3;d++){
     const x=q[3*i+d];min[d]=Math.min(min[d],x);max[d]=Math.max(max[d],x);
     v.writeInt16LE(Math.round(x*1024),2*d);
     v.writeInt8(Math.round(n[3*i+d]*127),6+d);
     v[10+d]=byte(Math.pow(glow?glow[d]:color[d]*(oc?oc[i*3+d]:1),1/2.2))
    }
    v[9]=glow?255:0;v[13]=byte(metal);v[14]=j;v[15]=byte(color[3]);
    const key=v.toString('latin1');
    if(!unique.has(key)){unique.set(key,verts.length);verts.push(v)}
    index.push(unique.get(key))
   }
  }
 }
 }
 ranges.push(index.length);
 const size=max.map((u,d)=>u-min[d]),center=max.map((u,d)=>(u+min[d])/2);
 if(!id)center[0]=center[2]=0;
 const IndType=verts.length<65536?Uint16Array:Uint32Array;
 const raw=Buffer.concat([...verts,Buffer.from(new IndType(index).buffer)]);
 const z=gzipSync(raw,{level:9});
 console.log(path.basename(f),before,'->',index.length/3,verts.length,'verts',Math.round(z.length/1024),'KB',size.map(x=>x.toFixed(2)));
 return {ranges,name:path.basename(f,'.glb'),parts:groups.map(o=>o.name),size,center,n:verts.length,tri:index.length/3,data:z.toString('base64')}
}
if(paths.length!==13)throw Error('Expected 13 GLBs');
fs.writeFileSync(dir+'/../fleet.js','const fleet='+JSON.stringify(paths.map(pack))+';\n')
