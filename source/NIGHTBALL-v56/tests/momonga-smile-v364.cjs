const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
globalThis.Path2D=class{constructor(d=''){this.d=d;}};
vm.runInThisContext(read('mochi-face.js'));
const F=NightMomongaFace;
function record(expr,body=false){
 const calls=[],c=new Proxy({},{
  get(t,k){if(k in t)return t[k];return (...args)=>{calls.push({k,args:args.map(a=>a instanceof Path2D?a.d:a),fill:t.fillStyle,stroke:t.strokeStyle});};},
  set(t,k,v){t[k]=v;return true;}
 });
 if(body)F.drawBody(c,expr,{},1);else F.draw(c,expr,false);
 return calls;
}
const happy=record('happy'),ell=(ops,x,y,rx,ry)=>ops.some(o=>o.k==='ellipse'&&o.args.slice(0,4).join(',')===[x,y,rx,ry].join(','));
const has=(ops,k,d)=>ops.some(o=>o.k===k&&o.args[0]===d);
const mouth='M277 361 Q285 365 292 359 Q296 356 296 350 Q298 359 304 360 Q311 363 317 358 M291 380 Q297 383 303 379';
const old='M266 358 Q279 368 295 361 Q311 368 324 357 Q322 389 295 391 Q269 387 266 358Z';
for(const x of [207,378]){
 assert(ell(happy,x,317,44,36));assert(ell(happy,x,307,29,19));
 assert(happy.some(o=>o.k==='fill'&&o.fill===F.WHITE&&String(o.args[0]).startsWith('M'+(x-27)+' 334')));
 assert(!happy.some(o=>o.k==='stroke'&&String(o.args[0]).includes('Q'+x+' 281')));
}
assert(ell(happy,296,318,28,26));
for(const x of [142,438])assert(ell(happy,x,369,44,29));
assert.equal(happy.filter(o=>o.k==='stroke'&&String(o.args[0]).endsWith('q-3 8 -4 17')).length,8);
assert(has(happy,'stroke',mouth));assert(!has(happy,'fill',old)&&!has(happy,'stroke',old));
assert(has(record('happy',true),'stroke',mouth),'2D body must use the same mouth');
for(const expr of ['neutral','blink','sad','worried','peace','victory-smile','cry','rear']){
 const ops=record(expr);assert(!has(ops,'stroke',mouth),expr);
 assert(!ell(ops,207,317,44,36),expr);
}
assert(has(record('victory-smile'),'stroke','M171 330 Q190 306 234 305'));
assert(has(record('blink'),'stroke','M173 321 Q207 326 241 318'));
assert(ell(record('neutral'),207,317,42,28));
assert(read('momonga-model.js').includes("NightMomongaFace.draw(c,e,outline)"));
assert(read('starting-lineup.js').includes("NightMomongaFace.drawBody(ctx,expr,kit,p.no)"));
for(const n of ['index.html','sw.js'])assert(read(n).includes('mochi-face.js?v=364'));
console.log('PASS v364: Momonga normal smile has open reflective eyes, closed mouth, blush, shared 2D/3D drawing and isolated expression scope');
