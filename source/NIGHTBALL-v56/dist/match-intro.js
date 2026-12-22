/* v350: Opening direction is deterministic and independent of match RNG. */
(()=>{
'use strict';
const LINEUP_DURATION=14000,DURATION=34200,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const programs=[
 ['broadcast',['venue','versus','away-pitcher','home-pitcher','lineup','playball']],
 ['entrance',['venue','entrance','versus','home-pitcher','lineup','playball']],
 ['pitchers',['away-pitcher','home-pitcher','versus','battery','lineup','playball']],
 ['slugger',['batter','versus','away-pitcher','practice','lineup','playball']],
 ['field',['field','entrance','versus','battery','lineup','playball']],
 ['crowd',['crowd','versus','away-pitcher','huddle','lineup','playball']],
 ['cinema',['detail','batter','versus','battery','lineup','playball']],
 ['faceoff',['versus','faceoff','away-pitcher','home-pitcher','lineup','playball']],
 ['night',['venue','crowd','versus','battery','lineup','playball']],
 ['final',['venue','faceoff','versus','huddle','lineup','playball']]
];
const lengths=[2600,2600,2400,2400,LINEUP_DURATION,2000];
const lineupTimes=Object.freeze([14000,44000,14000,14000,26000,44000,28000,44000,54000,44000]);
// Match timing, independent from the ten individual style previews.
const DEFENSE_ENTRY_MS=20000,HOME_ENTRY_MS=DEFENSE_ENTRY_MS,AWAY_DEFENSE_MS=DEFENSE_ENTRY_MS,ATTACK_BOARD_MS=7000,READY_MS=2000;
function lineupDuration(style){return lineupTimes[style]??LINEUP_DURATION;}
const shotGroups={
 venue:[['aerial',0,32,40,55,8],['stadium-sweep',22,20,32,51,-10]],
 versus:[['first-base-wide',19,9,23,51,-4],['third-base-wide',-19,9,23,51,4]],
 'away-pitcher':[['mound-low',-3.1,1.95,6,43,1],['mound-threequarter',4.1,2.8,5.7,46,-.9]],
 'home-pitcher':[['mound-front',1.5,2.4,6.6,40,-.7],['mound-profile',-5,2.2,4.5,44,.9]],
 lineup:[['infield-lineup',9,7.5,16,50,-2.5],['lineup-overlook',-10,8.6,17.5,54,2]],
 entrance:[['dugout-track',10,4.5,14,49,-1.5],['foul-line-track',-8.5,3.8,16,46,2.8]],
 battery:[['battery-side',10,5.8,11.2,51,-1.2],['battery-behind',-5.5,4,16,50,1.4]],
 batter:[['batting-close',3.9,2.5,5.6,43,-.7],['on-deck-profile',-4.3,2.8,5.1,44,.8]],
 field:[['diamond-orbit',16,14,23,53,-5],['diamond-low',-15,7.6,22,48,4]],
 crowd:[['stands-pan',29,13,30,52,-8],['outfield-wide',-26,17,35,56,7]],
 huddle:[['team-circle',8,6.5,13,49,-2],['team-overhead',-5.5,10,12.8,53,1.6]],
 practice:[['infield-practice',10,5.8,14,48,-1.7],['warmup-side',-12,6.1,15,49,2]],
 detail:[['glove-detail',3.1,1.35,4.4,40,-.45],['cleats-detail',-3.2,1.05,4.8,41,.45]],
 faceoff:[['captains-front',0,2.9,10,45,.8],['captains-side',6.4,3.3,10,49,-1.2]],
 playball:[['plate-ready',.18,3.6,8.8,49,0],['plate-wide',2.5,4.4,11,51,-1]]
};
const motionGroups={
 'away-pitcher':['cap','glove-set','stretch','nod','warm-throw','breath'],
 'home-pitcher':['rosin','cap','glove-set','warm-throw','shoulder','nod'],
 battery:['warm-throw','mitt','crouch','signal','return-ready'],
 batter:['practice-swing','grip','bat-tap','shoulder','look','stretch'],
 entrance:['jog','wave','cap','point','bounce','look'],
 huddle:['cheer','clap','fist','high-five','nod','bounce'],
 lineup:['stretch','clap','wave','cap','look','glove-set'],
 practice:['grounder','side-throw','stretch','mitt','jog','look'],
 faceoff:['fold','nod','glove-set','grip','look','breath'],
 detail:['glove-set','grip','cleats','rosin'],
 crowd:['wave','clap','point'],field:['jog','grounder','stretch'],
 venue:['breath'],versus:['look'],playball:['ready','signal']
};
const motions=[...new Set(Object.values(motionGroups).flat())];
function eligible(g){return !!(g&&!g.variety&&!g.realBoard&&!g.derby&&!g.career&&!g.timeAttack&&!g.fastForward&&!g.spectate);}
function enabled(g){return !!(g?.broadcastIntro&&eligible(g));}
function halfKey(g){return [g?.inning??1,g?.half==='bottom'?'bottom':'top'].join('/');}
function canHalfIntro(g){return !!(eligible(g)&&g.isFixture&&g.phase==='change'&&g.inning===1&&g.half==='bottom'&&g.halfBreak?.inning===1&&g.halfBreak?.half==='top');}
function programIndex(g){
 const seed=hash([g?.conditionSeed,g?.park?.id,g?.teams?.away?.id,g?.teams?.home?.id].join('/'));
 if(g?.apbcFinal||g?.npbPostseason)return seed%3===0?7:9;
 if((String(g?.park?.id||'').includes('night')||g?.park?.theme==='dome')&&seed%4===0)return 8;
 return seed%10;
}
function previewPlan(g,index=programIndex(g)){
 index=((Number(index)||0)%programs.length+programs.length)%programs.length;
 const [id,kinds]=programs[index],seed=hash([g?.conditionSeed,g?.park?.id,g?.teams?.away?.id,g?.teams?.home?.id,id].join('/'));
 const lineupStyle=Number.isInteger(g?._lineupPreviewStyle)&&g._lineupPreviewStyle>=0&&g._lineupPreviewStyle<10?g._lineupPreviewStyle:hash(seed+'/starting-lineup')%10;
 let at=0;const scenes=kinds.map((kind,i)=>{const start=at,end=at+=(kind==='lineup'?lineupDuration(lineupStyle):lengths[i]),h=hash(seed+'/'+i),side=kind==='away-pitcher'||kind==='batter'?'away':'home';return {kind,index:i,start,end,side,shot:shotGroups[kind][h%2],wipe:(h>>>5)%6};});
 return {id,index,seed,duration:at,lineupStyle,card:(seed>>>7)%5,playball:(seed>>>12)%5,scenes,preview:true};
}
function presentationMode(g){return !g?.onlineGame&&['standard','fast'].includes(g?.presentationMode)?g.presentationMode:'full';}
// Use one match seed for both halves. Never let local UI settings or the
// viewer's team change the draw on a second client or after restoring a save.
function lineupPair(g,half,mode){
 const key=hash([g.conditionSeed,g.park?.id,g.teams?.home?.id,g.teams?.away?.id,'lineup'].join('/'));
 const back=half==='bottom',defense=[8,9,6,7,2],attack=mode==='standard'?[3,0,10,1]:[3,0,10,1,4,5];
 return [defense[(key+(back?2:0))%defense.length],attack[((key>>>9)+(back?1:0))%attack.length]];
}
function plan(g,index=programIndex(g)){
 if(Number.isInteger(g?._lineupPreviewStyle))return previewPlan(g,index);
 index=((Number(index)||0)%programs.length+programs.length)%programs.length;
 const [id,kinds]=programs[index],half=g?.half==='bottom'?'bottom':'top',bat=half==='top'?'away':'home',field=bat==='away'?'home':'away';
 const seed=hash([g?.conditionSeed,g?.park?.id,g?.teams?.away?.id,g?.teams?.home?.id,id,halfKey(g)].join('/'));
 const specs=[],mode=presentationMode(g);
 const [def,atk]=g._lineupPreviewPair||lineupPair(g,half,mode);
 if(mode==='fast'){
  if(half==='top')specs.push({kind:'versus',ms:800,side:field});
  specs.push({kind:'playball',ms:half==='top'?400:650,side:field});
 }else{
 if(half==='top'){
  const scenic=kinds.find(k=>['venue','field','crowd'].includes(k))||'venue';
  // The pitcher is introduced once, in the nine-player defensive lineup.
  specs.push({kind:scenic,ms:mode==='standard'?1200:2600,side:field},{kind:'versus',ms:mode==='standard'?1200:2600,side:field});
 }
 // Keep the existing maximum budget. A static field map needs less time
 // than nine individual arrivals, as do the five paired portraits.
 const defenseMs=def===2?7000:def===6?13500:DEFENSE_ENTRY_MS;
 specs.push({kind:'lineup',ms:mode==='standard'?Math.min(10800,defenseMs):defenseMs,side:field,lineupSide:field,lineupStyle:def,lineupRole:'defense',lineupRoleMotion:def===8});
 specs.push({kind:'lineup',ms:mode==='standard'?4000:ATTACK_BOARD_MS,side:bat,lineupSide:bat,lineupStyle:atk,lineupRole:'attack'});
 specs.push({kind:'playball',ms:mode==='standard'?800:READY_MS,side:field});
 }
 let at=0;const scenes=specs.map(({ms,...spec},i)=>{const start=at,end=at+=ms,h=hash(seed+'/'+i);return {...spec,index:i,start,end,shot:shotGroups[spec.kind][h%2],wipe:(h>>>5)%6};});
 return {id,index,seed,half,bat,field,mode,duration:at,lineupStyle:def,card:(seed>>>7)%5,playball:(seed>>>12)%5,scenes};
}
function frame(g,index){
 const p=plan(g,index),t=clamp(Number(g?.phaseTime)||0,0,p.duration),scene=p.scenes.find(s=>t<s.end)||p.scenes.at(-1);
 return {...scene,program:p.id,programIndex:p.index,seed:p.seed,half:p.half,lineupStyle:scene.lineupStyle??p.lineupStyle,card:p.card,playball:p.playball,progress:clamp((t-scene.start)/(scene.end-scene.start)),elapsed:t-scene.start,duration:scene.end-scene.start,lineupPreviewMotion:p.preview?g._lineupPreviewMotion||'':''};
}
function motion(frame,identity,index=0){
 const pool=motionGroups[frame.kind],h=hash(frame.seed+'/'+frame.index+'/'+identity+'/'+index);
 return {id:pool[h%pool.length],phase:(h%1700)/1700,side:h&1?1:-1};
}
function focus(kind){
 if(kind.endsWith('-pitcher')||kind==='detail')return [0,1.72,18.4];
 if(kind==='batter')return [0,1.56,1.6];
 if(kind==='faceoff')return [0,1.6,20];
 if(kind==='battery')return [0,1.25,9];
 if(kind==='entrance')return [0,1.55,12.5];
 if(kind==='huddle'||kind==='lineup')return [0,1.6,24];
 if(kind==='practice')return [0,1.25,25];
 if(kind==='playball')return [0,1.05,18.4];
 if(kind==='field')return [0,1,27];
 return [0,1.1,34];
}
function camera(frame,aspect=1,progress=frame.progress,still=false){
 const [name,x,y,z,fov,drift]=frame.shot,target=focus(frame.kind),u=still?.5:smooth(progress),portrait=aspect<.85;
 if(frame.kind==='playball'){
  const p=still?1:smooth(progress),a=name==='plate-wide'?1-p:0;
  return {name,position:[.18+2.3*a,3.6+.8*a,8.8+2.2*a],target:[0,1.05,-18.4],fov:49+2*a};
 }
 // Track the actual group centroid, not a stationary point after the entrance.
 if(frame.kind==='entrance'){
  const k=smooth(clamp(((still?.5:progress)-.09)/.88));target[0]=-14*(1-k);target[2]=5.2+(12.75-5.2)*k;
 }
 if(frame.kind==='detail')target[1]=name==='cleats-detail'?.55:1.15;
 const group=['entrance','lineup','huddle','faceoff','practice'].includes(frame.kind);
 const depth=portrait?(group?Math.max(1.22,.85/aspect):1.22):1;
 return {name,position:[target[0]+(x+(u-.5)*drift)*depth,y+(portrait?.18:0),-target[2]+z*depth],target:[target[0],target[1],-target[2]],fov:clamp(fov+(portrait?8:0),38,67)};
}
// The first scenic slot owns at most one off-field camera. Its end stays
// exactly where plan() put it. A resumed game never re-opens the shot.
const exteriorVenues=new Set('es-con tokyo-dome nagoya-dome koshien miyagi paypay-dome kyocera-dome jingu yokohama mazda belluna-dome zozo-marine niigata-eco toyama shimizu-ihara taipei-dome dome night brick sky harbor river jamsil suwon-kt gwangju-kia incheon-landers gocheok sajik changwon-nc daejeon-hanwha daegu-lions'.split(' '));
function exterior(g){
 if(!enabled(g)||!g.qualityMatch||g.mode!=='match'||g.onlineGame||g.mirror||g.replayView||g.inning!==1||g.half!=='top'||g.park?.custom||!exteriorVenues.has(g.park?.id)||g.phaseTime>0||Number.isInteger(g._lineupPreviewStyle))return null;
 const p=plan(g),s=p.scenes[0];
 if(s.start!==0||!['venue','field','crowd'].includes(s.kind))return null;
 return {id:g.park.id,end:s.end,view:hash(p.seed+'/facade')%2?'gate':'wide'};
}
globalThis.NightIntro=Object.freeze({exterior,DURATION,LINEUP_DURATION,lineupDuration,DEFENSE_ENTRY_MS,HOME_ENTRY_MS,AWAY_DEFENSE_MS,ATTACK_BOARD_MS,READY_MS,programs,shotGroups,motions,enabled,canHalfIntro,halfKey,presentationMode,previewPlan,plan,frame,motion,camera,focus,smooth});
})();