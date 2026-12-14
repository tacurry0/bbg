'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
global.window=global;
for(const name of ['ratings-data','players','pro-parks','stadium-data-ultra','stadium-editor','share-codes','stadium-layout-ultra'])require('../dist/'+name+'.js');
const D=NightStadiumData,L=NightStadiumLayout,S=NightStadium;
const storage=()=>{
 const map=new Map();
 return {map,getItem(k){return map.get(k)??null;},setItem(k,v){map.set(k,String(v));},removeItem(k){map.delete(k);}};
};
const eq=(p,q)=>{
 assert.equal(p.theme,q.theme);assert.deepEqual(p.roofProfile,q.roofProfile);
 for(let j=-96;j<=96;j++){
  const a=Math.PI*j/384;
  assert.equal(NightPlayers.wallDistance(p,a),NightPlayers.wallDistance(q,a));
  assert.equal(NightPlayers.fenceHeight(p,a),NightPlayers.fenceHeight(q,a));
 }
 if(S.mochi(p)){
  assert.deepEqual(S.foulOutline(p),S.foulOutline(q));
  assert.deepEqual(S.artLayout(p),S.artLayout(q));
 }
};
(async()=>{
 const s=storage(),dest=storage();
 const classic=S.effectiveSpecs(s);
 assert.equal(classic.length,8);
 for(const p of classic){
  const code=NightShare.encodePark(p);
  assert(code.startsWith('NB1.PARK.'));
  const decoded=D.decode(code),spec=D.save({...decoded.spec,name:p.name+' 2'},{storage:s});
  assert.notEqual(spec.id,p.id);
  const next=NightShare.importCode(D.share(spec),dest,'park');assert(next.ok,next.error);
  eq(S.makePark(p,p.id),next.item);
 }
 console.log('PASS 8 mascot parks: NB1→rename→NB2→new device, full fair/foul geometry and art positions');
 if(process.env.KIT_DIR){
  let n=0;
  const fixtures=JSON.parse(readFileSync(join(process.env.KIT_DIR,'04_Legacy_Fixtures.json'),'utf8'));
  for(const {code,expected} of fixtures.records){
   const a=storage(),b=storage();
   const source=D.decode(code),first=D.save(source.spec,{storage:a}),legacy=S.makePark(first,first.id);
   const reloaded=S.register(a).find(p=>p.id===first.id);
   const copy=NightShare.importCode(NightShare.exportPark(first.id,a),b,'park');
   assert(copy.ok,copy.error);const again=NightShare.importCode(code,b,'park');
   assert(again.ok&&again.renamed&&again.item.id!==copy.item.id);
   for(const p of [legacy,reloaded,copy.item]){
    eq(legacy,p);assert.equal(p.name,expected.name);assert.equal(p.customSpec.detailShape,expected.detailShape);
    for(const [angle,r,h] of expected.profile){
     assert(Math.abs(NightPlayers.wallDistance(p,angle*Math.PI/180)-r)<1e-5);
     assert(Math.abs(NightPlayers.fenceHeight(p,angle*Math.PI/180)-h)<1e-5);n++;
    }
   }
  }
  assert.equal(n,396);console.log('PASS 396 fixture checks with v397 workspace loaded');
 }
 const fields=Object.keys(S.clampSpec());assert.equal(fields.length,69); // 67 entries plus name and detailShape.
 for(const {id} of L.templates){
  const seed=L.template(id);
  const variants=L.variants(seed);assert.equal(variants.length,3);
  for(const variant of [seed,...variants]){
   const st=storage(),saved=D.save(variant,{storage:st});
   const text=st.getItem(S.KEY),reload=D.list(st)[0];
   assert.equal(st.getItem(S.KEY),text);
   const code=NightShare.exportPark(saved.id,st);assert(code.startsWith('NB2.PARK.'));
   const imp=NightShare.importCode(code,dest,'park');
   assert(imp.ok,imp.error);
   eq(S.makePark(variant,saved.id),imp.item);
   for(const k of fields)assert.equal(reload[k],variant[k],k);
   assert.deepEqual(D.decode(code).spec,variant);
   const packet=D.online(reload);assert(!JSON.stringify(packet).includes(saved.id));
   eq(imp.item,S.makePark(D.fromOnline(packet),saved.id));
   for(const bad of [{parkProtocol:2},{center:99},{parkCheck:'no'},{ultra:{v:999}},{left:400}, {wallHeight:{}}])assert.throws(()=>D.fromOnline({...packet,...bad}));
  }
 }
 console.log('PASS 6 templates + 18 generated choices × 67 base fields, extended metadata, checked online manifest');
 const harbor=L.suggest(L.template('harbor'));
 const src=storage();
 const saved=D.save(harbor,{storage:src});
 const changed=D.save({...saved,name:'別の画面から更新'},{storage:src});
 assert.throws(()=>D.save(saved,{storage:src}),/別の画面/);
 const second=D.save(changed,{asNew:true,storage:src});
 assert.notEqual(second.id,saved.id);assert(second.name.includes('(2)'));
 assert.equal(D.history(saved.id,src).name,saved.name);
 const restored=D.restore(saved.id,src);
 assert.equal(restored.name,saved.name);
 assert(D.remove(second.id,src));assert.equal(D.list(src).length,1);
 const before=Object.fromEntries(src.map);
 const failure={...src,setItem(k,v){if(k===S.KEY)throw Error('quota');src.setItem(k,v);}};
 assert.throws(()=>D.save({...restored,left:93},{storage:failure}),/保存/);
 assert.throws(()=>D.remove(saved.id,failure),/保存/);
 assert.equal(S.upsert({...saved,left:94},failure),null);
 assert.equal(S.remove(saved.id,failure),null);
 assert.equal(NightShare.importCode(D.share(saved),failure,'park').ok,false);
 assert.throws(()=>D.restoreBackup({app:'nightball',version:1,data:{'nightball.other':'temporary',[S.KEY]:'[]'}},failure));
 assert.deepEqual(Object.fromEntries(src.map),before);
 const deny={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
 assert.throws(()=>D.save(harbor,{storage:deny}));assert.throws(()=>D.draft({spec:harbor},deny));assert.throws(()=>D.recover(deny));
 const invalid=storage();
 for(const text of ['[','null','{}',JSON.stringify([{id:'tokyo-dome'}]),JSON.stringify([{...saved,ultra:{v:4}}]),JSON.stringify([saved,saved])]){
  invalid.setItem(S.KEY,text);S.register(invalid);
  assert.throws(()=>D.save(harbor,{storage:invalid}));
  assert.equal(S.upsert(harbor,invalid),null);assert.equal(invalid.getItem(S.KEY),text);
 }
 console.log('PASS cross-tab conflict, clone, previous revision, delete, quota and permission denial, unreadable source, multi-key rollback');
 const base=L.template('local'),hist=L.history(base);
 hist.commit(harbor);hist.commit(L.edit(harbor,{height0:9}));hist.undo();
 const state={spec:hist.current,history:hist.serialize(),panel:'shape',view:'pitch',cam:{angle:34,zoom:.8,elev:1},pending:{key:'height0',value:'2.'},zone:'rf',dirty:true};
 D.draft(state,src);const {updatedAt,...got}=D.recover(src);
 assert(updatedAt);assert.deepEqual(got,state);assert.deepEqual(L.history(got.spec,got.history).redo().height0,9);
 const held=D.recover(src);assert.throws(()=>D.draft({...state,view:'new'},{...src,setItem(){throw Error('quota');}}));
 assert.deepEqual(D.recover(src),held);
 const target=L.lock(L.template('dome'),'seatColor');target.ultra.ads={mode:'team',faces:{'lf:0':{lock:true,text:'保護'}}};
 harbor.ultra.ads={mode:'custom',faces:{'lf:0':{text:'差し替え'},'lc:0':{text:'左中間'}}};
 harbor.ultra.events={preset:'festive',hr:{track:'su-'+'c'.repeat(64)}};
 for(const part of ['colors','stands','ads','facilities']){
  const code=D.share(harbor,part),packet=D.decode(code);
  assert.equal(packet.part,part);assert(!packet.spec.name);assert(!packet.spec.left);
  assert(!NightShare.importCode(code,dest,'park').ok);
  const applied=D.applyPart(target,packet);
  assert.equal(applied.seatColor,target.seatColor);assert.equal(applied.left,target.left);
  assert.equal(applied.ultra.ads.faces['lf:0'].text,'保護');
  if(part==='ads')assert.equal(applied.ultra.ads.faces['lc:0'].text,'左中間');
  if(part==='stands')assert.equal(applied.standRows,harbor.standRows);
  if(part==='colors')assert.equal(applied.wallColor,harbor.wallColor);
  if(part==='facilities')assert.equal(applied.ultra.events.hr.track,harbor.ultra.events.hr.track);
  else assert(!JSON.stringify(packet).includes('su-'));
  D.savePart(harbor,part,'部品 '+part,src);assert.deepEqual(D.copies(part,src)[0].spec,packet.spec);
  const file=await D.exportFile(harbor,[],part);
  assert.deepEqual((await D.importFile(file)).spec,packet.spec);
 }
 const backup={app:'nightball',version:1,data:Object.fromEntries(src.map)},other=storage();
 D.restoreBackup(backup,other);assert.deepEqual(Object.fromEntries(other.map),Object.fromEntries(src.map));
 assert.deepEqual(D.copies(null,other),D.copies(null,src));assert.deepEqual(D.recover(other),D.recover(src));
 D.removePart(D.copies(null,other)[0].updatedAt,other);assert.equal(D.copies(null,other).length,3);
 D.discardDraft(other);assert.equal(D.recover(other),null);
 console.log('PASS pending input, camera, undo+redo, part packets, face locks, part files, source backup → fresh store');
 const code=D.share(harbor);
 for(const bad of [code.slice(0,-4),code+'A','NB2.PARK.bad','NB4.PARK.xyz','NB1.LEAGUE.abc','NB2.TEAM.abc',null,{},'x'.repeat(20001)])assert.throws(()=>D.decode(bad));
 for(const bad of [{v:9},{v:1,brand:{mark:'https://example.invalid'}},{v:1,ads:{image:'data:text/html,invalid'}},{v:1,other:'unknown'},{v:1,ads:{image:'C:\\local\\img.png'}}])assert.throws(()=>D.share({...harbor,ultra:bad}));
 for(const invalid of [{terraces:{left:{depth:5,dist:[8],heights:[1]}}},{sections:{cf:{rows:99}}},{landscape:{distance:'oops'}},{ads:{image:'not-an-asset'}},{sections:{cf:{slope:47}}}])assert.throws(()=>D.share({...harbor,ultra:{v:1,...invalid}}));
 const large=L.template('harbor');
 let boundary=null;
 for(let i=0;i<500;i++){
  const k='ads.faces.public'+i+'.field';
  large.ultra.locks[k]=true;
  const size=Buffer.byteLength(await (await D.exportFile(large)).text());
  if(size<14900)continue;
  for(let n=1;n<=38;n++){
   large.name='x'.repeat(n);
   try{const candidate=D.share(large);if(candidate.length===20000){boundary=candidate;break;}}catch{break;}
  }
  if(boundary)break;
 }
 assert(boundary);assert.deepEqual(D.decode(boundary).spec,large);assert.throws(()=>D.decode(boundary+'X'),/20,000/);
 large.name+='A';assert.throws(()=>D.share(large),/ファイル/);
 assert.equal(NightShare.encodePark(large),null);
 assert.deepEqual((await D.importFile(await D.exportFile(large))).spec,large);
 console.log('PASS unknown/malformed, malicious URLs and local paths, exactly 20,000 characters, 20,001 rejected and full file fallback');
})().catch(e=>{console.error(e);process.exitCode=1;});
