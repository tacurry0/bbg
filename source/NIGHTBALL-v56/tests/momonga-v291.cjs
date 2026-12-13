const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),ctx=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,structuredClone,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))}});
ctx.window=ctx;
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','league-editor','share-codes','festival','derby','variety','game','squad','online-derby'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const {NightCustomTeams:T,NightStadium:S,NightTeams:teams,NightGame:G,NightPlayers:P,NightUniforms:U,NightShare:share}=ctx;
const momo=T.get(T.MOMONGA_ID),giants=teams.get('npb-g'),mie=T.get(T.MIE_ID),mochi=T.get(T.DEFAULT_ID);
const original=JSON.stringify(giants),old=[JSON.stringify(mie),JSON.stringify(mochi)];
assert.equal(momo.id,'custom-team-momonga');assert.equal(momo.name,'モモンガ');assert.equal(momo.short,'モモンガ');
assert.equal(momo.uniformBaseId,'npb-g');assert.equal(momo.customModel,'momonga');assert.equal(momo.park,S.MOMONGA_FACE_ID);assert.equal(momo.scoreMark,null);assert(momo.logo.endsWith('/momonga.webp'));
assert(teams.matchTeams.includes(momo)&&teams.playable.includes(momo));assert(!teams.npb.some(c=>c.custom));
for(const k of ['batters','pitchers']){
 assert.equal(momo[k].length,giants[k].length);
 assert.equal(new Set(momo[k].map(p=>p.id)).size,momo[k].length);
 for(let i=0;i<momo[k].length;i++){
  const a=momo[k][i],b=giants[k][i];assert.equal(a.name,'モモンガ');assert.equal(a.romanizedName,'Momonga');assert.equal(a.id,momo.id+'/'+b.id);assert.equal(a.sourcePlayerId,b.id);
  for(const key of ['no','pos','hand','throwHand',...T.fields[k==='pitchers'?'p':'b']])assert.equal(a[key],b[key]);
  if(k==='pitchers')assert.equal(JSON.stringify(a.pitches),JSON.stringify(b.pitches));
 }
}
assert.deepEqual(Array.from(momo.startingOrder),Array.from(giants.startingOrder,x=>momo.id+'/'+x));
assert.equal(P.defaultPitcherIndex(momo),P.defaultPitcherIndex(giants));
assert.notEqual(U.defaultKit(momo,'home').shirt,U.defaultKit(momo,'away').shirt);
const def=T.wire(momo);assert.equal(def.baseId,'npb-g');assert(!T.validate({...def,baseId:'npb-l'}));
const edited={...def,edits:{[giants.batters[0].id]:{power:91},[mie.batters[0].sourcePlayerId]:{power:99}}};
const remote=T.receive(momo.id,edited);assert.equal(remote.batters[0].power,91);assert.equal(remote.customModel,'momonga');assert.equal(Object.keys(remote.customDefinition.edits).length,1);
assert.equal(T.get(momo.id),momo);
const imported=share.importCode(share.encodeTeam(def),undefined,'team');assert(imported.ok);assert.equal(imported.item.customModel,'momonga');
assert(imported.item.batters.every(p=>p.name==='モモンガ'));T.refresh();
assert.equal(JSON.stringify(giants),original);assert.deepEqual([JSON.stringify(T.get(T.MIE_ID)),JSON.stringify(T.get(T.DEFAULT_ID))],old);
const league=ctx.NightLeague.upsert({name:'モモンガリーグ',clubIds:[momo.id,mie.id,mochi.id,'npb-g'],gamesPerOpponent:1});assert(league);
for(const opts of [{},{variety:{mode:'free'}}]){
 const g=new G('match','standard',()=>{},{homeTeamId:momo.id,awayTeamId:mie.id,park:momo.park,innings:3,...opts});
 assert(g.lineups.home.every(p=>p.name==='モモンガ'));assert.equal(g.teams.home.customModel,'momonga');
 assert.equal(G.restore(g.snapshot(),()=>{}).teams.home.id,momo.id);
}
for(const festival of [null,{kind:'target',form:'solo'}]){
 const g=new G('derby','standard',()=>{},{homeTeamId:momo.id,awayTeamId:mie.id,practiceBatter:momo.batters[0].id,park:momo.park,derby:{enhanced:true,mode:'record',festival}});
 assert.equal(g.batter.name,'モモンガ');if(festival)assert(g.derby.festival);
}
(async()=>{
 Object.assign(globalThis,{window:globalThis,NightGame:G,NightTeams:teams,NightPlayers:P,NightUniforms:U,NightStadium:S,devicePixelRatio:1});
 const gradient={addColorStop(){}},context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 const canvas=()=>({width:320,height:360,clientWidth:320,clientHeight:360,dataset:{},style:{},addEventListener(){},getContext:t=>t==='2d'?context:null});
 globalThis.document={createElement:canvas};globalThis.Path2D=class {};
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/mochi-face.js','utf8'));
 const {momongaSculpt}=await import('../dist/momonga-model.js'),{mochiExpression}=await import('../dist/mochi-model.js'),{UniformPreview}=await import('../dist/stadium3d.js');
 for(const [commands,x,y,d] of [[NightMomongaFace.TORSO,296,375,.53],[NightMomongaFace.TAIL,450,285,.31],...NightMomongaFace.EARS.map(e=>[e.outline,e.cx,e.cy,.18])]){
  const {full,front,rear}=momongaSculpt(commands,x,y,d,88,28);full.computeBoundingBox();const b=full.boundingBox;
  assert(b.max.z-b.min.z>=d*1.99);assert(full.attributes.normal.getZ(0)>.95);assert(front.index.count>0&&rear.index.count>0);
  const edges=new Map(),ix=full.index.array;
  for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join('/');edges.set(k,(edges.get(k)||0)+1);}
  assert([...edges.values()].every(v=>v===2),'closed manifold mesh');assert([...full.attributes.normal.array].every(Number.isFinite));
 }
 let preview;const error=console.error;try{console.error=()=>{};preview=new UniformPreview(canvas());}finally{console.error=error;}
 const r=preview.r;
 for(const role of ['pitcher','batter','catcher']){
  for(const angle of [0,45,90,180])preview.update(momo,'home',null,role,angle);
  const p=preview.players[role],m=p.mochiParts;
  assert(p.isMomonga&&p.isMochi&&!p.isMie);assert(m.momonga.root.visible&&m.momonga.tail.visible&&!m.hat.visible&&!m.torso.visible&&!m.face.visible);
  assert(m.momonga.root.getObjectByName('momonga-ear-0'));assert(m.momonga.paws.every(q=>q.visible));assert(p.legs.every(l=>!l.visible));
  mochiExpression(r,p,'happy');assert.equal(m.momonga.face.material,r.momongaAssets.face.happy);
  r.animatePlayer(p,0,0,0,1450,true,.6);assert.notEqual(m.momonga.tail.rotation.y,0);
  for(const h of p.hands)assert(h.position.toArray().every(Number.isFinite));
  r.stylePlayer(p,'home',21,mie);assert(p.isMie&&!p.isMomonga&&!m.momonga.root.visible&&m.hat.visible&&m.tail.visible);
  r.stylePlayer(p,'home',21,mochi);assert(p.isMochi&&!p.isMie&&!p.isMomonga&&!m.tail.visible);
  r.stylePlayer(p,'home',21,giants);assert(!p.isMochi&&!m.model.visible&&m.momonga.paws.every(q=>!q.visible)&&p.legs.every(l=>l.visible));
  r.stylePlayer(p,'away',21,momo);assert(p.isMomonga&&m.momonga.root.visible&&!m.hat.visible);
 }
 // Extra variety fielders use the same actor style and not a simplified human.
 const extra=r.makeVarietyFielder(77);r.stylePlayer(extra,'home',77,momo);assert(extra.isMomonga&&extra.mochiParts.momonga.root.visible);
 const sw=fs.readFileSync(__dirname+'/../dist/sw.js','utf8'),model=fs.readFileSync(__dirname+'/../dist/mochi-model.js','utf8').match(/\.\/momonga-model\.js\?v=\d+/)?.[0];assert(model);for(const file of [model,momo.logo]){assert(sw.includes(file));assert(fs.existsSync(__dirname+'/../dist/'+file.split('?')[0]));}
 console.log('PASS v291: Giants roster, unique IDs, team isolation, wire/share/restore, league, derby/festival, closed body/ears/tail, expressions, all roles, model switching, variety extras and asset cache');
})().catch(e=>{console.error(e);process.exitCode=1;});
