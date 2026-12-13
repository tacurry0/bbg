'use strict';
// Numbers count actual contours after application, never permutations or recolours.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {loadEngine,mathRenderer,seeded}=require('./helpers/action-fixtures-v383.cjs');
loadEngine();
(async()=>{
 const out=path.resolve(process.env.PORTRAIT_OUT||'work/human-portraits-v391');
 const {r,T}=await mathRenderer(),{portraits,express,selectPortrait}=await import('../dist/human-portraits.js?v=391');
 const {humanRig}=await import('../dist/visual-foundation.js?v=383');
 const sizes={face:10,eye:20,brow:15,mouth:10,hair:30,beard:10,body:6,expression:12},single=process.env.PORTRAIT_PROOF==='1',hist={},catalogue=[];
 const checksum=buf=>crypto.createHash('sha256').update(buf).digest('hex');
 const game=club=>new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'portrait391',manualRunning:false});
 const original=Math.random;Math.random=seeded(391);
 const club=NightTeams.get('owls'),g=game(club),profile=club.batters[0];
 const a=r.makePlayer('pitcher','home',7),metrics={};r._renderGame=g;r.players=[a];g.phase='intro';
 const set=(p,player,model=g)=>{r.styleGamePlayer(p,model,'home',player);r.resetActorPresentation(p);r.finishHumanTorso(p);r.finishHumanExpression(p,model);p.root.updateMatrixWorld(true);};
 set(a,profile);assert.ok(a._portrait?.ids);
 const choices=Object.fromEntries(Object.entries(portraits).map(([k,v])=>[k,v[0][0]]));choices.beard='none';
 const inspect=(p,category,id)=>{
   const meshes=({face:[p._portrait.skin],eye:[p.eyes[1].children[0]],brow:[p.brows[1]],mouth:[p.mouth],hair:[p._portrait.skin],beard:[p._portrait.skin],body:[p.arms[1],p.forearms[1],p.shins[1],p.legs[1],p.jerseyPlaceholder],expression:[p.mouth,...p.brows,...p.eyes.map(o=>o.children[0])]})[category];
   const box=new T.Box3();let triangles=0;const hash=crypto.createHash('sha256');
   for(const m of meshes){
    const geom=m.geometry,xyz=geom.attributes.position;
    for(const attr of Object.values(geom.attributes))assert.ok(attr.array.every(Number.isFinite),id+' finite vertices');
    assert.ok(geom.index?geom.index.array.every(i=>i<xyz.count):xyz.count%3===0);
    triangles+=(geom.index?.count??xyz.count)/3;hash.update(xyz.array);hash.update(JSON.stringify(m.matrixWorld.elements));
    geom.computeBoundingBox();box.union(geom.boundingBox.clone().applyMatrix4(m.matrixWorld));
   }
   const signature=hash.digest('hex');
   const entry={id:'facekit.'+category+'.'+id,category,target:'WebGL human rigs',signature,meshContext:meshes.map(o=>o.geometry.name||o.name||o.geometry.type),triangles,fixtureBoundsScene:box.getSize(new T.Vector3()).toArray().map(v=>Number(v.toFixed(5))),source:'overlay/source/NIGHTBALL-v56/dist/human-portraits.js',status:'connected and measured'};
   catalogue.push(entry);return signature;
 };
 for(const [category,items] of Object.entries(portraits)){
   if(!single)assert.equal(items.length,sizes[category],category);
   const distinct=new Set();hist[category]={};
   for(const [id] of items){
    const value={...choices,[category]:id};set(a,{...profile,id:'inspection/'+id,portrait:value});hist[category][id]=0;
    if(category==='expression'){express(a,g,0,0,null,1,id);assert.equal(a._portrait.expression,id);}
    else assert.equal(a._portrait.ids[category],id);
    a.root.updateMatrixWorld(true);const signature=inspect(a,category,id);
    assert.ok(!distinct.has(signature),'Duplicate geometry: '+id);distinct.add(signature);
   }
   metrics[category]=distinct.size;
 }
 const checks=[],roles={},clubIds=[],distribution={},unique=new Set();
 const humanClubs=NightTeams.matchTeams.filter(t=>!t.customModel),specialClubs=NightTeams.matchTeams.filter(t=>t.customModel);
 for(const t of humanClubs){
   const seen=new Set();
   for(const q of [...t.batters,...t.pitchers]){
     if(!q.id||seen.has(q.id))continue;
     seen.add(q.id);const ids=selectPortrait(q);
     assert.deepEqual(ids,selectPortrait({...q,no:q.no+13,hand:'L',throwHand:'R'}));
     for(const k of Object.keys(hist))if(k!=='expression'&&ids[k]!=='none')hist[k][ids[k]]++;
     unique.add(q.id);
   }
   distribution[t.id]=seen.size;clubIds.push(t.id);
 }
 for(const role of ['batter','catcher','runner','pitcher','fielder']){
   const p=r.makePlayer(role,'home',18);set(p,profile);
   assert.deepEqual(p._portrait.ids,selectPortrait(profile),'identity '+role);roles[role]=p._portrait.ids;
 }
 for(const team of specialClubs){
   const m=game(team);set(a,team.batters[0],m);
   assert.ok(!humanRig(a));assert.ok(!a._portrait?.active);assert.ok(a.brows.every(b=>!b.visible));
   a.root.traverseVisible(part=>{assert.ok(!part.geometry?.name?.startsWith('Portrait/'),'human geometry leaked into '+team.id);});
   set(a,profile);assert.ok(a._portrait?.active);assert.deepEqual(a._portrait.ids,selectPortrait(profile));
 }
 checks.push('Repeated cross-family substitutions: '+specialClubs.map(t=>t.id).join(', '));
 const snap=JSON.stringify(g.snapshot()),rand=seeded(10391),base=profile.id;
 Math.random=rand;
 const names=[];
 for(const [id] of portraits.expression){
   express(a,g,0,0,null,.12,id);
   assert.ok(a.eyes.every(e=>!e.children[1].visible&&!e.children[2].visible));
   assert.ok(a.brows.every(b=>b.visible));names.push(id);
   express(a,g,0,0,null,1,'normal');
   assert.ok(a.eyes.every(e=>e.children[1].visible&&e.children[2].visible));
 }
 assert.equal(rand.calls(),0);assert.equal(JSON.stringify(g.snapshot()),snap);Math.random=original;
 checks.push('Blink closure hidden glints; brows paired with lids: '+names.join(', '),'No simulation RNG consumption or state writes in expression loop');
 const activation={};
 if(!single){
  const rig={};for(const role of ['pitcher','batter','fielder']){const p=r.makePlayer(role,'home',7);set(p,profile);rig[role]=p;}
  const drive=(id,role,phase,setup)=>{
   const p=rig[role];r.resetActorPresentation(p);p.swingActive=false;p.bunting=false;p.releaseProgress=null;p._airborne=false;
   g.phase=phase;g.strikes=0;g.field=null;g.pitchingStats[g.pitcher.id]={workload:0};g.stamina=100;
   setup?.(p);const oldState=[g.time,g.phase,g.inning,g.outs,g.homeScore,g.awayScore,g.strikes];
   r.finishHumanExpression(p,g);assert.equal(p._portrait.expression,id,'live controller '+id);
   assert.deepEqual([g.time,g.phase,g.inning,g.outs,g.homeScore,g.awayScore,g.strikes],oldState);
   hist.expression[id]++;activation[id]={role,phase,focus:p._faceFocus,mood:p._faceMood};
  };
  drive('normal','pitcher','intro');drive('focus','batter','aim',p=>p.bunting=true);
  drive('effort','pitcher','pitch',p=>p.releaseProgress=.08);
  drive('wary','batter','aim',()=>g.strikes=2);
  drive('surprise','pitcher','field',()=>g.field={elapsed:.08});
  // A shared 88ms sample lies on the smile range of both the v390 sine
  // and v391 cheer ease. At 127ms a merged cheer is already at joy.
  for(const [id,kind,age] of [['panic','miss',.15],['frustration','miss',.36],['disappointment','miss',.065],['relief','hit',.058],['smile','hit',.088],['joy','hit',.36]])drive(id,'fielder','result',p=>r.posePlayReaction(p,kind,age));
  {
   const p=rig.fielder;r.resetActorPresentation(p);
   r.posePlayReaction(p,'hit',.127);r.finishHumanExpression(p,g);
   const mood=p._faceMood;
   const slow=Math.sin(Math.PI*.127/.76),t=.127/(.76*.20),quick=t*t*(3-2*t);
   const legacy=Math.abs(mood-slow)<1e-8;
   assert.ok(legacy||Math.abs(mood-quick)<1e-8,'unexpected 127ms cheer curve');
   assert.equal(p._portrait.expression,legacy?'smile':'joy','127ms cheer');
   checks.push('127ms cheer probe: '+p._portrait.expression+' ('+mood.toFixed(6)+')');
  }
  drive('fatigue','pitcher','aim',()=>{g.pitchingStats[g.pitcher.id]={workload:200};g.stamina=12;});
  checks.push('12 reactions by controller with synthetic game phase / workload / reaction ages; no expression forcing');
  const f=rig.fielder;
  for(const [d,far,replay] of [[11,false,false],[119,true,false],[65,true,false],[42,false,false],[65,false,false],[119,false,true]]){
    f.root.position.set(0,0,d);g.replayView=replay;r.finishHumanExpression(f,g);assert.equal(f._portrait.far,far);assert.equal(f._portrait.nose.visible,!far);
  }
  checks.push('Distant LOD hysteresis and replay restore');
  // Check all 60 head / physique pairs, using the actual cap crown and
  // chin surface, not an arbitrary single central profile.
  const ratios=[];
  for(const [face] of portraits.face)for(const [body] of portraits.body){
   const p=rig.pitcher;set(p,{...profile,id:'measure/'+face+'/'+body,portrait:{face,body}});
   p.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(p.head),ground=new T.Box3().setFromObject(p.feet[0]).min.y;
   ratios.push((box.max.y-ground)/(box.max.y-box.min.y));
  }
  checks.push('Standing AABB head ratios, 60 pairs: '+Math.min(...ratios).toFixed(3)+'…'+Math.max(...ratios).toFixed(3));
  r.gl.isSoftwareRenderer=true;
  const simple=r.makePlayer('batter','home',5);set(simple,profile);assert.ok(!simple._portrait?.active);r.gl.isSoftwareRenderer=false;
  checks.push('Canvas fallback keeps original geometry');
 }
 const result={activation,metrics,generated:catalogue.length,playerIds:unique.size,clubIds,distribution,roles,checks,hist,sha256:checksum(fs.readFileSync('dist/human-portraits.js')),limits:'Visual silhouettes from a common calibration fixture. Expressions are posed with explicit labels and also driven by game state. Hair and beard signatures include their shared face vertex buffer; bodies count the listed 5 calibration surfaces, not entire posed players.'};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'portrait-qa.json'),JSON.stringify(result,null,2));fs.writeFileSync(path.join(out,'portrait-meshes.json'),JSON.stringify(catalogue,null,2));console.log('PASS '+catalogue.length+' verified silhouettes; '+unique.size+' stable IDs; '+specialClubs.length+' untouched non-human types.');
})().catch(e=>{console.error(e);process.exitCode=1});
