(function(root){
 'use strict';
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 const smooth=n=>{const x=clamp(n);return x*x*(3-2*x);};
 const regular=g=>!!g?.inMatch&&g.regularPlay&&!g.training&&!g.practice&&!g.derby&&!g.realBoard&&!g.variety&&!g.umpireMode&&!g.spectate&&!g.onlineGame&&!g.onlineMatch&&!g.remoteSide&&!g.mirror&&!g.competition&&!g.apbcFixtureId&&!g.ctFixture&&!g.worldFixture&&!g.scrimmageGame&&!g.campaign&&!g.park?.customSpec&&!g.fastForward&&!g.replayView;
 const platePhase=new Set(['aim','windup','pitch','miss','result','abs-call']);
 function plateVisible(g,view){
  return regular(g)&&g.centerFieldView&&view==='center-field'&&platePhase.has(g.phase)&&!g.field&&!g.broadcastCut&&!g.broadcastIntro&&!g.pitch?.strikeCelebration&&!g.absCalledStrikeout;
 }
 function stance(g){
  const p=g.pitch,u=clamp(p?.progress||0,0,1.24);
  if(!p||!['pitch','miss','result','abs-call'].includes(g.phase))return {x:0,y:0,low:0,block:0,receive:false,impact:0};
  const tracked=g.pitchAt?.(u)||{x:0,y:0};
  const miss=!!(p.loosePitch||p.hitBatter||p.hitByPitch||p.foulTip);
  // React to the flight as it arrives; never read selected zone or cursor
  // in aim/setup. Textures/actors consume no gameplay RNG.
  const e=smooth((u-.67)/.31),block=p.bounceAt?smooth((u-Math.min(p.bounceAt,.95))/.16):0;
  const x=clamp((tracked.x||0)*e,-1.6,1.6), y=clamp((tracked.y||0)*e,-1.5,1.7);
  const receive=!miss&&!block&&!g.field&&u>=1&&Math.abs(x)<1.58&&Math.abs(y)<1.62;
  return {x,y,low:clamp((y-.18)*.68),block,receive,impact:receive?Math.sin(Math.PI*clamp((u-1)/.17)):0};
 }
 root.BbgPlateLife=Object.freeze({regular,plateVisible,stance});
})(globalThis);
