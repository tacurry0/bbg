// The bundled/generated pack must be silent, including when the old switch
// was already on. A chosen custom song and the pre-existing recordings stay.
import assert from 'node:assert/strict';
import {BallparkMusic,musicSettings,trackForEvent} from '../dist/music.js';
import {supporterPulse} from '../dist/pack-supporters.js?v=400';
const reads=[],sources=[],vault=[];
const pcm={numberOfChannels:1,duration:2,getChannelData:()=>new Float32Array(48).fill(.18)};
const audio={context:{currentTime:0,decodeAudioData:async()=>pcm,createBuffer:()=>pcm,
 createGain:()=>({connect(){},disconnect(){},gain:{setValueAtTime(){},setTargetAtTime(){}}}),
 createBufferSource:()=>({connect(){},disconnect(){},start(){sources.push(this)},stop(){this.onended?.();}})},master:{}};
const prev=globalThis.fetch;globalThis.fetch=async url=>{reads.push(String(url));return {ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}};
const m=new BallparkMusic(audio,{get:async id=>{vault.push(id);return {file:new Blob([new Uint8Array(2)])}}});
const old=musicSettings({supporters:true,assignments:{}});
const tick=async()=>{for(let i=0;i<16;i++)await Promise.resolve()};
try{
 // This used to bypass the old pack switch when a hidden favorite existed.
 for(const club of ['owls','npb-g','custom-team-momonga','legacy-missing']){
  m.update(null,old,true,false,true,80,{menu:true,club});await tick();
  assert.equal(m.slots.dugout,undefined);
 }
 assert.equal(reads.length+sources.length+vault.length,0);
 const g={qualityMatch:true,teams:{home:{id:'npb-g'},away:{id:'npb-t'}},side:'home',userSide:'home',batter:{id:'p'},bases:[false,false,false],battingIndex:{home:0,away:0},homeScore:0,awayScore:0,inning:1,half:'bottom',outs:0,batFinished:false,phase:'aim',time:50};
 m.update(g,old,true,true);await tick();
 assert(supporterPulse(g)?.energy>0,'visual flags still work without audio');
 assert.equal(m.slots.home,undefined,'default batting cue silent');
 g.bases=[false,true,false];
 m.update(g,old,true,true);await tick();
 assert.equal(m.slots.home,undefined,'automatic chance cue silent');
 m.result(g,'hit','p','home');await tick();
 g.homeScore=1;g.batFinished=true;g.phase='result';g.field={outcome:'hr',resolved:true};g.time=80;
 m.update(g,old,true,true);await tick();
 assert(supporterPulse(g).energy>.72,'confirmed score still excites animated stands');
 g.phase='ended';m.update(g,old,true,true);await tick();
 for(const kind of ['cheer','chance','hit','score','homer','victory']){
  const id='7p-supporters:npb-g:'+kind;
  assert.equal(await m.buffer(id),null);
  assert.equal(await m.preview(id,'cheer'),false);
  assert.equal(trackForEvent({assignments:{x:{cheer:id}}},['cheer'],['x'],'preset:stadium'),null);
 }
 assert.equal(reads.length+sources.length+vault.length,0,'no generated pack download, decode or playback');
 const chosen=musicSettings({supporters:true,assignments:{'team:npb-g':{cheer:'user:mine',hit:'user:hit'}}});
 g.bases=[false,false,false];g.batFinished=false;g.phase='aim';m.update(g,chosen,true,true);await tick();
 assert.equal(m.slots.home?.id,'user:mine');assert(m.slots.home.source.loop);
 m.result(g,'hit','p','home');await tick();assert.equal(m.slots['result:home:hit']?.id,'user:hit');
 assert.deepEqual(vault,['user:mine','user:hit']);
 g.teams.home={id:'custom-team-momonga'};m.update(g,old,true,true);await tick();
 assert.equal(m.slots.home?.id,'preset:momonga-cheer');
 m.characterVoice(g,{side:'home',clubId:'custom-team-momonga',playerId:'p',kinds:['success']});await tick();
 assert(Object.values(m.slots).some(x=>x.id==='preset:momonga-success'&&x.source));
 assert(reads.some(x=>x.includes('/assets/audio/momonga-')));
 assert(reads.every(x=>!x.includes('/assets/pack-supporters/')));
 console.log('PASS: no home loop or generated team cues (normal/chance/hit/score/homer/victory); old on/assignment safe, visual supporters, chosen tracks and character audio remain');
}finally{globalThis.fetch=prev}
