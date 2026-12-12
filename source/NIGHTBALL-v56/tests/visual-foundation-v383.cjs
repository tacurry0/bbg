const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const V=await import('../dist/visual-foundation.js');
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const sign of [-1,1])for(let n=0;n<1000;n++){
  const a=[sign*.245,.94,0],target=[sign*(.15+.36*Math.sin(n*.097)),.55+.72*(n%101)/100,.34*Math.cos(n*.113)];
  const s=V.twoBoneIK(a,target,[sign,-.2,-.7],.29,.28);
  assert(s.valid);assert(Math.abs(dist(a,s.joint)-.29)<1e-9);assert(Math.abs(dist(s.joint,s.end)-.28)<1e-9);
  if(s.reachable)assert(dist(target,s.end)<1e-9);
 }
 assert(!V.twoBoneIK([NaN,0,0],[1,0,0],[0,0,1],1,1).valid);
 assert(!V.twoBoneIK([0,0,0],[1,0,0],[0,0,1],0,1).valid);
 let pole=null;
 for(const z of [-1e-9,0,1e-9,0,-1e-9]){const s=V.twoBoneIK([0,0,0],[1,z,0],[1,0,0],.5,.5,pole);assert(s.valid);if(pole)assert(s.pole.reduce((n,v,i)=>n+v*pole[i],0)>.999);pole=s.pole;}
 const zero=V.twoBoneIK([0,0,0],[0,0,0],[0,0,0],.25,.24);assert(zero.valid&&zero.joint.every(Number.isFinite));
 assert(V.deliveryPose(.72,false,0).hip>V.deliveryPose(.72,false,0).chest);assert.equal(V.deliveryPose(1,false,0).arm,1);assert.equal(V.deliveryPose(1,false,0).wrist,1);assert.equal(V.deliveryPose(0,true,0).stride,1);
 assert(V.humanRig({}));for(const key of ['isMochi','isMie','isMomonga','isYosi','isStudioUG','mascotRig','simpleVariety'])assert(!V.humanRig({[key]:true}));
 let foot=V.plantFoot(null,{world:[0,.1,0],grounded:true,time:0,key:'a'});
 const anchor=foot.anchor.slice();foot=V.plantFoot(foot,{world:[.2,.1,0],grounded:true,time:16,key:'a'});assert.deepEqual(foot.anchor,anchor);assert(foot.locked);
 const seek=V.plantFoot(foot,{world:[.3,.1,0],grounded:true,time:8,key:'a'});assert(!seek.locked);assert.deepEqual(seek.anchor,[.3,.1,0]);
 const sub=V.plantFoot(foot,{world:[.3,.1,0],grounded:true,time:32,key:'b'});assert(!sub.locked);
 assert.equal(V.presentationGround(0,18.4),.202);assert.equal(V.presentationGround(1,18.4),.165);assert.equal(V.presentationGround(19.4,19.4),.15);
 for(const name of ['low','standard','high','ultra']){
  let q=V.advanceQuality(null,16.7,name,{dpr:3});const initial=q.level;
  for(let n=0;n<400;n++)q=V.advanceQuality(q,40,name,{dpr:3});assert.equal(q.level,0);assert(q.ratio<=1);
  const frozen=JSON.stringify(q);for(let n=0;n<100;n++)q=V.advanceQuality(q,16,name,{dpr:3,active:false});assert.equal(JSON.stringify(q),frozen);
  for(let n=0;n<2400;n++)q=V.advanceQuality(q,16,name,{dpr:3});assert.equal(q.level,initial);assert(q.ratio<=V.GRAPHICS_PROFILES[name].maxRatio);
 }
 assert.equal(V.graphicsQuality('corrupt'),'standard');assert.equal(V.qualityBudget('ultra',3,true).level,2);
 let q=V.advanceQuality(null,16,'high');const once=V.advanceQuality(q,90,'high');assert.equal(once.level,q.level,'one spike must not lower quality');
 const game={inning:1,half:'top',totalInnings:5,phase:'ready',time:0};let dusk=V.duskStep(null,game,0);
 game.inning=5;dusk=V.duskStep(dusk,game,16);const before=dusk.value;game.phase='pitch';for(let t=32;t<4000;t+=16)dusk=V.duskStep(dusk,game,t);assert.equal(dusk.value,before,'pitch never advances dusk');
 game.phase='result';for(let t=4000;t<6200;t+=16)dusk=V.duskStep(dusk,game,t);assert(dusk.value>.8);
 const paused=dusk.value;game.paused=true;for(let t=6200;t<10000;t+=16)dusk=V.duskStep(dusk,game,t);assert.equal(dusk.value,paused);
 assert(V.duskProgress({inning:1,half:'bottom',totalInnings:1})<=.25);
 const T=await import('../dist/vendor/three.module.min.js'),L=await import('../dist/game-lighting.js');
 const light=()=>({intensity:1,color:new T.Color(0xffffff),position:new T.Vector3()});
 const render={lightingMode:'auto',scene:{userData:{},background:new T.Color(0x888888),fog:{color:new T.Color(0x999999),density:.001}},canvas:{dataset:{}},keyLight:light(),skyLight:light(),rimLight:light(),gl:{toneMappingExposure:1},lightGlows:[],lightBeams:[],weatherLightBase:{key:2,sky:1,rim:.8,keyColor:new T.Color(0xffffff),skyColor:new T.Color(0xffffff),background:new T.Color(0x888888),fog:new T.Color(0x999999),fogDensity:.001,exposure:1}};
 const live={regularPlay:true,park:{id:'night'},weather:'clear',inning:5,half:'top',totalInnings:5,phase:'result',time:100};
 render.duskState={owner:live,key:'5/top',time:100,value:.37,target:.9,start:.2,elapsed:500};
 const state=render.duskState,saved=L.replayLighting(render,live);assert.deepEqual(saved,{mode:'auto',dusk:.37});
 const replay={...live,replayView:'broadcast',replayLighting:{mode:'auto',dusk:.08},inning:1,half:'bottom',paused:true,time:90000};
 for(let n=0;n<10;n++)L.applyBroadcastDusk(render,replay);
 assert.equal(render.canvas.dataset.dusk,'8');assert.equal(render.duskState,state,'historical replay must not replace live dusk state');assert.equal(render.duskState.time,100);
 L.applyBroadcastDusk(render,live);assert.equal(render.canvas.dataset.dusk,'37','closing replay returns to exact live fade');assert.equal(render.duskState.elapsed,500);
 render.lightingMode='day';L.applyBroadcastDusk(render,replay);assert.equal(render.canvas.dataset.dusk,'0');assert.equal(render.duskState.value,.37,'fixed-light replay preserves live transition');
 render.lightingMode='auto';L.applyBroadcastDusk(render,live);assert.equal(render.canvas.dataset.dusk,'37');
 const pending={side:'home',phase:'play-call',field:{resolved:false,outcome:'hr',ball:{x:40,y:100},elapsed:2}};assert.equal(V.crowdMoment(pending).state,'review');
 pending.phase='result';pending.field.resolved=true;assert.equal(V.crowdMoment(pending).state,'homer');assert.equal(V.crowdMoment(pending).side,1);
 const snapshot=JSON.stringify(pending);V.crowdMoment(pending);assert.equal(JSON.stringify(pending),snapshot);
 const contact={x:.2,y:1.25,z:.6},velocity={x:0,y:1,z:9};let last=null;
 for(let ms=0;ms<=100;ms++){const time=ms/1000,physical={x:0,y:1.08+time,z:9*time},point=V.contactHandoff(physical,contact,time,velocity);if(ms===0)assert.deepEqual(point,contact);if(ms>=70)assert.deepEqual(point,physical);if(last)assert(point.z>=last.z-1e-10,'bunt handoff cannot reverse');last=point;}
 console.log('PASS v383 visual maths: 2000 analytic limb samples, pole degeneracy, anchor/seek/substitution, 4-level quality hysteresis, terrain, dead-ball dusk, confirmed crowd states');
})().catch(e=>{console.error(e);process.exitCode=1;});
