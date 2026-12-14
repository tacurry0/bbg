// node tests/stadium-branding-ultra.cjs • no disk/network/media access
'use strict';
const assert=require('node:assert/strict');
global.window=globalThis;
for(const f of ['ratings-data','players','pro-parks','stadium-layout-ultra','stadium-data-ultra','stadium-editor','stadium-branding-ultra','stadium-events-ultra','pennant','game'])require('../dist/'+f+'.js');
const L=NightStadiumLayout,B=NightBrand,E=NightParkEvents,S=NightStadium,P=NightPlayers,D=NightStadiumData;
const report={templates:[],unchangedShots:0,officialBypass:0,modeCounts:{},protectedPoints:0};
const park=s=>S.makePark(s,'custom-qa-crest');
const env=p=>({
 stand:a=>({radius:P.wallDistance(p,a)+14,height:9,frontRadius:P.wallDistance(p,a)+2,frontHeight:P.fenceHeight(p,a)+2}),
 boundary:()=>p.customSpec.foulWidth,board:{pos:[0,21,140],angle:0,width:36,height:14},benches:{first:{offset:12,size:12},third:{offset:12,size:12}}
});
const club={name:'自作チーム球団',mark:'YT',color:'#fffffe',accent:'#ff5500',logo:'https://invalid.invalid/logo.png'};
const shot=s=>{const p=park(s);return B.surfaces(p,env(p));};
const id='su-'+'a'.repeat(64);
const h=L.template('harbor');
for(const x of L.templates){
 const s=L.template(x.id),state=structuredClone(s),base=park(s),newSpec=B.applyTeam(s,club);
 newSpec.ultra.events=E.normalize({preset:'festive'});
 assert.deepEqual(s,state,'template unchanged');
 assert.equal(newSpec.ultra.brand.team.logo,'');
 assert.equal(newSpec.ultra.brand.team.short,'YT');
 assert.equal(newSpec.ultra.brand.initials,true);
 assert(B.contrast(newSpec.wallColor)>=6.5);
 assert.equal(D.meta(newSpec.ultra,{strict:true}).brand.team.name,club.name);
 const p=park(newSpec),a=shot(newSpec);
 report.templates.push([x.id,a.list.length,a.cuts]);
 for(const {xs,h,section} of a.list){
  if(!['lf','lc','cf','rc','rf'].includes(section))continue;
  for(const [x,y,z] of xs){
   const theta=Math.atan2(x,z),r=Math.hypot(x,z);
   const near=Math.round(theta*16/Math.PI)*Math.PI/16;
   assert(Math.abs(theta-near)*r>2.35,'distance marker margin');
   assert(Math.abs(x)>newSpec.eyeWidth/2,'batter eye clear');
   assert(y-h/2>0&&y+h/2<P.fenceHeight(p,theta));
   assert(Math.abs(P.wallDistance(p,theta)-r-.105)<1e-6);
   report.protectedPoints++;
  }
 }
 for(let direction=0;direction<5;direction++)for(const type of ['liner','fly','wall','ground']){
  const k={direction,type};
  assert.deepEqual(NightGame.stadiumTestHit(p,k),NightGame.stadiumTestHit(base,k));
  ++report.unchangedShots;
 }
}
for(const p of P.parks)if(!p.custom){assert.equal(B.mount(null,null,p,{board:{}}),null);report.officialBypass++;}
assert(report.officialBypass>=31);
const old=S.clampSpec({name:'旧球場',adText:'OLD SIGN',adColor:'#a85555'});
assert.equal(B.mount(null,null,park(old),{board:{}}),null);
assert.equal(park(old).customSpec.adText,'OLD SIGN');
assert.equal(B.designs(h)['home:1'].text,'NIGHTBALL');
const locked=B.applyTeam({...h,ultra:{...h.ultra,locks:{wallColor:true,seatColor:true,'brand.frame':true}}},club);
assert.equal(locked.wallColor,h.wallColor);assert.equal(locked.seatColor,h.seatColor);
const t=B.applyTeam(h,club);
for(const mode of ['team','real','custom','minimal','off']){
 const s=B.editAd(t,'all',mode,{image:id,text:'BRAND A'}),out=B.designs(s);
 const keys=Object.keys(out).filter(k=>out[k].mode!=='off');report.modeCounts[mode]=keys.length;
 if(mode==='off')assert.equal(shot(s).list.filter(q=>q.q.mode!=='blank'&&!q.crest).length,0);
 if(mode==='custom')for(const key of keys)if(key.endsWith(':1'))assert.notEqual(out[key].image,out[key.replace(':1',':0')].image);
}
assert.equal(report.modeCounts.team,26);
let edit=B.editAd(t,'lf:0','custom',{text:'REI'});
const before=B.designs(edit)['lf:0'];
edit=B.editAd(edit,'all','custom',{text:'OTHER',image:id});
assert.deepEqual(B.designs(edit)['lf:0'],before,'global asset may not leak onto locked surface');
const shifted={...edit,left:122,leftCenter:136};
assert.deepEqual(B.designs(shifted)['lf:0'],before);
assert.notEqual(shot(edit).list.find(q=>q.id==='lf:0').w,shot(shifted).list.find(q=>q.id==='lf:0').w);
assert.equal(B.swap(edit,'lc:0','lf:0'),edit,'cannot replace a fixed destination');
const swap=B.swap(edit,'lf:0','rc:0');
assert.equal(B.designs(swap)['rc:0'].text,'REI');
assert.equal(B.designs(swap)['rc:0'].lock,true);
const changed=B.editAd(B.toggleFace(swap,'rc:0'),'rc','off');
assert.equal(B.designs(changed)['rc:0'].mode,'off');
assert.equal(B.designs(B.editAd(edit,'rf:0','blank'))['rf:0'].mode,'blank');
assert(B.panel(edit,{section:'ads',zone:'lc',slot:'lc:1'}).includes('value="lc:1" selected'));
const unusual=B.applyTeam(t,{name:'<svg onload="bad">',mark:'"><x>',logo:'../outside.png'});
assert(!B.panel(unusual,{section:'brand',team:club}).includes('<svg'));
assert.equal(unusual.ultra.brand.team.logo,'');
const pref={sound:true,music:{results:70,cheer:55},soundVolume:78};
let launched=0,stops=0,unlock=0,peak=0,schedule;
const ctx={currentTime:0,createBufferSource(){return {connect(){},disconnect(){},start(){launched++;},stop(){stops++;}};},
 createGain(){return {connect(){},disconnect(){},gain:{setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(v){peak=Math.max(peak,v);}}};}};
