'use strict';
const assert=require('node:assert/strict'),{loadEngine,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),action=type=>({ball:{x:1,y:2,z:.4},fielders:[{action:{type,time:0,dx:1,dy:0}}]});
 const incomplete={hands:[new T.Group(),new T.Group()],body:new T.Group(),root:new T.Group(),motionStyle:{}};
 assert.throws(()=>r.poseFielder.call({poseArm(){}},incomplete,0,action('jump'),.2),/scale/,'the obsolete browser fixture fails because it omits the real glove');
 const actor=r.makePlayer('fielder','home',7),club=NightTeams.get('owls');r.stylePlayer(actor,'home',7,club,null,null,club.batters[0]);
 for(const type of ['jump','dive','wall','robbery','stop','bobble']){
  r.animatePlayer(actor,0,0,0,200,false);r.poseFielder(actor,0,action(type),.2);
  for(const part of [actor.root,actor.body,...actor.hands,...actor.feet,...actor.arms,...actor.forearms])assert([...part.position.toArray(),...part.quaternion.toArray(),...part.scale.toArray()].every(Number.isFinite),type);
 }
 console.log('PASS campaign pose fixture: old stub reproduces missing glove.scale; actual initialized rig handles all six existing actions with finite transforms. No runtime guard or campaign rule changed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
