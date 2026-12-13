const fs=require('fs'),{chromium}=require('playwright'),esbuild=require('esbuild'),path=require('path');
process.chdir(__dirname);
(async()=>{
 const result=esbuild.buildSync({stdin:{resolveDir:__dirname,contents:`
 import {build} from './pilot/pilot.js';
 import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
 const {root}=build(-1);
 new GLTFExporter().parseAsync(root,{binary:true,trs:true}).then(bytes=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));a.download='KESTREL-VI.glb';a.click()
 });`},bundle:true,write:false});
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await browser.newPage();
 p.on('pageerror',e=>console.log(e.message.slice(0,350)));
 const pending=p.waitForEvent('download',{timeout:60000});
 await p.addScriptTag({content:result.outputFiles[0].text});
 await (await pending).saveAs(path.resolve(process.argv[2]||'../KESTREL-VI.glb'));
 }finally{await browser.close()}
})()
