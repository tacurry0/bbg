const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),version=Number(fs.readFileSync(path.join(root,'VERSION'),'utf8').trim());
const ctx={NightballMessages:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'dist/release-notes.js'),'utf8'),ctx);
const current=ctx.NightballReleases,archive=ctx.NightReleaseHistory?JSON.parse(fs.readFileSync(path.join(root,'dist/release-history-v383.json'),'utf8')):[];
if(ctx.NightReleaseHistory){assert.equal(archive.length,ctx.NightReleaseHistory.count);ctx.NightReleaseHistory.register(archive);}
const rows=[...current,...archive];assert(Array.isArray(rows)&&rows.length,'Release notes are required');
assert.equal(rows[0].version,version,'Add newest release note matching VERSION before deployment');
for(let i=0;i<rows.length;i++){const r=rows[i];assert(r.title&&r.detail&&Array.isArray(r.items));if(i)assert(rows[i-1].version>r.version);for(const s of ['v'+r.version+' '+r.title,r.detail,...r.items])assert(ctx.NightballMessages[s]?.every(Boolean),'Missing translations: '+s);}
for(const file of ['index.html','sw.js'])assert(fs.readFileSync(path.join(root,'dist',file),'utf8').includes('release-notes.js?v='+version),'Bump release notes URL in '+file);
// Do not publish a release whose actual initialized app identifies itself as stale.
const app=fs.readFileSync(path.join(root,'dist/app.js'),'utf8');
assert.equal(Number(app.match(/\bAPP_BUILD_VERSION\s*=\s*(\d+)/)?.[1]),version,'Actual initialized app version must equal VERSION');
assert(app.includes('globalThis.NightballAppVersion=APP_BUILD_VERSION;'),'Report the initialized app build, not protocol or notes');
for(const file of ['index.html','sw.js']){
 const html=fs.readFileSync(path.join(root,'dist',file),'utf8');
 for(const asset of ['app.js','game.js','pwa-update.js','pwa-update.css','release-notes.js'])assert(html.includes(asset+'?v='+version),'Update pin for '+asset+' in '+file);
}
console.log('Release notes and actual app build v'+version+' verified');
