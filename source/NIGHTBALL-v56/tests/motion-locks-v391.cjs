// Dynamic comparison of the actor transforms at the two handoff clocks.
'use strict';
const {loadEngine,seeded,mathRenderer}=require('./helpers/action-fixtures-v383.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),club=NightTeams.get('owls'),g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'motion391',manualRunning:false});
 r._renderGame=g;
 const all=process.env.MOTION_ALL?(await import('../dist/motion-library.js?v=391')).clips:[];
 let checked=0;const results={},random=seeded(814168),save=Math.random;
 const vector=v=>v.toArray().map(n=>Number(n.toFixed(8)));
 for(const role of ['batter','pitcher']){
  const a=r.makePlayer(role,'home',18);r.players=[a];r[role]=a;
  for(const hand of ['R','L'])for(const form of Object.keys(role==='pitcher'?NightGame.PITCH_FORMS:NightGame.BAT_FORMS)){
   r.styleGamePlayer(a,g,'home',{...g[role],hand});a.batHand=hand;a.throwHand=hand;a.batForm=a.pitchForm=form;
   for(const extra of role==='pitcher'?[1,.42,.32]:[false,true]){
    a.fromSet=extra!==1;a.deliveryLeg=extra;a.bunting=extra===true;a.swingActive=role==='batter';a.pitchProgress=1;a.releaseProgress=role==='pitcher'?0:null;
    g.phase=role==='batter'?'field':'pitch';const key=[hand,form,extra].join('/');
    for(const track of [null,...all.filter(c=>c.base===form)]){
    a.motionPreviewId=track?.id||null;
    const official=JSON.stringify(g.snapshot());Math.random=random;const before=random.calls();
    r.animatePlayer(a,0,role==='pitcher'?18.4:0,0,1000,false,role==='pitcher'?1:.13);r.finishPlayerPresentation(g,1000);
    a.root.updateMatrixWorld(true);
    const record={hand:vector(a.hands[hand==='L'?0:1].getWorldPosition(new T.Vector3())),bat:role==='batter'?vector(a.bat.matrixWorld):null};
    if(track){assert.deepEqual(record,results[key],track.id+' '+key);checked++}else results[key]=record;
    assert.equal(random.calls(),before);assert.equal(official,JSON.stringify(g.snapshot()));Math.random=save;
    }
   }
  }
 }
 if(process.argv[2])assert.deepEqual(results,JSON.parse(fs.readFileSync(process.argv[2])));
 console.error('verified',Object.keys(results).length,'baselines plus',checked,'explicit variant locks');console.log(JSON.stringify(results,null,1));
})().catch(e=>{console.error(e);process.exitCode=1;});
