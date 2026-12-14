// Assert the exact current cache keys instead of an obsolete v193 URL.
// A stale service worker can otherwise ship an old save parser with a new UI.
const assert=require('node:assert/strict');
module.exports=function currentPins(index,sw){
 const release=Number(sw.match(/const CACHE=['"]nightball-v(\d+)-/)?.[1]);
 assert.ok(release>=397,'current NIGHTBALL cache version');
 const paths=['pennant.js','game.js','app.js','style.css'];
 if(release>=398)paths.push('pennant-hub.js','pennant-frontoffice.js','pennant-hub.css','pennant-frontoffice.css');
 for(const file of paths){
  const key='./'+file+'?v=';
  const pinned=[...index.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(m=>m[1]).filter(x=>x.startsWith(key));
  assert.equal(pinned.length,1,'one pinned resource: '+file);
  const v=Number(pinned[0].slice(key.length));
  const min=file==='style.css'?260:file==='pennant.js'&&release===397?323:Math.min(release,398);
  assert(Number.isInteger(v)&&v>=min&&v<=release,file+' uses a current version');
  const entries=[...sw.matchAll(/["'](\.\/[^"']+)["']/g)].map(m=>m[1]).filter(x=>x.startsWith(key));
  assert.deepEqual(entries,pinned,'cache contains the same pin, no stale copy: '+file);
 }
};
