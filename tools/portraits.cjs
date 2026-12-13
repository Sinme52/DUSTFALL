const {chromium}=require('playwright'),fs=require('fs');
process.chdir(__dirname+'/..');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage();
 p.on('pageerror',e=>console.log(e.message));
 await p.setContent('<canvas id="flight" width="720" height="960"></canvas>');
 const tool=`
 window.buildSheet=async()=>{
  if(!ready)throw Error('WebGL2 required');
  const sheet=document.createElement('canvas');sheet.width=4*360;sheet.height=9*360; const widths=[];
  const pen=sheet.getContext('2d');
  for(let j=0;j<18;j++){
   const i=j<13?j:0,kit=j<13?0:j-12;
   await prepare(Math.max(0,i-3));
   for(let portrait=0;portrait<=1;portrait++){
    if(portrait && (i===1||i===2))continue;
    const slot=kit?22+kit*2+portrait:portrait?(i?11+i:13):i;
    const angle=[.68,.68,.48,-.31,.18,.54,.72,.4,-.4,.17,-.43,.65,-.97];
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    render(i,360,480,i===0?21:30,portrait?angle[i]:i?0:Math.PI,portrait?.38:i===0?.77:i===2?1.05:i===12?.79:.89,0,0,0,0,0,0,1,portrait,-1,kit);
    const tmp=document.createElement('canvas');tmp.width=720;tmp.height=960;
    const ctx=tmp.getContext('2d');ctx.drawImage(canvas,0,0);
    const data=ctx.getImageData(0,0,720,960).data;
    let rx=0,ry=0;
    for(let n=3;n<data.length;n+=4)if(data[n]){
     rx=Math.max(rx,Math.abs((n>>2)%720-360));ry=Math.max(ry,Math.abs(Math.floor(n/2880)-480))
    }
    const r=Math.max(rx,ry)+4;if(!i&&!portrait)widths[kit]=Math.round(16*r/21);
    pen.drawImage(tmp,360-r,480-r,r*2,r*2,slot%4*360,(slot>>2)*360,360,360);
   }
  }
  return [sheet.toDataURL('image/webp',.96),widths]
 };
 `;
 await p.addScriptTag({content:fs.readFileSync('fleet.js','utf8')+fs.readFileSync('effects.js','utf8')+fs.readFileSync('flight.js','utf8').replace('return {begin,',tool+'return {begin,')});
 const result=await p.evaluate(()=>buildSheet());
 fs.writeFileSync('assets/models.webp',Buffer.from(result[0].split(',')[1],'base64'));
 fs.writeFileSync('poses.js','const spriteWidths='+JSON.stringify(result[1])+';\n');
}finally{await b.close()}
})()
