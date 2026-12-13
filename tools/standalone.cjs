const fs=require('fs'),path=require('path');
process.chdir(__dirname+'/..');
const read=f=>fs.readFileSync(f,'utf8');
const inline=s=>s.replace(/assets\/[\w-]+\.webp/g,f=>'data:image/webp;base64,'+fs.readFileSync(f).toString('base64'));
const html=inline(read('index.html'))
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+inline(read('style.css'))+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+inline(read(f)).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<script>\s*if \(location.protocol[\s\S]+?<\/script>/,'');
fs.writeFileSync(process.argv[2]||'DUSTFALL-3D-v2.8.html',html)
