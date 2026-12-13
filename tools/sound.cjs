// Local audio pack also works when opening index.html without an HTTP server.
const fs=require('fs');
process.chdir(__dirname+'/..');
const music=['link','garage','road','night','titan','return','effects'];
const streams=Object.fromEntries(music.map(name=>[name,fs.readFileSync('assets/'+name+'.mp3').toString('base64')]));
fs.writeFileSync('media.js','const soundAssets='+JSON.stringify(streams)+';\n')
