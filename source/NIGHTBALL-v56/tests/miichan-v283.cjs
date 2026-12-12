// Independent Seibu-based custom mascot and both dedicated parks.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),ctx=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,structuredClone,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))}});
ctx.window=ctx;
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','league-editor','share-codes','festival','derby','game','squad','online-derby'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const {NightCustomTeams:T,NightStadium:S,NightTeams:teams,NightGame:G,NightPlayers:P,NightUniforms:U,NightShare:share}=ctx;
const mie=T.get(T.MIE_ID),mochi=T.get(T.DEFAULT_ID),seibu=teams.get('npb-l'),samsung=teams.get('kbo-ss');
const original=JSON.stringify(seibu),old=JSON.stringify(mochi);
assert.equal(mie.name,'まいにちみーちゃん');assert.equal(mie.customModel,'mie');assert.equal(mie.uniformBaseId,'npb-l');assert.equal(mie.logo,S.MIE_LOGO);assert.equal(mie.scoreMark,null);assert.equal(mie.park,S.MIE_FACE_ID);
assert(teams.matchTeams.includes(mie)&&teams.playable.includes(mie));assert(!teams.npb.some(c=>c.custom));
function roster(c,base,name){
 for(const k of ['batters','pitchers']){
  assert.equal(c[k].length,base[k].length);
  for(let i=0;i<c[k].length;i++){
   const a=c[k][i],b=base[k][i];assert.equal(a.name,name);assert.equal(a.no,b.no);assert.equal(a.pos,b.pos);assert.equal(a.sourcePlayerId,b.id);assert.equal(a.id,c.id+'/'+b.id);assert.equal(a.teamId,c.id);
   for(const key of T.fields[k==='pitchers'?'p':'b'])assert.equal(a[key],b[key]);
   if(k==='pitchers')assert.equal(JSON.stringify(a.pitches),JSON.stringify(b.pitches));
  }
 }
 assert(c.startingOrder.every(id=>c.batters.some(p=>p.id===id)));
 assert.equal(P.defaultPitcherIndex(c),P.defaultPitcherIndex(base));
}
roster(mie,seibu,'みーちゃん');roster(mochi,samsung,'もちにゃみ');
assert.notEqual(U.defaultKit(mie,'home').shirt,U.defaultKit(mie,'away').shirt);assert.equal(U.defaultKit(mie,'home').cap,'#e49ab9');
const def=T.wire(mie);assert.equal(def.baseId,'npb-l');assert(!T.validate({...def,baseId:'kbo-ss'}));
const edited={...def,edits:{[seibu.batters[0].id]:{name:'みーちゃん1号',power:91},[samsung.batters[0].id]:{power:99}}};
const remote=T.receive(mie.id,edited);assert.equal(remote.batters[0].power,91);assert.equal(remote.batters[0].name,'みーちゃん1号');assert.equal(Object.keys(remote.customDefinition.edits).length,1);
assert.equal(T.get(mie.id),mie);assert.equal(JSON.stringify(seibu),original);
const copy=T.create(edited);assert.equal(copy.uniformBaseId,'npb-l');assert.equal(copy.batters[0].power,91);
const imported=share.importCode(share.encodeTeam(def),undefined,'team');assert(imported.ok);roster(imported.item,seibu,'みーちゃん');
T.refresh();assert.equal(JSON.stringify(T.get(T.DEFAULT_ID)),old);
const league=ctx.NightLeague.upsert({name:'猫リーグ',clubIds:[mie.id,mochi.id,'npb-l','kbo-ss'],gamesPerOpponent:1});assert(league);
const g=new G('match','standard',()=>{},{homeTeamId:mie.id,awayTeamId:mochi.id,park:S.MIE_FACE_ID,innings:3});
assert(g.lineups.home.every(p=>p.name==='みーちゃん'));assert(g.lineups.away.every(p=>p.name==='もちにゃみ'));assert.equal(g.park.id,S.MIE_FACE_ID);assert.equal(G.restore(g.snapshot(),()=>{}).teams.home.id,mie.id);
for(const festival of [null,{kind:'target',form:'solo'}]){
 const derby=new G('derby','standard',()=>{},{homeTeamId:mie.id,awayTeamId:mochi.id,practiceBatter:mie.batters[0].id,park:S.MIE_LOGOS_ID,derby:{enhanced:true,mode:'record',festival}});
 assert.equal(derby.batter.name,'みーちゃん');assert.equal(derby.park.id,S.MIE_LOGOS_ID);
 if(festival)assert(derby.derby.festival);
}
const face=P.parks.find(p=>p.id===S.MIE_FACE_ID),logos=P.parks.find(p=>p.id===S.MIE_LOGOS_ID),near=(a,b)=>Math.abs(a-b)<1e-6;
assert(face.preset&&logos.preset);assert.deepEqual(S.outline(face),S.outline(logos));assert.equal(S.artLayout(face).decals[0].src,S.MIE_FACE_ART);assert.equal(S.artLayout(logos).decals.length,3);assert(S.artLayout(logos).decals.every(d=>d.src===S.MIE_LOGO));
for(const p of [face,logos]){
 assert.equal(p.capacity,30000);assert.deepEqual(S.outline(S.makePark(JSON.parse(JSON.stringify(p.customSpec)),p.id)),S.outline(p));
 for(const [a,r] of [[-Math.PI/4,98],[-Math.PI/8,145],[0,117],[Math.PI/8,145],[Math.PI/4,98]]){
  assert(near(P.wallDistance(p,a),r));assert.equal(P.fenceHeight(p,a),3);
  const shot=(d,z)=>{const game=new G('match','standard',()=>{},{park:p.id,parkDefinition:p,weather:'clear',wind:0,manualRunning:false});game.half='bottom';game.startField(42,30,a,false,true,{quality:1,side:0});game.field.foul=false;Object.assign(game.field.ball,{x:Math.sin(a)*d,y:Math.cos(a)*d,z,vx:0,vy:0,vz:0,bounces:0});game.updateField(1/120);return game.field;};
  assert(!shot(r-2,8).overFence);assert(shot(r+1,8).overFence);assert(shot(r+1,1).wallHit);
 }
}
const sharePark=share.importCode(share.exportPark(face.id),undefined,'park');assert(sharePark.ok);assert.equal(sharePark.item.customSpec.fieldArt,'mie-face');
(async()=>{
 const {mochiHeadGeometry,mochiSurfaces,mochiExpression}=await import('../dist/mochi-model.js');
 const geo=mochiHeadGeometry(88,28,'mie');geo.computeBoundingBox();const b=geo.boundingBox;assert((b.max.z-b.min.z)/(b.max.x-b.min.x)>.72);
 const edges=new Map(),ix=geo.index.array;for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join('/');edges.set(k,(edges.get(k)||0)+1);}
 assert([...edges.values()].every(v=>v===2));assert(geo.attributes.normal.getZ(0)>.95);assert(mochiSurfaces(88,28,'mie').every(a=>a.attributes.position.count>1000));
 Object.assign(globalThis,{window:globalThis,NightGame:G,NightTeams:teams,NightPlayers:P,NightUniforms:U,NightStadium:S,NightCustomTeams:T,devicePixelRatio:1});
 const gradient={addColorStop(){}},context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 const canvas=()=>({width:320,height:360,clientWidth:320,clientHeight:360,dataset:{},style:{},addEventListener(){},getContext:t=>t==='2d'?context:null});
 globalThis.document={createElement:canvas};globalThis.Path2D=class {};
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/mochi-face.js','utf8'));
 const {UniformPreview}=await import('../dist/stadium3d.js'),{buildCustomPark}=await import('../dist/custom-park3d.js'),THREE=await import('../dist/vendor/three.module.min.js');
 let preview;const error=console.error;try{console.error=()=>{};preview=new UniformPreview(canvas());}finally{console.error=error;}
 const r=preview.r;
 for(const angle of [0,45,90,180])preview.update(mie,'home',null,'pitcher',angle);
 const actor=preview.players.pitcher;assert(actor.isMie&&actor.mochiParts.tail.visible&&actor.mochiParts.rear.visible);
 const faceMaterial=actor.mochiParts.face.material;
 mochiExpression(r,actor,'happy');assert.equal(actor.mochiParts.face.material,faceMaterial);
 for(const form of T.MIE_FORMS){
  preview.update(mie,'home',null,'pitcher',45,18,form);
  assert.equal(actor.mochiParts.face.material,r.mieAssets.face[form]);
 }
 r.animatePlayer(actor,0,0,0,1450,true);assert.notEqual(actor.mochiParts.tail.rotation.y,0);
 r.stylePlayer(actor,'away',21,mochi);assert(actor.isMochi&&!actor.isMie&&!actor.mochiParts.tail.visible&&actor.mochiParts.face.geometry===r.mochiAssets.parts[0]);
 r.stylePlayer(actor,'home',21,seibu);assert(!actor.isMochi&&!actor.mochiParts.model.visible&&actor.legs.every(l=>l.visible));
 r.stylePlayer(actor,'away',21,mie);assert(actor.isMie&&actor.mochiParts.tail.visible);
 for(const park of [face,logos]){
  const group=new THREE.Group();buildCustomPark(group,park,{preview:true});const atlas=group.getObjectByName('mochi turf atlas');assert(atlas.material.map.image.width===1024);
  const poles=group.children.filter(m=>m.name==='foul pole');assert.equal(poles.length,2);for(const pole of poles){assert(near(Math.hypot(pole.position.x,pole.position.z),98));assert(near(Math.abs(pole.position.x),pole.position.z));}
 }
 const sw=fs.readFileSync(__dirname+'/../dist/sw.js','utf8');for(const p of [S.MIE_LOGO,S.MIE_FACE_ART]){assert(sw.includes(p));assert(fs.existsSync(__dirname+'/../dist/'+p));}
 console.log('PASS v283: independent Seibu roster, old team preservation, shared/remote data, match/restore, league, derby/festival, parks, physics, foul poles, 3D model, fixed face forms/tail, model switching and assets');
})().catch(e=>{console.error(e);process.exitCode=1;});
