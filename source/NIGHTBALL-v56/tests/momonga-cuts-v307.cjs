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
// Build the real Three.js meshes with a minimal canvas implementation. The
// paths are collected to check both new textures without needing GPU CI.
(async()=>{
 const T=await import('../dist/vendor/three.module.min.js'),{buildMomonga,momongaExpression,momongaAssets}=await import('../dist/momonga-model.js');
 const paths=[];global.Path2D=class{constructor(d){this.d=d||'';}};
 global.document={createElement:()=>({width:0,height:0,getContext:()=>({save(){},restore(){},fillRect(){},beginPath(){},ellipse(){},fill(p){if(p?.d)paths.push(p.d);},stroke(p){if(p?.d)paths.push(p.d);}})})};
 const sphere=new T.SphereGeometry(1,12,8);
 const renderer={gl:{isSoftwareRenderer:false},mesh(g,m,parent){const o=new T.Mesh(g,m);parent.add(o);return o;},ellipsoid(parent,scale,pos,material){const o=this.mesh(sphere,material,parent);o.scale.set(...scale);o.position.set(...pos);return o;}};
 const p={hands:[new T.Group(),new T.Group()],feet:[new T.Group(),new T.Group()],mochiParts:{model:new T.Group()}};
 p.mochiParts.momonga=buildMomonga(renderer,p,p.mochiParts);const parts=p.mochiParts.momonga,a=momongaAssets(renderer);
 assert.notEqual(a.face.peace,a.face.cry);assert.notEqual(a.face.peace,a.face.happy);
 for(const hand of parts.peace)assert.equal(hand.children.filter(x=>x.name==='momonga-peace-finger').length,2);
 momongaExpression(renderer,p,'peace');assert.equal(parts.face.material,a.face.peace);assert(parts.peace.every(h=>h.visible));assert(parts.paws.slice(0,2).every(h=>!h.visible));
 momongaExpression(renderer,p,'cry');assert.equal(parts.face.material,a.face.cry);assert(parts.peace.every(h=>!h.visible));assert(parts.earRoots.every(e=>e.root.position.y<e.ey));assert(parts.paws.slice(0,2).every(h=>h.visible));
 momongaExpression(renderer,p,'neutral');assert.equal(parts.face.material,a.face.neutral);assert(parts.earRoots.every(e=>e.root.rotation.z===0&&e.root.position.y===e.ey));
 assert(paths.some(d=>d.includes('Q-')||d.includes('386')),'tear texture paths generated');
 const stadium=source('stadium3d.js'),app=source('app.js');
 // Invoke the actual live-cut renderer against Three.js actors and camera.
 const method=stadium.slice(stadium.indexOf(' renderLiveCut(g,time,cut='),stadium.indexOf(' broadcastCamera(g)'));
 const SceneCut=vm.runInNewContext('class Cut{'+method+'};Cut',{clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),matchMedia:()=>({matches:false}),window:global,mochiExpression:(r,a,e)=>momongaExpression(renderer,a,e)});
 const cutRenderer=new SceneCut(),actor=Object.assign(p,{root:new T.Group(),shadow:new T.Group(),body:new T.Group(),head:new T.Group(),glove:{visible:true},isMomonga:true,role:'pitcher'});
 Object.assign(cutRenderer,{pitcher:actor,players:[actor],camera:new T.PerspectiveCamera(43,.56,.1,200),stylePlayer(){},animatePlayer(a,x,z){a.root.position.set(x,0,z);if(a._reactionGlove!==undefined){a.glove.visible=a._reactionGlove;delete a._reactionGlove;}momongaExpression(renderer,a,'neutral');},poseArm(){},ball:{},ballHalo:{},ballShadow:{},trail:{},landing:{},landingInner:{}});
 const gameView=game(),def=gameView.side==='home'?'away':'home';gameView.phaseTime=400;
 cutRenderer.renderLiveCut(gameView,0,{kind:'strikeout',side:def,playerId:gameView.pitcher.id,duration:1500});
 assert.equal(parts.face.material,a.face.peace);assert(actor.hands.every(h=>h.position.y>.7));assert(!actor.glove.visible);assert(cutRenderer.camera.position.y<1.2);
 cutRenderer.renderLiveCut(gameView,0,{kind:'momonga-conceded',side:def,playerId:gameView.pitcher.id,duration:1600});
 assert.equal(parts.face.material,a.face.cry);assert(actor.hands.every(h=>h.position.y<.5));assert(!actor.glove.visible);
 cutRenderer.renderLiveCut(gameView,0,{kind:'strikeout',preview:true,side:def,playerId:gameView.pitcher.id,duration:1500});
 assert.equal(parts.face.material,a.face.neutral);assert(actor.glove.visible);
 assert(stadium.includes("crying?'cry':peace?'peace':'neutral'"));assert(stadium.includes("cut.kind==='strikeout'||cut.kind==='momonga-conceded'"));assert(app.includes('cut:g.broadcastCut||null'));assert(app.includes("g.remoteDefense=g.resolveDefenseAlignment(m.alignment)"));
 console.log('PASS v307: live conceded-run cuts (hit/HR/IBB, batching, no duplicate), non-Momonga/simulation guards, real 3D peace fingers, crying eyes/ears, expression reset and online wiring');
})().catch(e=>{console.error(e);process.exitCode=1;});
