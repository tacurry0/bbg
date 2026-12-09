import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.min.js';
import { StadiumRenderer } from '../dist/stadium3d.js';
import '../dist/play-feel.js';
import '../dist/field-visuals.js';
const F=globalThis.NightPlayFeel,V=globalThis.NightFieldVisuals;
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
assert.equal(F.contactKind({perfect:true}),'sweet');assert.equal(F.contactKind({buntContact:true}),'bunt');
assert.equal(F.contactKind({contactCore:.23,contactOffset:-.6}),'jammed');assert.equal(F.contactKind({contactCore:.23,contactOffset:.6}),'tip');assert.equal(F.contactKind({contactCore:.23}),'weak');
const sweet=F.contactSound(F.sanitize({contactType:'sweet',power:true})),jam=F.contactSound(F.sanitize({contactType:'jammed'})),tip=F.contactSound(F.sanitize({contactType:'tip'})),bunt=F.contactSound(F.sanitize({contactType:'bunt'}));
assert(sweet.gain>jam.gain&&sweet.vibration>jam.vibration&&sweet.lowpass>jam.lowpass&&tip.rate>jam.rate&&bunt.gain<jam.gain);
assert(F.swingVisual({perfect:true,powerContact:true},.22).turn>F.swingVisual({contactCore:.2,contactOffset:-.8},.22).turn);
assert(F.movePose(7,true,.9).bank>F.movePose(7,true,0).bank);assert(F.reactionPose('great',.38).raise>.9);assert(F.reactionPose('error',.38).slump>0);
const source={side:'away',batter:{hand:'L'},hit:{perfect:true,exitKmh:151},field:{trajectory:'fly',landing:{x:4,y:111},ball:{x:3,y:50,z:20,vx:4,vy:22,vz:9},elapsed:.5,landingTime:3,fielders:[]},phase:'field',park:{center:122},crowdExcitement:()=>.6};
const raw=JSON.stringify(source),detail=F.detail(source,'hit');assert.equal(detail.contactType,'sweet');assert.equal(detail.contactKmh,151);assert.equal(detail.deepFlight,true);assert.equal(JSON.stringify(source),raw);
assert.equal(F.sanitize({contactKmh:999,pan:8,contactType:'invalid'}).contactKmh,220);
const base={homeExcite:.35,awayExcite:.42,reaction:'flight'};
assert(F.crowdLevels({...source,field:{...source.field,elapsed:2.7}},base).awayExcite>F.crowdLevels(source,base).awayExcite);
assert.equal(F.crowdLevels({...source,field:{...source.field,greatPlay:{confirmed:true}}},base).reaction,'great');
const low=V.shadowStyle(0),high=V.shadowStyle(35);assert(high.rx>low.rx&&high.alpha<low.alpha&&high.alpha>.4);
assert.equal(V.landingStyle({kind:'ground',scale:1}),null);assert(V.landingStyle({kind:'fly',scale:1,remaining:3}).inner>V.landingStyle({kind:'fly',scale:.15,remaining:.2}).inner);
assert(V.landingStyle({kind:'liner',scale:.02,remaining:.1}).imminent);
assert.doesNotMatch(read('renderer.js'),/moveTo\(shadow\.x,shadow\.y\);c\.lineTo\(bp\.x,bp\.y\)/);
assert.doesNotMatch(read('stadium3d.js'),/moveTo\(shadow\.x,shadow\.y\);c\.lineTo\(point\.x,point\.y\)/);
globalThis.NightPlayers={roofSurface:()=>Infinity};
const checks=[];
for(const aspect of [.60,.80,1.60,1.90])for(const [trajectory,dist,peak] of [['ground',37,.35],['liner',62,4],['blooper',39,17],['fly',105,31],['fly',130,44]]){
 const camera=new T.PerspectiveCamera(50,aspect,.1,1000);
 const r={camera,cameraFocus:new T.Vector3(),fieldFocus:new T.Vector3(),fieldPosition:new T.Vector3(),lastTime:0,fitLiveFieldFrame:StadiumRenderer.prototype.fitLiveFieldFrame};
 const f={ball:{x:0,y:0,z:1,vy:25,bounces:0},landing:{x:8,y:dist},fielders:[{x:8,y:dist}],chaser:0,runners:[],maxTravel:0,trajectory};
 const game={phase:'field',park:{id:'test',center:140},field:f};
 let maxH=0,miss=0,minSeparation=Infinity;
 for(let i=0;i<=60;i++){
  const u=i/60;Object.assign(f.ball,{x:8*u,y:dist*u,z:peak*Math.sin(Math.PI*u)+.08});f.maxTravel=dist*u;
  StadiumRenderer.prototype.followPlay.call(r,game,16.67*i);r.lastTime=16.67*i;
  const p=new T.Vector3(f.ball.x,f.ball.z+.08,-f.ball.y).project(camera),s=new T.Vector3(f.ball.x,.10,-f.ball.y).project(camera);
  if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(s.x)>1||Math.abs(s.y)>1||p.z>1||s.z>1)miss++;
  if(u>.25&&u<.75)minSeparation=Math.min(minSeparation,Math.abs(p.y-s.y));
  maxH=Math.max(maxH,camera.position.y);
 }
 assert(miss<=2,'ball and shadow frame '+aspect+' '+trajectory+' '+peak+' misses '+miss);
 if(peak>=17)assert(minSeparation>.10,'high fly visibly separated from ground '+aspect+' '+peak);
 assert(maxH<42,'camera stays ground referenced');
 checks.push({aspect,trajectory,peak,miss,maxH:+maxH.toFixed(2)});
}
for(const name of ['play-feel.js','field-visuals.js']){const url=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];assert(url);assert(read('sw.js').includes(url));assert(read('stadium3d.js').includes(url));}
assert(read('app.js').includes("fx:NightPlayFeel.detail(game,data)"));assert(read('app.js').includes("onEvent('sound',m.d,m.fx)"));
console.log(JSON.stringify(checks));console.log('PASS v328: contact, pose, crowd, 20 camera sequences and online wire');
