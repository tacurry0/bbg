// Offline presentation-only checks. Engine fixture comparisons and actual
// renderer recordings are in the delivery QA, and are not replaced here.
import assert from 'node:assert/strict';
import {closePlayMode,closePlayEnabled,closePickup,closeReception,closeContact,closeFrameKey,noteClosePlay,interpolateCloseThrow,closePresentationClock} from '../dist/close-play-state.js?v=393';
import {closeBallPlan} from '../dist/close-ball.js?v=393';
import {replayClosePlan} from '../dist/field-camera.js';
import {PlayReview} from '../dist/play-review.js';

const bases=[{x:0,y:0},{x:19.4,y:19.4},{x:0,y:38.8},{x:-19.4,y:19.4},{x:0,y:0}];
const roster=Array.from({length:9},()=>({hands:[{},{}],_closeThrowHand:'R'}));
roster[4]._closeThrowHand='L';
const f={elapsed:2,ball:{x:0,y:0,z:1.65,bounces:0},fielders:Array.from({length:9},()=>({x:0,y:0})),
 runners:[{id:'a',x:-1,y:1,progress:3.95,running:true,touchedAt:{}}],manual:{holder:1,secured:true,bag:4,initialBases:[true,true,false]},foul:false};
const th={fromIndex:4,receiver:1,base:4,t:1.32,release:.3,duration:1.31,from:{x:-20,y:36},to:{x:0,y:0},throwStyle:'bounce'};
const eligible={qualityMatch:true,regularPlay:true,phase:'field',field:f};
assert(closePlayMode(eligible));assert(closePlayEnabled(eligible));
for(const mode of ['onlineGame','mirror','realBoard','variety','derby','career','challenge','competition'])assert.equal(closePlayEnabled({...eligible,[mode]:true}),false,mode);
assert(!closePlayEnabled({...eligible,field:{...f,pitchLoose:true}}));
const engineBefore=JSON.stringify(f);noteClosePlay(f,'pickup',[1,'pickup'],2000);
noteClosePlay(f,'receive',[th,4,true,true,f.runners[0]],2000);
noteClosePlay(f,'contact',[4,1.99,2.02,'tag',f.runners[0],1],2000);
assert.equal(JSON.stringify(f),engineBefore,'no engine-state changes even to nested values');
assert.equal(closePickup(f).type,'pickup');assert.equal(closeReception(f).to.z,1.65);
assert.equal(closeReception(f).arrival,1.99);assert(!Object.hasOwn(closeContact(f),'verdict'));assert(closeFrameKey(f).endsWith('/4'));
assert.equal(closePresentationClock({...eligible,phase:'play-call',time:2100},2),2.09);
assert(Math.abs(closePresentationClock({...eligible,phase:'play-call',time:2600},2)-2.47)<1e-12);
assert.equal(closePresentationClock({...eligible,replayView:'infield',time:6000},2),2);
const incoming={...th,t:.24};
assert.equal(interpolateCloseThrow(incoming,{...incoming,t:.28},.5).t,.26);
const switched={...incoming,to:{...incoming.to,x:1},t:.28};
assert.equal(interpolateCloseThrow(incoming,switched,.5),incoming,'route change must not be blended');
const held={...f,throw:incoming};const transfer=closeBallPlan(held,2,roster);
assert.deepEqual([transfer.a.actor,transfer.a.hand,transfer.b.actor,transfer.b.hand],[4,1,4,0]);
assert.equal(closeBallPlan({...held,throw:{...incoming,t:.3}},2,roster),null,'one authoritative ball at release');
const catchBall=closeBallPlan(f,1.99,roster);
assert.deepEqual(catchBall.endpoint,[0,1.73,0]);assert.equal(catchBall.align,1);
assert.equal(closeBallPlan(f,2.2,roster).align,0);
const miss={...f,manual:{holder:null,secured:false}};noteClosePlay(miss,'receive',[th,4,false,false,f.runners[0]]);
assert.equal(closeBallPlan(miss,2,roster),null);
const reviewGame={...eligible,mode:'match',baseCoords:bases,replayView:'flight',replayCloseMoment:{base:4,time:2,runnerId:'a'},replayChallenge:false};
assert(replayClosePlan(reviewGame)?.points?.length>=8);
assert.deepEqual(replayClosePlan(reviewGame),replayClosePlan({...reviewGame,replayAngle:2}),'replay angle does not flip on a verdict');
assert.equal(replayClosePlan({...reviewGame,replayView:'overhead'}),null);
const game={...eligible,mode:'match',pitch:null,time:100,half:'top',inning:1,outs:0,bases:[true,true,false],baseCoords:bases,homeScore:0,awayScore:0,resultCutsEnabled:true,paused:false,hit:{kind:'live'}};
const review=new PlayReview();
const field=game.field={...f,elapsed:0,throw:{...incoming,t:.10}};
review.capture(game);
field.elapsed=.05;field.throw.t=.15;review.capture(game);
field.elapsed=.13;field.throw=null;noteClosePlay(field,'receive',[th,4,false,false,null],230);review.capture(game);
review.clip={game,...review.makeClip(game,{frames:review.record.frames,closeMoment:null,hit:game.hit})};
assert(review.open(game,'flight',{leadIn:false}));
review.playback.clock=.025;
assert.equal(review.frame(0).game.field.throw.t,.125);
review.playback.clock=.135;
assert(closeReception(review.frame(0).game.field));
review.playback.clock=.025;
const earlier=review.frame(0).game;
assert.equal(earlier.field.throw.t,.125);assert(!closeReception(earlier.field),'reverse seek clears a future catch');
review.close();assert.equal(game.paused,false);
// Older clips have no closeVisual fields. Same scene, no module assumptions.
const historic=JSON.parse(JSON.stringify(review.record.frames));
for(const f of historic){delete f.closeVisual;if(f.manual){delete f.manual.lastThrow;delete f.manual.lastOut;delete f.manual.pickupAt;delete f.manual.bagAt;delete f.manual.initialBases;}}
review.clip={game,...review.makeClip(game,{frames:historic,hit:game.hit})};
assert(review.open(game,'flight',{leadIn:false}));review.playback.clock=.135;
const old=review.frame(0).game;assert(old.field.ball);assert.equal(closeReception(old.field),null);
review.close();
console.log('PASS: weak journal, left-hand custody, untouched trajectory, mode scope, replay no-flip and backward seeks');