const m={audio:{context:ctx,master:{}},buffer:async()=>({duration:6})};
E.configure({music:m,getSettings:()=>pref,unlock:()=>unlock++});
const show={...t,ultra:{...t.ultra,events:E.normalize({preset:'festive'})}};
const game=(extra={},s=show)=>({park:park(s),phase:'intro',inning:1,side:'away',half:'top',awayScore:0,homeScore:0,session:{pitches:1},...extra});
const run=g=>E.sync(g,{active:true,enabled:false});
let g=game(),snapshot=structuredClone(g);
run(g);assert.equal(E.state(g).kind,'start');
assert.deepEqual(g,snapshot);
g.field={resolved:false,outcome:'hr'};
E.onEvent(g,'hit',{kind:'hr'});assert.equal(E.state(g).kind,'start');
g.field={resolved:true,outcome:'foul',foul:true};E.onEvent(g,'hit',{kind:'foul'});assert.equal(E.state(g).kind,'start');
g.field={resolved:true,outcome:'hr'};g.awayScore=1;g.phase='result';
E.onEvent(g,'hit',{kind:'hr'});
const homer=E.state(g);assert.equal(homer.fireworks,true);
E.onEvent(g,'hit',{kind:'hr'});assert.equal(E.state(g),homer);
E.sync(g,{active:true,replay:true,enabled:true});assert.equal(E.state(g),null);
run(g);E.onEvent(g,'hit',{kind:'hr'});assert.equal(E.state(g),null);
g.field=null;g.awayScore=2;E.onEvent(g,'scoring-walk');assert.equal(E.state(g).kind,'score');
E.sync(null);assert.equal(E.state(g),null);
for(const key of ['fastForward','realBoard','derby','replayView','paused']){
 const skipped=game({[key]:true});run(skipped);assert.equal(E.state(skipped),null);
}
const home=game({phase:'aim'}, {...show,ultra:{...show.ultra,events:E.normalize({homeOnly:true,preset:'festive'})}});
run(home);home.awayScore++;E.onEvent(home,'scoring-walk');assert.equal(E.state(home),null);
home.side='home';home.half='bottom';home.homeScore++;E.onEvent(home,'scoring-walk');assert.equal(E.state(home).kind,'score');
const closed={venue:'retractable',roofOpen:'closed',ultra:{events:{preset:'festive',hr:{lights:false,board:false,fireworks:true}}}};
const indoor=E.effect(closed,'hr');assert(indoor.lights&&indoor.board&&!indoor.fireworks);
assert(E.effect({...closed,roofOpen:'open'},'hr').fireworks);
assert(!E.effect(show,'score').fireworks);
assert.equal(E.effect({ultra:{events:{preset:'off'}}},'hr'),null);
pref.reduceMotion=true;assert(!E.effect(show,'hr').fireworks);pref.reduceMotion=false;
pref.graphicsQuality='low';assert(E.effect(show,'hr').low);
assert.equal(E.effect({ultra:{events:{preset:'subtle'}}},'hr').fireworks,false);
// Trigger the production finishBall method (forced ruling, not a natural game).
const confirmed=[];
for(const template of ['harbor','dome']){
 const spec=L.template(template);spec.ultra.events=E.normalize({preset:'festive'});
 const field=park(spec);
 const seen=[];
 let match;
 match=new NightGame('match','standard',(type,value)=>{
  if(type==='hit'||type==='scoring-walk')E.onEvent(match,type,value);
  if(type==='sound'||type==='cue')seen.push([type,value]);
 },{weather:'clear',wind:0,conditionSeed:'brand-homer'});
 match.park=field;
 match.beginHalf();
 run(match);
 const before=E.state(match);
 match.startField(30,20,0,true);match.finishBall('foul');
 assert.equal(E.state(match),before);
 match.startField(50,33,0,true);
 assert.equal(E.state(match),before);
 match.finishBall('hr');
 const event=E.state(match);
 assert.equal(event.kind,'hr');assert.equal(event.fireworks,template==='harbor');
 assert.equal(match.awayScore,1);assert.equal(match.homeScore,0);
 assert.equal(seen.filter(q=>q[1]==='homer'&&q[0]==='sound').length,1);
 match.finishBall('hr');assert.equal(E.state(match),event);
 E.sync(match,{active:true,replay:true,enabled:true});assert.equal(E.state(match),null);
 run(match);assert.equal(E.state(match),null);
 confirmed.push({template,cue:event.kind,fireworks:event.fireworks,home:match.homeScore,away:match.awayScore,seen});
 E.sync(null);
}
report.forcedRulings=confirmed;
(async()=>{
 E.sync(null);pref.sound=false;assert.equal(await E.preview(show,'hr'),'silent');pref.sound=true;
 pref.music.results=0;assert.equal(await E.preview(show,'hr'),'silent');pref.music.results=70;
 assert.equal(launched,0);assert.equal(unlock,0);
 assert.equal(await E.preview(show,'hr'),'playing');assert.equal(launched,1);
 assert(Math.abs(peak-.48*.7*.58)<.00001);
 E.stopPreview();assert.equal(stops,1);
 m.buffer=()=>new Promise(r=>schedule=r);const pending=E.preview(show,'score');
 E.stopPreview();schedule({duration:12});
 assert.equal(await pending,'cancelled');assert.equal(launched,1);
 m.buffer=async()=>({duration:4});
 const match=game({phase:'aim'});E.sync(match,{enabled:true,active:true});
 match.field={resolved:true,outcome:'hr'};match.awayScore++;
 E.onEvent(match,'hit',{kind:'hr'});E.onEvent(match,'hit',{kind:'hr'});
 await Promise.resolve();assert.equal(launched,2);
 E.sync(null);assert.equal(stops,2);
 report.cues={launched,stops,peak};report.status='PASS';
 console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
