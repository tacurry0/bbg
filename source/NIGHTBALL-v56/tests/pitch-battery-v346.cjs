const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const n of ['ratings-data','players','pennant','game','play-feel'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',n+'.js'),'utf8'),{filename:n+'.js'});
for(const hand of ['R','L']){
 const sign=hand==='L'?1:-1,r=x=>NightGame.hbpRisk(x*sign,0,hand,70,0);
 assert.equal(r(0),0);assert.equal(r(1.1),0);assert.equal(r(-1.9),0);
 assert(r(1.4)>0&&r(1.75)>r(1.4));assert.equal(NightGame.hbpRisk(1.7*sign,1.5,hand),0);
 assert(NightGame.hbpRisk(1.7*sign,0,hand,40,.8)>NightGame.hbpRisk(1.7*sign,0,hand,95,0));
}
function make(){const sounds=[];const g=new NightGame('match','standard',(t,d)=>{if(t==='sound')sounds.push(d);},{userHome:true,conditionSeed:'battery346'});g.half='top';g.phase='pitch';g.broadcastIntro=null;g.bases=[false,false,false];g.baseIds=[null,null,null];g.basePitcherIds=[null,null,null];g.pitch={id:'fast',name:'test',targetX:(g.battingHand==='L'?1:-1)*1.7,targetY:0,bx:0,by:0,speed:140,duration:900,progress:1,swung:false,isStrike:false};return {g,sounds};}
const random=Math.random;
try{
 Math.random=()=>0;
 const {g,sounds}=make(),id=g.batter.id;
 assert(g.rollHbp());assert.equal(g.phase,'result');assert.equal(g.baseIds[0],id);assert.equal(g.box[id].hbp,1);assert.equal(g.box[id].ab,0);assert.equal(g.pitcherRecord().hbp,1);assert(sounds.includes('hbp'));assert(!g.catchPitchSound());assert(!g.rollHbp());
 const out=make().g;out.pitch.targetX*=-1;assert(!out.rollHbp());assert(!out.bases[0]);
 const strike=make().g;strike.pitch.targetX=0;strike.pitch.isStrike=true;assert(!strike.rollHbp());
 const swing=make().g;swing.pitch.swung=true;assert(!swing.rollHbp());
 const mirror=make().g;mirror.mirror=true;assert(!mirror.rollHbp());
 const walk=make().g;walk.bases=[true,true,true];walk.baseIds=walk.lineups[walk.side].slice(1,4).map(p=>p.id);const before=walk.battingScore;assert(walk.rollHbp());assert.equal(walk.battingScore,before+1);
 Math.random=()=>.999;const avoid=make().g;assert(!avoid.rollHbp());assert(avoid.pitch.avoidBatter);assert(!avoid.rollHbp());
 const low=make(),p=low.g.pitch;Object.assign(p,{targetX:0,targetY:1.55,by:1.15});p.bounceAt=NightGame.pitchBounceAt(p);assert(p.bounceAt>0&&p.bounceAt<1);assert(Math.abs(low.g.pitchVisualHeight(p.bounceAt)-.037)<1e-8);assert(low.g.pitchVisualHeight(1)>.13);assert(low.g.pitchBounceSound(p.bounceAt));assert(!low.g.pitchBounceSound(1));assert.equal(low.sounds.filter(x=>x==='pitch-bounce').length,1);
 assert.equal(NightGame.pitchBounceAt({targetY:.9,by:1.15,isStrike:true}),null);
 assert.equal(NightGame.pitchBounceAt({targetY:1.3,by:1.15,isStrike:false}),null);
 assert(!low.g.rollHbp());
 const detail=NightPlayFeel.detail(low.g,'pitch-bounce');assert.equal(detail.pitchKmh,140);
}finally{Math.random=random;}
console.log('PASS v346: inside-only HBP, handedness, no swing HBP, force advance, mirror authority, ground contact and sound deduplication');
