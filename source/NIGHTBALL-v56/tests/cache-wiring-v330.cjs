const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html'),sw=read('sw.js'),app=read('app.js'),stadium=read('stadium3d.js');
function check(source,name){
 const url=source.match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert(url,'live versioned URL: '+name);
 assert(fs.statSync(path.join(root,name)).size>0,'file exists: '+name);
 assert(sw.includes(url),'offline cache must include '+url);return url;
}
for(const n of ['menu-polish.css','game.js','npb-rosters.js','app.js','kbo-rosters.js','home-motion.js','match-polish.js','release-notes.js'])check(html,n);
check(app,'stadium3d.js');check(stadium,'stadium-premium.js');check(stadium,'ballpark-life.js');
assert.equal(check(stadium,'match-polish.js'),check(html,'match-polish.js'));
assert.equal(check(read('ballpark-life.js'),'match-polish.js'),check(html,'match-polish.js'));
console.log('PASS live versioned entry URLs and offline cache wiring');
