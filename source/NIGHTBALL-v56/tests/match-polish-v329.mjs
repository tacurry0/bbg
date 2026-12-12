import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../dist/match-polish.js';
import {PlayReview} from '../dist/play-review.js';
const P=globalThis.NightMatchPolish;
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
const player={id:'test/p1',power:90,run:40};
assert.deepEqual(P.personality(player),P.personality({...player}));
assert(P.personality(player).build>P.personality({id:'p2',power:40,run:90}).build);
assert(new Set(Array.from({length:100},(_,i)=>P.personality({id:'p'+i}).hair)).size>=4);
assert.equal(P.surfaceAt({theme:'dome'},0,50),'artificial');
assert.equal(P.surfaceAt({theme:'school-yard'},10,50),'dirt');
assert.equal(P.surfaceAt({theme:'sky'},0,80),'natural');
assert.equal(P.visualSurface({theme:'dome'},19.4,19.4),'dirt');
assert(P.weatherProfile('rain').keyLight<P.weatherProfile('clear').keyLight);
assert.equal(P.weatherProfile('rain',true).overcast,0);
assert(P.idlePose(player,'pitcher',100,200,.8,.8).lean>P.idlePose(player,'pitcher',100,200,.2,.1).lean);
assert.equal(P.replayView({hit:{kind:'hr'}}),'flight');
assert.equal(P.replayView({highlight:{type:'dive'}}),'infield');
assert.equal(P.replayView({challenge:true,hit:{kind:'hr'}}),'infield');
assert.equal(P.replayView({pitch:{}}),'pitch');
assert(P.resultHold({en:'GROUND OUT'})<P.resultHold({en:'DOUBLE PLAY'}));
assert.equal(P.resultHold({en:'HOME RUN'}, {fastForward:true}),0);
let q={ratio:1.65,avg:16.7};
for(let i=0;i<400;i++)q=P.qualityStep(q,34,1.65);
assert(q.ratio>=.85&&q.ratio<=1.05,'resolution drops under sustained load');
for(let i=0;i<9000;i++)q=P.qualityStep(q,12,1.65);
assert(q.ratio>1.5,'resolution recovers under sustained good frames');
let low={ratio:1.65,avg:34};for(let i=0;i<500;i++)low=P.qualityStep(low,34,.75);assert.equal(low.ratio,.75,'low-DPR device cap respected');
let change=P.qualityStep({ratio:1.65,avg:16},16,1);assert.equal(change.ratio,1,'DPR change is clamped immediately');
assert.equal(P.qualityStep(change,3000,1),change,'tab suspension not counted');
const runner={id:'r1',x:19.4,y:19.4,running:true,progress:1},g={phase:'field',time:1000,park:{theme:'dome'},field:{elapsed:.1,runners:[runner],fielders:[]}};
assert.equal(P.foley(g).surface,'dirt');assert.equal(P.foley(g),null);
g.field.elapsed=.6;runner.slide={time:.55};assert.equal(P.foley(g).kind,'slide');assert.equal(P.foley(g),null);
P.noteCall(g,{base:1,verdict:'safe'});assert.equal(P.currentCall(g).verdict,'safe');g.time+=1100;assert.equal(P.currentCall(g),null);
P.noteCall(g,{base:2,verdict:'out'});g.field={...g.field,elapsed:.5};assert.equal(P.currentCall(g),null,'old play verdict cannot leak');
const sample=speed=>({phase:'field',park:{theme:'dome'},field:{elapsed:0,runners:[{id:'r',x:20,y:20,running:true,speed}],fielders:[]}});
const fast=sample(9),slow=sample(2);P.foley(fast);P.foley(slow);fast.field.elapsed=slow.field.elapsed=.25;assert(P.foley(fast));assert.equal(P.foley(slow),null,'slower cadence');
assert(!/Math\.random\(\)/.test(read('audio.js')),'audio randomness is isolated from simulation');
for(const name of ['match-polish.js','app.js','release-notes.js']){const url=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];assert(url);assert(read('sw.js').includes(url));}
const lifeUrl=read('stadium3d.js').match(/ballpark-life\.js\?v=\d+/)?.[0];assert(lifeUrl&&read('sw.js').includes(lifeUrl));
// Exercise the current source resolver through the real app callback. Mixed
// draft/dream players now use characterClub rather than the older draft-only
// spelling, while the contract remains per-player origin and replay safety.
{
 const app=read('app.js'),start=app.indexOf(' function playCharacterVoice('),end=app.indexOf(' function unlockAudio()',start),calls=[],resolved=[];
 assert(start>=0&&end>start);
 const view={characterClub(side,player){resolved.push([side,player.id]);return {id:'source-club'};}},mixer={game:view,enabled:true,pageActive:true,characterVoice:(...args)=>calls.push(args)},review={playback:null};
 const ctx=vm.createContext({settings:{characterVoice:true,characterVoiceVolume:80},review,ballparkMusic:mixer,CHARACTER_SOUNDS:{'source-club':{}},syncAudio(){}});
 vm.runInContext(app.slice(start,end),ctx);const data={side:'home',playerId:'substituted-player',clubId:'source-club',kinds:['success']};
 ctx.playCharacterVoice(view,data);assert.equal(calls.length,1);assert.deepEqual(resolved,[['home','substituted-player']]);
 ctx.playCharacterVoice(view,{...data,clubId:'wrong-club'});assert.equal(calls.length,1);
 review.playback={};ctx.playCharacterVoice(view,data);assert.equal(calls.length,1,'replay cannot re-trigger original player voice');
}
assert(read('app.js').includes("view:NightMatchPolish.replayView(clip)"));
assert(read('index.html').includes('match-quality.js?v=331')&&read('sw.js').includes('match-quality.js?v=331'));
assert(read('runner-map.js').includes("||!canCommand()"));
console.log('PASS v329: deterministic personality, weather, surface foley, pose, adaptive resolution, synchronized replay selection, tempo, input and source identity');

const pickerUrl=read('index.html').match(/pitch-picker\.js\?v=\d+/)?.[0];assert(pickerUrl&&read('sw.js').includes(pickerUrl),'live pitch picker must be in offline cache');
