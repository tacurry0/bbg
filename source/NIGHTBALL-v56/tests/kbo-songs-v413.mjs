import assert from 'node:assert/strict';
import {rallySong,BallparkMusic} from '../dist/music.js';
import {readFile} from 'node:fs/promises';
const g={mode:'match',inning:1,totalInnings:3,half:'top',side:'away',awayScore:0,homeScore:1,phase:'aim',bases:[false,false,false]};
const saved=Math.random,fetchOld=globalThis.fetch;
try{
 let rolls=0;
 Math.random=()=>{rolls++;return .5};
 const m=new BallparkMusic({context:{currentTime:0,decodeAudioData:b=>b.byteLength}});
 globalThis.fetch=async url=>({ok:true,arrayBuffer:()=>readFile(url)});
 for(const team of ['kbo-ss','kbo-kt','kbo-lg','kbo-ob']){
  const state={},pick=()=>rallySong(state,g,team,g.bases[1]||g.bases[2]);
  g.bases=[false,false,false];assert.equal(pick(),null);
  g.bases[team==='kbo-ss'?0:1]=true;
  const track=pick();assert.equal(track,'preset:'+team);assert(await m.buffer(track)>400000);
  for(let j=0;j<50;j++)assert.equal(pick(),track);
  g.bases[1]=true;
  if(team==='kbo-ss'){assert.equal(pick(),'preset:kbo-ss-chance');assert(await m.buffer(pick())>3000000);}
  g.bases.fill(false);assert.equal(pick(),null);
  g.bases[1]=true;if(team!=='kbo-ss')assert.equal(pick(),null);
 }
 assert.equal(rolls,4);
 Math.random=()=>.98;
 const state={};assert.equal(rallySong(state,g,'kbo-lg',true),null);
 g.bases.fill(true);assert.equal(rallySong(state,g,'kbo-lg',true),'preset:kbo-lg');
 g.bases.fill(false);g.inning=3;assert.equal(rallySong({},g,'kbo-kt',false),'preset:kbo-kt');
 assert.equal(rallySong({},g,'kbo-ht',false),null);
 console.log('PASS 5 recordings, rally gating, loaded bases, final inning and Samsung switch');
}finally{Math.random=saved;globalThis.fetch=fetchOld;}
const audio={context:{currentTime:0,createGain:()=>({connect(){},gain:{setValueAtTime(){},setTargetAtTime(){}}}),createBufferSource:()=>({connect(){},start(){},stop(){}})},master:{}};
const mix=new BallparkMusic(audio,{});
mix.buffer=async()=>({numberOfChannels:1,duration:2,getChannelData:()=>new Float32Array(44).fill(.2)});
mix.update(null,{cheer:64,results:62,overlap:30},true,true);
await mix.start('home','preset:control',true);
const ref=mix.slots.home.volume;assert(ref>0);
for(const k of ['kt','lg','ss','ss-chance','ob']){
 mix.announcing=false;mix.game={phase:'aim'};
 await mix.start('home','preset:kbo-'+k,true);
 const song=mix.slots.home;assert(Math.abs(song.volume/ref-.3)<1e-6);
 const before=song.volume;
 for(const phase of ['pitch','miss','result','aim']){
  mix.game.phase=phase;mix.announcing=true;mix.mix();assert.equal(song.volume,before);
 }
 mix.game.phase='field';mix.game.field={};mix.mix();assert(song.volume<before);
}
console.log('PASS KBO 30% and steady pitch calls');
