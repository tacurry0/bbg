// Inspect the IDs used by normal profile selection without serializing any saves.
'use strict';
const {loadEngine}=require('./helpers/action-fixtures-v383.cjs'),assert=require('node:assert/strict');
loadEngine();
(async()=>{
 const {clips}=await import('../dist/motion-library.js?v=391'),M=await import('../dist/match-motion.js?v=391');
 const count=Object.fromEntries(clips.map(c=>[c.id,0])),clubs={},report={clubs,counts:count};
 for(const c of NightTeams.matchTeams){
  if(c.customModel){clubs[c.id]={mode:'existing non-human rig'};continue;}
  const club=clubs[c.id]={batters:0,pitchers:0,motions:{}};
  for(const role of ['pitchers','batters'])for(const p of c[role]){
   club[role]++;
   const actor={profileId:String(p.id??p.no)},base=role==='pitchers'?NightGame.pitchingForm(p):NightGame.battingForm(p);
   M.bindMotion(actor,p);
   for(const family of role==='pitchers'?['pitch','ritual','cheer']:['bat','entry','homer','strikeout','ready','run','cheer']){
    const slot=family==='pitch'||family==='bat'?base:'any',id=M.chooseMotion(actor,family,slot).id;
    assert.equal(M.chooseMotion({profileId:String(p.id??p.no)},family,slot).id,id);
    club.motions[id]=(club.motions[id]||0)+1;count[id]++;
   }
  }
 }
 report.notInShippedRosters=Object.keys(count).filter(k=>!count[k]);
 report.eligible=Object.keys(count).length-report.notInShippedRosters.length;
 console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
