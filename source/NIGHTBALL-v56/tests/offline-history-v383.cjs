'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const origin='https://example.test/bbg/',url=x=>new URL(typeof x==='string'?x:x.url,origin).href;
class LocalRequest{constructor(value,options={}){this.url=url(value);this.cache=options.cache;this.method='GET';}}
function response(value='asset'){return {ok:true,type:'basic',clone(){return response(value);},async text(){return value;}};}
async function workerScenario(){
 const stores=new Map(),events={},requests=[];let failOnce='';
 const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const entries=stores.get(name);return {async match(req){return entries.get(url(req));},async put(req,res){entries.set(url(req),res);},async addAll(reqs){for(const req of reqs){const res=await fetch(req);if(!res.ok)throw Error('required resource');entries.set(url(req),res);}}};},async keys(){return [...stores.keys()];},async delete(name){return stores.delete(name);},async match(req){for(const entries of stores.values())if(entries.has(url(req)))return entries.get(url(req));}};
 const fetch=async(req,options={})=>{if(options.signal?.aborted)throw Error('aborted');const path=new URL(url(req)).pathname;requests.push(path);if(path===failOnce){failOnce='';return {ok:false};}return response();};
 const ctx={self:{addEventListener:(type,fn)=>events[type]=fn,clients:{claim:async()=>{}}},caches,fetch,Request:LocalRequest,Response:{error:()=>({ok:false})},URL,location:{origin:new URL(origin).origin},AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),ctx);
 const fire=async(type,data)=>{let result;events[type]({data,waitUntil:p=>{result=p;}});await result;};
 await (await caches.open('unrelated-cache')).put('./keep.txt',response());
 await fire('install');
 assert(requests.some(p=>p.endsWith('/app.js')),'critical app is cached on install');
 assert(requests.some(p=>p.endsWith('/nightball-logo-v383.webp')),'small home fallback is installed');
 assert(!requests.some(p=>p.endsWith('.mp3')||p.includes('release-history-')||p.endsWith('/monkeys.png')),'initial worker does not undo lazy media/history loading');
 await fire('activate');assert(stores.has('unrelated-cache'),'unrelated caches survive activation');
 let a,b;events.message({data:{type:'WARM_OFFLINE'},waitUntil:p=>a=p});events.message({data:{type:'WARM_OFFLINE'},waitUntil:p=>b=p});assert.equal(a,b,'parallel warm requests share one task');
 events.message({data:{type:'PAUSE_OFFLINE'}});await a;
 failOnce='/bbg/assets/audio/miichan-hit.mp3';await fire('message',{type:'WARM_OFFLINE'});
 const cache=await caches.open([...stores.keys()].find(k=>k.startsWith('nightball-')));
 assert(!await cache.match('./assets/audio/miichan-hit.mp3'),'failed optional asset is not mistaken for success');
 await fire('message',{type:'WARM_OFFLINE'});
 const files=vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8')+';[...FILES,...OPTIONAL];',{...ctx,self:{...ctx.self,addEventListener(){}}});
 assert(!requests.some(p=>p.endsWith('-real.glb')),'home install and idle warm-up must not fetch stadium models');
 for(const file of files)assert(await cache.match(file),'complete offline set retains '+file);
 assert(requests.filter(p=>p.endsWith('/miichan-hit.mp3')).length>=2,'optional failure can be retried');
 return {requests:requests.length,files:new Set(files).size};
}
async function historyScenario(){
 const list=JSON.parse(fs.readFileSync('dist/release-history-v383.json'));let fetches=0,failed=true,resolveFetch;
 const context={fetch:()=>{fetches++;return new Promise(r=>{resolveFetch=()=>r({ok:!failed,json:async()=>list});});},NightballMessages:{}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('dist/release-notes.js','utf8'),context);
 assert.equal(fetches,0,'history is not fetched during home initialization');
 const a=context.NightReleaseHistory.load(),b=context.NightReleaseHistory.load();assert.equal(a,b);assert.equal(fetches,1);resolveFetch();await assert.rejects(a);
 failed=false;const retry=context.NightReleaseHistory.load();assert.equal(fetches,2);resolveFetch();assert.equal((await retry).length,list.length);
 assert.equal(await context.NightReleaseHistory.load(),list,'successful history is shared');
 const rows=[...context.NightballReleases,...list];assert.equal(new Set(rows.map(x=>x.version)).size,rows.length);
 for(const row of rows)for(const text of ['v'+row.version+' '+row.title,row.detail,...row.items])assert(context.NightballMessages[text]?.every(Boolean),'history translation remains registered');
 return {versions:rows.length};
}
Promise.all([workerScenario(),historyScenario()]).then(result=>console.log('PASS critical worker cache, idle complete offline set, pause/retry/shared task, unrelated cache preservation; complete lazy history',result)).catch(error=>{console.error(error);process.exitCode=1;});
