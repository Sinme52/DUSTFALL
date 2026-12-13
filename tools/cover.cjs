const esbuild=require('esbuild'),fs=require('fs');
process.chdir(__dirname);
const text=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['pilot/title.js'],bundle:true,minify:true,legalComments:'inline',write:false}).outputFiles[0].text;
fs.writeFileSync('../hero.js','/*'+fs.readFileSync('THREE-LICENSE.txt','utf8')+'*/\n'+text)
