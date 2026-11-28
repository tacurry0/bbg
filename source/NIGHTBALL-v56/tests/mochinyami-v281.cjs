const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),ctx=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,structuredClone,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))}});
ctx.window=ctx;
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','league-editor','share-codes','festival','derby','game','squad','online-derby'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const T=ctx.NightCustomTeams,base=ctx.NightTeams.get('kbo-ss'),club=T.get(T.DEFAULT_ID);
function assertRoster(c){
 const a=[...c.batters,...c.pitchers],b=[...base.batters,...base.pitchers];
 assert.equal(a.length,b.length);assert.equal(new Set(a.map(p=>p.id)).size,a.length);
 for(let i=0;i<a.length;i++){
  const p=a[i],q=b[i];assert.equal(p.name,'もちにゃみ');assert.equal(p.romanizedName,'Mochinyami');assert.notEqual(q.name,p.name);assert.equal(p.sourcePlayerId,q.id);assert.equal(p.no,q.no);assert.equal(p.pos,q.pos);
  for(const k of T.fields[q.pos==='P'?'p':'b'])assert.equal(p[k],q[k]);
 }
}
assertRoster(club);
const def=T.wire(club);assert.equal(Object.keys(def.edits).length,0);
const p=base.batters[0],legacy={...def,edits:{[p.id]:{name:'旧選手名',power:87}}};delete legacy.nameRevision;
data.set(T.KEY,JSON.stringify([legacy]));T.refresh();const migrated=T.get(T.DEFAULT_ID);
assert.equal(migrated.batters[0].name,'もちにゃみ');assert.equal(migrated.batters[0].power,87);
assert.equal(T.upsert({...T.wire(migrated),edits:{[p.id]:{name:'新しい名前',power:87}}}).batters[0].name,'新しい名前');
T.reset(T.DEFAULT_ID);assertRoster(T.get(T.DEFAULT_ID));
assertRoster(T.receive(club.id,T.wire(club)));
const share=ctx.NightShare.importCode(ctx.NightShare.encodeTeam(def),undefined,'team');assert(share.ok);assertRoster(share.item);
const g=new ctx.NightGame('match','standard',()=>{},{homeTeamId:club.id,awayTeamId:'kbo-ss',innings:3});
assert(g.lineups.home.every(p=>p.name==='もちにゃみ'));assert.equal(new Set(g.lineups.home.map(p=>p.id)).size,9);
assert.equal(ctx.NightGame.restore(g.snapshot(),()=>{}).lineups.home[0].name,'もちにゃみ');
const hr=new ctx.NightGame('derby','standard',()=>{},{homeTeamId:club.id,awayTeamId:'foxes',practiceBatter:club.batters[0].id,derby:{enhanced:true,mode:'record'}});
assert.equal(hr.batter.name,'もちにゃみ');
(async()=>{
 const {mochiHeadGeometry,mochiSurfaces}=await import('../dist/mochi-model.js');
 const geo=mochiHeadGeometry();geo.computeBoundingBox();const b=geo.boundingBox,depth=b.max.z-b.min.z,width=b.max.x-b.min.x;
 assert(depth/width>.78&&depth/width<.95);assert(b.max.y-b.min.y>1.4);
 // One watertight surface, no neck seam or open ends.
 const edges=new Map(),ix=geo.index.array;
 for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join('/');edges.set(k,(edges.get(k)||0)+1);}
 assert([...edges.values()].every(v=>v===2));assert(geo.attributes.normal.getZ(0)>.95);assert(geo.attributes.normal.getZ(geo.attributes.normal.count-1)<-.95);
 const [front,rear,shirt]=mochiSurfaces();assert(front.attributes.position.count>1000&&rear.attributes.position.count>1000&&shirt.attributes.position.count>1000);
 for(const [part,sign] of [[front,1],[rear,-1]])for(let i=0;i<part.attributes.position.count;i++){
  const p=part.attributes.position,u=part.attributes.uv;
  assert(sign*p.getZ(i)>=-1e-6);assert(p.getY(i)>=.65-1e-6);
  // Both hemispheres project from identical local X and Y. Rear is not
  // a mirrored second cat patch, but the opposite view of the same coat.
  assert(Math.abs(u.getX(i)-(.5-p.getX(i)/(.00285*512)))<1e-6);
 }
 // Exercise the real preview/player factory, kit updates and animated
 // pose mapping through the same Canvas3D fallback used by older phones.
 Object.assign(globalThis,{window:globalThis,NightGame:ctx.NightGame,NightTeams:ctx.NightTeams,NightPlayers:ctx.NightPlayers,NightUniforms:ctx.NightUniforms,devicePixelRatio:1});
 const gradient={addColorStop(){}},context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 const canvas=()=>({width:320,height:360,clientWidth:320,clientHeight:360,dataset:{},style:{},addEventListener(){},getContext:t=>t==='2d'?context:null});
 globalThis.document={createElement:canvas};globalThis.Path2D=class {};
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/mochi-face.js','utf8'));
 const {UniformPreview}=await import('../dist/stadium3d.js');
 const old=console.error;let preview;try{console.error=()=>{};preview=new UniformPreview(canvas());}finally{console.error=old;}
 const r=preview.r;
 for(const angle of [0,45,90,135,180])preview.update(club,'home',null,'pitcher',angle);
 const pitcher=preview.players.pitcher;
 assert(pitcher.isMochi&&pitcher.mochiParts.face.visible&&pitcher.mochiParts.rear.visible);
 assert(!pitcher.legs.some(l=>l.visible)&&!pitcher.head.children.some(o=>o.visible));
 assert(pitcher.mochiParts.rear.material.isMeshStandardMaterial);
 pitcher.throwHand='R';pitcher.pitchForm='overhand';pitcher.releaseProgress=0;pitcher.fromSet=false;
 r.animatePlayer(pitcher,0,18.4,Math.PI,0,false,1);
 const form=ctx.NightGame.PITCH_FORMS.overhand;
 assert(Math.abs(pitcher.hands[1].position.x-form.x/2)<1e-8);assert(Math.abs(pitcher.hands[1].position.y-form.h/2)<1e-8);assert.equal(pitcher.hands[1].position.z,.30);
 preview.update(club,'away',null,'batter',45);const batter=preview.players.batter;
 batter.batHand='R';batter.batForm=ctx.NightGame.battingForm(club.batters[0]);batter.swingActive=true;
 r.animatePlayer(batter,0,0,0,100,false,.3);
 for(const hand of batter.hands)assert(hand.position.distanceTo(batter.bat.position)<.2);
 const previous=batter.mochiParts.torso.material.map;r.stylePlayer(batter,'away',club.batters[0].no,club);
 assert.notEqual(batter.mochiParts.torso.material.map,previous);assert.equal(batter.mochiParts.torso.material.map,batter.torsoMat.map);
 r.stylePlayer(batter,'home',18,base);assert(!batter.isMochi&&!batter.mochiParts.model.visible);assert(batter.legs.every(l=>l.visible)&&batter.head.children.some(o=>o.visible));
 r.stylePlayer(batter,'home',18,club);assert(batter.isMochi&&batter.mochiParts.model.visible&&!batter.legs.some(l=>l.visible));
 console.log('PASS v281: roster names, IDs, abilities, jersey numbers, old saves, edits, online wire, shared teams, match/restore/derby, watertight sculpt and continuous rear UVs');
})().catch(e=>{console.error(e);process.exitCode=1;});
