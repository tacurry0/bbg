const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist'),source=f=>fs.readFileSync(path.join(root,f),'utf8'),store=new Map();
Object.assign(global,{window:global,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
for(const file of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','festival','derby','real-board','variety','game','mochi-face'])vm.runInThisContext(source(file+'.js'),{filename:file+'.js'});
const M=NightCustomTeams.get(NightCustomTeams.MOMONGA_ID),O=NightTeams.get('npb-g');
function game({bat='away',mom=true,opts={}}={}){
 const side=bat==='home'?'away':'home',g=new NightGame('match','standard',()=>{},{clubs:{home:side==='home'&&mom?M:O,away:side==='away'&&mom?M:O},weather:'clear',wind:0,manualRunning:false,...opts});
 g.half=bat==='away'?'top':'bottom';g.phase='aim';g.outs=0;g.bases=[false,false,false];g.batFinished=false;return g;
}
function consume(g,kind,runs){
 assert(g.maybeBroadcastCut());assert.equal(g.broadcastCut.kind,kind);assert.equal(g.broadcastCut.side,g.side==='home'?'away':'home');assert.equal(g.broadcastCut.playerId,g.pitcher.id);assert.equal(g.broadcastCut.runs,runs);
 assert(g.endBroadcastCut());assert.equal(g.phase,'result');assert(!g.maybeBroadcastCut(),'no repeat');
}
for(const bat of ['away','home']){
 const g=game({bat});g.bases=[false,false,true];g.baseIds[2]=g.lineups[bat][1].id;g.startField(30,10,0,false);g.finishBall('single');assert.equal(g.battingScore,1);consume(g,'momonga-conceded',1);
 const hr=game({bat});hr.bases=[true,true,true];hr.baseIds=hr.lineups[bat].slice(1,4).map(p=>p.id);hr.startField(40,30,0,false);hr.finishBall('hr');assert.equal(hr.battingScore,4);
 assert(hr.maybeBroadcastCut());assert.equal(hr.broadcastCut.kind,'homer');assert(hr.endBroadcastCut());consume(hr,'momonga-conceded',4);
 const ibb=game({bat});ibb.bases=[true,true,true];ibb.baseIds=ibb.lineups[bat].slice(1,4).map(p=>p.id);assert(ibb.intentionalWalk(true));consume(ibb,'momonga-conceded',1);
 const no=game({bat});no.startField(30,10,0,false);no.finishBall('single');assert(!no.maybeBroadcastCut());
 const other=game({bat,mom:false});other.bases[2]=true;other.baseIds[2]=other.lineups[bat][1].id;other.startField(30,10,0,false);other.finishBall('single');assert(!other.maybeBroadcastCut());
}
{
 const g=game();g.phase='field';g.run();g.run();g.setPhase('result');consume(g,'momonga-conceded',2);
 const no=game();no.phase='field';no._simulatingCareerPlate=true;no.run();no.setPhase('result');assert(!no.maybeBroadcastCut());
 const fast=game();fast.fastForward=true;fast.phase='field';fast.run();fast.setPhase('result');assert(!fast.maybeBroadcastCut());
}
// A confirmed strikeout chooses once, in the event payload, independently
// of gameplay RNG and remains stable across all frames and remote JSON.
{
 const variants=new Set(),counts={peace:0,'victory-smile':0};
 for(let i=0;i<400;i++){
  const g=game();g.conditionSeed='reaction-'+i;
  const choice=g.momongaStrikeoutReaction();variants.add(choice);counts[choice]++;
  assert.equal(g.momongaStrikeoutReaction(),choice);
  if(i<12){
   g.pitch={speed:145};g.strikes=2;g.strike(true);
   const k=g.pitch.strikeCelebration;assert(variants.has(k.momongaReaction)||['peace','victory-smile'].includes(k.momongaReaction));
   assert.equal(JSON.parse(JSON.stringify(k)).momongaReaction,k.momongaReaction);
  }
 }
 assert.equal(variants.size,2);assert(Math.abs(counts.peace/400-.5)<.10);
 const g=game({mom:false});g.pitch={speed:145};g.strikes=2;g.strike(true);assert.equal(g.pitch.strikeCelebration.momongaReaction,undefined);
}
// Build the real Three.js meshes with a minimal canvas implementation. The
// paths are collected to check both new textures without needing GPU CI.
(async()=>{
 const T=await import('../dist/vendor/three.module.min.js'),{buildMomonga,momongaExpression,momongaAssets,animateMomongaForm}=await import('../dist/momonga-model.js');
 const paths=[];global.Path2D=class{constructor(d){this.d=d||'';}};
 global.document={createElement:()=>({width:0,height:0,getContext:()=>({save(){},restore(){},fillRect(){},beginPath(){},ellipse(){},fill(p){if(p?.d)paths.push(p.d);},stroke(p){if(p?.d)paths.push(p.d);}})})};
 const sphere=new T.SphereGeometry(1,12,8);
 const renderer={gl:{isSoftwareRenderer:false},mesh(g,m,parent){const o=new T.Mesh(g,m);parent.add(o);return o;},ellipsoid(parent,scale,pos,material){const o=this.mesh(sphere,material,parent);o.scale.set(...scale);o.position.set(...pos);return o;}};
 const root=new T.Group(),body=new T.Group(),model=new T.Group(),scene=new T.Scene();scene.scale.z=-1;scene.add(root);root.add(body);body.add(model);root.scale.setScalar(2);
 const hands=[new T.Mesh(sphere),new T.Mesh(sphere)],feet=[new T.Mesh(sphere),new T.Mesh(sphere)];
 for(const h of hands){h.scale.set(.089,.096,.086);body.add(h);}
 for(const [i,f] of feet.entries()){f.scale.set(.09,.084,.093);f.position.set(i?.135:-.135,.12,.03);root.add(f);}
 const p={hands,feet,mochiParts:{model}};
 p.mochiParts.momonga=buildMomonga(renderer,p,p.mochiParts);const parts=p.mochiParts.momonga,a=momongaAssets(renderer);parts.root.visible=true;
 assert.notEqual(a.face.peace,a.face.cry);assert.notEqual(a.face.peace,a.face.happy);
 assert.notEqual(a.face.peace,a.face['victory-smile']);assert.notEqual(a.face.happy,a.face['victory-smile']);
 for(const hand of parts.peace){assert(hand.getObjectByName('momonga-peace-palm-front'));assert(hand.getObjectByName('momonga-peace-palm-back'));assert.equal(hand.parent,body);}
 const geo=a.peace.full;geo.computeBoundingBox();assert(geo.boundingBox.max.z-geo.boundingBox.min.z>.17);
 const edges=new Map(),index=geo.index.array;for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){const x=index[i+j],y=index[i+(j+1)%3],k=[Math.min(x,y),Math.max(x,y)].join('/');edges.set(k,(edges.get(k)||0)+1);}
 assert([...edges.values()].every(n=>n===2),'single closed gesture mesh');
 momongaExpression(renderer,p,'peace');assert.equal(parts.face.material,a.face.peace);assert(parts.peace.every(h=>h.visible));assert(parts.paws.slice(0,2).every(h=>!h.visible));
 momongaExpression(renderer,p,'cry');assert.equal(parts.face.material,a.face.cry);assert(parts.peace.every(h=>!h.visible));assert(parts.earRoots.every(e=>e.root.position.y<e.ey));assert(parts.paws.slice(0,2).every(h=>h.visible));
 momongaExpression(renderer,p,'neutral');assert.equal(parts.face.material,a.face.neutral);assert(parts.earRoots.every(e=>e.root.rotation.z===0&&e.root.position.y===e.ey));
 assert(paths.some(d=>d.includes('Q-')||d.includes('386')),'tear texture paths generated');
 const stadium=source('stadium3d.js'),app=source('app.js');
 // Invoke the actual live-cut renderer against Three.js actors and camera.
 const method=stadium.slice(stadium.indexOf(' renderLiveCut(g,time,cut='),stadium.indexOf(' broadcastCamera(g)'));
 const SceneCut=vm.runInNewContext('class Cut{'+method+'};Cut',{T,animateMomongaForm,motionReduced:()=>false,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),matchMedia:()=>({matches:false}),window:global,mochiExpression:(r,a,e)=>momongaExpression(renderer,a,e)});
 const cutRenderer=new SceneCut(),actor=Object.assign(p,{root,shadow:new T.Group(),body,head:new T.Group(),glove:{visible:true},isMomonga:true,role:'pitcher'});
 Object.assign(cutRenderer,{pitcher:actor,players:[actor],camera:new T.PerspectiveCamera(43,.56,.1,200),stylePlayer(){},styleGamePlayer(){},animatePlayer(a,x,z){a.root.visible=true;a.root.position.set(x,0,z);a.root.rotation.y=Math.PI;a.body.rotation.set(0,0,0);if(a._reactionGlove!==undefined){a.glove.visible=a._reactionGlove;delete a._reactionGlove;}momongaExpression(renderer,a,'neutral');},poseArm(){},ball:{},ballHalo:{},ballShadow:{},trail:{},landing:{},landingInner:{}});
 const gameView=game(),def=gameView.side==='home'?'away':'home';gameView.phaseTime=400;
 cutRenderer.renderLiveCut(gameView,0,{kind:'strikeout',side:def,playerId:gameView.pitcher.id,duration:1500});
 assert.equal(parts.face.material,a.face.peace);assert(actor.hands.every(h=>h.position.y>.65&&!h.visible));assert(!actor.glove.visible);assert(parts.peace.every((h,i)=>h.visible&&h.position.equals(actor.hands[i].position)));
 // Project visible bounds in portrait and landscape, including actual root scale.
 function assertFraming(){
  actor.root.updateWorldMatrix(true,true);const box=new T.Box3();
  actor.root.traverseVisible(o=>{if(o.isMesh){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
   const v=new T.Vector3(x,y,z).project(cutRenderer.camera);assert(Math.abs(v.x)<=.94&&v.y<=.83&&v.y>=-.64,'full actor in safe frame: '+v.toArray());
  }
 }
 assertFraming();
 for(const aspect of [.46,1.8]){cutRenderer.camera.aspect=aspect;cutRenderer.renderLiveCut(gameView,0,{kind:'strikeout',momongaReaction:'victory-smile',side:def,playerId:gameView.pitcher.id,duration:1500});assert.equal(parts.face.material,a.face['victory-smile']);assert(actor.hands.every(h=>h.visible));assert(parts.peace.every(h=>!h.visible));assertFraming();}
 cutRenderer.renderLiveCut(gameView,0,{kind:'momonga-conceded',side:def,playerId:gameView.pitcher.id,duration:1600});
 assert.equal(parts.face.material,a.face.cry);assert(actor.hands.every(h=>h.position.y<.5&&h.visible));assert(!actor.glove.visible);assertFraming();
 cutRenderer.renderLiveCut(gameView,0,{kind:'strikeout',preview:true,side:def,playerId:gameView.pitcher.id,duration:1500});
 assert.equal(parts.face.material,a.face.neutral);assert(actor.glove.visible);
 assert(stadium.includes("momongaReaction:k?.momongaReaction"));assert(stadium.includes("cut.kind==='strikeout'||cut.kind==='momonga-conceded'"));assert(app.includes('cut:g.broadcastCut||null'));assert(app.includes("g.remoteDefense=g.resolveDefenseAlignment(m.alignment)"));
 console.log('PASS v308: live conceded-run cuts (hit/HR/IBB, batching, no duplicate), non-Momonga/simulation guards, solid 3D gesture, two stable strikeout faces, crying eyes/ears, portrait/landscape framing, expression reset and online wiring');
})().catch(e=>{console.error(e);process.exitCode=1;});
