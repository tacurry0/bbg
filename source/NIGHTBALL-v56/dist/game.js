/* NIGHTBALL 2: cursor batting, pitch movement, live ball and fielding simulation. */
(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const BOARD_ENCORE_CHANCE=.10;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const closeObserver=g=>!g.onlineGame&&!g.mirror&&g.qualityMatch&&!g.field?.pitchLoose&&!g.field?.foul?globalThis.NightClosePlayObserver:null;
const noteClose=(observe,game,kind,data)=>{try{observe(game.field,kind,data,game.time);}catch{}};
// Catcher-view coordinates: positive bx is glove-side for a right-handed pitcher.
// Curve families break glove-side; the knuckle has no fixed horizontal break.
const TYPES=[
 {id:'fast',name:'ストレート',short:'直球',speed:148,bx:0,by:-.10,cost:1.2,spin:2250},
 {id:'slider',name:'スライダー',short:'スライダー',speed:129,gap:13,bx:.85,by:.13,cost:1.8,spin:2450},
 {id:'curve',name:'カーブ',short:'カーブ',speed:108,gap:26,bx:.50,by:.95,cost:1.7,spin:2350},
 {id:'fork',name:'フォーク',short:'フォーク',speed:129,gap:14,bx:.04,by:1.15,cost:2.2,spin:1050},
 {id:'sinker',name:'シンカー',short:'シンカー',speed:126,gap:12,bx:-.72,by:.64,cost:1.8,spin:1850},
 // v187 direction audit: the changeup fades ARM-side like the sinker /
 // shoot family (a right-hander's change drops down-left from the
 // batter's view); it previously carried bx +.20, the glove side, so
 // it bent the same way as the slider — the odd one out in the table.
 // Sign only: |bx| and by are unchanged, so the v183 break magnitude
 // (hypot x1.30) is untouched.
 {id:'change',name:'チェンジアップ',short:'チェンジ',speed:108,gap:24,bx:-.20,by:.46,cost:1.4,spin:1550},
 {id:'cutter',name:'カットボール',short:'カット',speed:141,gap:7,bx:.42,by:.08,cost:1.6,spin:2150},
 {id:'shoot',name:'シュート',short:'シュート',speed:139,gap:8,bx:-.56,by:.16,cost:1.7,spin:2000},
 {id:'split',name:'スプリット',short:'スプリット',speed:135,gap:10,bx:.02,by:.85,cost:2,spin:1200},
 {id:'vslider',name:'縦スライダー',short:'縦スラ',speed:125,gap:15,bx:.22,by:1.08,cost:2,spin:2400},
 {id:'slowcurve',name:'スローカーブ',short:'スローカーブ',speed:93,gap:34,bx:.72,by:1.32,cost:1.5,spin:2050},
 {id:'knuckle',name:'ナックル',short:'ナックル',speed:100,gap:30,bx:0,by:.38,cost:1.6,spin:300},
 {"id":"twoseam","name":"ツーシーム","short":"ツーシーム","speed":144,"gap":4,"bx":-0.52,"by":0.25,"cost":1.5,"spin":1950},
 {"id":"sweeper","name":"スイーパー","short":"スイーパー","speed":128,"gap":15,"bx":1.12,"by":0.16,"cost":1.8,"spin":2400},
 {"id":"knucklecurve","name":"ナックルカーブ","short":"ナックルC","speed":116,"gap":23,"bx":0.34,"by":1.05,"cost":1.8,"spin":2500},
 {"id":"slurve","name":"スラーブ","short":"スラーブ","speed":118,"gap":20,"bx":0.62,"by":0.81,"cost":1.8,"spin":2350},
 {"id":"powercurve","name":"パワーカーブ","short":"パワーC","speed":124,"gap":18,"bx":0.31,"by":0.87,"cost":1.8,"spin":2450},
 {"id":"screw","name":"スクリュー","short":"スクリュー","speed":121,"gap":16,"bx":-0.78,"by":0.63,"cost":1.8,"spin":1900},
 {"id":"oneseam","name":"ワンシーム","short":"ワンシーム","speed":144,"gap":4,"bx":-0.46,"by":0.39,"cost":1.6,"spin":1900},
 {"id":"palm","name":"パーム","short":"パーム","speed":113,"gap":25,"bx":-0.16,"by":0.9,"cost":1.5,"spin":1300},
 {"id":"slowball","name":"スローボール","short":"スロー","speed":90,"gap":35,"bx":0,"by":0.15,"cost":1.4,"spin":1250}
];
const POS=[['P',0,18.4],['C',0,-2],['1B',23,24],['2B',12,36],['SS',-13,36],['3B',-23,24],['LF',-45,74],['CF',0,88],['RF',45,74]];
const BASES=[{x:0,y:0},{x:19.4,y:19.4},{x:0,y:38.8},{x:-19.4,y:19.4},{x:0,y:0}];
const COVER=[[],[2,0,3],[3,4,0],[5,4,0],[1,0,2]];
const BAG_REACH=.48;
const DEFENSE_ALIGNMENTS=['normal','in','double','deep','speed','outfield-in'];
const defenseAlignment=value=>DEFENSE_ALIGNMENTS.includes(value)?value:'normal';
const BASE_PATH=27.44;
// Review only genuinely tight arrivals; error chance falls to zero at 0.16 s.
const BASE_REVIEW_WINDOW=.16;
const baseErrorRate=gap=>.40*Math.max(0,1-Math.abs(gap)/BASE_REVIEW_WINDOW);
const FIELD_READ_DELAY=.20;
// Preserve calibrated first flight; ground contact depends on the playing surface.
function fieldSurface(park,x,y){
 const spec=park?.customSpec;if(spec?.surface)return spec.surface;
 if(park?.infield==='dirt'&&Math.hypot(x,y)<44)return 'dirt';
 if(park?.id==='es-con'||park?.surface==='natural')return 'natural';
 if(park?.surface==='artificial'||park?.theme==='dome'||['tokyo-dome','taipei-dome','belluna-dome','yokohama','jingu','zozo-marine','niigata-eco'].includes(park?.id))return 'artificial';
 if(park?.theme==='school-yard')return 'dirt';
 return Math.hypot(x,y)<42&&Math.abs(Math.abs(x)+y-38.8)<5?'dirt':'natural';
}
function groundFactors(park,b){
 const surface=fieldSurface(park,b.x,b.y);
 return {roll:surface==='artificial'?1.13:surface==='dirt'?.94:1,bounce:surface==='artificial'?1.10:surface==='dirt'?.94:1,wet:!!b.wetField,irregular:surface==='dirt'?1.25:surface==='artificial'?.65:1};
}
function fielderTravel(p,speed,t){
 return speed*Math.max(0,t-Math.min(t,.13)*(1-clamp((p.moveSpeed||0)/Math.max(.1,speed),0,1))*.5);
}
function fielderETA(p,target,speed,reach=0){
 const d=Math.max(0,dist(p,target)-reach),t=d/Math.max(.1,speed);
 return t+Math.min(.10,t*.16)*(1-clamp((p.moveSpeed||0)/Math.max(.1,speed),0,1));
}
function moveFielder(p,target,speed,dt){
 const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
 if(d<.002){p.moveSpeed=0;p.running=false;return;}
 const ux=dx/d,uy=dy/d,dot=p.moveX==null?1:clamp(p.moveX*ux+p.moveY*uy,-1,1);
 let v=p.moveSpeed??speed*.56;
 if(dot<.15)v*=.72;
 const desired=Math.min(speed,Math.max(speed*.56,Math.sqrt(2*32*d)));
 v=clamp(desired,Math.max(0,v-42*dt),v+(35+(p.runRating??70)*.18)*dt);
 const step=Math.min(d,Math.max(0,v)*dt);
 p.x+=ux*step;p.y+=uy*step;p.moveX=ux;p.moveY=uy;p.moveSpeed=step>=d-.002?0:v;
 p.running=d-step>.10&&v>.8;
}
function reflectFence(b,park,angle,wall){
 const slope=(NightPlayers.wallDistance(park,angle+.006)-NightPlayers.wallDistance(park,angle-.006))/.012;
 const tx=slope*Math.sin(angle)+wall*Math.cos(angle),ty=slope*Math.cos(angle)-wall*Math.sin(angle);
 const len=Math.hypot(tx,ty)||1,nx=-ty/len,ny=tx/len;
 const vn=b.vx*nx+b.vy*ny,vtX=b.vx-vn*nx,vtY=b.vy-vn*ny;
 const e=clamp(park?.customSpec?.wallRebound??.25,.08,.65);
 b.vx=vtX*.65-Math.abs(vn)*e*nx;b.vy=vtY*.65-Math.abs(vn)*e*ny;
 const radial=b.vx*Math.sin(angle)+b.vy*Math.cos(angle);
 if(radial>-.15){b.vx-=(radial+.15)*Math.sin(angle);b.vy-=(radial+.15)*Math.cos(angle);}
}
function fieldErrorChance(p,difficulty,wet=false){
 const skill=clamp(p.catchRating??p.fieldRating??70,20,99);
 const field=clamp(p.fieldRating??skill,20,99);
 return clamp((.002+Math.max(0,85-skill)*.00125+Math.max(0,70-field)*.00070)*difficulty*(wet?1.35:1),0,.15);
}

// v339: all return throw planners use the same arm, distance and balance model.
const throwRating=p=>clamp(Number.isFinite(p?.armRating)?p.armRating:70,20,100);
const armSpeed=rating=>(51+.6*clamp(Number.isFinite(rating)?rating:70,20,100))/3.6;
const armRange=rating=>{const r=clamp(Number.isFinite(rating)?rating:70,20,100);return r<40?20+(r-20)*.5:30+(r-40);};
function armVelocity(p){
 const r=throwRating(p),base=armSpeed(r),prior=p?.armModel===339?base:22+r*.12;
 // Old checkpoints keep their team modifier, not their obsolete speed.
 return base*clamp(Number.isFinite(p?.arm)&&p.arm>0?p.arm/prior:1,.70,1.30);
}
function captureThrowBalance(p,elapsed,kind){
 p.throwBalance={x:p.x,y:p.y,time:elapsed,vx:p.moveX||0,vy:p.moveY||0,pace:clamp((p.moveSpeed||0)/Math.max(.1,p.speed||7),0,1.2),kind:kind||p.action?.type||'pickup',style:p.pickupStyle||'routine'};
}
function throwBalanceFactor(p,from,to,elapsed){
 const b=p.throwBalance;
 if(!b||dist(b,from)>2.4||elapsed-b.time>2.1||elapsed<b.time)return 1;
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
 const dot=clamp((b.vx*dx+b.vy*dy)/length,-1,1);
 const factor=['dive','stop'].includes(b.kind)?.65:b.style==='backhand'?.80:['jump','wall','robbery'].includes(b.kind)?.85:b.pace<.28?1:dot>.48?.95:dot<-.48?.75:.85;
 const recovery=clamp((elapsed-b.time-1.15)/.95,0,1);
 return factor+(1-factor)*recovery;
}
function throwProfile(rating,distance,balance=1,power=false,velocity=armSpeed(rating)){
 const r=clamp(Number.isFinite(rating)?rating:70,20,100),length=Math.max(0,Number.isFinite(distance)?distance:0),stance=clamp(balance,.65,1);
 const factor=power?1.05+.05*(r-20)/80:1,speed=velocity*stance*factor;
 const range=armRange(r)*(.85+.15*stance),excess=Math.max(0,length-range),over=excess/Math.max(1,range);
 const bounce=excess>=Math.max(6,range*.15);
 const slow=1+Math.min(.75,.30+over*.28),bounceFraction=bounce?clamp(range/Math.max(1,length),.50,.88):1;
 const before=bounce?length*bounceFraction/speed:0,after=bounce?length*(1-bounceFraction)/speed*slow:0;
 const flight=bounce?before+after:Math.min(length,range)/speed+excess/speed*(1+Math.min(.30,over*.8));
 const gather=clamp(excess*.006,0,.28)+(1-stance)*.12,arc=clamp(length*.045+excess*.065,.35,7.2);
 return {distance:length,flightTime:Math.max(.025,flight),throwSpeed:speed,stableRange:range,throwBalance:stance,throwExcess:excess,throwArc:arc,bounceFraction,bounceTime:bounce?clamp(before/Math.max(.025,flight),.25,.92):1,throwStyle:bounce?'bounce':null,gather};
}
const legSpeed=(runner,target)=>runner.speed*(runner.batter&&target===2?1.10:1)*(1+(runner.runBoostTarget===target?clamp(runner.runBoost||0,0,.06):0));
const clearRunBoost=r=>{r.runBoost=0;delete r.runBoostTarget;delete r.runBoostAt;};
const legLength=(runner,p)=>runner.legLengths?.[Math.max(0,Math.min(3,p))]??BASE_PATH;
const pathDistance=(runner,a,b)=>{let lo=Math.min(a,b),hi=Math.max(a,b),d=0;for(let i=0;i<4;i++)d+=Math.max(0,Math.min(hi,i+1)-Math.max(lo,i))*legLength(runner,i);return d;};
const runTime=(runner,base,progress=runner.progress)=>pathDistance(runner,base,progress)/legSpeed(runner,base);
const catchReach=player=>player.catchReach??Math.min(1.15,player.reach);
const gloveHeight=player=>1.85+catchReach(player)*.22;
// Receiving a ball and touching the base are separate physical checks.
const throwCatchReach=player=>clamp(catchReach(player)+.10,.70,1.20);
const canReceiveThrow=(player,to)=>!!player&&dist(player,to)<=throwCatchReach(player);
const chaseSpeed=(p,i,target)=>p.speed*(i<6&&target.y>p.startY+2?.6:i>=6?1.15:1);
const athleticReach=player=>clamp(((player.fieldRating??0)-25)/75,0,1);
// Compose the result once on the host, before the play is cleared. Only IDs
// travel with the existing extension window, including through reconnects.
function finalCast(g,winner,draw){
 if(draw)return {kind:'draw'};
 const other=winner==='home'?'away':'home',club=g.teams[winner],pitcher=g.introStarter(winner);
 const q=g.pitchingStats?.[pitcher?.id],outs=(g.inning||1)*3;
 const shared=club.id===g.teams[other].id,zero=g[other+'Score']===0;
 const complete=!shared&&g.totalInnings>=3&&q?.outs===outs&&
  !g.substitutions?.some(s=>s.side===winner&&s.type==='pitch');
 const noHits=zero&&g.totalInnings>=3&&g[other+'Hits']===0;
 const perfect=noHits&&complete&&q.batters===outs&&!q.bb&&!q.hbp&&!g[winner+'Errors']&&g.inning<=g.totalInnings;
 const margin=g[winner+'Score']-g[other+'Score'];
 const kind=perfect?'perfect':noHits?'nohit':g.walkoffWin?'walkoff':
  zero&&complete?'shutout':complete?'complete':margin===1?'save':margin>=5?'rout':'win';
 const score=p=>{
  const b=g.box?.[p.id],a=g.pitchingStats?.[p.id];
  return Math.max(b?(b.rbi||0)*2+(b.h||0)+(b.hr||0)*2+(b.r||0)*.5:0,
   a?(a.outs||0)*.35+(a.k||0)*.8-(a.runs||0)*1.7:0);
 };
 const ace=['perfect','nohit','shutout','complete'].includes(kind);
 const star=ace?pitcher:kind==='walkoff'?g.batter:
  [...club.batters,...club.pitchers].sort((a,b)=>score(b)-score(a))[0];
 return {kind,pitcher:pitcher?.id,star:star?.id,finisher:g.walkoffWin?g.batter?.id:null};
}
const SPECIAL_LABELS={dive:['DIVING CATCH','ダイビングキャッチ'],jump:['JUMPING CATCH','ジャンピングキャッチ'],wall:['GREAT CATCH','フェンス際の好捕'],robbery:['HOME RUN ROBBERY','ホームラン阻止'],stop:['DIVING STOP','ダイビングストップ'],laser:['LASER BEAM','レーザービーム']};
function specialFieldChance(p,difficulty=1,wet=false){
 const rating=clamp(p.fieldRating??70,0,100),tiers=[[0,.02],[20,.02],[30,.05],[40,.10],[50,.20],[60,.30],[70,.45],[80,.60],[90,.75],[100,.82]];
 let chance=.02;for(let i=1;i<tiers.length;i++){if(rating<=tiers[i][0]){const [lo,a]=tiers[i-1],[hi,b]=tiers[i];chance=a+(b-a)*(rating-lo)/(hi-lo);break;}}
 return clamp(chance*(.85+.15*clamp((p.runRating??70)/70,.65,1.35))*(1+(p.condition||0)*.045)*(wet?.84:1)/Math.max(.65,difficulty),.01,.86);
}
const RUNNER_SPEED=rating=>5.5+rating*.028;
// v340: player characteristics affect decisions and first steps, not the
// calibrated ball integrator. These profiles are game balance, not tracking data.
function fieldReadProfile(field=70,run=70,condition=0,outfield=false){
 const f=clamp(field,20,100),r=clamp(run,20,100),c=clamp(condition,-2,2);
 return {speed:clamp((6.62+(r-70)*.045+(f-70)*.029+c*.075)*(outfield?1.09:1.07),3.5,9.5),
  reaction:Math.max(.20,(outfield?.58:.24)+(70-f)*.011-c*.026),
  readError:clamp((75-f)*.012,0,.55),readWindow:.20+clamp((75-f)*.008,0,.36),
  recovery:clamp((72-f)*.0045-c*.014,-.10,.23)};
}
function runnerReadProfile(run=65,condition=0,trajectory='ground',twoOuts=false,batter=false){
 const speed=clamp(run,20,100),c=clamp(condition,-2,2);
 const delay=clamp((batter?.07:twoOuts?.045:trajectory==='ground'?.085:trajectory==='liner'?.15:.20)+(70-speed)*.002-c*.012,.02,.29);
 const lead=clamp(2.5+(speed-70)*.022+c*.10,1.35,3.40);
 return {delay,lead,flyLead:clamp(.036+(speed-70)*.00035+c*.003,.025,.060)};
}
function stealReadProfile(run=65,condition=0,_legacyAttempts=0,timing=0,catcherArm=70,catcherField=70,pitchSpeed=140,pitchDuration=900,leftPitcher=false){
 const lead=clamp(runnerReadProfile(run,condition).lead,1.15,3.40);
 const jump=clamp(.17+(70-run)*.0015-condition*.014+clamp(timing,0,1.2)*.38,.07,.74);
 const chance=clamp(.77+(run-70)*.0045-(catcherArm-70)*.007-(pitchSpeed-140)*.0008+(lead-2.5)*.055-(jump-.17)*.42+(clamp(pitchDuration,600,1400)-900)*.00012-(catcherField-70)*.0012-(leftPitcher?.035:0),.20,.94);
 return {lead,jump,chance};
}
function battingReadProfile(batter={}){
 const contact=clamp(batter.contact??65,20,100),power=clamp(batter.power??65,20,100),run=clamp(batter.run??65,20,100);
 const skill=String(batter.trait||''),spraySkill=clamp((contact-65)*.0018+(skill.includes('巧打')?.05:0),-.07,.11);
 // Only use explicit game archetypes, not pretend to know real spray charts.
 const pull=skill==='長距離砲'||skill==='強打'?clamp((power-55)*.0017,.02,.075):0;
 const loft=skill==='長距離砲'?2.8:skill==='強打'?1.4:skill.includes('巧打')||skill==='韋駄天'?-1.6-(run-65)*.025:0;
 return {spraySkill,pull,loft,timing:clamp((contact-65)*.00045,-.018,.018)};
}
function fatigueProfile(f){f=clamp(f,0,1);return {velocityLoss:3*f+6*f*f,breakScale:1-.19*f**1.35,commandLoss:.08*f+.92*f*f};}
function pitchReadWeight(rows,id){
 const sample=(rows||[]).filter(p=>p.id===id&&p.result!=='ball'&&p.result!=='hbp').slice(-12);let score=0;
 for(const r of sample)score+=['miss','strike','take'].includes(r.result)?1.2:r.result==='foul'?.65:['double','triple','hr'].includes(r.result)?-1.8:r.result==='single'?-1:0;
 return clamp(1+score/(sample.length+6)*.48,.72,1.38);
}
function catchType(player,ball,distance,special=true){
 if(distance<=catchReach(player)&&ball.z<=gloveHeight(player))return 'catch';
 const skill=special?athleticReach(player):0;
 if(!skill)return null;
 if(ball.z>=1.55&&distance<=catchReach(player)+.25&&ball.z<=gloveHeight(player)+.95*skill)return 'jump';
 if(ball.z<=1.38&&distance<=catchReach(player)+.95*skill)return 'dive';
 return null;
}
// Magnus effect of batted-ball spin (v107 physics): backspin (rpm) lifts the
// ball against gravity; side spin (rpm, signed) curves it sideways in flight.
// The coefficients are far below real-world Magnus values on purpose: this
// engine's flight is already compressed/stylised (flightRate/flightLift),
// and paired-seed measurement showed the fence-distance population is very
// sensitive to carry, so spin is scaled to a visible-but-modest effect.
// v108 rebalance: at the v107 lift (.00003) the well-hit fly band gained
// +0.45 m of carry, +2.3 pt of extra-base rate and +0.3 pt of home-run rate
// versus the pre-physics engine (paired fixed-seed flight probe, N=2000,
// dt=1/120). The lift coefficient is cut to .000004 so the band rates return
// to the pre-physics baseline (same probe: HR 4.10% vs 4.15%, XBH 49.05% vs
// 48.85%, carry +0.06 m). The spin derivation and the rpm readouts are
// unchanged; only the lift's effect size is rebalanced.
const MAGNUS_LIFT=.000004,MAGNUS_SIDE=.0006;
// Wind coupling (v168, checker item wind-carry-overeffect): wind used to be
// added as a constant acceleration (vy += wind*dt) regardless of ball speed,
// which measured +31.1 m of extra carry for a +5 tailwind on the reference
// fly (44 m/s, 32 deg, calm carry 109.4 m) — roughly 3-4x the real-world
// effect of an 18 km/h tailwind (+5..9 m) and enough to tilt whole games.
// Wind now acts through the relative air velocity, like the flight drag
// itself: the per-step gain is wind*WIND_COUPLING*step. Paired probe with
// the reference fly: +5 -> +6.2 m, +3 -> +3.7 m, -5 -> -6.2 m, and a weak
// 25 m/s pop-up drifts 5.5 m at +5 instead of being shoved uniformly.
const WIND_COUPLING=.2;
// v302 calibrated effective 3D spin vector and relative-air quadratic drag.
const AIR_DRAG_V302=.0042,MAGNUS_V302=.000001,BACKSPIN_EFFICIENCY=.68,SIDE_SPIN_GAIN=1.4;
const fairPosition=p=>p.y+1e-7>=Math.abs(p.x);
function flightForces302(b,step,wind){
 const ux=b.vx-(typeof wind==='object'?wind.x:0),uy=b.vy-(typeof wind==='object'?wind.y:wind||0),uz=b.vz;
 const v=Math.hypot(ux,uy,uz),d=AIR_DRAG_V302*v,k=MAGNUS_V302*v;
 // v303: strengthen lateral break only; keep the vertical lift calibration.
 const back=(b.spinBack||0)*BACKSPIN_EFFICIENCY,ox=(b.spinAxisX??1)*back,oy=(b.spinAxisY??0)*back,oz=(b.spinSide||0)*SIDE_SPIN_GAIN;
 b.vx+=(-d*ux+k*(oy*uz-oz*uy))*step;
 b.vy+=(-d*uy+k*(oz*ux-ox*uz))*step;
 b.vz+=(-13*(b.flightLift??1)*(b.festivalGravity??1)-d*uz+k*(ox*uy-oy*ux))*step;
}
function contactSpin302(launch,spray,quality,contact){
 const fly=clamp((launch-4)/34,0,1),under=clamp((launch-40)/25,0,1)*(1-quality);
 const back=Math.round(clamp(fly*(750+2050*quality)+under*1300-clamp((8-launch)/20,0,1)*(500+650*quality),-1300,3600));
 const edge=clamp(Math.abs(spray)/(Math.PI/4),0,1),timing=Math.abs(contact?.timing??0);
 // v303: slightly more hook/slice on early or late contact near the lines.
 const outward=-Math.sign(spray)*edge*(700+1050*timing);
 const side=Math.round(clamp((contact?.side??0)*1200+outward,-2200,2200)*clamp((launch+15)/38,.35,1));
 return {spinBack:back,spinSide:side,spinAxisX:Math.cos(spray),spinAxisY:-Math.sin(spray)};
}
function groundFairDecision302(b,baseY){
 if(!b.bounces)return null;
 if(b.y>=baseY||Math.hypot(b.vx,b.vy)<=GROUND_STOP_SPEED&&b.z<.025&&(b.vz??0)<=0)return fairPosition(b)?'fair':'foul';
 return null;
}
function markFair302(f,status){if(f.fairStatus==='pending'){f.fairStatus=status;f.foul=status==='foul';}}
function fenceCross302(park,prev,b){
 const gap=p=>Math.hypot(p.x,p.y)-NightPlayers.wallDistance(park,Math.atan2(p.x,p.y));
 if(gap(prev)>=0||gap(b)<0)return null;
 let lo=0,hi=1;for(let i=0;i<12;i++){const t=(lo+hi)/2,p={x:prev.x+(b.x-prev.x)*t,y:prev.y+(b.y-prev.y)*t};if(gap(p)>=0)hi=t;else lo=t;}
 return {x:prev.x+(b.x-prev.x)*hi,y:prev.y+(b.y-prev.y)*hi,z:prev.z+(b.z-prev.z)*hi};
}
function poleContact302(park,a,b){
 for(const angle of [-Math.PI/4,Math.PI/4]){
  const r=NightPlayers.wallDistance(park,angle),x=r*Math.sin(angle),y=r*Math.cos(angle);
  const dx=b.x-a.x,dy=b.y-a.y,q=dx*dx+dy*dy;if(q<1e-10)continue;
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/q,0,1),z=a.z+(b.z-a.z)*t;
  if(z>=NightPlayers.fenceHeight(park,angle)&&z<=NightPlayers.fenceHeight(park,angle)+12&&Math.hypot(a.x+dx*t-x,a.y+dy*t-y)<.12)return {x,y,z};
 }
 return null;
}
// The first flight keeps the v302/v303 carry and lateral-break calibration.
// After contact use separate hop and roll phases; wind never drives a rolling ball.
const GROUND_STOP_SPEED=.16;
function reboundOffWall(b,park,angle,wall){
 const ratio=(wall-.25)/Math.max(1e-9,Math.hypot(b.x,b.y));
 b.x*=ratio;b.y*=ratio;reflectFence(b,park,angle,wall);
}
function moveBattedBall(b,dt,wind,park,contact=null){
 const spec=park?.customSpec, surface=groundFactors(park,b);
 const roll=clamp((spec?.roll??1)*surface.roll,.35,2.5);
 const bounce=clamp((spec?.bounce??1)*surface.bounce,.35,1.8);
 const airborne=!b.bounces&&(b.z>.1||b.vz>0);
 const step=airborne?dt*(b.flightRate??1):dt;
 if(b.bounces&&b.z<=0&&b.vz<=0){
  // Both rolling resistance and speed-dependent turf drag. Infield dirt
  // brakes sooner, artificial turf rolls a little farther, rain slows both.
  const speed=Math.hypot(b.vx,b.vy),outer=Math.hypot(b.x,b.y)>54;
  const resistance=(outer?1.65:2.2)*(surface.wet?1.22:1)/roll;
  const drag=(outer?.52:.65)*(surface.wet?1.12:1)/roll;
  const next=Math.max(0,speed-(resistance+drag*speed)*step);
  if(next<=GROUND_STOP_SPEED){b.vx=b.vy=b.vz=b.z=0;return false;}
  // Residual side spin fades as the ball rolls. Rotate velocity, never add speed.
  if(b.liveSpin&&b.spinSide){
   const angle=clamp(b.spinSide/2200,-1,1)*.14*step/roll,cs=Math.cos(angle),sn=Math.sin(angle),vx=b.vx;
   b.vx=vx*cs-b.vy*sn;b.vy=vx*sn+b.vy*cs;b.spinSide*=Math.exp(-2.1*step);
  }
  const travel=(speed+next)*.5/speed*step;
  b.x+=b.vx*travel;b.y+=b.vy*travel;b.vx*=next/speed;b.vy*=next/speed;b.z=b.vz=0;
  return false;
 }
 if(airborne&&b.physicsV302)flightForces302(b,step,wind);
 else if(airborne){
  // Legacy saved/replayed balls retain their original first flight.
  const drag=Math.max(0,1-.15*step);
  b.vx=(b.vx+(typeof wind==='object'?wind.x:0)*WIND_COUPLING*step)*drag;
  b.vy=(b.vy+(typeof wind==='object'?wind.y:wind||0)*WIND_COUPLING*step)*drag;
  b.vz-=11.25*(b.flightLift??1)*(b.festivalGravity??1)*step;
  if(b.vz>0)b.vz*=Math.max(0,1-.10*step);
  if(b.spinBack)b.vz+=b.spinBack*MAGNUS_LIFT*step;
  if(b.spinSide){const sp=Math.hypot(b.vx,b.vy);if(sp>1){const acc=b.spinSide*MAGNUS_SIDE*step/sp,ax=-b.vy*acc,ay=b.vx*acc;b.vx+=ax;b.vy+=ay;}}
 }else{
  // Brief hops after landing are ballistic, not ground rolls.
  const drag=Math.exp(-.35*step);b.vx*=drag;b.vy*=drag;b.vz-=9.81*step;
 }
 b.x+=b.vx*step;b.y+=b.vy*step;b.z+=b.vz*step;
 if(spec&&park.roofHeight&&b.vz>0){const roof=NightPlayers.roofSurface(park,b.x,b.y);if(b.z>=roof){b.z=roof-.05;b.vz*=-.48;if(contact)contact.roof=true;}}
 if(b.z>=0)return false;
 const first=!b.bounces,impact=b.vz<-1.8,vertical=Math.abs(b.vz),speed=Math.hypot(b.vx,b.vy);
 b.z=0;
 if(first||impact)b.bounces=(b.bounces||0)+1;
 // Steep landings lose more horizontal momentum than skimming grounders.
 // Spin changes the bounce direction slightly without adding kinetic energy.
 const steep=vertical/Math.max(.001,Math.hypot(speed,vertical));
 const spin=clamp(Math.hypot(b.spinBack||0,b.spinSide||0)/3600,0,1);
 const grip=b.liveSpin?clamp((b.spinBack||0)/2300,-1,1)*(surface.wet?.7:1)/surface.roll:0;
 const loss=clamp((first?.91:.94)-(first?.30:.17)*steep-.045*spin-.085*grip+(surface.roll-1)*.18-(surface.wet?.025:0),.53,.96);
 const turn=clamp((b.spinSide||0)/2200,-1,1)*Math.min(.045,vertical*.003)*(b.liveSpin?1.65/surface.roll:1);
 const vx=b.vx,vy=b.vy;
 b.vx=(vx*Math.cos(turn)-vy*Math.sin(turn))*loss;
 b.vy=(vx*Math.sin(turn)+vy*Math.cos(turn))*loss;
 b.vz=vertical*.37*bounce*(surface.wet?.94:1)*(1+.14*grip);
 if(b.vz<1.5)b.vz=0;
 b.spinSide=(b.spinSide||0)*.55;b.spinBack=(b.spinBack||0)*.60;
 if(!b.vz&&Math.hypot(b.vx,b.vy)<=GROUND_STOP_SPEED)b.vx=b.vy=0;
 return first||impact;
}
const FLY_LEAD=.045; // Catchable flies: wait nearly on the bag, ready to tag after the catch
const outfieldPickup=(fielder,point)=>fielder>=6||Math.hypot(point.x,point.y)>54;
let conditionGameSerial=0;
const conditions=[
 {label:'絶不調',color:'#576feb',mouth:'M7 17Q12 12 17 17'},
 {label:'不調',color:'#5ad4fe',mouth:'M8 17Q12 14 16 17'},
 {label:'普通',color:'#ffcb47',mouth:'M8 16H16'},
 {label:'好調',color:'#ff9259',mouth:'M7 14Q12 21 17 14'},
 {label:'絶好調',color:'#ff70c4',mouth:'M6 13H18Q17 20 12 20T6 13Z'}
];
window.NightGame=class NightGame{
 static ballVisualScale(height,distance){
  return 1.22/(1+Math.max(0,height-1)*.032+Math.max(0,distance-12)*.003);
 }
 static conditionInfo(level=0){return conditions[clamp(Math.round(Number(level)||0),-2,2)+2];}
 // Shared by the pregame lineup and the live game. The original odds
 // and explicit player.gameCondition override are deliberately unchanged.
 static conditionForSeed(seed,player){
  if(Number.isFinite(player?.gameCondition))return player.gameCondition;
  if(!player?.id||seed==null)return 0;
  const key=seed+'/'+player.id;
  let hash=2166136261;
  for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
  const roll=(hash>>>0)%100;
  return roll<7?-2:roll<25?-1:roll<75?0:roll<93?1:2;
 }
 // v200: visual/gameplay delivery presets. Unverified roster entries use
 // deterministic simulated forms, not assertions about real athletes.
 static PITCH_FORMS=Object.freeze({
  overhand:Object.freeze({x:.76,h:2.10,lift:.48,cockX:.38,cockY:1.35,lean:.03}),
  threequarter:Object.freeze({x:.96,h:1.86,lift:.42,cockX:.48,cockY:1.18,lean:.10}),
  sidearm:Object.freeze({x:1.34,h:1.45,lift:.34,cockX:.67,cockY:.90,lean:.22}),
  submarine:Object.freeze({x:1.16,h:.62,lift:.30,cockX:.58,cockY:.50,lean:.34})
 });
 static pitchingForm(pitcher){
  const supplied=pitcher?.pitchingForm;
  if(typeof supplied==='string'&&Object.hasOwn(NightGame.PITCH_FORMS,supplied))return supplied;
  if(!pitcher?.id)return 'overhand';
  let h=2166136261;for(const ch of String(pitcher.id))h=Math.imul(h^ch.charCodeAt(0),16777619);
  const n=(h>>>0)%100;
  return n<62?'overhand':n<87?'threequarter':n<98?'sidearm':'submarine';
 }
 // Rare mistakes occur in the actual delivery, not in the aim cursor.
 static commandOutcome(target,id,control=70,fatigue=0,roll=1){
  const c=clamp(Number.isFinite(control)?control:70,0,100),f=clamp(fatigue,0,1),x=target.x,y=target.y;
  const reverse=Math.abs(x)>=.48?clamp((72-c)*.00085+f*.022,0,.065):0;
  const hang=id!=='fast'&&Math.max(Math.abs(x),Math.abs(y))<=1.65?clamp((78-c)*.00095+f*.032+f*f*.075,0,.145):0;
  const groove=id==='fast'&&Math.max(Math.abs(x),Math.abs(y))<=1.16?clamp((75-c)*.0008+.095*f*f,0,.13):0;
  if(roll<reverse)return {x:clamp(-x*.70,-1.18,1.18),y:clamp(y*.78,-1.18,1.18),kind:'reverse',breakScale:1};
  if(roll<reverse+hang)return {x:clamp(x*.46,-.68,.68),y:clamp(y*.39,-.58,.58),kind:'hang',breakScale:.42};
  if(roll<reverse+hang+groove&&Math.max(Math.abs(x),Math.abs(y))>.32)
   return {x:x*.28,y:y*.28,kind:'groove',breakScale:.8};
  return {x,y,kind:null,breakScale:1};
 }
 static deliveryRhythm(pitcher,fromSet){
  let h=2166136261;for(const c of String(pitcher?.id??pitcher?.no??0))h=Math.imul(h^c.charCodeAt(0),16777619);
  const n=(h>>>0)%5;
  return fromSet?{kind:n<2?'quick':'set',ms:n<2?410:490,leg:n<2?.32:.46}:{kind:n===4?'double':'normal',ms:n===4?810:n===0?655:700,leg:1};
 }
 static contactExtras({inside=0,core=1,quality=1,timing=0,speed=140,power=false,metal=false,roll=1}={}){
  const jam=clamp((inside-.55)/.65,0,1)*clamp((.72-core)/.72,0,1);
  const tip=core<.28&&Math.abs(timing)>.60?clamp((.28-core)*.22+(Math.abs(timing)-.60)*.09,.008,.075):0;
  const broken=!metal&&power?jam*clamp((speed-115)*.0012,0,.055):0;
  return {foulTip:roll<tip,brokenBat:roll>=tip&&roll<tip+broken,jam};
 }
 static delivery(pitcher,fromSet=false,derby=false){
  const form=derby?'overhand':NightGame.pitchingForm(pitcher),preset=NightGame.PITCH_FORMS[form];
  return {form,fromSet:!derby&&!!fromSet,windupMs:derby?380:fromSet?490:700,releaseX:(pitcher?.hand==='L'?1:-1)*preset.x/.68,releaseY:(2.10-preset.h)/.62};
 }
 // v202: animation-only batting styles; ratings and swing judgment are unchanged.
 // Explicit battingForm is authoritative. The stable ID fallback is fictional.
 static BAT_FORMS=Object.freeze({
  standard:Object.freeze({stance:0,width:1,lift:.09,loadStart:.45,stride:.28,batTilt:-.18,batHeight:.87,crouch:0,turn:.65,finish:1.45}),
  open:Object.freeze({stance:-.34,width:1.18,lift:.13,loadStart:.39,stride:.32,batTilt:-.30,batHeight:.91,crouch:.015,turn:.87,finish:1.52}),
  closed:Object.freeze({stance:.27,width:1.05,lift:.08,loadStart:.42,stride:.23,batTilt:.06,batHeight:.91,crouch:.025,turn:.74,finish:1.36}),
  legkick:Object.freeze({stance:0,width:.90,lift:.31,loadStart:.24,stride:.39,batTilt:-.08,batHeight:1.00,crouch:0,turn:.82,finish:1.58}),
  nostride:Object.freeze({stance:-.08,width:1.38,lift:.018,loadStart:.58,stride:.065,batTilt:-.45,batHeight:.79,crouch:.085,turn:.58,finish:1.28}),
  upright:Object.freeze({stance:.08,width:.87,lift:.12,loadStart:.37,stride:.25,batTilt:.14,batHeight:1.03,crouch:0,turn:.70,finish:1.40})
 });
 static battingForm(batter){
  if(typeof batter?.battingForm==='string'&&Object.hasOwn(NightGame.BAT_FORMS,batter.battingForm))return batter.battingForm;
  if(!batter?.id)return 'standard';
  let h=2166136261;for(const c of 'bat/'+String(batter.id))h=Math.imul(h^c.charCodeAt(0),16777619);
  const n=(h>>>0)%100;
  return n<34?'standard':n<52?'open':n<63?'closed':n<80?'legkick':n<92?'nostride':'upright';
 }
 static battingMotion(form,progress=0,swing=0,active=false){
  const f=NightGame.BAT_FORMS[form]||NightGame.BAT_FORMS.standard;
  const load=clamp((progress-f.loadStart)/Math.max(.1,.89-f.loadStart),0,1);
  const u=clamp(swing,0,1),step=active?Math.sin(u*Math.PI*.76):0;
  return {load:active?0:load,step,u,stance:f.stance,width:f.width,lift:f.lift*(active?Math.max(0,1-u*5)*load:Math.sin(load*Math.PI*.82)),stride:f.stride,batTilt:f.batTilt,batHeight:f.batHeight,crouch:f.crouch,turn:f.turn,finish:f.finish};
 }
 // v203: presentation only. A player's stable ID gives a distinct gait,
 // while ratings shape the animation without changing simulated speed.
 static movementStyle(player){
  let h=2166136261;for(const c of String(player?.id??player?.name??player?.no??'default'))h=Math.imul(h^c.charCodeAt(0),16777619);
  const n=(h>>>0),kind=n%3,run=clamp(Number(player?.run)||65,0,100),field=clamp(Number(player?.field)||65,0,100);
  return {cadence:[1.15,1,.89][kind],stride:[.86,1,1.14][kind],arm:[1.16,1,.87][kind],lean:.12+run*.001,ready:.035+field*.001,phase:(n%97)/97*Math.PI*2,slide:(n>>>5)%2?'head':'feet',celebration:['fist','point','clap','quiet'][(n>>>8)%4]};
 }
 // The current windup can be redirected or charged without rewinding the arm.
 // Gameplay keeps its own elapsed/release clock and the actual ball release.
 static fieldThrowPoseProgress(th){
  if(!th)return 0;
  const release=Math.max(.07,th.release||.28),start=th.visualWindupStart||0;
  const floor=clamp(th.visualWindupFloor||0,0,1);
  if(th.t>=release)return 1;
  return floor+(1-floor)*clamp((th.t-start)/Math.max(.000001,release-start),0,1);
 }
 static actionEnvelope(age,duration){
  if(!Number.isFinite(age)||age<0||age>=duration||duration<=0)return 0;
  return Math.sin(Math.PI*age/duration);
 }
 // v204: count, plate history and batter profile inform probabilistic CPU
 // choices. Only completed pitches are used to predict the next delivery.
 static cpuDiscipline(batter){
  const s=batter?.stats||{},pa=Number(s.pa)||0,weight=pa/(pa+80);
  const bb=Number.isFinite(s.bb)&&pa>0?s.bb/pa:.085,k=pa>0&&Number.isFinite(s.so??s.k)?(s.so??s.k)/pa:.18;
  return {walk:clamp(.085+(bb-.085)*weight,.025,.22),strikeout:clamp(.18+(k-.18)*weight,.06,.38)};
 }
 static cpuPitchWeight(id,ctx){
  const {balls=0,strikes=0,recent=[],power=65,discipline=.085,risp=false,lateClose=false,control=70}=ctx;
  const last=recent.at(-1),repeat=recent.filter(p=>p.id===id).length,drop=['fork','split','change','vslider','curve','slowcurve','knucklecurve','powercurve','sinker','screw'].includes(id);
  const fast=['fast','twoseam','cutter','shoot','oneseam'].includes(id);
  let w=1;
  if(strikes===2&&balls<3&&drop)w*=1.30;
  if(balls===3&&fast)w*=1.30;
  if(last?.id===id)w*=repeat>=2?.50:.78;
  if(last?.id==='fast'&&drop)w*=1.22;
  if(last&&['fork','split','change','curve','slowcurve'].includes(last.id)&&fast)w*=1.22;
  if(power>=80&&risp&&fast)w*=.86;
  if(lateClose&&control<60&&balls>=2&&drop)w*=.78;
  if(discipline>=.13&&strikes<2&&fast)w*=1.10;
  return w;
 }
 static cpuSwingOdds(ctx){
  const {balls=0,strikes=0,edge=0,isStrike=true,walk=.085,contact=65,repeat=0,locationRepeat=0,breakAmount=0}=ctx;
  const ag=strikes===2?.86:strikes===1?.61:.40;
  const anticipation=Math.min(.12,repeat*.027+locationRepeat*.018);
  const strike=clamp(ag+anticipation-(edge>.78?.09:0)+(balls===3?(strikes===2?.04:-.15):balls===2&&strikes===0?-.07:0)-walk*.38,.18,.95);
  const chase=clamp((strikes===2?.32:.17)-Math.max(0,edge-1.06)*.43+(80-contact)*.0015-walk*.70+Math.min(.045,breakAmount*.025)+anticipation*.30-(balls===3?.07:0),.015,.40);
  const skill=Number.isFinite(ctx.skill)?ctx.skill:0;
  return isStrike?clamp(strike+skill*(strikes===2?.11:.16),.13,.98):clamp(chase*(1-skill*.48),.012,.48);
 }
 static crowdOptions=['full','high','medium','low','empty','auto'];
 static crowdLeague(id){return id?.startsWith('npb-')||id==='apbc-japan'?'npb':id?.startsWith('kbo-')||id==='apbc-korea'?'kbo':id?.startsWith('apbc-')?'international':'cpbl';}
 static crowdAttendance(g){
  if(g?.derby)return 1;
  const mode=g?.crowdAttendanceMode||(g?.mode==='match'&&!g?.career?'full':'auto');
  const levels={full:1,high:.75,medium:.50,low:.25,empty:0};
  if(Object.hasOwn(levels,mode))return levels[mode];
  if(!g)return 1;
  if(g.apbcFinal||g.npbPostseason||g.crowdPostseason)return .98;
  let h=2166136261;for(const c of (g.conditionSeed||'')+'/'+(g.teams?.home?.id||'')+'/'+(g.teams?.away?.id||'')+'/'+(g.park?.id||''))h=Math.imul(h^c.charCodeAt(0),16777619);
  const unit=(h>>>0)%1000/999,weekend=g.crowdWeekend??((h>>>0)%7>=5),rank=g.crowdRankBoost||0;
  const base=g.park?.school?.50:g.competition==='apbc2026'?.85:g.derby?.55:g.mode==='practice'||g.mode==='pitching'?.10:weekend?.65:.45;
  return clamp(base+unit*(g.park?.school?.35:weekend?.30:.30)+rank-(g.weather==='rain'?.12:0),.05,1);
 }
 static stadiumAtmosphere(g){
  const home=g?.teams?.home?.id||'',away=g?.teams?.away?.id||'',school=!!g?.park?.school;
  const homeLeague=school?'school':NightGame.crowdLeague(home),awayLeague=school?'school':NightGame.crowdLeague(away);
  const active=g?.side==='away'?awayLeague:homeLeague,attacking=g?.side==='away'?'away':'home';
  const excitement=g?.crowdExcitement?.()??.18,phase=g?.phase,kind=g?.field?.outcome||g?.hit?.kind;
  const review=['play-call','play-review','abs-call','abs-review'].includes(phase);
  let attack=.18+excitement*.62,defense=.10+excitement*.24,reaction='watch';
  if(review){attack=defense=.04;reaction='review';}
  else if(phase==='cinematic'&&g.broadcastCut?.kind==='walkoff'||g?.walkoffWin&&phase==='ended'){attack=1;defense=.02;reaction='win';}
  else if(phase==='result'&&kind==='hr'||phase==='cinematic'&&g.broadcastCut?.kind==='homer'){attack=1;defense=g?.derby?.enhanced?.92:.03;reaction='homer';}
  else if(phase==='result'&&['single','double','triple','error'].includes(kind)){attack=.86;defense=.10;reaction='hit';}
  else if(phase==='cinematic'&&g.broadcastCut?.kind==='strikeout'||phase==='result'&&g.pitch?.strikeCelebration){attack=.02;defense=g.pitch?.strikeCelebration?.level>=2||g.broadcastCut?.level>=2?1:.68;reaction='out';}
  else if(phase==='result'&&['flyout','groundout','forceout','doubleplay','strikeout','buntout'].includes(kind)||phase==='result'&&g?.log?.at(-1)?.en==='STRIKEOUT'){attack=.04;defense=.80;reaction='out';}
  else if(phase==='field'){
   const f=g?.field,b=f?.ball;
   const deep=!!f&&!f.foul&&!f.wallHit&&!b?.bounces&&!f.manual?.secured&&['fly','blooper','liner'].includes(f.trajectory)&&Math.hypot(f.landing?.x||0,f.landing?.y||0)>Math.min(90,(g.park?.center||122)*.78);
   attack=f?.foul?.23:Math.max(deep?.86:f?.trajectory==='ground'?.40:.53,attack);defense=Math.max(deep?.43:.25,defense);reaction='flight';
  }
  else if(g?.bases?.[1]||g?.bases?.[2])reaction='chance';
  const base={attendance:NightGame.crowdAttendance(g),excitement:review?0:excitement,league:active,homeLeague,awayLeague,attackSide:attacking,homeExcite:attacking==='home'?attack:defense,awayExcite:attacking==='away'?attack:defense,reaction,pan:attacking==='away'?-.36:.36,tempo:active==='cpbl'?1.12:active==='kbo'?1.07:active==='npb'?.96:1};
  return globalThis.NightPlayFeel?.crowdLevels(g,base)||base;
 }
 // v206: game-state-aware manager decisions. Profiles are fictional club
 // tendencies, not claims about real managers.
 static managerTactics(manager,ctx={}){
  const m=manager||NightGame.MANAGERS[0];
  const {balls=0,strikes=0,outs=0,outsNeeded=3,inning=1,total=9,lead=0,bases=[],run=65,contact=65,power=65,catcherArm=65,pitcherFatigue=0,threat=130,nextThreat=130}=ctx;
  const late=inning>=NightGame.lateStart(total),close=Math.abs(lead)<=1,scoring=!!(bases[1]||bases[2]),firstOpen=!bases[0],room=outs<outsNeeded-1;
  const canBunt=room&&strikes<2&&!bases[2]&&(bases[0]||bases[1])&&late&&close&&lead<=0&&power<70&&contact<76;
  const bunt=canBunt?clamp(m.bunt*(outs===0?.50:.26)*(power<55?1.25:1),0,.65):0;
  const steal=run>=m.stealRun&&lead>=-2&&!(late&&lead>=4)&&balls!==3?clamp(.045*m.stealMul*(1+(run-72)*.045+(70-catcherArm)*.025+pitcherFatigue*.45)*(outs===2?1.15:1)*(strikes===2?.72:1)*(late&&close?1.2:1),0,.24):0;
  const ibb=firstOpen&&scoring&&late&&close&&lead<=1&&balls===0&&strikes===0&&threat>=140&&threat-nextThreat>=13?clamp((m.id==='steady'?.55:m.id==='quick'?.40:.30)*(outs===outsNeeded-1?1.1:1),0,.72):0;
  const shift=clamp((power-66)*.021*(m.id==='steady'?1.20:m.id==='slugger'?.85:1),0,.65);
  return {bunt,steal,ibb,shift};
 }
 // A regulation game keeps its original scale in extras. Relief pitchers
 // get a shorter outing, with a floor so a short game still allows a save.
 static lateStart(total=9){return Math.floor(total*2/3)+1;}
 static workloadScale(total){return [1,5,3.5,2.7,2.1,1.8,1.5,1.3,1.15,1][total]??1;}
 static pitchingCapacity(p,total){
  const rating=clamp(p.stamina??70,30,99),scale=NightGame.workloadScale(total);
  if(p.role==='RP'||p.role==='CP')return Math.max(19,rating*.96/scale**.25);
  return (rating+16)/scale;
 }
 get lateGame(){return this.inning>=(this.regularPlay?NightGame.lateStart(this.totalInnings):7);}
 // Same-club games may have matching player IDs on both rosters.
 // Keep separate pitch counts without changing the legacy box-score keys.
 get fieldSide(){return this.side==='home'?'away':'home';}
 pitchingLine(p,side=this.fieldSide){
  const record=this.pitchingStats[p.id];
  return record?.sides?record.sides[side]:record;
 }
 fatigueFor(p,side=this.fieldSide){
  const r=this.pitchingLine(p,side);
  const work=r?.workload??(r?.pitches??0)*1.65;
  const carried=side===this.userSide?clamp(this.survival?.fatiguePitchers?.[p.id]||0,0,40)/100:0;
  return clamp(carried+work/NightGame.pitchingCapacity(p,this.totalInnings),0,1);
 }
 remainingFor(p,side=this.fieldSide){return Math.round(100*(1-this.fatigueFor(p,side)));}
 deliveryLine(){
  const record=this.pitcherRecord();
  if(!this.pitchingStaff[this.side].some(p=>p.id===this.pitcher.id))return record;
  record.sides??={};
  return record.sides[this.fieldSide]??={pitches:0,workload:0};
 }
 commandPenalty(p=this.pitcher,side=this.fieldSide){
  if(!this.regularPlay)return 0;
  const line=this.pitchingLine(p,side);
  return line?.stressInning===this.inning?(line.stress||0):0;
 }
 settlePitcher(kind){
  const line=this.deliveryLine();
  if(line.stressInning!==this.inning){
   line.stressInning=this.inning;line.stress=0;line.previous='';
  }
  const hit=['single','double','triple','hr'].includes(kind);
  const event=hit?'hit':kind;
  const chain=(hit||kind==='walk')&&event===line.previous;
  const misplay=kind==='error'||!!this.field?.misplay;
  const relief=kind==='doubleplay'?14:kind==='strikeout'?10:hit||['walk','hbp','error'].includes(kind)||misplay?0:4;
  line.stress=clamp(line.stress+(chain?7:0)+(misplay?6:0)-relief,0,21);
  line.previous=event;
 }
 reliefRatings(p,side){
  const loss=fatigueProfile(this.fatigueFor(p,side)),stress=this.commandPenalty(p,side);
  // Express the same aim spread in rating points, including the steeper slope below 70.
  const c=clamp(p.control+3*this.conditionFor(p)-stress,0,99);
  const spread=(100-c)*.006+Math.max(0,70-c)*.004+loss.commandLoss*.4;
  const speed=NightGame.pitchSpec(p,p.pitches.includes('fast')?'fast':p.pitches[0]).speed;
  return {velocity:Math.round(speed-Math.round(loss.velocityLoss)),control:Math.max(0,Math.round(spread<=.18?100-spread/.006:70-(spread-.18)/.01)),movement:Math.round(p.movement*loss.breakScale),stress};
 }
 // Shared by the HUD and the authoritative local/online throw. The
 // same travel time drives the indicator and release judgement.
 static releaseTiming(ms,control=70,fatigue=0,effort=false){
  // G through S. Both rendering and adjudication use these half widths.
  const i=clamp(Math.floor(control/10)-2,0,7),f=clamp(fatigue,0,1);
  const gold=[2,2.5,3,3.5,4,4,5,6][i]/200;
  const green=[8,12,18,24,30,36,42,48][i]/200;
  const halfWidth=gold+green*(f>=.995?0:(1-f)*(1+.24*f));
  const speed=[1.4,1.32,1.24,1.16,1.08,1,.92,.85][i]*(1+.75*f)*(effort?1.15:1);
  const travel=Math.max(500,900/speed);
  const valid=Number.isFinite(ms)&&ms>=0&&ms<=60000;
  const position=valid?1-Math.abs(ms%(2*travel)/travel-1):0;
  const offset=Math.abs(position-.5);
  const grade=!valid?'normal':offset<=gold?'nice':offset<=halfWidth?'normal':offset<=.32?'miss':'wild';
  return {position,halfWidth,gold,travel,grade,scale:{nice:.42,normal:1,miss:1.65,wild:2.5}[grade]};
 }
 releaseTiming(ms,effort=this.maxEffort){
  const p=this.pitcher;
  return NightGame.releaseTiming(ms,(p.control??70)+3*this.conditionFor(p)-this.commandPenalty(),this.pitchFatigue(),effort);
 }
 // Keep original roster indices for saves and online substitutions.
 // The scheduled regulation length fixes the reserve limit for the whole game.
 static reliefLimit(innings){
  return [1,1,2,2,3,4,5,5,6][Math.max(0,Math.min(8,Math.floor(Number(innings)||1)-1))];
 }
 static reliefSelections(club,starter,innings,preferred=[]){
  const staff=club?.pitchers||[],limit=NightGame.reliefLimit(innings);
  const rank=p=>(Number(p.control)||65)*.35+(Number(p.movement)||65)*.35+(Number(p.stamina)||65)*.20+((Number(p.velocity)||140)-100)*.20;
  const entries=staff.map((p,i)=>({p,i})).filter(({p,i})=>i!==starter&&p.role!=='SP').sort((a,b)=>rank(b.p)-rank(a.p)||a.i-b.i);
  const ids=entries.map(({p})=>p.id),selected=[];
  // Persist player identity rather than array position; stale or duplicate IDs don't consume slots.
  for(const id of Array.isArray(preferred)?preferred.slice(0,limit):[])if(ids.includes(id)&&!selected.includes(id))selected.push(id);
  if(!selected.length&&limit>=2){const closer=entries.find(({p})=>p.role==='CP');if(closer)selected.push(closer.p.id);}
  for(const id of ids)if(selected.length<limit&&!selected.includes(id))selected.push(id);
  return selected;
 }
 onPitchingRoster(side,index){
  const p=this.pitchingStaff[side]?.[index];
  if(!p)return false;
  if(this.reliefRoster?.[side])return (side===this.userSide?this.usedPitchers:this.usedCpuPitchers).includes(index)||this.reliefRoster[side].includes(p.id);
  if(!this.isFixture||p.role!=='SP')return true;
  return (side===this.userSide?this.usedPitchers:this.usedCpuPitchers).includes(index);
 }
 recordDelivery(){
  const record=this.pitcherRecord(),cost=this.pitch.cost??1.65;
  let load=cost;
  if(this.regularPlay){
   const line=this.deliveryLine();
   if(line.loadInning!==this.inning){line.loadInning=this.inning;line.inningPitches=0;}
   line.effortStreak=this.pitch.maxEffort?(line.effortStreak||0)+1:0;
   const excess=Math.max(0,++line.inningPitches-10);
   load*=(this.pitch.maxEffort?1.75:1)*(1+Math.min(.4,excess*.04));
   if(line!==record){line.workload+=load;line.pitches++;}
  }
  record.workload=(record.workload??record.pitches*1.65)+load;
  record.pitches++;
  if(this.regularPlay)this.stamina=this.remainingFor(this.pitcher);
  if(this.defending)this.session.thrown++;
 }
 static reliefDecision(manager,ctx={}){
  const m=manager||NightGame.MANAGERS[0],{role='SP',pitches=0,runs=0,stamina=65,inning=1,total=9,lead=0,continuous=false,hasCloser=false}=ctx;
  const late=total>1&&inning>=total,save=late&&lead>=1&&lead<=3,close=Math.abs(lead)<=2;
  if(Number.isFinite(ctx.fatigue)){
   const tired=ctx.fatigue>=clamp(.80*(m.hook??1),.59,.93);
   const danger=inning>=NightGame.lateStart(total)&&close&&ctx.fatigue>=.65;
   const finish=save&&hasCloser&&role!=='CP'&&pitches>0&&
    (role!=='SP'||ctx.fatigue>=.4||runs>0||ctx.runners);
   const shelled=runs>=3&&ctx.fatigue>=.38;
   return {change:tired||danger||finish||shelled,prefer:save?'CP':'RP',protectCloser:!save};
  }
  const base=role==='SP'?(continuous?76:45):(continuous?25:18);
  const limit=Math.round(base*m.hook*clamp(stamina/70,.72,1.30));
  const shelled=runs>=4&&pitches>=Math.round(20*m.hook);
  const fatigue=pitches>=limit,shortHook=role==='SP'&&total>1&&inning>=Math.max(3,Math.ceil(total*.65))&&pitches>=Math.round(limit*.73)&&close;
  const change=fatigue||shelled||shortHook||(save&&hasCloser&&role!=='CP');
  return {change,prefer:save?'CP':late&&close?'RP':'RP',protectCloser:!save};
 }
 static TYPES=TYPES;
 static POS=POS;
 static BASES=BASES;
 static fieldSurface(park,x,y){return fieldSurface(park,x,y);}
 static throwProfile(rating,distance,balance=1,power=false){return throwProfile(rating,distance,balance,power);}
 static fieldReadProfile(...args){return fieldReadProfile(...args);}
 static runnerReadProfile(...args){return runnerReadProfile(...args);}
 static stealReadProfile(...args){return stealReadProfile(...args);}
 static battingReadProfile(...args){return battingReadProfile(...args);}
 static fatigueProfile(...args){return fatigueProfile(...args);}
 static pitchReadWeight(...args){return pitchReadWeight(...args);}
 static throwBalanceFactor(player,from,to,elapsed){return throwBalanceFactor(player,from,to,elapsed);}
 static positions(park){
  if(!park?.school&&!park?.custom)return POS;
  return POS.map(([name,x,y],i)=>{
   if(i<6)return [name,x,y];
   const depth=Math.hypot(x,y),fence=NightPlayers.wallDistance(park,Math.atan2(x,y));
   const scale=park.custom?Math.min(1,fence*.73/depth):(fence*.73)/depth;
   return [name,x*scale,y*scale];
  });
 }
 // CPU manager personalities: one stable type per club (hashed from the
 // club id, so the same club always plays the same way). hook scales the
 // relief pitch-count thresholds (<1 = quicker hook), stealMul/stealRun
 // drive steal attempts, bunt is the sacrifice probability in bunt spots,
 // powerMul scales the CPU's power-swing rate.
 static MANAGERS=[
  {id:'balanced',label:'バランス型',desc:'標準的な采配',hook:1,stealMul:1,stealRun:72,bunt:.5,powerMul:1},
  {id:'quick',label:'継投早め型',desc:'先発を早めに代え、継投で逃げ切る',hook:.72,stealMul:1,stealRun:72,bunt:.5,powerMul:1},
  {id:'runner',label:'機動力型',desc:'俊足走者を積極的に走らせる',hook:1,stealMul:1.8,stealRun:64,bunt:.55,powerMul:.95},
  {id:'slugger',label:'強攻型',desc:'バントを嫌い、長打で攻める',hook:1,stealMul:.9,stealRun:72,bunt:.12,powerMul:1.35},
  {id:'steady',label:'堅実型',desc:'送りバントで確実に進塁させる',hook:.9,stealMul:.7,stealRun:74,bunt:.78,powerMul:.9},
 ];
 static managerFor(clubId){
  if(!clubId)return NightGame.MANAGERS[0];
  let h=5381;for(const ch of String(clubId))h=(h*33+ch.charCodeAt(0))>>>0;
  return NightGame.MANAGERS[h%NightGame.MANAGERS.length];
 }
 // Pitch mastery growth: merge one game's pitchUsage ({pitcherId:
 // {pitchId: count}}) into a mastery map ({pitcherId: {pitchId: 0..100}}).
 // +0.2 per pitch thrown keeps it a long-term system: a pitcher's main
 // pitch gains roughly +2 per pennant game, more in a full 9-inning game.
 static applyMastery(mastery,usage,rate=.2){
  if(!mastery||!usage)return 0;
  let improved=0;
  for(const [pid,types] of Object.entries(usage))for(const [type,n] of Object.entries(types||{})){
   if(!n)continue;
   const cur=Number(mastery[pid]?.[type])||0,next=Math.min(100,Math.round((cur+n*rate)*10)/10);
   if(next>cur){(mastery[pid]??={})[type]=next;improved++;}
  }
  return improved;
 }
 // Shared pitch specifications keep physical radar speed (km/h), spin
 // (rpm), and break coefficients separate from game-time flight pacing.
 // stretchPitchSpeed widens the feel-only fast/off-speed gap around
 // 124 km/h with a 70 km/h floor; it never inflates pitchSpec.speed.
 // PITCH_BREAK_MUL scales bx/by. The pitch deck divides by the same
 // coefficient, preserving its existing 1-7 movement scale.
 static PITCH_SPEED_PIVOT=124;
 static PITCH_SPEED_STRETCH=1.22;
 static PITCH_BREAK_MUL=1.3;
 static stretchPitchSpeed(v){return Math.max(70,NightGame.PITCH_SPEED_PIVOT+(v-NightGame.PITCH_SPEED_PIVOT)*NightGame.PITCH_SPEED_STRETCH);}
 static pitchSpec(pitcher,id){
  const type=TYPES.find(t=>t.id===id)||TYPES[0],detail=pitcher.pitchDetails?.[id]||{},scale=(pitcher.movement/82)*(detail.breakScale||1);
  const rawSpeed=detail.speed||pitcher.velocity*type.speed/148;
  const fastSpeed=pitcher.pitchDetails?.fast?.speed||pitcher.velocity;
  // Physical km/h; the feel transform is used only for duration.
  const speed=Math.max(50,type.gap&&!Number.isFinite(detail.measuredAverage)?Math.min(rawSpeed,fastSpeed-type.gap):rawSpeed);
  // Spin rate (rpm): the pitch type's baseline spin, scaled by the pitcher's
  // movement quality. The existing bx/by break is read as the Magnus break
  // that spin produces, with a small spin-driven correction on top (a few
  // percent at most) so type-to-type break character is preserved. The
  // knuckleball barely spins, so its flutter break is not Magnus-driven.
  const spinRpm=Math.round((type.spin||0)*(.78+.22*(pitcher.movement/82))*(detail.spinScale||1));
  const mag=type.id==='knuckle'?1:clamp(.9+.1*(type.spin?spinRpm/type.spin:1),.9,1.1);
  if(pitcher.boardMachine&&id==='twoseam')return {...type,name:detail.label,short:detail.label,speed,bx:0,by:0,spinRpm:2200};
  return {...type,name:detail.label||type.name,short:detail.label||type.short,speed,bx:type.bx*scale*mag*NightGame.PITCH_BREAK_MUL,by:type.by*scale*mag*NightGame.PITCH_BREAK_MUL,spinRpm};
 }
 // Presentation-scale curve coefficients, not measured aerodynamic constants.
 // They are fixed at creation and travel with the pitch in mirrors/replays.
 static pitchCurve383(p,pitcher){
  const groups={fast:[4.4,.10],twoseam:[4.9,.12],oneseam:[5,.16],shoot:[4.9,.12],cutter:[5.5,.18],slider:[5.1,.24],sweeper:[4.7,.28],fork:[5.9,.30],split:[5.7,.27],vslider:[5.4,.23],change:[5.1,.20],palm:[5.4,.22],sinker:[4.8,.20],screw:[4.8,.20],curve:[3.5,-.12],slowcurve:[3.2,-.16],knucklecurve:[3.8,-.10],powercurve:[4,-.08],slurve:[4.1,-.06],knuckle:[4.4,0],slowball:[4.2,0]};
  const [late,arc]=groups[p.id]||groups.fast,type=TYPES.find(t=>t.id===p.id)||TYPES[0];
  const spin=clamp((p.spinRpm||type.spin||1)/(type.spin||1)-1,-.6,.6),movement=clamp(((pitcher?.movement??82)-82)/40,-.8,.8);
  const form=p.form==='submarine'?-.08:p.form==='sidearm'?-.04:p.form==='threequarter'?.02:0;
  return {v:383,late:clamp(late+spin*.28+movement*.16+form,3,6.2),arc:clamp(arc+spin*.08+movement*.05,-.25,.38)};
 }

 // Variant rules (v133, checker item "variant-rules-match"): regular
 // versus matches only. normalizeVariantRules is the single gate — any
 // other mode (pennant / career / umpire / practice / derby), or a game
 // built without the option, gets every rule OFF, so the engine below
 // only ever checks this.variantRules flags. Since v182 the gate has
 // one explicit exception: an ONLINE versus match opts in with
 // options.onlineMatch (set only by the two online starters in app.js,
 // which pass the host's lobby choices to both engines), so a remote
 // game built any other way — career-world's remoteSide path included —
 // is still blocked exactly as before.
 static VARIANT_RULE_KEYS=['fullCount','metalBat','noBreaking','twoOuts','lowReboundBat'];
 static normalizeVariantRules(mode,options={}){
  const out={};for(const k of NightGame.VARIANT_RULE_KEYS)out[k]=false;
  if(options.realBoard||mode!=='match'||options.umpire||options.career||(options.remoteSide&&!options.onlineMatch))return out;
  const src=options.variantRules||{};
  for(const k of NightGame.VARIANT_RULE_KEYS)out[k]=src[k]===true;
  // The two bat rules are opposites and mutually exclusive (v180):
  // if a caller passes both, the metal bat wins and the low-rebound
  // bat drops, so a game can never carry both multipliers.
  if(out.metalBat&&out.lowReboundBat)out.lowReboundBat=false;
  return out;
 }
 // Handicap matches (v173, checker item "handicap-match"): regular versus
 // matches only, gated like the variant rules / time attack above. The
 // CPU's abilities are never touched — the weaker side is helped by
 // rule-level advantages: head-start runs credited before the first pitch,
 // and asymmetric outs (the user's innings at bat last 4 outs, the CPU's
 // only 2). outsNeeded is re-derived from the batting side at every half
 // change, so all in-half outs checks see the right number. Anything
 // invalid or all-default returns null = no handicap, exactly as before.
 static normalizeHandicap(mode,options={}){
  if(options.realBoard||mode!=='match'||options.umpire||options.career||options.timeAttack||options.apbcFixtureId||options.ctFixture||options.worldFixture||options.competition||(options.remoteSide&&!options.onlineMatch))return null;
  const src=options.handicap;
  if(!src||typeof src!=='object')return null;
  const runs=v=>Number.isInteger(v)?Math.min(3,Math.max(0,v)):0;
  // Offline, the user's own outs can only be eased to 4 and the CPU's
  // only cut to 2. Online (v182) the handicap crosses the wire in
  // absolute home/away terms and each side converts it back to its own
  // perspective, which can legitimately put 2 on userOuts or 4 on
  // cpuOuts — so the online path accepts the full 2..4 range on both.
  const outs=v=>Number.isInteger(v)&&v>=2&&v<=4?v:3;
  const out=options.onlineMatch
   ?{userRuns:runs(src.userRuns),cpuRuns:runs(src.cpuRuns),userOuts:outs(src.userOuts),cpuOuts:outs(src.cpuOuts)}
   :{userRuns:runs(src.userRuns),cpuRuns:runs(src.cpuRuns),userOuts:src.userOuts===4?4:3,cpuOuts:src.cpuOuts===2?2:3};
  return out.userRuns||out.cpuRuns||out.userOuts!==3||out.cpuOuts!==3?out:null;
 }
 // Time attack (v134, checker item "time-attack-mode"): regular versus
 // matches only, like the variant rules above. The user keeps one role
 // for the whole clock — batting (kind 'bat', score = runs) or pitching
 // (kind 'pitch', score = outs) — and changeHalf restarts the same half
 // instead of switching sides, so three outs never end the run. The
 // clock lives in update() and expiry calls finishTimeAttack(); every
 // other mode, and any game built without the option, gets null here
 // and behaves exactly as before.
 static TIME_ATTACK_KINDS=['bat','pitch'];
 static normalizeTimeAttack(mode,options={}){
  if(mode!=='match'||options.umpire||options.remoteSide||options.career||options.apbcFixtureId||options.ctFixture||options.worldFixture||options.competition)return null;
  const src=options.timeAttack;
  if(!src||typeof src!=='object'||!NightGame.TIME_ATTACK_KINDS.includes(src.kind))return null;
  const seconds=Number(src.seconds);
  if(!Number.isFinite(seconds)||seconds<1||seconds>3600)return null;
  return {kind:src.kind,seconds:Math.round(seconds)};
 }
 // Survival ladder (v138, checker item "survival-ladder"): regular
 // versus matches only, like time attack above, and never combined
 // with it. The NightSurvival module owns the run state; the engine
 // only carries {wins, boost, fatiguePitchers, fatigueBatters} and
 // applies them in conditionFor() (opponent boost / user fatigue) and
 // to the starting pitcher's stamina. Any other mode, an online or
 // umpire game, or a game built without the option gets null here and
 // behaves exactly as before.
 static SURVIVAL_BOOSTS=[-8,-5,-2,0,3,5,7,9,11];
 static survivalBoost(wins){const w=Number.isFinite(Number(wins))?Math.max(0,Math.floor(Number(wins))):0;return w>=NightGame.SURVIVAL_BOOSTS.length?12:NightGame.SURVIVAL_BOOSTS[w];}
 static cleanSurvivalFatigue(value){const out={};if(!value||typeof value!=='object')return out;for(const [id,pts] of Object.entries(value)){const n=Number(pts);if(id&&Number.isFinite(n)&&n>0)out[id]=Math.min(60,Math.floor(n));}return out;}
 static normalizeSurvival(mode,options={}){
  if(mode!=='match'||options.umpire||options.remoteSide||options.career||options.apbcFixtureId||options.ctFixture||options.worldFixture||options.competition||options.timeAttack)return null;
  const src=options.survival;
  if(!src||typeof src!=='object')return null;
  const wins=Number.isFinite(Number(src.wins))?Math.max(0,Math.min(99,Math.floor(Number(src.wins)))):0;
  const boost=Number.isFinite(Number(src.boost))?Math.max(-12,Math.min(12,Math.round(Number(src.boost)))):NightGame.survivalBoost(wins);
  return {wins,boost,fatiguePitchers:NightGame.cleanSurvivalFatigue(src.fatiguePitchers),fatigueBatters:NightGame.cleanSurvivalFatigue(src.fatigueBatters),oppIds:[],userIds:[]};
 }
 static survivalPenalty(isPitcher,points){const n=Number(points);if(!Number.isFinite(n)||n<=0)return 0;return Math.min(3,Math.floor(n/(isPitcher?10:5)));}

 static isIndoorPark(park){
  const spec=park?.customSpec;if(spec?.venue==='retractable')return spec.roofOpen==='closed';
  if(spec?.venue==='outdoor'||spec?.venue==='school')return false;
  return spec?.venue==='dome'||park?.theme==='dome'||['tokyo-dome','taipei-dome'].includes(park?.id);
 }
 static rainLevel(g){if(!g||g.weather!=='rain'||NightGame.isIndoorPark(g.park))return 0;let n=0;for(const c of String(g.conditionSeed||g.park?.id||'rain'))n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;return n%10<3?1:n%10<8?2:3;}
 normalizeWeather(){if(NightGame.isIndoorPark(this.park)){this.weather='clear';this.wind=0;if(this.field?.ball)this.field.ball.wetField=false;}this.weatherLabel=NightGame.weatherLabelFor(this.weather);}
 static specialFieldChance(p,difficulty=1,wet=false){return specialFieldChance(p,difficulty,wet);}
 static weatherLabelFor(weather){return weather==='rain'?'雨':weather==='cloudy'?'曇り':'晴れ';}
 static rollForecast(park,random=Math.random,rollWind=true){
  // v154 (checker: weather-forecast): the pre-match forecast is rolled with
  // exactly the distributions the match itself used — weather at NightGame
  // construction (dome parks always clear, otherwise clear 55% / cloudy
  // 30% / rain 15%) and, for a normal match, the wind roll from match start
  // (25% calm, otherwise -5..+5 in 0.5 steps; dome parks excluded). The
  // caller passes the result back as options.weather / options.wind, so
  // the forecast IS the match weather, never a divergent guess. Pennant
  // live games never rolled wind (they use the park's own wind), so their
  // forecast passes rollWind=false and reports the park wind instead.
  const dome=NightGame.isIndoorPark(park);
  const custom=park?.customSpec;
  const weather=dome?'clear':custom&&custom.weather!=='random'?custom.weather:(()=>{const r=random();return r<.55?'clear':r<.85?'cloudy':'rain';})();
  const windable=!!park&&!dome;
  const wind=dome?0:custom?.windMode==='fixed'?custom.windSpeed:rollWind?(windable?(random()<.25?0:Math.round((random()*10-5)*2)/2):0):(Number.isFinite(park?.wind)?park.wind:0);
  return {weather,weatherLabel:NightGame.weatherLabelFor(weather),wind,windDirection:!dome&&custom?.windMode==='fixed'?custom.windDirection:null,park:park?.id||null};
 }
 static arrangeLineup(club,ids=[],fielding={}){
  const fallback=club.startingOrder||club.batters.slice(0,9).map(p=>p.id);
  const valid=Array.isArray(ids)&&ids.length===9&&new Set(ids).size===9&&ids.every(id=>club.batters.some(p=>p.id===id));
  if(!Object.keys(fielding||{}).length&&(!valid||ids.every((id,i)=>id===fallback[i])))fielding=club.startingFielding||{};
  const lineup=(valid?ids:fallback).map(id=>({...club.batters.find(p=>p.id===id)}));
  const free=new Set(['C','1B','2B','3B','SS','LF','CF','RF','DH']),assigned=new Set();
  for(const [pos,id]of Object.entries(fielding||{})){const player=lineup.find(p=>p.id===id);if(player&&free.has(pos)&&!assigned.has(id)){player.fieldPos=pos;free.delete(pos);assigned.add(id);}}
  for(const player of lineup)if(!assigned.has(player.id)&&free.has(player.pos)){player.fieldPos=player.pos;free.delete(player.pos);assigned.add(player.id);}
  for(const player of lineup)if(!assigned.has(player.id)){player.fieldPos=free.values().next().value;free.delete(player.fieldPos);}
  return lineup;
 }

 constructor(mode,difficulty,emit,options={}){
  this.qualityMatchEnabled=typeof options.qualityMatch==='boolean'?options.qualityMatch:undefined;
  this.conditionSeed=options.career?.fixtureId ? options.career.teamSeed+"/"+options.career.fixtureId : (typeof options.conditionSeed==='string'&&options.conditionSeed?options.conditionSeed:Date.now()+"/"+(++conditionGameSerial));
  this.crowdAttendanceMode=NightGame.crowdOptions.includes(options.crowdAttendance)?options.crowdAttendance:(mode==='match'&&!options.career&&!options.apbcFixtureId?'full':'auto');this.crowdWeekend=options.crowdWeekend;this.crowdRankBoost=clamp(Number(options.crowdRankBoost)||0,0,.15);this.crowdPostseason=!!options.crowdPostseason;
  this.realBoard=mode==='match'&&options.realBoard===true;this.variety=mode==='match'&&!this.realBoard&&options.variety?NightVariety.create(options.variety):null;this.boardLocal=(this.realBoard||!!this.variety)&&options.boardLocal===true;this.runningRevision=41;this.competition=options.competition||null;this.apbcFixtureId=options.apbcFixtureId||null;this.apbcRoster=options.apbcRoster||null;this.apbcFinal=options.apbcFinal===true;this.mode=mode;this.career=options.career||null;this.arcadeRoster=options.arcadeRoster===true;this.difficulty=difficulty;this.emit=emit;this.phase='intro';this.phaseTime=0;this.time=0;this.paused=false;
  this.inning=1;this.half=this.career?.continuous||['match','pennant','pitching','career-pitch'].includes(mode)?'top':'bottom';this.outs=0;this.balls=0;this.strikes=0;this.bases=[false,false,false];
  if(mode==='pennant'){
   this.pennantDH=options.dh!==false;
   if(Number.isInteger(options.pennantSeed))this.pennantRng=options.pennantSeed>>>0;
   const plan=options.pennantPlan;
   if(plan&&['focus','chance','manager'].includes(plan.mode)){
    this.pennantPlan={mode:plan.mode,side:plan.side||'both',id:plan.id||null,manualRunning:!!options.manualRunning,key:null,live:false,awaiting:false};
   }
  }
  this.npbPostseason=mode==='pennant'&&options.npbPostseason===true;
  this.worldFixture=options.worldFixture||null;
  if(options.worldMusic)this.worldMusic=options.worldMusic;
  this.maxInnings=this.npbPostseason?options.maxInnings??null:
    mode==='pennant'&&[3,5,9].includes(options.innings)&&Number.isInteger(options.maxInnings)&&options.maxInnings>=options.innings?options.maxInnings:this.worldFixture?options.worldMaxInnings??null:null;
  this.drawClinches=this.npbPostseason&&options.drawClinches===true||!!this.worldFixture&&options.worldDrawClinches===true;
  this.totalInnings=(mode==='pennant'&&!this.npbPostseason)?([3,5,9].includes(options.innings)?options.innings:1):Number.isInteger(options.innings)&&options.innings>=1&&options.innings<=9?options.innings:5;this.userHome=options.userHome!==false;this.teams=options.clubs||{home:this.fixtureClub(options.homeTeamId||'owls'),away:this.fixtureClub(options.awayTeamId||'foxes')};this.pitchingStaff={home:this.teams.home.pitchers,away:this.teams.away.pitchers};this.home=Array(this.totalInnings).fill(null);this.away=Array(this.totalInnings).fill(null);this.homeScore=0;this.awayScore=0;this.homeHits=0;this.awayHits=0;this.homeErrors=0;this.awayErrors=0;
  this.cursor={x:0,y:0};this.power=mode==='derby';this.bunt=false;this.steal=false;this.pitchType='fast';this.stamina=100;this.pitchHistory=[];this.pitch=null;this.lastPitch=null;this.hit=null;this.field=null;this.swingAge=9999;this.next='pitch';
  this.wind=Number.isFinite(options.wind)?options.wind:null;this.tiebreak=!(mode==='pennant'&&this.totalInnings>1)&&!this.realBoard&&!this.variety&&!!options.tiebreak;this.halfBreak=null;this.autoDefense=false;this.autoBatting=false;this.fastForward=false;this.spectate=false;this.defenseSpeed=options.defenseSpeed===2?2:1;this.manualRunning=options.manualRunning===true;this.fieldSpeed=options.fieldSpeed===2?2:1;this.battingAssist=options.battingAssist!==false;this.park=options.parkDefinition||NightPlayers.parks.find(p=>p.id===options.park)||NightPlayers.parks[0];
  if(this.realBoard){this.park=NightRealBoard.park();this.wind=0;this.manualRunning=false;this.fieldSpeed=1;}
  if(this.park.custom){if(this.park.theme==='dome')this.wind=0;else if(this.park.customSpec.windMode==='fixed')this.wind=this.park.customSpec.windSpeed;else if(this.wind===null)this.wind=NightGame.rollForecast(this.park).wind;}
  const order=(options.order||[]).map(id=>this.teams[this.userSide].batters.find(p=>p.id===id)).filter(Boolean);
  this.lineups={home:NightGame.arrangeLineup(this.teams.home),away:NightGame.arrangeLineup(this.teams.away)};this.lineups[this.userSide]=NightGame.arrangeLineup(this.teams[this.userSide],order.map(p=>p.id),options.fielding);if(options.onlineMatch){this.lineups[this.opponentSide]=NightGame.arrangeLineup(this.teams[this.opponentSide],options.opponentOrder,options.opponentFielding);}this.battingIndex={home:0,away:0};this.practiceBatter=options.practiceBatter||'o1';this.homePitcherIndex=Number.isInteger(options.pitcher)&&this.pitchingStaff[this.userSide][options.pitcher]?options.pitcher:(NightPlayers.defaultPitcherIndex?.(this.teams[this.userSide])??0);this.awayPitcherIndex=Number.isInteger(options.opponentPitcher)&&this.pitchingStaff[this.userSide==='home'?'away':'home'][options.opponentPitcher]?options.opponentPitcher:(NightPlayers.defaultPitcherIndex?.(this.teams[this.userSide==='home'?'away':'home'])??0);this.usedPitchers=[this.homePitcherIndex];this.usedCpuPitchers=[this.awayPitcherIndex];this.removedPlayers={home:[],away:[]};this.participants={home:this.lineups.home.map(p=>p.id),away:this.lineups.away.map(p=>p.id)};this.substitutions=[];this.pitchingStats={};this.baseIds=[null,null,null];this.box={};this.basePitcherIds=[null,null,null];this.leadDecision=null;this.playEvents=[];this.log=[];this.pitchTrace=[];this.atBatPitches=[];this.atBatRisp=false;this.defense='normal';this.remoteDefense='normal';this.controlDefenders=options.controlDefenders===true;this.batFinished=false;this.practicePitch=options.practicePitch||'random';this.touch=null;this.setUmpire(NightGame.pickUmpire(this.gameDraw(),options.umpireId).id);this.pitchMemory={};const dome=NightGame.isIndoorPark(this.park);const forcedWeather=['clear','cloudy','rain'].includes(options.weather)?options.weather:this.park.customSpec?.weather!=='random'?this.park.customSpec?.weather??null:null;const wRoll=forcedWeather?null:this.gameDraw();this.weather=dome?'clear':forcedWeather||(wRoll<.55?'clear':wRoll<.85?'cloudy':'rain');this.normalizeWeather();this.shift='none';this.cpuShiftNow=false;this.remoteSide=options.remoteSide||null;this.remoteRunning=options.remoteRunning===true;this.remotePitching=false;this.remoteBatter=false;this.mirror=false;this.mirrorSend=null;this._mirrorPitchSeq=-1;this._mirrorSwung=false;this._mirrorThrew=false;this._ptAt=null;this._ptBase=0;this._fieldPrev=null;this._fieldCurr=null;this._mirrorFseq=-1;this._mirrorRunners=new Map();this.cpuLevel=!options.onlineMatch&&!options.remoteSide&&!this.boardLocal&&Object.hasOwn(NightGame.CPU_LEVELS,options.cpuLevel)?options.cpuLevel:null;this.customDifficulty=options.customDifficulty?{...options.customDifficulty}:globalThis.NightGameCustomDifficulty?{...globalThis.NightGameCustomDifficulty}:null;this.walkoffWin=false;this.cpuManager=options.remoteSide?NightGame.MANAGERS[0]:NightGame.managerFor(this.teams[this.opponentSide]?.id);this.mastery=options.mastery||null;this.pitchUsage={};this.randomRoster=options.randomRoster===true;this.variantRules=NightGame.normalizeVariantRules(mode,this.variety?{}:options);this.hardcore=options.hardcore===true;this.outsNeeded=this.variantRules.twoOuts?2:3;this.handicap=NightGame.normalizeHandicap(mode,this.variety?{}:options);if(this.handicap){this.outsNeeded=this.side===this.userSide?this.handicap.userOuts:this.handicap.cpuOuts;if(this.handicap.userRuns)this[this.userSide+'Score']+=this.handicap.userRuns;if(this.handicap.cpuRuns)this[this.opponentSide+'Score']+=this.handicap.cpuRuns;}if(this.variantRules.fullCount){this.balls=2;this.strikes=2;}this.timeAttack=NightGame.normalizeTimeAttack(mode,options);if(this.timeAttack){this.timeAttack.remaining=this.timeAttack.seconds*1000;this.timeAttack.outs=0;this.timeAttack.halves=0;this.timeAttack.result=null;this.totalInnings=999;this.home=Array(999).fill(null);this.away=Array(999).fill(null);this.half=this.timeAttack.kind==='bat'?(this.userHome?'bottom':'top'):(this.userHome?'top':'bottom');}this.survival=NightGame.normalizeSurvival(mode,options);if(this.survival){this.survival.oppIds=[...this.teams[this.opponentSide].batters,...this.teams[this.opponentSide].pitchers].map(p=>p.id);this.survival.userIds=[...this.teams[this.userSide].batters,...this.teams[this.userSide].pitchers].map(p=>p.id);const starterId=this.pitchingStaff[this.userSide][this.homePitcherIndex]?.id,fp=starterId?this.survival.fatiguePitchers[starterId]||0:0;if(fp)this.stamina=Math.max(60,100-Math.min(40,fp));}this.baseCall=null;this.umpireMode=options.umpire===true;this.umpirePending=null;this.umpireReveal=null;this.umpireStats={calls:0,correct:0,score:0,playCalls:0,playCorrect:0,lastCall:null,lastPlay:null,last:null};
  if(options.injured){for(const side of ['home','away']){const out=new Set(options.injured[side]||[]);if(!out.size)continue;const club=this.teams[side],lineup=this.lineups[side],used=new Set(lineup.map(p=>p.id)),bench=club.batters.filter(p=>!used.has(p.id)&&!out.has(p.id)).sort((a,b)=>(b.contact+b.power)-(a.contact+a.power));for(let i=0;i<lineup.length;i++)if(out.has(lineup[i].id)&&bench.length){const sub=bench.shift();lineup[i]={...sub,fieldPos:lineup[i].fieldPos};}this.participants[side]=lineup.map(p=>p.id);}}
  if(mode==='pennant'){
   this.pennantUnavailable=options.injured||{};
   for(const side of ['home','away']){
    const key=side===this.userSide?'homePitcherIndex':'awayPitcherIndex',out=this.pennantUnavailable[side]||[],staff=this.pitchingStaff[side];
    if(out.includes(staff[this[key]]?.id)){
     const i=staff.findIndex(p=>!out.includes(p.id));
     if(i>=0){this[key]=i;this[side===this.userSide?'usedPitchers':'usedCpuPitchers']=[i];}
    }
    if(!this.pennantDH)this.syncPennantPitcher(side,true);
   }
  }
  if(options.reliefRosterEnabled===true&&this.regularPlay){
   this.reliefRoster={};
   for(const side of ['home','away']){
    const own=side===this.userSide,index=own?this.homePitcherIndex:this.awayPitcherIndex;
    this.reliefRoster[side]=NightGame.reliefSelections(this.teams[side],index,this.totalInnings,own?options.reliefPitchers:options.opponentReliefPitchers);
   }
  }
  if(this.variety){this.boardScheduledInnings=this.totalInnings;NightVariety.begin(this);}
  this.session={hits:0,hr:0,maxDistance:0,perfect:0,swings:0,contacts:0,pitches:0,runs:0,history:[],thrown:0,ks:0,allowed:0,grandSlam:false};
  if(this.loadedStart)this.seedRunners(3,2);
  if(mode==='derby')this.derby=new NightDerby(this.teams.home,this.batter,this.park,options.derby);
  if(!this.career&&mode!=='derby')this.message(mode==='pennant'?'PENNANT PLAY BALL':mode==='match'?'PLAY BALL':mode==='pitching'?'TAKE THE MOUND':'CURSOR BATTING',this.loadedStart&&mode==='pennant'?'2アウト満塁。一打で動くペナント。':mode==='match'||this.npbPostseason?this.timeAttack?`制限時間 ${this.timeAttack.seconds} 秒。${this.timeAttack.kind==='bat'?'打ち続けて得点を競え。':'投げ続けてアウトを競え。'}`:`投打でつかむ、${this.totalInnings}イニング。`:mode==='pitching'?'配球で、打者を打ち取れ。':'コースを読んで、芯で捉えろ。',this.loadedStart&&mode==='pennant'?(this.userHome?'あなたは後攻 / 毎回2アウト満塁':'あなたは先攻 / 毎回2アウト満塁'):mode==='match'||this.npbPostseason?(this.userHome?'後攻 / 守備からスタート':'先攻 / 打撃からスタート'):mode==='pitching'?'指の左上に照準 / 離して投球':'指の左上に照準 / 離してスイング');
 }
 // Opponent-only CPU skill: no hidden boosts in human vs human or training.
 static CPU_LEVELS=Object.freeze({easy:-.42,normal:.18,strong:.55,expert:.80,elite:1,ultimate:1.50});
 // Fictional gameplay profiles; the names/accuracy are NOT real umpire statistics.
 static UMPIRES=Object.freeze([
  Object.freeze({id:'narrow',name:'球審D',bias:-.0127,uncertainty:1}),
  Object.freeze({id:'shirai',name:'白井',bias:0,uncertainty:1.07}),
  Object.freeze({id:'standard',name:'球審B',bias:0,uncertainty:.97}),
  Object.freeze({id:'precise',name:'球審E',bias:0,uncertainty:.88}),
  Object.freeze({id:'wide',name:'球審C',bias:.0127,uncertainty:1})
 ]);
 static pickUmpire(roll=Math.random(),id){
  return NightGame.UMPIRES.find(p=>p.id===id)||
   NightGame.UMPIRES[roll<.25?0:roll<.42?1:roll<.59?2:roll<.75?3:4];
 }
 setUmpire(id){
  const p=NightGame.UMPIRES.find(u=>u.id===id)||NightGame.UMPIRES[2];
  this.umpireId=p.id;this.umpireBias=p.bias;this.umpireLabel=p.bias<0?'ゾーン狭め':p.bias>0?'ゾーン広め':'ゾーン標準';
 }
 get umpireName(){return this.umpireMode?'あなた':(NightGame.UMPIRES.find(u=>u.id===this.umpireId)?.name||'球審B');}
 calledStrike(gap,roll){
  const p=NightGame.UMPIRES.find(u=>u.id===this.umpireId);
  return NightGame.absUmpireStrike(gap-(this.umpireBias||0),roll,p?.uncertainty??1);
 }
 cpuAdvanced(kind,side=this.side){return this.cpuLevel==='ultimate'&&this.cpuSkill(kind,side)!=null;}
 // Bounded scouting data: only completed pitches, never cursor/touch input.
 cpuScouting(batter=this.batter){
  const book=this.cpuReadBook||{};
  return book[batter?.id]||[];
 }
 rememberCpuPitch(kind){
  if((!this.regularPlay&&!this.cpuAdvanced('pitch',this.side==='home'?'away':'home'))||!this.pitch||this.pitch.logged)return;
  const book=this.cpuReadBook||=(Object.create(null)),rows=book[this.batter.id]||=[];
  const fair=['single','double','triple','hr','groundout','flyout','forceout','doubleplay','error','sacrificefly'].includes(kind);
  rows.push({id:this.pitch.id,x:this.pitch.targetX,y:this.pitch.targetY,result:kind,spray:fair&&Number.isFinite(this.hit?.sprayAngle)?this.hit.sprayAngle:null});
  if(rows.length>24)rows.shift();
 }
 static cpuWeakness(rows,id){
  const sample=rows.filter(r=>r.id===id&&r.result!=='ball'&&r.result!=='hbp');
  const bad=sample.filter(r=>['miss','foul','strike','take'].includes(r.result)).length;
  return clamp(1+(bad-sample.length*.45)/(sample.length+5),.67,1.55);
 }
 cpuSkill(kind,side=this.side){
  if(!this.cpuLevel||this.remoteSide||this.onlineGame||this.mirror||this.boardLocal||side!==this.opponentSide)return null;
  const adj=clamp(Number(this.customDifficulty?.[kind])||0,-10,10)*.04;
  return clamp(NightGame.CPU_LEVELS[this.cpuLevel]+adj,-.60,this.cpuLevel==='ultimate'?1.75:1.25);
 }
 customAdj(kind){if(this.cpuLevel||this.remoteSide||this.onlineGame||this.mirror||this.boardLocal)return 0;const c=this.customDifficulty;const v=c?Number(c[kind]):0;return Number.isFinite(v)?clamp(v,-10,10):0;}
 lastOutState(){
  if(!(this.isFixture||this.career?.continuous)||this.derby||this.challenge||this.timeAttack||this.umpireMode||this.fastForward||this.replayView||this.inning<this.totalInnings)return null;
  const remaining=this.outsNeeded-this.outs,other=this.side==='home'?'away':'home';
  if(remaining<=0||this[this.side+'Score']>=this[other+'Score'])return null;
  return {remaining,key:[this.inning,this.half,this.outsNeeded,this.outs].join('/'),side:this.side};
 }
 static migrateForeignMatch(state,clubs){
  const sides=['home','away'];
  if(!sides.every(side=>clubs[side].id.startsWith('career-foreign-')&&
   NightTeams.all.some(club=>club.id===state.teams?.[side]?.id)))return state;
  const ids=new Map(),names=new Map();
  for(const side of sides){
   const previous=NightTeams.get(state.teams[side].id),next=clubs[side];
   for(const group of ['batters','pitchers']){
    const players=next[group].filter(p=>p.id!==state.career.playerId);
    previous[group].forEach((p,i)=>{ids.set(p.id,players[i].id);names.set(p.name,players[i].name);});
   }
  }
  const match=structuredClone(state),id=value=>ids.get(value)??value,name=value=>names.get(value)??value;
  for(const side of sides){
   match.lineups[side].forEach(p=>{p.id=id(p.id);});
   for(const key of ['participants','removedPlayers'])if(match[key]?.[side])match[key][side]=match[key][side].map(id);
  }
  for(const key of ['box','pitchingStats'])match[key]=Object.fromEntries(Object.entries(match[key]||{}).map(([key,stats])=>[id(key),stats]));
  for(const key of ['baseIds','basePitcherIds'])if(match[key])match[key]=match[key].map(id);
  if(match.leadDecision)for(const key of ['winner','loser'])match.leadDecision[key]=id(match.leadDecision[key]);
  for(const row of match.log||[])if(row.batter)row.batter=name(row.batter);
  for(const row of match.pitchTrace||[])row.pitcherId=id(row.pitcherId);
  for(const row of match.substitutions||[]){
   row.inId=id(row.inId);row.outId=id(row.outId);row.inName=name(row.inName);row.outName=name(row.outName);
  }
  for(const event of match.playEvents||[])if(event.runnerId)event.runnerId=id(event.runnerId);
  if(match.field){
   for(const runner of match.field.runners){
    runner.id=id(runner.id);runner.chargedPitcherId=id(runner.chargedPitcherId);
   }
   if(match.field.throw?.runnerId)match.field.throw.runnerId=id(match.field.throw.runnerId);
   if(match.field.manual){
    const {manual}=match.field;
    if(manual.initialIds)manual.initialIds=manual.initialIds.map(id);
    for(const out of manual.outs||[])out.id=id(out.id);
    if(manual.lastOut)manual.lastOut.id=id(manual.lastOut.id);
   }
  }
  return match;
 }
 static restore(snapshot,emit,options={}){
  if(![3,4].includes(snapshot?.schema)||!snapshot.state)return null;
  let {state}=snapshot;
  if(state.career){
   if(!options.clubs||options.career?.fixtureId!==state.career.fixtureId||
      state.mode!==(state.career.pitching?'career-pitch':'career-bat'))return null;
   state=this.migrateForeignMatch(state,options.clubs);
  }else if(!['match','pennant'].includes(state.mode))return null;
  const career=state.career;
  const g=Object.create(NightGame.prototype);Object.assign(g,state);
  // v285 mid-extension saves predate the one-shot encore flag.
  if(g.realBoard)g.boardEncorePending??=!!(g.boardExtensionUsed&&!g.boardExtension&&!(['ended','cinematic'].includes(g.phase)));
  g.emit=emit;g.paused=false;g.touch=null;g.userHome ??= true;
  if(g.pennantPlan?.awaiting&&g.phase==='cinematic'&&g.broadcastCut?.resume==='aim'){
   g.phase='aim';g.phaseTime=g.broadcastCut.at;g.broadcastCut=null;
  }
  g.setUmpire(g.umpireId||(g.umpireBias<0?'narrow':g.umpireBias>0?'wide':'standard'));
  if(options.worldMusic)g.worldMusic=options.worldMusic;
  if(career)Object.assign(career,{presentation:options.career.presentation??career.presentation,shortIntro:options.career.shortIntro??career.shortIntro,
   weakSchool:career.weakSchool??options.career.weakSchool,teamSeed:career.teamSeed??options.career.teamSeed});
  if(career&&!career.pitching){
   // Older saves can be waiting in the removed fielding activity.
   if(g.next==='career-field')g.next='finish';
   if(g.phase==='career-field'){
    g.setPhase('result');
    g.next=career.completed>=career.opportunities?'finish':'career';
   }
  }
  g.teams ||= {home:NightTeams.get('owls'),away:NightTeams.get('foxes')};
  const oldNames=new Map();g.lineups ||= {};
  for(const side of ['home','away']){
   const club=options.clubs?.[side]||(state.randomRoster?g.teams[side]:g.fixtureClub(g.teams[side].id)),old=g.lineups[side]||[],fresh=old.map(p=>club.batters.find(b=>b.id===p.id)).filter(Boolean);
   for(const p of old){const next=club.batters.find(b=>b.id===p.id);if(next)oldNames.set(p.name,next.name);}
   g.teams[side]=club;
   if(g.mode==='pennant'&&old.length===9&&old.every(p=>[...club.batters,...club.pitchers].some(v=>v.id===p.id)))continue;
   g.lineups[side]=NightGame.arrangeLineup(club,fresh.map(p=>p.id),Object.fromEntries(old.filter(p=>p.fieldPos).map(p=>[p.fieldPos,p.id])));
  }
  g.pitchingStaff={home:g.teams.home.pitchers,away:g.teams.away.pitchers};g.usedPitchers ||= [g.homePitcherIndex];g.usedCpuPitchers ||= [g.awayPitcherIndex||0];g.removedPlayers ||= {home:[],away:[]};g.participants ||= {home:g.lineups.home.map(p=>p.id),away:g.lineups.away.map(p=>p.id)};g.substitutions ||= [];g.pitchingStats ||= {};for(const side of ['home','away']){g.removedPlayers[side] ||= [];g.participants[side] ||= g.lineups[side].map(p=>p.id);}if(g.pitch)g.pitch.delivered ??= ['pitch','miss','field','result'].includes(g.phase);
  for(const entry of g.log||[])if(oldNames.has(entry.batter))entry.batter=oldNames.get(entry.batter);
  if(g.field){g.field.batterName=g.batter.name;for(const f of g.field.fielders){f.player=g.fielder(f.name).name;}}
  if(g.field?.manual?.secured&&g.field.manual.outfield==null){
   const holder=g.field.manual.holder;
   const fielder=g.field.fielders[holder];
   if(fielder)g.field.manual.outfield=outfieldPickup(holder,fielder);
  }
  if(g.pitch){g.pitch.throwHand ??= g.pitcher.hand==='L'?'L':'R';g.pitch.releaseX ??= (g.pitch.throwHand==='L'?1:-1)*.76/.68;}
  if(g.phase==='change'&&!g.halfBreak)g.halfBreak={inning:g.half==='bottom'?g.inning:Math.max(1,g.inning-1),half:g.half==='bottom'?'top':'bottom',nextInning:g.inning,nextHalf:g.half};g.autoDefense ??= false;g.autoBatting??=false;g.fastForward??=false;g.spectate??=false;g.umpireMode??=false;g.umpirePending??=null;g.umpireReveal??=null;g.umpireStats??={calls:0,correct:0,score:0,playCalls:0,playCorrect:0,lastCall:null,lastPlay:null,last:null};g.defenseSpeed=g.defenseSpeed===2?2:1;g.park=g.realBoard?NightRealBoard.park():NightPlayers.parks.find(p=>p.id===g.park?.id)||NightPlayers.parks[0];g.normalizeWeather();
  g.basePitcherIds ||= [null,null,null];g.variantRules??={fullCount:false,metalBat:false,noBreaking:false,twoOuts:false,lowReboundBat:false};g.hardcore??=false;g.outsNeeded=g.variantRules.twoOuts?2:3;g.handicap??=null;if(g.handicap)g.outsNeeded=g.side===g.userSide?g.handicap.userOuts:g.handicap.cpuOuts;if(g.variety){NightVariety.migrate(g.variety);g.variety.halfStarted??=!!(g.outs||g.balls||g.strikes||g.pitch||g.batFinished||g.atBatPitches?.length);if(g.variety.window){g.variety.window.holding??={home:false,away:false};g.variety.window.offerUntil??=g.phaseTime+2500;g.variety.window.deadlines??={home:0,away:0};}g.outsNeeded=g.variety.effects.four?4:3;g.variantRules.noBreaking=!!g.variety.effects.straight;}g.timeAttack??=null;g.survival??=null;g.atBatPitches??=[];g.atBatRisp??=false;g.playEvents ||= [];g.leadDecision ??= null;g.manualRunning ??= false;if((g.runningRevision??0)<23&&g.field?.manual){g.field.manual.userControlled=g.manualRunning&&!g.defending;for(const r of g.field.runners){const at=Math.abs(r.progress-Math.round(r.progress))<.000001;r.command=at?Math.round(r.progress):(r.target??r.start)<r.progress?Math.floor(r.progress):Math.ceil(r.progress);r.target=r.command;r.waiting=at;r.touchedAt ||= {[r.base??r.start]:0};}}if((g.runningRevision??0)<41&&g.phase==='field'&&g.field?.manual)g.startForcedRunners();
  if(career){
   if(!career.continuous&&g.mode==='career-bat'&&(career.runnerTurn||g.next==='career-run')){
    if(career.runnerTurn&&g.phase==='field'){
     g.field=null;g.hit=null;g.pitch=null;g.setPhase('result');
    }
    career.runnerTurn=0;
    g.next=career.completed<career.opportunities?'career':'finish';
   }
   if(g.field?.manual&&g.mode==='career-bat'){
    g.field.manual.userControlled=!!g.manualRunning&&!g.defending;
    if(!Array.isArray(g.field.manual.selection))g.field.manual.selection=g.field.runners.some(r=>r.id===career.playerId&&!r.out&&!r.scored)?[career.playerId]:[];
   }
  }
  g.conditionSeed??=career?career.teamSeed+'/'+career.fixtureId:'legacy/'+g.teams.home.id+'/'+g.teams.away.id;
  g._cutSubSeen??=(g.substitutions||[]).length;g.runningRevision=41;g.selectedRunnerIds();if(g.battingAssist===undefined)g.battingAssist=true;return g;
 }

 fixtureClub(id){
  if(this.apbcFixtureId)return NightAPBCTournament.club(id,this.apbcRoster?.team===id?this.apbcRoster.ids:undefined);
  if(this.arcadeRoster&&id.startsWith('apbc-'))return NightAPBCTournament.club(id);
  return NightTeams.get(id);
 }
 snapshot(){
  const state=Object.fromEntries(Object.entries(this).filter(([k])=>k!=='emit'&&k!=='touch'&&k!=='startBlocked'&&k!=='_autoRunnerReads'));
  if(this.apbcFixtureId||this.career){state.teams={home:{id:this.teams.home.id},away:{id:this.teams.away.id}};delete state.pitchingStaff;}
  return {schema:4,state};
 }
 get baseCoords(){
  const e=this.variety?.effects,first=e?.far?{x:38.8,y:38.8}:BASES[1];if(e?.reverse)return [BASES[0],BASES[3],BASES[2],first,BASES[4]];
  if(e?.far)return [BASES[0],first,BASES[2],BASES[3],BASES[4]];
  return BASES;
 }
 get varietyFieldPositions(){
  const base=NightGame.positions(this.park),e=this.variety?.effects;if(!e)return base;
  if(e.solo)return [base[0]];
  const p=base.map(([n,x,y],i)=>e.far&&i===(e.reverse?5:2)?[n,36,40]:e.reverse&&i>=2?[n,-x,y]:[n,x,y]);
  return Array.isArray(e.all)?[...(this.variety.regular||p).map((pos,i)=>e.far&&i===(e.reverse?5:2)?p[i]:pos),...e.all].slice(0,NightVariety.MAX_FIELDERS):p;
 }
 get situationalDefenseAlignment(){return this.bases[0]&&this.outs<this.outsNeeded-1?'double':this.bases.some(Boolean)?'outfield-in':'speed';}
 validDefenseAlignment(value){return DEFENSE_ALIGNMENTS.includes(value)&&(['normal','in','deep'].includes(value)||value===this.situationalDefenseAlignment);}
 resolveDefenseAlignment(value){return this.validDefenseAlignment(value)?value:'normal';}
 normalizeDefenseAlignments(){this.defense=this.resolveDefenseAlignment(this.defense);this.remoteDefense=this.resolveDefenseAlignment(this.remoteDefense);}
 get activeDefenseAlignment(){
  if(this.mirror)return this.defending?this.resolveDefenseAlignment(this.defense):this.resolveDefenseAlignment(this.remoteDefense);
  if(!this.defending&&!this.remotePitching&&!this.challenge&&this.cpuAdvanced('field',this.opponentSide)&&!this.realBoard){
   const late=this.regularPlay?this.lateGame:this.inning>=Math.max(2,this.totalInnings-1),lead=this[this.opponentSide+'Score']-this.battingScore;
   if(late&&Math.abs(lead)<=1&&this.bases[2]&&this.outs<this.outsNeeded-1)return 'in';
   if(this.bases[0]&&this.outs<this.outsNeeded-1)return 'double';
   if(late&&lead>=2&&this.batter.power>=80)return 'deep';
   if(!this.bases.some(Boolean)&&this.batter.run>=86)return 'speed';
  }
  return this.remotePitching?this.resolveDefenseAlignment(this.remoteDefense):this.defending||this.challenge?this.resolveDefenseAlignment(this.defense):'normal';
 }
 get defensiveFieldPositions(){
  const alignment=this.activeDefenseAlignment,shift=!this.defending&&this.cpuAdvanced('field',this.opponentSide)&&alignment==='normal'?this.cpuShiftDirection||0:0;
  return this.varietyFieldPositions.map(([name,x,y],i)=>{
   if(shift&&i>=2&&i<=5)x+=shift*2.2;
   else if(shift&&i>=6&&i<=8)x+=shift*3.5;
   if(alignment==='in'&&i>=2&&i<6)y-=5;
   else if(alignment==='double'&&(i===3||i===4)){x*=.52;y=Math.min(y,34);}
   else if(alignment==='speed'&&(i===2||i===5))y-=7;
   else if(alignment==='speed'&&(i===3||i===4))y-=2;
   else if(alignment==='outfield-in'&&i>=6&&i<9)y-=10;
   else if(alignment==='deep'&&i>=6&&i<9)y+=10;
   // Do not put a deep outfielder beyond a custom park wall.
   if(alignment==='deep'&&i>=6&&i<9&&this.park.custom){const d=Math.hypot(x,y),limit=NightPlayers.wallDistance(this.park,Math.atan2(x,y))-1;if(d>limit&&limit>0){x*=limit/d;y*=limit/d;}}
   return [name,x,y];
  });
 }
 get canChangeDefense(){
  return this.defending&&this.inMatch&&!this.realBoard&&!this.derby&&!this.umpireMode&&!this.spectate&&!this.autoDefense&&!this.paused&&!this.startBlocked&&!this.broadcastIntro&&this.phase==='aim'&&!this._mirrorThrew;
 }
 setDefenseAlignment(alignment,remote=false){
  if(!this.validDefenseAlignment(alignment))return false;
  if(remote){
   if(this.mirror||!this.remotePitching||this.phase!=='aim'||this.paused||this.startBlocked||this.realBoard)return false;
   this.remoteDefense=alignment;
  }else{
   if(!this.canChangeDefense)return false;
   if(this.mirror&&this.mirrorSend?.({t:'defense-alignment',alignment,atBat:this.plateAppearanceKey})!==true)return false;
   this.defense=alignment;
  }
  this.notify();return true;
 }
 get directedDefense(){
  if(!this.controlDefenders||this.realBoard||this.derby||this.umpireMode||this.spectate||this.fastForward||this.challenge||!this.inMatch)return false;
  return this.mirror?this.defending&&!this.autoDefense:!!this.remotePitching||this.defending&&!this.autoDefense;
 }
 get canDirectDefense(){
  const f=this.field;
  return !!(this.directedDefense&&this.defending&&this.phase==='field'&&!this.paused&&!this.startBlocked&&f?.manual&&!f.resolved&&!f.foul&&this.outs<this.outsNeeded);
 }
 // A button press commits to an interception, not an animation frame.
 // Forecast on a copy; live physics (including bad hops) decides the catch.
 divePlan(){
  const f=this.field,b={...f.ball};
  if(f.elapsed<FIELD_READ_DELAY||Math.hypot(b.vx,b.vy)<3)return null;
  if(f.routineCatch&&f.trajectory==='fly'&&!f.wallHit&&!b.bounces)return null;
  const wind=this.windVector();
  const candidates=[];
  for(const [i,p] of f.fielders.entries()){
   if(p.recoverAt>f.elapsed||dist(p,b)>Math.hypot(b.vx,b.vy)*.84+11)continue;
   candidates.push({i,p});
  }
  if(!candidates.length)return null;
  for(let step=0;step<=96;step++){
   if(step)moveBattedBall(b,1/120,wind,this.park);
   if(step%3||b.z>1.55||(!b.bounces&&b.vz>0))continue;
   if(!fairPosition(b))continue;
   const t=step/120,at=f.elapsed+t,ground=b.bounces||f.wallHit;
   let best=null;
   for(const {i,p} of candidates){
    if(at<p.reaction)continue;
    const d=dist(p,b),travel=fielderTravel(p,chaseSpeed(p,i,b),Math.max(0,at-Math.max(f.elapsed,p.reaction)));
    const reach=(ground?p.reach:catchReach(p))+1.25+athleticReach(p);
    if(d>travel+reach+.18||d>reach&&((b.x-p.x)*b.vx+(b.y-p.y)*b.vy)>0)continue;
    if(!best||d-travel<best.gap)best={i,x:b.x,y:b.y,contact:at,gap:d-travel};
   }
   if(best)return best;
  }
  return null;
 }
 catchPlan(){
  const f=this.field,p=f?.fielders?.[f.chaser];
  if(!this.regularPlay||!this.directedDefense||!p||this.phase!=='field'||this.paused||this.startBlocked||
     !f.manual||f.manual.secured||f.foul||f.overFence||f.resolved||f.throw||f.looseBall||f.pitchLoose||f.buntResult||
     f.catchMove||this.outs>=this.outsNeeded||this._catchSent===f)return null;
  const q=f.landing||f.ball,atWall=f.chaser>=6&&!f.wallHit&&!f.ball.bounces&&
   Math.hypot(q.x,q.y)>NightPlayers.wallDistance(this.park,Math.atan2(q.x,q.y))-3;
  if(atWall)return {kind:'robbery',i:f.chaser};
  const plan=this.divePlan();
  return plan?{kind:'dive',...plan}:null;
 }
 get catchOption(){return this.catchPlan()?.kind??null;}
 commandCatch(kind,remote=false){
  const plan=this.catchPlan();
  if(!kind||kind!==plan?.kind||(remote?this.mirror||!this.remotePitching:!this.defending))return false;
  const f=this.field,i=plan.i,p=f.fielders[i];
  if(this.mirror){
   if(!this.mirrorSend?.({t:'defense-catch',kind,atBat:this.plateAppearanceKey,fsq:this._mirrorFseq}))return false;
   this._catchSent=f;return true;
  }
  if(kind==='dive'){
   f.catchMove={...plan,at:Math.max(f.elapsed,plan.contact-.18)};
  }else{
   f.catchMove={i,kind,at:f.elapsed};
   this.fieldingAction(i,kind,false);
   p.recoverAt=Math.max(p.recoverAt||0,f.elapsed+.74);
   p.running=false;
  }
  f.groundRead=null;this.notify();return true;
 }
 tryDive(){
  const f=this.field,a=f.catchMove;
  if(a?.kind!=='dive'||a.caught||a.missed||f.foul||f.overFence||f.manual?.secured||f.elapsed<a.at)return false;
  const p=f.fielders[a.i],b=f.ball,ground=!!(b.bounces||f.wallHit);
  if(!a.started){
   a.started=true;this.fieldingAction(a.i,'dive',false);
   p.action.dx=a.x-p.x;p.action.dy=a.y-p.y;
  }
  if(f.elapsed>a.contact+.30){
   a.missed=true;p.recoverAt=f.elapsed+.88;p.moveSpeed=0;p.running=false;
   f.groundRead=null;return false;
  }
  if(f.elapsed<p.reaction||b.z>1.55||(!ground&&b.vz>0))return false;
  if(dist(p,b)>(ground?p.reach:catchReach(p))+1.25+athleticReach(p))return false;
  if(f.fairStatus==='pending')markFair302(f,fairPosition(b)?'fair':'foul');
  if(f.foul)return false;
  const kind=ground?'stop':'dive';a.caught=true;f.pickupBy=a.i;
  this.fieldingAction(a.i,kind);p.action.time=a.at;
  this.secureManualBall(a.i,!ground);
  if(!ground&&f.manual.outs.some(o=>o.type==='catch'))this.markGreat(a.i,'dive',true);
  return true;
 }
 commandDefenseBase(base,remote=false,power=false){
  if(!Number.isInteger(base)||base<1||base>4)return false;
  return this.commandDefenseTarget(base,remote,power);
 }
 commandDefenseRelay(remote=false,power=false){return this.commandDefenseTarget('relay',remote,power);}
 commandDefenseTarget(base,remote=false,power=false){
  power=power===true;
  if(base!=='relay'&&(!Number.isInteger(base)||base<1||base>4))return false;
  const f=this.field,m=f?.manual;
  if(!m||!this.directedDefense||this.phase!=='field'||f.resolved||f.foul||this.paused||this.startBlocked||this.outs>=this.outsNeeded)return false;
  if(remote?this.mirror||!this.remotePitching:!this.defending)return false;
  if(this.mirror){
   const input=base==='relay'?{t:'defense-relay',atBat:this.plateAppearanceKey}:{t:'defense-base',base,atBat:this.plateAppearanceKey};if(power)input.power=true;
   if(this.mirrorSend?.(input)!==true)return false;
   // Local feedback until the authoritative pose comes back.
   this._defensePreview={base,power,field:f,until:performance.now()+600};
   return true;
  }
  // Until physical release the last destination replaces the windup.
  const th=f.throw;
  if(th?.pendingPrepare&&th.t<(th.release||0)){
   if(th.directedChoice===base&&(!!th.power===power||this.onlineGame&&th.power)){
    if(m.defenseTarget!=null){m.defenseTarget=null;this.notify();}return true;
   }
   // A real online host immediately replaces only the planned destination,
   // not the already-started windup. A double tap upgrades to power once;
   // a late duplicate normal tap cannot cancel or restart that charge.
   if(this.onlineGame&&!this.variety&&m.secured&&th.fromIndex===m.holder){
    const route=base==='relay'?{plan:this.directedRelayPlan()}:this.directedThrowPlan(base);
    if(!route.plan&&!route.run)return false;
    m.defenseTarget=null;m.defensePower=false;m.defenseRun=null;m.bag=null;
    if(route.run){f.throw=null;m.defenseRun={base,runnerId:route.runnerId,appeal:route.appeal};}
    else this.stageDirectedThrow(route.plan,base,power,th);
    this.notify();return true;
   }
   f.throw=null;m.defenseRun=null;m.defenseTarget=base;m.defensePower=power;this.notify();return true;
  }
  if(m.defenseRun&&m.defenseRun.base!==base)m.defenseRun=null;
  if(m.defenseRun?.base===base||th&&(th.directedChoice??th.continueBase??th.base)===base){m.defenseTarget=null;this.notify();return true;}
  // An airborne ball cannot turn; queue the next throw.
  m.defenseTarget=base;m.defensePower=power;this.notify();return true;
 }
 relayCoverPlan(holderIndex,point){
  const f=this.field;if(!point||!f?.fielders[holderIndex]||f.fielders.length<2)return null;
  const cover=this.secondBaseCover(holderIndex,point),preferred=point.x<0?4:3;
  const candidates=[preferred,preferred===3?4:3,0,2,5,1,6,7,8].filter(i=>i!==holderIndex&&i!==cover&&f.fielders[i]);
  if(!candidates.length)return null;
  const to={x:clamp(point.x*.39,-23,23),y:clamp(point.y*.60,29,47)};
  return {to,receiver:candidates[0],candidates:[candidates[0]]};
 }
 directedRelayPlan(){
  const f=this.field,m=f.manual,holder=f.fielders[m.holder],route=this.relayCoverPlan(m.holder,holder);
  if(!route)return null;
  const first=this.coverThrow(m.holder,route.to,route.candidates,.24,holder);
  if(first.receiver==null)return null;
  const p=f.fielders[first.receiver],eta=fielderETA(p,route.to,p.speed)+Math.max(0,Math.max(p.reaction||0,p.recoverAt||0)-f.elapsed);
  const extra=Math.max(0,eta+.03-first.duration);
  return {...first,release:first.release+extra,duration:first.duration+extra,from:{x:holder.x,y:holder.y},t:0,manual:true,manualRelay:true};
 }
 stageDirectedThrow(plan,choice,power=false,prior=null){
  // A charged throw has a longer gather and faster flight. Ensure the
  // receiver can still cover; the existing error roll occurs at release.
  if(power&&plan.receiver!=null){
   const f=this.field,holder=f.fielders[plan.fromIndex],receiver=f.fielders[plan.receiver];
   const rating=throwRating(holder),profile=throwProfile(rating,dist(plan.from,plan.to),plan.throwBalance??throwBalanceFactor(holder,plan.from,plan.to,f.elapsed),true,armVelocity(holder));
   const flight=profile.flightTime;
   const eta=fielderETA(receiver,plan.to,receiver.speed)+Math.max(0,Math.max(receiver.reaction||0,receiver.recoverAt||0)-f.elapsed);
   const release=Math.max(plan.release+.10+.04*(100-rating)/80,eta+.03-flight);
   plan={...plan,...profile,throwStyle:profile.throwStyle||plan.throwStyle,release,duration:release+flight,power:true};
  }
  if(prior&&prior.fromIndex===plan.fromIndex&&prior.pendingPrepare&&prior.t<prior.release){
   const f=this.field,receiver=f.fielders[plan.receiver],flight=plan.duration-plan.release;
   const cover=receiver?fielderETA(receiver,plan.to,receiver.speed)+Math.max(0,Math.max(receiver.reaction||0,receiver.recoverAt||0)-f.elapsed):0;
   // Carry preparation already spent. A different receiver still has time
   // to reach the new target; never release in the past or roll errors twice.
   const remaining=Math.max(.04,plan.release-prior.t,cover+.03-flight);
   const release=prior.t+remaining;
   plan={...plan,t:prior.t,release,duration:release+flight,
    visualWindupStart:prior.t,visualWindupFloor:NightGame.fieldThrowPoseProgress(prior)};
  }
  this.field.throw={...plan,directedChoice:choice,pendingPrepare:true,soundAtRelease:true};
 }
 defenseCoverIndex(base,holder){
  const f=this.field,to=this.baseCoords[base];
  let candidates=COVER[base]||[];
  if(this.variety&&(this.variety.effects.all||this.variety.effects.reverse||this.variety.effects.far))candidates=f.fielders.map((_,i)=>i);
  return candidates.filter(i=>i!==holder&&f.fielders[i]).sort((a,b)=>{
   const eta=i=>{const p=f.fielders[i];return fielderETA(p,to,p.speed)+Math.max(0,Math.max(p.reaction||0,p.recoverAt||0)-f.elapsed);};
   return eta(a)-eta(b);
  })[0]??null;
 }
 defenseRunner(base){
  const f=this.field;
  const candidates=f.runners.filter(r=>!r.out&&!r.scored&&(this.manualForceBase(r)===base||r.needsTag&&r.start===base||r.command===base&&r.running));
  return candidates.sort((a,b)=>(Number(!!this.manualForceBase(b))-Number(!!this.manualForceBase(a)))||runTime(a,base)-runTime(b,base))[0]||null;
 }
 directedThrowPlan(base){
  const f=this.field,m=f.manual,holder=f.fielders[m.holder],to=this.baseCoords[base],runner=this.defenseRunner(base);
  const release=m.outfield?.36:.18,receiver=this.defenseCoverIndex(base,m.holder);
  const runETA=fielderETA(holder,to,holder.speed,BAG_REACH);
  let plan=receiver===null?null:this.coverThrow(m.holder,to,[receiver],release,holder,base);
  if(plan){
   const p=f.fielders[plan.receiver],coverETA=fielderETA(p,to,p.speed)+Math.max(0,Math.max(p.reaction||0,p.recoverAt||0)-f.elapsed);
   // Reach the bag before the ball; holding the ball costs real time.
   const extra=Math.max(0,coverETA+.03-plan.duration);plan={...plan,release:plan.release+extra,duration:plan.duration+extra};
  }
  const direct=plan;
  if(plan&&m.outfield&&dist(holder,to)>Math.max(40,armRange(throwRating(holder))*.90)&&(base===4||plan.throwExcess>0)&&!this.variety?.effects.all&&!this.variety?.effects.reverse){
   const relay={x:holder.x*.45+to.x*.55,y:holder.y*.45+to.y*.55};
   const candidates=[0,2,3,4,5].filter(i=>i!==plan.receiver&&i!==m.holder&&f.fielders[i]);
   if(candidates.length){
    const first=this.coverThrow(m.holder,relay,candidates,.24,holder);
    const cutoff=first&&f.fielders[first.receiver];
    if(cutoff){
     const arrival=Math.max(first.duration,fielderETA(cutoff,relay,cutoff.speed)+.03);
     const second=this.baseThrow(first.receiver,base,.18,relay);
     if(second.receiver!=null&&arrival+.22+second.duration<=direct.duration+.10){
      const extra=arrival-first.duration;plan={...first,release:first.release+extra,duration:arrival,continueBase:base};
     }
    }
   }
  }
  const run=!plan||runETA<=(plan?.continueBase?direct.duration:plan.duration);
  return {run,base,runnerId:runner?.id??null,appeal:!!runner?.needsTag,plan:plan&&{...plan,from:{x:holder.x,y:holder.y},t:0,manual:true,runnerId:plan.continueBase?null:runner?.id??null,appeal:!plan.continueBase&&!!runner?.needsTag}};
 }
 performDirectedDefense(dt,move){
  const f=this.field,m=f.manual,b=f.ball,holder=f.fielders[m.holder];
  if(!holder)return false;
  if(m.defenseRun){
   const route=m.defenseRun,to=this.baseCoords[route.base];move(holder,to,holder.speed);b.x=holder.x;b.y=holder.y;
   if(dist(holder,to)<=BAG_REACH){
    m.defenseRun=null;m.bag=route.base;m.bagAt=f.elapsed;m.recovery=.18;m.defenseWaitUntil=f.elapsed+.18+(this.remotePitching?1.05:.65)*this.fieldSpeed;
    const runner=f.runners.find(r=>r.id===route.runnerId);
    this.resolveDefenseArrival(runner,{...route,t:0,duration:0},holder,true);
    this.notify();
   }
   return true;
  }
  const base=m.defenseTarget,power=m.defensePower===true;
  if(!base)return false;
  if(base==='relay'){
   const route=this.relayCoverPlan(m.holder,holder);
   if(!route){m.defenseTarget=null;return false;}
   const p=f.fielders[route.receiver];p.target=route.to;if(f.elapsed>=Math.max(p.reaction||0,p.recoverAt||0))move(p,p.target,p.speed);
   if(m.recovery>0)return true;
   const plan=this.directedRelayPlan();m.defenseTarget=null;m.defensePower=false;
   if(!plan)return false;
   m.bag=null;this.stageDirectedThrow(plan,'relay',power);this.notify();return true;
  }
  const cover=this.defenseCoverIndex(base,m.holder);
  if(cover!==null){const p=f.fielders[cover];p.target=this.baseCoords[base];if(f.elapsed>=Math.max(p.reaction||0,p.recoverAt||0))move(p,p.target,p.speed);}
  if(m.recovery>0)return true;
  const plan=this.directedThrowPlan(base);m.defenseTarget=null;m.defensePower=false;m.bag=null;
  if(plan.run){m.defenseRun={base,runnerId:plan.runnerId,appeal:plan.appeal};}
  else{this.stageDirectedThrow(plan.plan,base,power);}
  this.notify();return true;
 }
 resolveDefenseArrival(runner,th,receiver,onBag){
  if(!runner||runner.out||runner.scored&&th.base!==4)return false;
  const f=this.field,m=f.manual;
  if(this.reviewBaseArrival(runner,th,receiver,onBag)){if(this.phase!=='play-call')this.playCall(m.closeCall.called,th.base);return true;}
  if(runner.scored)return false;
  if(onBag&&th.appeal&&runner.needsTag&&runner.progress>runner.start+.04)this.manualOut(runner,'appeal',th.base);
  else if(onBag&&this.manualForceBase(runner)===th.base&&runner.progress<th.base+.25)this.manualOut(runner,runner.batter?'batter':'force',th.base);
  else if((runner.progress<th.base-.03||runner.command===th.base&&runner.running||this.directedDefense&&runner.command===th.base)&&Math.abs(runner.progress-Math.round(runner.progress))>.001&&dist(receiver,runner)<1.35)this.manualOut(runner,'tag',th.base);
  this.safeOnThrow(runner,th.base);return false;
 }
 varietyUse(side,id,params){return NightVariety.apply(this,side,id,params);}
 varietyReady(side,id){return NightVariety.ready(this,side,id);}
 varietyHold(side,id){return NightVariety.hold(this,side,id);}
 varietyInspect(side){return NightVariety.inspect(this,side);}
 varietyArm(side,id){return NightVariety.arm(this,side,id);}
 advanceBattingIndex(){this.battingIndex[this.side]=this._varietyRepeat?.next??(this.battingIndex[this.side]+1)%9;this._varietyRepeat=null;}
 saveVarietyPitch(){
  if(!this.variety||this.mirror)return;
  const excluded=new Set(['emit','touch','variety','_varietyUndo','_varietyReplay','teams','pitchingStaff','park','uniformKits','startBlocked','mirrorSend']);
  const state={};for(const [k,v] of Object.entries(this))if(!excluded.has(k)&&typeof v!=='function')state[k]=v;
  this._varietyUndo={key:this.variety.halfKey,halfStarted:this.variety.halfStarted,state:JSON.parse(JSON.stringify(state)),effects:JSON.parse(JSON.stringify(this.variety.effects)),outed:this.variety.outed.slice(),expire:this.variety.expire.slice(),lastBet:this.variety.lastBet,tally:JSON.parse(JSON.stringify(this.variety.tally))};this._varietyReplay={frames:[],at:-1e9};
 }
 restoreVarietyPitch(undo){
  const time=this.time,phaseTime=this.phaseTime;Object.assign(this,undo.state);this.phase='variety-window';this.phaseTime=phaseTime;this.time=time;this.touch=null;this._varietyResultSeen=true;this.pitch=this.hit=this.field=null;this.next='pitch';this.outsNeeded=this.variety.effects.four?4:3;
  for(const k of ['bet','super'])if(undo.effects[k])this.variety.effects[k]=undo.effects[k];this.variety.halfStarted=undo.halfStarted??true;this.variety.outed=undo.outed||[];this.variety.expire=undo.expire||[];this.variety.lastBet=undo.lastBet;if(undo.tally)for(const side of ['away','home']){this.variety.tally[side].bet=undo.tally[side].bet;this.variety.tally[side].super=undo.tally[side].super;}
  this.emit('clear');
 }
 get loadedStart(){return (this.mode==='pennant'||!!this.apbcFixtureId)&&this.totalInnings===1;}
 get drawDecidesSeries(){return this.drawClinches&&this.inning===this.maxInnings;}
 get mercyRule(){return !!this.apbcFixtureId&&this.totalInnings===9&&!this.apbcFinal&&this.inning>=7;}

 get side(){return this.half==='top'?'away':'home';}
 get userSide(){return this.userHome?'home':'away';}
 get opponentSide(){return this.userHome?'away':'home';}
 get userScore(){return this[this.userSide+'Score'];}
 get opponentScore(){return this[this.opponentSide+'Score'];}
 get battingScore(){return this[this.side+'Score'];}
 get isFixture(){return this.mode==='match'||this.mode==='pennant';}
 get regularPlay(){return this.mode==='match'&&!this.variety&&!this.realBoard&&!this.derby&&!this.challenge&&!this.career&&!this.umpireMode&&!this.timeAttack;}
 // Explicit creation intent wins. Old saves infer only an ordinary fixture;
 // tournaments and mode-specific match wrappers keep their established rules.
 get qualityMatch(){return this.regularPlay&&this.qualityMatchEnabled!==false&&!this.competition&&!this.apbcFixtureId&&!this.worldFixture&&!this.ctFixture&&!this.survival&&!this.draftBattle&&!this.conquest&&!this.scrimmageGame&&!this.allstarEvent&&!this.farmGame&&!this.campaign;}
 get resultCutsEnabled(){return !this.variety&&!this.realBoard&&(this.isFixture||!!this.career)&&!this.derby&&!this.timeAttack&&!this.challenge&&!this.umpireMode&&!this.spectate&&!this.fastForward&&!this.autoDefense&&!this.autoBatting&&!this.replayView;}
 get liveCutsEnabled(){return !this.variety&&!this.realBoard&&this.isFixture&&!this.career&&!this.derby&&!this.timeAttack&&!this.challenge&&!this.umpireMode&&!this.spectate&&!this.fastForward&&!this.autoDefense&&!this.autoBatting&&!this.replayView;}
 startBroadcastCut(kind,data={},duration=1400){
  // PA decisions take precedence over the broadcast (also on resume).
  if(this.pennantPlan?.awaiting)return false;
  const policy=globalThis.NightBroadcastVisuals?.cutPolicy?.(this,kind,data,duration);if(policy&&!policy.allowed)return false;if(policy)duration=policy.duration;
  if(!(kind==='last'?this.lastOutState()&&!this.fastForward&&!this.spectate&&!this.replayView:(['homer','strikeout','catch','momonga-conceded','doubleplay','inning-end','big-hit','steal','steal-out','walkoff-party'].includes(kind)?this.resultCutsEnabled:this.liveCutsEnabled))||this.mirror||this.phase==='cinematic'||this.phase==='ended')return false;
  this.broadcastCut={...data,kind,duration,resume:this.phase,at:this.phaseTime,id:(this._cutSerial=(this._cutSerial||0)+1)};
  this.phase='cinematic';this.phaseTime=0;this.touch=null;this.notify();return true;
 }
 endBroadcastCut(){
  if(this.mirror||this.phase!=='cinematic'||!this.broadcastCut||this.paused)return false;
  const cut=this.broadcastCut;this.broadcastCut=null;this.phase=cut.resume;this.phaseTime=cut.at;
  if(cut.kind==='walkoff'){this._walkoffCutDone=true;this.finish();}
  else this.notify();
  return true;
 }
 maybeBroadcastCut(){
  if(this.paused||this.mirror||this.startBlocked||this.broadcastIntro||!['aim','windup','result'].includes(this.phase))return false;
  const last=this.lastOutState();
  if(last&&!this.outs&&this.phase!=='result'&&!this.spectate&&this._lastStartKey!==last.key){this._lastStartKey=last.key;this._cutPressureHalf=this.inning+'/'+this.half;return this.startBroadcastCut('last',last,1250);}
  // During the countdown a short K or LAST has priority over other result cuts.
  if(this.phase==='result'&&!this.walkoffWin&&this.log?.at(-1)?.lastCount){if(this.pitch?.strikeCelebration)this.pitch.strikeCelebration.seen=true;if(this.field)this.field.broadcastCutSeen=true;return false;}
   if(!this.liveCutsEnabled&&!(this.phase==='result'&&this.resultCutsEnabled))return false;
   if(this.phase==='result'&&this.pitch?.strikeCelebration&&!this.pitch.strikeCelebration.seen){const k=this.pitch.strikeCelebration;k.seen=true;if(k.level>=2)return this.startBroadcastCut('strikeout',k,k.level===3?2000:1550);}
  const fieldSide=this.side==='home'?'away':'home',half=this.inning+'/'+this.half;
  if(this.realBoard)return false;
  if(this.phase==='result'&&this.field?.resolved&&!this.field.broadcastCutSeen){
   const field=this.field;field.broadcastCutSeen=true;
   if(field.outcome==='hr'){const h=field.homerCelebration||{};return this.startBroadcastCut('homer',{side:this.side,playerId:this.batter.id,name:this.batter.name,distance:this.hit?.distance||Math.round(field.maxTravel||0),...h},h.director?.cutMs??(h.level===3?2600:h.level===2?2300:2050));}
   const play=field.greatPlay;
   if(play?.confirmed&&this.resultCutsEnabled){const actor=field.fielders[play.fielder];const profile=actor&&this.fielder(actor.name,fieldSide);
    if(profile)return this.startBroadcastCut('catch',{...play,side:fieldSide,playerId:profile.id,name:profile.name,no:profile.no,pos:actor.name,x:actor.x,z:actor.y},play.type==='robbery'?2400:1850);
   }
   const extra=globalThis.NightBroadcastVisuals?.resultCut(this);
   if(extra&&this.startBroadcastCut(extra.kind,extra,extra.duration))return true;
  }
  // Steals are a pitch-result event, not a second simulated field play.
  if(this.phase==='result'&&!this.field&&this._visualSteal&&!this._visualSteal.seen){
   const extra=globalThis.NightBroadcastVisuals?.resultCut(this);this._visualSteal.seen=true;
   if(extra&&this.startBroadcastCut(extra.kind,extra,extra.duration))return true;
  }
  // Allow the batter to cross home before the bench takes the field.
  if(this.phase==='result'&&this.regularPlay&&this.walkoffWin&&!this.homeRunRunning&&!this._walkoffVisualShown&&this.resultCutsEnabled){
   this._walkoffVisualShown=true;if(this.startBroadcastCut('walkoff-party',{side:'home',playerId:this.batter.id,name:this.batter.name},2700)){this._walkoffCutDone=true;return true;}
  }
  if(this.phase==='result'&&this._momongaRunCut){
   const reaction=this._momongaRunCut;this._momongaRunCut=null;
   if(this.characterClub(reaction.side,{id:reaction.playerId})?.id==='custom-team-momonga')return this.startBroadcastCut('momonga-conceded',reaction,1600);
  }
  if(!['aim','windup'].includes(this.phase))return false;
  const subs=this.substitutions||[],seen=this._cutSubSeen||0;
  if(subs.length>seen){
   this._cutSubSeen=subs.length;
   const row=subs.slice(seen).reverse().find(s=>s.inning===this.inning&&s.half===this.half&&['pitch','hit'].includes(s.type));
   if(row)return this.startBroadcastCut(row.type==='pitch'?'relief':'pinch-hit',{side:row.side,playerId:row.inId,name:row.inName,previous:row.outName},1600);
  }
  const intro=globalThis.NightBroadcastVisuals?.batterIntro(this);
  if(intro){this._visualBatterIntro??={};this._visualBatterIntro[intro.key]=true;if(this.startBroadcastCut(intro.kind,intro,intro.duration))return true;}
  if(this.balls||this.strikes||this._cutPressureHalf===half)return false;
  const close=Math.abs(this.homeScore-this.awayScore)<=2,late=this.regularPlay?this.lateGame:this.inning>=Math.max(2,this.totalInnings-1);
  if(this.inning>=this.totalInnings&&close){this._cutPressureHalf=half;return this.startBroadcastCut('final-inning',{side:fieldSide},1350);}
  if(late&&close&&(this.bases[1]||this.bases[2])){this._cutPressureHalf=half;return this.startBroadcastCut('pressure',{side:fieldSide,base:this.bases[2]?3:2},1350);}
  return false;
 }
 get broadcastIntro(){return this.phase==='intro'&&!this.realBoard&&this.isFixture&&!this.career&&!this.derby&&!this.timeAttack&&!this.fastForward&&!this.spectate;}
 get derbyCountdownActive(){return !!this.derby?.enhanced&&this.phase==='intro'&&this.phaseTime>=2000;}
 get introDuration(){return this.realBoard?2600:this.derby?.enhanced?5000:this.broadcastIntro?(globalThis.NightIntro?.enabled(this)?NightIntro.plan(this).duration:10500):this.career?(this.career.shortIntro?160:1100):1400;}
 introStarter(side){const index=side===this.userSide?this.homePitcherIndex:this.awayPitcherIndex;return this.pitchingStaff[side]?.[index]||this.pitchingStaff[side]?.[0];}
 skipIntro(){if(this.startBlocked||!this.broadcastIntro||this.mirror||this.paused)return false;this.beginHalf();return true;}
 get batter(){if(this._varietyRepeat&&this.variety){const p=this.lineups[this.side].find(x=>x.id===this._varietyRepeat.id);if(p)return p;}return (['practice','derby'].includes(this.mode)||this.mode==='career-bat'&&!this.career?.continuous)?this.teams.home.batters.find(p=>p.id===this.practiceBatter)||this.lineups.home[0]:this.lineups[this.side][this.battingIndex[this.side]%9];}
 get pitcher(){const p=this.pitchingStaff[this.side==='home'?'away':'home'][this.defending?this.homePitcherIndex:this.awayPitcherIndex];return this.realBoard?NightRealBoard.machine(p):p;}
 get battingHand(){return this.batter.hand==='S'?(this.pitcher.hand==='L'?'R':'L'):this.batter.hand;}
 static clutchFor(p){
  const s=p?.stats;if(!s||!(s.pa>=150)||!Number.isFinite(s.rbi))return 0;
  const rate=s.rbi/s.pa;return rate>=.155?1:rate<=.085?-1:0;
 }
 conditionFor(player){
  if(this.realBoard&&player?.boardMachine)return 0;
  const base=NightGame.conditionForSeed(this.isFixture||this.career?this.conditionSeed:null,player);
  // Survival ladder: the opponent plays above/below its base ratings
  // by the stage boost, and the user's players carry fatigue over
  // from previous games of the run. Both fold into the condition so
  // every existing matchup / control / fatigue path sees them.
  const sv=this.survival;
  if(!sv||!player?.id)return base;
  if((sv.oppIds||[]).includes(player.id))return base+Math.round(sv.boost/3);
  if((sv.userIds||[]).includes(player.id)){
   const isPitcher=player.pos==='P'||player.velocity!=null;
   const pts=(isPitcher?sv.fatiguePitchers:sv.fatigueBatters)?.[player.id]||0;
   if(pts)return base-NightGame.survivalPenalty(isPitcher,pts);
  }
  return base;
 }
 get batSize(){const scale=.62+this.matchup().contact/150+((this.batter.trait==='勝負強い'||NightGame.clutchFor(this.batter)>0)&&(this.bases[1]||this.bases[2])?.08:0);const boost=this.derby?.festival&&NightFestival.special(this.derby.festival)==='giant'?1.55:1;return {rx:(this.power?.19:.44)*scale*boost,ry:(this.power?.19:.31)*scale*boost};}
 matchup(p=this.batter){
  const condition=this.conditionFor(p);
  const split=p.matchupEvidence?.splits?.[this.pitcher.hand==='L'?'L':'R'];
  const sample=split?.pa??split?.ab;
  if(!split||!Number.isFinite(sample)||sample<20||!Number.isFinite(split.avg)){
   const perks=p.careerPerks||{};
   const left=this.pitcher.hand==='L'?((p.careerVsLeft||0)+(perks.left||0))*3:0;
   const platoon=p.hand==='S'?3:this.pitcher.hand===p.hand?-4:3;
   const clutch=(this.lateGame&&(this.bases[1]||this.bases[2])?((perks.clutch||0)+NightGame.clutchFor(p))*4:0);
   return {contact:clamp(p.contact+left+clutch+condition*3+platoon+this.adaptationBonus(p),10,99),power:clamp(p.power+condition*3+Math.round(platoon/2),10,99),source:null};
  }
  const weight=sample/(sample+120),avg=p.stats?.avg??split.avg,iso=(p.stats?.slg??avg)-avg;
  return {contact:clamp(p.contact+condition*3+(split.avg-avg)*140*weight+(this.lateGame&&(this.bases[1]||this.bases[2])?NightGame.clutchFor(p)*4:0)+this.adaptationBonus(p),20,99),power:clamp(p.power+condition*3+(Number.isFinite(split.slg)?split.slg-split.avg-iso:0)*100*weight,20,99),source:split.source};
 }
 adaptationBonus(p){
  if(!(this.defending||this.autoBatting||this.spectate||this.fastForward))return 0;
  const mem=this.pitchMemory?.[p.id];if(!mem||!this.pitch||!mem.recent?.length)return 0;
  const same=mem.recent.filter(t=>t===this.pitch.id).length;
  return clamp((same-1)*2,0,6);
 }
 get activeBatter(){return {...this.batter,...this.matchup()};}
 runnerRating(p){return p?.run??65;}
 get runnerSpeed(){return RUNNER_SPEED(this.runnerRating(this.batter));}
 batterStats(){return this.box[this.batter.id]||(this.box[this.batter.id]={pa:0,ab:0,h:0,hr:0,rbi:0,k:0,bb:0,r:0,doubles:0,triples:0});}
 endAtBat(kind,runs=0,simulated=false){if(this.field&&this.phase==='field')this.field.characterRuns=runs;if(this.variety){this._varietyLastAtBat=kind;NightVariety.afterAtBat(this,kind);this.settleVarietyBet();}const streakKey=this.inning+'/'+this.half+'/'+this.pitcher.id;this._strikeStreak={key:streakKey,n:kind==='strikeout'?(this._strikeStreak?.key===streakKey?this._strikeStreak.n:0)+1:0};this.atBatPitches=[];this.pitcherRecord().batters++;const b=this.batterStats();
  if(this.regularPlay){
   if(this.pitch)this.pitch.paResult=kind;
   this.settlePitcher(kind);
   // Store completed appearances only, including sacrifices and walks.
   const pos=this.field?.pickupBy??this.field?.chaser;
   const fielder=this.field?.fielders?.[pos]?.name;
   const recent=b.recent??=[];
   recent.push({side:this.side,kind,pos:fielder||'',spray:this.hit?.sprayAngle??0});
   if(recent.filter(play=>play.side===this.side).length>3)recent.splice(recent.findIndex(play=>play.side===this.side),1);
  }
  if(this.isFixture){
   const halfKey=this.inning+this.half;
   if(this.halfSummary?.key!==halfKey)this.halfSummary={key:halfKey,hits:0,walks:0,k:0,pa:0};
   const stats=this.halfSummary;
   stats.pa++;
   if(['single','double','triple','hr'].includes(kind))stats.hits++;
   if(kind==='walk'||kind==='hbp')stats.walks++;
   if(kind==='strikeout')stats.k++;
  }
  b.pa++;if(!['walk','hbp','sacrifice','sacrificefly'].includes(kind))b.ab++;if(kind==='sacrifice')b.sac=(b.sac||0)+1;if(kind==='sacrificefly')b.sf=(b.sf||0)+1;if(kind==='doubleplay')b.gidp=(b.gidp||0)+1;if(['single','double','triple','hr'].includes(kind))b.h++;if(kind==='hr')b.hr++;if(kind==='double')b.doubles=(b.doubles||0)+1;if(kind==='triple')b.triples=(b.triples||0)+1;if(kind==='strikeout'){b.k++;this.pitcherRecord().k=(this.pitcherRecord().k||0)+1;}if(kind==='walk'){b.bb++;this.pitcherRecord().bb=(this.pitcherRecord().bb||0)+1;}if(kind==='hbp'){b.hbp=(b.hbp||0)+1;this.pitcherRecord().hbp=(this.pitcherRecord().hbp||0)+1;}b.rbi+=runs;if(!simulated&&this.atBatRisp){if(!['walk','hbp','sacrifice','sacrificefly'].includes(kind))b.rispAb=(b.rispAb||0)+1;if(['single','double','triple','hr'].includes(kind))b.rispH=(b.rispH||0)+1;}this.atBatRisp=false;this.batFinished=true;this.steal=false;this.maxEffort=false;
  if(this.mode==='pennant'&&!simulated){
   const score=this.battingScore,opponent=this[this.side==='home'?'awayScore':'homeScore'];
   const play={id:this.batter.id,name:this.batter.name,side:this.side,inning:this.inning,half:this.half,kind,runs};
   if(this.pennantPlan?.live)this.pennantIntervention=play;
   if(score===opponent)this.pennantDecider=null;
   if(runs>0&&score>opponent&&score-runs<=opponent)this.pennantDecider=play;
  }
  if(this.career?.rivalId&&(this.pitcher.id===this.career.rivalId||this.batter.id===this.career.rivalId)){
   if(!simulated||this.batter.id===this.career.playerId||this.pitcher.id===this.career.playerId){
    const r=this.career.rivalStats||={pa:0,h:0,hr:0,k:0};
    r.pa++;if(['single','double','triple','hr'].includes(kind))r.h++;if(kind==='hr')r.hr++;if(kind==='strikeout')r.k++;
   }
  }
  if(simulated)return;
  if(['single','double','triple','hr'].includes(kind))this.playConfirmedHitAudio();
  if(this.career?.continuous&&this.defending&&this.outs>=3)this.next='career';
  if(this.career){
   const c=this.career,tracking=c.metrics||={};
   const isHit=['single','double','triple','hr'].includes(kind),isBreaking=this.pitch&&this.pitch.id!=='fast';
   const important=this.inning>=7&&Math.abs(this.homeScore-this.awayScore)<=3;
   const bump=key=>{tracking[key]=(tracking[key]||0)+1;};
   if(this.defending){
    if(important&&kind==='strikeout')bump('pressure');
    if(kind==='strikeout'&&this.bases.some(Boolean))bump('withRunners');
   }else{
    if(isHit){
     if(this.pitcher.hand==='L')bump('leftHits');
     if(this.pitch&&Math.sign(this.pitch.targetX)!==(this.battingHand==='L'?-1:1)){
      bump('innerHits');
      const counts=tracking.byPitcher||={};
      counts[this.pitcher.id]=(counts[this.pitcher.id]||0)+1;
     }
     if(important&&(runs||this.bases[1]||this.bases[2]))bump('clutch');
     if(isBreaking)bump('breakingHits');
    }else if(kind==='strikeout'&&isBreaking)bump('breakingK');
   }
  }
  if(this.mode==='career-bat'){
   if(this.career.weakSchool){
    const bases={single:1,double:2,triple:3,hr:4}[kind]||0;
    const gained=NightCareerLeagues.rallyStrength(bases?1:0,bases,runs);
    this.career.pendingRally=Math.min(3,(this.career.pendingRally||0)*.72+gained);
   }
   const score=this.userScore-this.opponentScore,priorScore=score-runs;
   const moment=runs?(priorScore<0&&score===0?(kind==='walk'?'押し出し四球で同点':'同点打'):
    priorScore<=0&&score>0?(kind==='walk'?'押し出し四球で勝ち越し':'勝ち越し打'):runs+'打点'):null;
   (this.career.atBats||=[]).push({number:this.career.completed+1,inning:this.inning,half:this.half,kind,runs,moment});
   this.career.completed++;
   this.next=this.career.continuous||this.career.completed<this.career.opportunities?'career':'finish';
  }
 }
 get battingSlot(){return (this.battingIndex[this.userSide]+(this.batFinished&&this.side===this.userSide?1:0))%9;}
 get nextUserBatter(){return this.lineups[this.userSide][this.battingSlot];}
 get substitutionWindow(){return this.isFixture&&this.phase!=='ended'&&this.outs<this.outsNeeded&&this.next!=='finish'&&(['intro','change','aim','windup'].includes(this.phase)||(this.phase==='result'&&(!this.field||this.field.runners.every(r=>r.out||Math.abs(r.progress-(r.target??r.start))<.01))));}
 bench(side=this.userSide){return this.teams[side].batters.filter(p=>!this.lineups[side].some(b=>b.id===p.id)&&!this.removedPlayers[side].includes(p.id)&&!this.pennantUnavailable?.[side]?.includes(p.id));}
 canPinchHit(){return this.substitutionWindow&&!this.defending;}
 canPinchRun(base){return this.canPinchHit()&&Number.isInteger(base)&&base>=0&&base<3&&this.bases[base]&&this.lineups[this.userSide].some(p=>p.id===this.baseIds[base]);}
 substitute(id,{type='hit',base=null}={}){
  if(this.umpireMode)return false;
  if(this.mirror)return false;
  if(type==='run'?!this.canPinchRun(base):type!=='hit'||!this.canPinchHit())return false;
  const side=this.userSide,player=this.bench(side).find(p=>p.id===id);if(!player)return false;
  const slot=type==='run'?this.lineups[side].findIndex(p=>p.id===this.baseIds[base]):this.battingSlot,old=this.lineups[side][slot];
  if(this.baseIds.includes(id)||type==='hit'&&this.baseIds.includes(old.id))return false;
  if(this.pennantDH===false&&old.fieldPos==='P'){
   const replacement=this.pitchingStaff[side].findIndex((q,i)=>!this.usedPitchers.includes(i)&&!this.pennantUnavailable?.[side]?.includes(q.id));
   if(replacement<0)return false;
   this.pennantNextPitcher=replacement;
  }
  this.replaceBatter(slot,player,type,base);
  if(this.phase==='result'&&this.field){this.field=null;this.hit=null;}
  this.notify();return true;
 }
 changeFielder(outId,id){
  if(this.mirror||this.umpireMode||!this.defending||!this.substitutionWindow||this.phase==='windup')return false;
  const slot=this.lineups[this.userSide].findIndex(p=>p.id===outId);
  return this.replaceDefender(slot,id);
 }
 replacePennantFielder(slot,id){
  if(this.mode!=='pennant'||!this.pennantPlan?.awaiting)return false;
  return this.replaceDefender(slot,id);
 }
 replaceDefender(slot,id){
  // Defensive replacements, unlike a position swap, consume a bench
  // player and retire the outgoing player for the rest of this game.
  if(!this.defending||!this.substitutionWindow||!Number.isInteger(slot))return false;
  const old=this.lineups[this.userSide][slot],player=this.bench().find(p=>p.id===id);
  if(!old||!player||['P','DH'].includes(old.fieldPos||old.pos))return false;
  if((old.fieldPos||old.pos)==='C'&&player.pos!=='C'&&!player.positions?.includes('C')&&!globalThis.NightPositions26?.full(player,'C'))return false;
  this.replaceBatter(slot,player,'defense');
  this.notify();return true;
 }
 replaceBatter(slot,player,type='hit',base=null,side=this.userSide){
  const old=this.lineups[side][slot];
  this.lineups[side][slot]={...player,fieldPos:old.fieldPos||old.pos};
  this.removedPlayers[side].push(old.id);
  this.participants[side].push(player.id);
  if(type==='run')this.baseIds[base]=player.id;
  this.substitutions.push({type,inning:this.inning,half:this.half,side,slot,base,outId:old.id,inId:player.id,outName:old.name,inName:player.name});
 }
 swapFieldPosition(id,pos){
  if(this.umpireMode)return false;
  if(this.mirror)return false;
  if(!this.substitutionWindow)return false;const lineup=this.lineups[this.userSide],a=lineup.find(p=>p.id===id),b=lineup.find(p=>p.fieldPos===pos);if(!a||!b||a===b||a.fieldPos==='P'||pos==='P')return false;
  [a.fieldPos,b.fieldPos]=[b.fieldPos,a.fieldPos];this.notify();return true;
 }
 fielder(pos,side=this.side==='home'?'away':'home'){
  if(pos?.startsWith('V:')){const p=[...this.teams[side].batters,...this.teams[side].pitchers].find(p=>p.id===pos.slice(2));if(p)return {...p,field:p.field??65,run:p.run??58,arm:p.arm??Math.max(50,(p.velocity??130)-65)};}

  if(pos==='P')return {...this.pitcher,run:58,field:74,arm:this.pitcher.velocity-65};
  const p=this.lineups[side].find(p=>(p.fieldPos||p.pos)===pos)||this.lineups[side][0];
  // Keep established fits intact. Experience recovers a fraction of the
  // existing out-of-position penalty, never a bonus above the base skill.
  const map=globalThis.NightPositions26;
  const fits=map?map.full(p,pos):p.pos===pos||p.positions?.includes(pos);
  const familiarity=fits?1:(map?.get(p)?.[pos]??0)/100;
  const floor=pos==='C'?.55:.74;
  const factor=floor+(1-floor)*familiarity;
  return {...p,field:Math.round(p.field*factor),arm:Math.round(p.arm*(.85+.15*familiarity))};
 }
 pitcherRecord(p=this.pitcher){return this.pitchingStats[p.id] ||= {pitches:0,batters:0,outs:0,runs:0,k:0,bb:0,h:0};}
 canChangePitcher(){return !this.realBoard&&this.substitutionWindow&&this.defending&&this.phase!=='windup';}
 changePitcher(index){
  if(this.umpireMode)return false;
  if(this.mirror)return false;
  if(!this.onPitchingRoster(this.userSide,index)||this.pennantUnavailable?.[this.userSide]?.includes(this.pitchingStaff[this.userSide]?.[index]?.id)||!this.canChangePitcher()||!Number.isInteger(index)||this.usedPitchers.includes(index)||!this.pitchingStaff[this.userSide][index])return false;
  this.maxEffort=false;
  const old=this.pitcher;this.homePitcherIndex=index;this.usedPitchers.push(index);if(this.pennantDH===false)this.syncPennantPitcher(this.userSide);this.stamina=this.regularPlay?this.remainingFor(this.pitcher):100;this.pitchHistory=[];this.pitchType='fast';this.pitch=null;
  this.substitutions.push({type:'pitch',inning:this.inning,half:this.half,side:this.userSide,outId:old.id,inId:this.pitcher.id,outName:old.name,inName:this.pitcher.name});
  this.notify();return true;
 }
 cpuLateBench(){
  const Q=globalThis.NightMatchQuality;if(!Q?.regularCpu(this)||this.balls||this.strikes||this.batFinished||!this.defending)return false;
  const side=this.opponentSide,lineup=this.lineups[side],lead=this[side+'Score']-this[this.userSide+'Score'];
  const key=this.inning+'/'+this.half+'/'+side;if(this._cpuBenchHalf===key||this.substitutions.some(s=>s.inning===this.inning&&s.half===this.half&&s.side===side&&['hit','run'].includes(s.type)))return false;
  const ctx={inning:this.inning,total:this.totalInnings,lead,outs:this.outs,outsNeeded:this.outsNeeded,bases:this.bases,
   preference:(p,kind)=>globalThis.NightEffects26?.preference(this,p,kind)??0};
  // One legal change per half. Preserve the defensive position and charged pitcher.
  for(const base of [2,1]){if(!this.bases[base])continue;const slot=lineup.findIndex(p=>p.id===this.baseIds[base]);const choice=Q.benchChoice(lineup,this.bench(side),{...ctx,slot,kind:'run'});if(choice){this.replaceBatter(slot,choice,'run',base,side);this._cpuBenchHalf=key;return true;}}
  const slot=this.battingIndex[side]%9;if(this.baseIds.includes(lineup[slot]?.id))return false;
  const choice=Q.benchChoice(lineup,this.bench(side),{...ctx,slot,kind:'hit'});if(!choice)return false;this.replaceBatter(slot,choice,'hit',null,side);this._cpuBenchHalf=key;return true;
 }
 cpuLateDefense(){
  const Q=globalThis.NightMatchQuality;if(!Q?.regularCpu(this)||this.defending||this.balls||this.strikes||this.outs!==0)return false;
  const side=this.opponentSide,key=this.inning+'/'+this.half+'/'+side;if(this._cpuDefenseHalf===key||this.substitutions.some(s=>s.inning===this.inning&&s.half===this.half&&s.side===side&&s.type==='defense'))return false;
  const lineup=this.lineups[side],ctx={inning:this.inning,total:this.totalInnings,lead:this[side+'Score']-this[this.userSide+'Score'],outs:this.outs,outsNeeded:this.outsNeeded,bases:this.bases,kind:'defense'};
  let best=null;for(let slot=0;slot<lineup.length;slot++){if((lineup[slot].fieldPos||lineup[slot].pos)==='DH')continue;const p=Q.benchChoice(lineup,this.bench(side),{...ctx,slot});if(!p)continue;const gain=p.field-lineup[slot].field;if(!best||gain>best.gain)best={p,slot,gain};}
  if(!best)return false;this.replaceBatter(best.slot,best.p,'defense',null,side);this._cpuDefenseHalf=key;return true;
 }
 managerContext(){
  const side=this.side,other=side==='home'?'away':'home',order=this.lineups[side]||[],next=order[(this.battingIndex[side]+1)%Math.max(1,order.length)];
  const b=this.batter,catcher=this.fielder('C',other);
  return {balls:this.balls,strikes:this.strikes,outs:this.outs,outsNeeded:this.outsNeeded,inning:this.inning,total:this.totalInnings,lead:this[side+'Score']-this[other+'Score'],bases:this.bases,contact:b.contact,power:b.power,catcherArm:catcher?.arm??65,pitcherFatigue:this.pitchFatigue(),threat:b.contact+b.power,nextThreat:next?next.contact+next.power:130};
 }
 managerForSide(side){return this.remoteSide?NightGame.MANAGERS[0]:side===this.opponentSide?(this.cpuManager||NightGame.managerFor(this.teams[side]?.id)):NightGame.managerFor(this.teams[side]?.id);}
 cpuRelief(){
  if((!this.isFixture&&!this.career?.continuous)||this.balls||this.strikes||this.remotePitching)return;
  if(this.realBoard)return;const side=this.opponentSide,current=this.pitchingStaff[side][this.awayPitcherIndex];if(!current)return;
  const record=this.pitcherRecord(current),mgr=this.managerForSide(side);
  const unused=this.pitchingStaff[side].map((p,i)=>({p,i})).filter(({i,p})=>this.onPitchingRoster(side,i)&&!this.usedCpuPitchers.includes(i)&&!this.pennantUnavailable?.[side]?.includes(p.id));
  if(!unused.length)return;
  const advanced=this.cpuAdvanced('pitch',side),d=NightGame.reliefDecision(advanced?{...mgr,hook:(mgr.hook??1)*.88}:mgr,{role:current.role,pitches:this.pitchingLine(current)?.pitches??0,runs:record.runs,stamina:current.stamina,inning:this.inning,total:this.totalInnings,lead:this[side+'Score']-this[this.userSide+'Score'],fatigue:this.regularPlay?this.fatigueFor(current):undefined,runners:this.bases.some(Boolean),continuous:!!this.career?.continuous,hasCloser:unused.some(({p})=>p.role==='CP')});
  if(!d.change)return;
  const qualityCpu=globalThis.NightMatchQuality?.regularCpu(this);
  const rank=({p})=>(p.movement??65)+(p.control??65)+(p.role===d.prefer?45:0)+(globalThis.NightEffects26?.preference(this,p,d.prefer)??0)-(d.protectCloser&&p.role==='CP'?65:0)-(p.role==='SP'?25:0)+(qualityCpu?(this.conditionFor(p)*5+(this.bases.every(Boolean)?(p.control??65)*.35:(p.stamina??65)*.15)):0);
  const choice=unused.sort((a,b)=>rank(b)-rank(a))[0];
  if(choice){this.awayPitcherIndex=choice.i;this.usedCpuPitchers.push(choice.i);if(this.pennantDH===false)this.syncPennantPitcher(side);this.substitutions.push({type:'pitch',inning:this.inning,half:this.half,side,outId:current.id,inId:choice.p.id,outName:current.name,inName:choice.p.name});}
 }

 get defending(){return (this.half==='top')===this.userHome;}
 // Presentation only: each guest derives the view from its own local side.
 get centerFieldView(){return this.defending&&!this.replayView&&!this.spectate&&!this.broadcastIntro&&!this.umpireMode&&!this.realBoard&&!this.variety&&!this.derby&&(this.regularPlay||this.mode==='pennant'||this.mode==='pitching');}
 get inMatch(){return this.isFixture||this.mode==='pitching'||!!this.career||!!this.challenge;}
 message(en,ja,sub='',kind='',speech='',homeRunRuns=0,celebration=null,presentation=null){const data={en,ja,sub,kind,speech,...(presentation||{})};if(this.outs>0&&(kind==='out'&&/^(STRIKEOUT|OUT|FLY OUT|LINE OUT|OUT AT FIRST|DOUBLE PLAY|FORCE OUT|BUNT OUT|SACRIFICE FLY|SACRIFICE BUNT|STEAL OUT)$/.test(en)||this.field?.resolved&&this.outs>this.field.outsAtContact&&/^(SINGLE|DOUBLE|TRIPLE|ERROR|BUNT HIT)$/.test(en))){const last=this.lastOutState();if(last)data.lastCount=last;}if(celebration)data.celebration={...celebration};if(en==='HOME RUN'&&homeRunRuns>=1&&homeRunRuns<=4)data.homeRunRuns=homeRunRuns;if(this.log){this.log.push({inning:this.inning,half:this.half,...data,batter:this.batter?.name||''});if(this.log.length>80)this.log.shift();}this.emit('message',data);}
 notify(){this.emit('update',this);}
 // Emit only authoritative live events. Replays render snapshots, not events.
 // Explicit ownership keeps the attacking and defending reactions separate.
 // Voice choices have their own RNG, so they never change pitch/fielding odds.
 // Stable per completed plate appearance; neither rendering frames nor voice
 // selection consume this choice. The host sends the selected value in the pitch/cut.
 momongaStrikeoutReaction(){
  let h=2166136261;
  for(const c of [this.conditionSeed,this.plateAppearanceKey,this.pitcher.id,this.pitcherRecord().k].join('/'))h=Math.imul(h^c.charCodeAt(0),16777619);
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
  return (h>>>0)<0x80000000?'peace':'victory-smile';
 }
 characterVoiceRoll(){
  let seed=this._characterVoiceSeed;
  if(!seed){
   seed=2166136261;
   for(const c of String(this.conditionSeed||'momonga'))seed=Math.imul(seed^c.charCodeAt(0),16777619);
   if(!seed)seed=0x6d2b79f5;
  }
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  this._characterVoiceSeed=seed>>>0;
  return this._characterVoiceSeed/4294967296;
 }
 characterClub(side,player){
  const club=this.teams[side];
  let actor=typeof player==='string'?{id:player}:player||(side===this.side?this.batter:this.pitcher);
  if(club?.onlineDraft)return globalThis.NightOnlineDraft?.appearance(club,actor)||club;
  if(club?.id==='dream-custom'){
   if(!actor?.teamId&&actor?.id)actor=[...(club.batters||[]),...(club.pitchers||[]),...(this.lineups?.[side]||[]),...(this.pitchingStaff?.[side]||[])].find(p=>p.id===actor.id)||actor;
   return globalThis.NightDream?.appearance(club,actor)||club;
  }
  return club;
 }
 characterVoiceFor(side,...kinds){return this.characterVoiceForPlayer(side,side===this.side?this.batter:this.pitcher,...kinds);}
 characterVoiceForPlayer(side,player,...kinds){
  const club=this.characterClub(side,player);
  if(this.mirror||this.fastForward||this._simulatingCareerPlate||!kinds.length)return;
  if(club?.id==='custom-team-miichan'){
   if(this.derby||this.replayView)return;
   const voices=kinds.filter(kind=>kind.startsWith('miichan-'));
   if(!voices.length)return;
   const variants=voices.includes('miichan-pinch')&&this.characterVoiceRoll()<.5?{'miichan-pinch':'miichan-pinch-alt'}:{};
   this.emit('character-voice',{side,clubId:club.id,playerId:player?.id,kinds:voices,variants});
   return;
  }
  if(club?.id!=='custom-team-momonga'||kinds[0].startsWith('miichan-'))return;
  // Choose clips once on the authoritative game; guests replay the same choice.
  // Retain semantic kinds for consumers and default/legacy events.
  const variants={},semantic=[...new Set(kinds)].map(kind=>{
   if(kind==='ground'||kind==='fly'){
    const roll=this.characterVoiceRoll();
    if(roll>=.6)variants[kind]=roll<.8?'oi1':'oi2';
   }else if(kind==='strikeout'||kind==='doubleplay'){
    if(this.characterVoiceRoll()<.5)variants.out='gue';
    return 'out';
   }else if(kind==='hitPraise'||kind==='strikeoutPraise'){
    const semantic=kind==='hitPraise'?'success':'praise',roll=this.characterVoiceRoll();
    if(roll>=1/3)variants[semantic]=roll<2/3?'sparkle1':'sparkle2';
    return semantic;
   }else if(kind==='conceded'){
    if(this.characterVoiceRoll()<.5)variants.conceded='enboo';
   }
   return kind;
  });
  this.emit('character-voice',{side,clubId:club.id,...((this.teams[side]?.onlineDraft||this.teams[side]?.id==='dream-custom')?{playerId:player?.id}:{}),kinds:semantic,...(Object.keys(variants).length?{variants}:{})});
 }
 characterVoice(...kinds){this.characterVoiceFor(this.side,...kinds);}
 characterDefenseVoice(...kinds){
  if(this.inMatch&&!this.derby)this.characterVoiceFor(this.side==='home'?'away':'home',...kinds);
 }
 // Compare the committed runner ID, not merely a base flag. No voice for
 // a tiebreak runner placed at the start of a half or an overturned safe call.
 miichanPinch(){
  if(!this.inMatch||this.mirror||this.fastForward||this._simulatingCareerPlate||this.replayView||this.outs>=this.outsNeeded||this.next==='finish')return;
  if(!this.baseIds?.[1]&&!this.baseIds?.[2])return;
  const key=this.inning+'/'+this.half,side=this.side==='home'?'away':'home';
  if(this._miichanPinchHalf===key||this.characterClub(side,this.pitcher)?.id!=='custom-team-miichan')return;
  this._miichanPinchHalf=key;
  this.characterDefenseVoice('miichan-pinch');
 }
 characterSecondBase(previous){
  const runner=this.baseIds?.[1];
  if(runner&&runner!==previous&&this.outs<this.outsNeeded){
   this.characterDefenseVoice('pinch');
   this.miichanPinch();
  }
 }
 characterHalfEnd(){
  if(!this.inMatch||this.derby||this.mirror||this.fastForward||this._simulatingCareerPlate)return;
  const outsComplete=this.outs>=this.outsNeeded;
  if(!outsComplete&&this.next!=='finish')return;
  const runs=this[this.side]?.[this.inning-1]??0,key=this.inning+'/'+this.half;
  if((runs===0||runs>=3)&&this._miichanVoiceHalfEnd!==key){
   const side=this.side==='home'?'away':'home';
   if(this.characterClub(side,this.pitcher)?.id==='custom-team-miichan'){
    this._miichanVoiceHalfEnd=key;
    this.characterDefenseVoice(runs===0?'miichan-inning-clean':'miichan-inning-fire');
   }
  }
  if(!outsComplete||runs<=0||this._characterHalfEnd===key)return;
  this._characterHalfEnd=key;
  this.characterDefenseVoice('inningEnd');
 }
 characterFieldResult(...kinds){
  const f=this.field;
  if(f?.characterResultPlayed)return;
  if(f)f.characterResultPlayed=true;
  // A scoring play is celebrated once, after the hit/out reaction. Review
  // can overturn a provisional call, so only committed outs earn praise.
  const mixedRoster=this.teams[this.side]?.onlineDraft||this.teams[this.side]?.id==='dream-custom';
  if(f?.characterScored&&!mixedRoster)kinds.push('score');
  const productive=f&&this.outs<this.outsNeeded&&this.outs-(f.outsAtContact??this.outs)===1&&(
   f.outcome==='sacrificefly'||f.outcome==='sacrifice'&&f.runners.some(r=>!r.batter&&!r.out&&(r.scored||this.baseIds.indexOf(r.id)+1>r.start||f.characterScored&&r.start===3))||
   f.outcome==='groundout'&&f.runners.some(r=>!r.batter&&!r.out&&(r.scored||this.baseIds.indexOf(r.id)+1>r.start)));
  const fieldOuts=f?this.outs-(f.outsAtContact??this.outs):0;
  const hit=['single','double','triple','hr','buntsingle'].includes(f?.outcome);
  // A failed plate appearance with a runner in scoring position uses the dedicated reaction.
  const chanceOut=f?.characterChanceBefore&&!f.characterRuns&&!f.characterScored&&['groundout','flyout','doubleplay','forceout','buntout'].includes(f.outcome);
  if(productive&&!chanceOut)kinds=kinds.filter(k=>k!=='out');
  if(kinds.length)this.characterVoice(...kinds.map(k=>k==='out'&&chanceOut?'chanceOut':k==='out'&&fieldOuts>=2?'doubleplay':k==='success'&&hit?'hitPraise':k));
  if(f?.characterScorePlayerId&&mixedRoster)this.characterVoiceForPlayer(this.side,{id:f.characterScorePlayerId},'score');
  const defense=[];
  if(hit&&!f?.characterConceded)defense.push('hitallowed');
  const pinch=f&&this.baseIds?.[1]&&this.baseIds[1]!==f.characterSecondBefore&&this.outs<this.outsNeeded;
  if(pinch&&!f.characterConceded)defense.push('pinch');
  if(f?.characterConceded)defense.push('conceded');
  if(fieldOuts>0&&!(pinch&&f?.characterConceded))defense.push('praise');
  if(this.teams[this.side==='home'?'away':'home']?.onlineDraft&&defense.includes('praise')){
   const side=this.side==='home'?'away':'home',actor=f?.fielders?.[f?.manual?.holder??f?.throw?.receiver??f?.chaser];
   this.characterVoiceForPlayer(side,actor?this.fielder(actor.name,side):this.pitcher,'praise');defense.splice(defense.indexOf('praise'),1);
  }
  if(defense.length)this.characterDefenseVoice(...defense);
  if(this.inMatch&&!this.derby){
   const outcome=f?.plateOutcome??f?.outcome;
   if(['flyout','groundout','buntout'].includes(outcome)||
    (outcome==='doubleplay'||outcome==='forceout')&&f.runners?.some(r=>r.batter&&r.out)||
    outcome==='doubleplay'&&f.boardResult?.kind==='doubleplay'){
    this.characterVoice('miichan-retired-batter');
   }
   if(f&&(this.baseIds?.[1]&&this.baseIds[1]!==f.characterSecondBefore||
          this.baseIds?.[2]&&this.baseIds[2]!==f.characterThirdBefore))this.miichanPinch();
  }
  this.characterHalfEnd();
 }
 setPhase(p){if(p!=='result')this.umpireReveal=null;this.phase=p;this.phaseTime=0;}
 get homeRunRunning(){
  return !this.derby&&this.phase==='result'&&this.field?.outcome==='hr'&&
   (this.field.runners?.some(r=>!r.out&&r.progress<3.99)||this.homeRunCelebrationPending);
 }
 get homeRunCelebrationPending(){
  const f=this.field;
  return !!(this.resultCutsEnabled&&this.regularPlay&&this.phase==='result'&&f?.outcome==='hr'&&!f.hrSkipped&&Number.isFinite(f.hrHomeAt)&&this.phaseTime<f.hrHomeAt+(f.homerCelebration?.director?.holdMs??950));
 }
 skipHomeRunRun(){
  if(this.mirror)return false;
  if(!this.homeRunRunning||this.paused)return false;
  for(const runner of this.field.runners){
   if(runner.out)continue;
   Object.assign(runner,{target:4,progress:4,x:this.baseCoords[4].x,y:this.baseCoords[4].y,running:false});
  }
  this.field.hrSkipped=true;this.phaseTime=Math.max(this.phaseTime,this.runningDemo?3301:621);
  return true;
 }
 setCursor(x,y){if(this.startBlocked||this.paused||this.umpireMode)return;
  x=clamp(x,-1.55,1.55);y=clamp(y,-1.55,1.55);
  if(!this.defending&&this.usesBatReach()){
   const reach=NightGame.batReach(x,y,this.power&&!this.bunt,this.matchup().contact);
   if(!reach.reachable&&reach.gap>0){const sx=clamp(x,-1.06,1.06),sy=clamp(y,-1.06,1.06),scale=reach.limit/reach.gap;x=sx+(x-sx)*scale;y=sy+(y-sy)*scale;}
  }
  this.cursor={x,y};
 }
 // The assist boundary is integrated once, identically for rendering and
 // timestamped input. dt is wall time after the existing speed multipliers.
 static advancePitchTime(start,dt,duration,assist=false){
  if(!Number.isFinite(start+dt+duration)||duration<=0||dt<=0)return start;
  let sim=start,remaining=dt;
  if(!assist)return sim+remaining;
  const a=.62*duration,b=1.12*duration;
  if(sim<a){const use=Math.min(remaining,a-sim);sim+=use;remaining-=use;}
  if(remaining>0&&sim<b){const use=Math.min(remaining,(b-sim)/.76);sim+=use*.76;remaining-=use;}
  return sim+remaining;
 }
 updatePitchFlight(){
  this.pitch.progress=this.phaseTime/this.pitch.duration;
  this.pitchBounceSound(this.pitch.progress);
  if(this.pitch.progress>=1&&!this.pitch.swung&&this.rollHbp())return;
  if((this.defending||this.autoBatting||this.umpireMode)&&!this.pitch.cpuActed&&this.pitch.progress>=this.pitch.cpuTime){this.pitch.cpuActed=true;this.cpuBat();}
  if(this.phase==='pitch'&&!this.pitch.swung&&!this.derby&&this.pitch.progress>=1)this.catchPitchSound();
  if(this.phase==='pitch'&&this.pitch.progress>1.24&&!(this.remoteBatter&&!this.pitch.swung&&(this.onlineGame?this.phaseTime<this.pitch.duration*1.24+Math.max(70,Math.min(500,(this.onlineRttMs??180)+70)):this.pitch.progress<1.8)))this.take();
 }
 update(dt,holdResult=false){
  if(this.pennantPlan?.awaiting||dt<=0||this.startBlocked||this.paused||['ended','change','derby-break','career-pregame','career-ready'].includes(this.phase))return;
  if(this.phase==='board-extension'){this.updateBoardExtension(dt);return;}
  if(this.phase==='variety-window'){NightVariety.tick(this,dt);return;}
  if(this.variety)NightVariety.capture(this);
  if(this.phase==='cinematic'){this.phaseTime+=Math.min(dt,100);if(this.phaseTime>=(this.broadcastCut?.duration||1000))this.endBroadcastCut();return;}
  const derby=this.derby;
   if(derby&&!derby.festival&&this.phase!=='intro'&&derby.mode!=='simulation'){
    // Real time throughout the entire active turn, including ball flight,
    // rolls, misses and celebrations. Only a released final pitch can finish
    // after time expires; an unfinished windup cannot become another pitch.
    derby.remaining=Math.max(0,derby.remaining-dt);
    if(derby.pendingFinish){
     if(this.phaseTime>=NightGame.derbyResultDuration(this.field,this.hit,true)){this.finishDerbyTurn();return;}
    }else if(!derby.remaining){
     if(!['pitch','field','miss','result'].includes(this.phase)){this.finishDerbyTurn();return;}
     if(this.phase==='result'&&(!derby.enhanced||this.phaseTime>=NightGame.derbyResultDuration(this.field,this.hit))){this.finishDerbyTurn();return;}
    }
   }
  const ta=this.timeAttack;
  if(ta&&this.phase!=='intro'){
   ta.remaining=Math.max(0,ta.remaining-dt);
   if(!ta.remaining&&!['field','miss'].includes(this.phase)){this.finishTimeAttack();return;}
  }
  if((this.fastForward||this.spectate)&&this.defending&&!this.autoDefense)this.autoDefense=true;
   dt=Math.min(dt,this.phase==='field'?240:50);if(this.fastForward)dt*=4;if(this.phase==='pitch'&&!this.defending&&this.battingAssist){if(this.qualityMatch)dt=NightGame.advancePitchTime(this.phaseTime,dt,this.pitch.duration,true)-this.phaseTime;else if(this.pitch.progress>.62&&this.pitch.progress<1.12)dt*=.76;}if(this.autoDefense&&this.defending&&!['intro','abs-call','abs-review','play-call','play-review'].includes(this.phase))dt*=this.defenseSpeed;else if(!derby&&(this.phase==='field'||this.phase==='result'&&this.field))dt*=this.fieldSpeed;this.time+=dt;this.phaseTime+=dt;this.swingAge+=dt;if(this.phase==='result'&&this.field){this.updateRunners(dt/1000);if(this.field.outcome==='hr'&&!derby&&!this.field.hrSkipped&&this.field.hrHomeAt==null&&this.field.runners.every(r=>r.out||r.progress>=3.999))this.field.hrHomeAt=this.phaseTime;this.updateFoulMotion(dt/1000);if(derby?.enhanced)this.updateDerbyRoll(dt/1000);}
  if(this.phase==='intro'&&this.phaseTime>=this.introDuration){this.beginHalf();}
  else if(this.phase==='abs-call'&&this.absCall?.cpu&&!this.absCall.remote&&this.phaseTime>=NightGame.ABS_TIMING.cpuCall){
   this.setPhase('abs-review');this.notify();
  }
  else if(this.phase==='abs-call'&&!this.onlineDecisionManaged&&this.phaseTime>=this.absCallDuration+(this.onlineGame?800:0)+(this.absCall?.remote?700:0))this.resolveAbsCall(false);
  else if(this.phase==='abs-review'){
   // If an initial ball becomes a strike, voice the corrected ruling at
   // the reveal, not after the remaining review animation.
   if(this.phaseTime>=NightGame.ABS_TIMING.reviewReveal&&this.absCall?.strike&&!this.absCall.umpireStrike)this.strikeCallSound();
   if(this.phaseTime>=NightGame.ABS_TIMING.reviewReveal&&this.absCall?.umpireStrike&&!this.absCall.strike)this.cancelStrikeoutMusic();
   if(this.phaseTime>=NightGame.ABS_TIMING.reviewEnd)this.resolveAbsCall(true);
  }
  else if(this.phase==='play-call'){
   if(this.umpireMode){/* Umpire mode: the window waits for the player's own safe/out call. */}
   else if(this.baseCall?.auto){if(this.phaseTime>=700){if(this.baseCall.willChallenge){this.setPhase('play-review');this.notify();}else this.resolvePlayCall(false);}}
   else if(!this.onlineDecisionManaged&&this.phaseTime>=2600)this.resolvePlayCall(false);
  }
  else if(this.phase==='play-review'&&this.phaseTime>=1400)this.resolvePlayCall(true);
  else if(this.phase==='aim'&&this._batStyleReady&&this.phaseTime>=900){this._batStyleReady=false;this.prepareCpuPitch();}
  else if(this.phase==='aim'&&this.variety&&this._varietyCpuReady&&this.phaseTime>(this.fastForward?650:1100)){this.prepareCpuPitch();}
  else if(this.phase==='aim'&&(this.autoDefense||this.umpireMode)&&this.defending&&this.phaseTime>(this.variety&&!this.fastForward?1100:480))this.autoPitch();
  else if(this.phase==='windup'&&(this.qualityMatch?this.phaseTime>=(this.pitch?.windupMs??700):this.phaseTime>(this.pitch?.windupMs??(derby?380:700)))){const remainder=this.qualityMatch?Math.max(0,this.phaseTime-(this.pitch?.windupMs??700)):0;if(!this.pitch.delivered){this.pitch.delivered=true;this.recordDelivery();}this.setPhase('pitch');if(remainder){this.phaseTime=NightGame.advancePitchTime(0,remainder,this.pitch.duration,!this.defending&&this.battingAssist);this.time+=this.phaseTime-remainder;this.swingAge+=this.phaseTime-remainder;}this.emit('sound','pitch');this.notify();if(this.qualityMatch)this.updatePitchFlight();}
  else if(this.phase==='pitch'){
   // v160: the mitt sound belongs to the ball's arrival (progress 1.0),
   // not to the call resolution in take()/commitCalledPitch()/strike(),
   // which only runs at progress 1.24 — or, when an ABS challenge window
   // opens, seconds later. Fire it at the arrival frame, once per pitch;
   // the resolution paths keep a guarded fallback (catchPitchSound) for
   // direct calls that never pass through this frame loop.
   this.updatePitchFlight();
  }else if(this.phase==='miss'){
   // A whiff leaves the ball travelling: pitch.progress froze when the
   // swing missed, and the renderers extend it by phaseTime/duration
   // (capped at 1.24). The mitt sound fires when that extended travel
   // reaches the catcher (u>=1), not when strike() resolves 330 ms later.
   if(this.pitch){const u=this.pitch.progress+this.phaseTime/(this.pitch.duration||1);this.pitchBounceSound(u);if(u>=1)this.catchPitchSound();}
   if(this.phaseTime>330)this.strike(true);
  }
  else if(this.phase==='field'){let remaining=dt/1000;while(remaining>1e-6&&this.phase==='field'){const untilCatch=this.field?.throw?Math.max(.000001,this.field.throw.duration-this.field.throw.t):Infinity;const step=Math.min(remaining,1/120,untilCatch);this.updateField(step);remaining-=step;}}
  else if(this.phase==='result'&&!derby?.pendingFinish&&(!holdResult||derby)&&this.phaseTime>(derby?(derby.enhanced?NightGame.derbyResultDuration(this.field,this.hit):(this.hit?.kind==='hr'?700:240)):this.field?(this.runningDemo?3300:this.field.outcome==='foul'?850:620):this.pitch?.callResult?NightGame.ABS_TIMING.pitchResult:720)){
   if(this.challenge&&(this.field&&!this.field.foul||this.outs>=this.outsNeeded))return;
   if(this.homeRunCelebrationPending)return;
   if(this.field&&this.phaseTime<18000&&this.field.runners.some(r=>!r.out&&Math.abs(r.progress-(r.target??r.start))>.01))return;
   if(typeof this.career?.queuedRunningMode==='boolean'){
    this.manualRunning=this.career.queuedRunningMode;delete this.career.queuedRunningMode;
   }
   if(this.variety&&!this._varietyResultSeen){this._varietyResultSeen=true;if(NightVariety.open(this,'result'))return;}
   if(this.inMatch&&this.outs>=this.outsNeeded&&this.next==='pitch')this.next='half';
   if(this.pendingWorldBatting&&this.next!=='finish'){this.applyWorldBatting();return;}
   if(this.career?.continuous&&['career','half','finish'].includes(this.next))this.advanceCareer();
   else if(this.next==='finish')this.finish();else if(this.next==='career')this.beginCareerBat();else if(this.next==='half')this.changeHalf();else this.prepare();
  }
 }
 seedRunners(count=3,outs=2){
  this.outs=outs;
  this.bases=[0,1,2].map(i=>i<count);
  this.baseIds=this.bases.map((occupied,i)=>occupied?this.lineups[this.side][(this.battingIndex[this.side]-i-1+18)%9].id:null);
  this.basePitcherIds=this.baseIds.map(id=>id?this.pitcher.id:null);
 }
 seedHalf(){
  if(this.variety)NightVariety.begin(this);
  if(this.loadedStart)this.seedRunners();
  else if(this.apbcFixtureId&&this.inning>this.totalInnings)this.seedRunners(2,0);
 }
 beginHalf(){
  if(this.career?.continuous&&this.phase==='intro'){this.advanceCareer();return;}
  if(this.handicap)this.outsNeeded=this.side===this.userSide?this.handicap.userOuts:this.handicap.cpuOuts;
  const halfIntro=this.phase==='intro'&&this.inning===1&&this.half==='bottom'&&this.halfBreak?.inning===1&&this.halfBreak?.half==='top';
  this.halfBreak=null;const scores=this[this.side];if(scores[this.inning-1]==null)scores[this.inning-1]=0;if(this.phase==='intro'&&!halfIntro){
   if(this.mode==='career-bat'){this.beginCareerBat();return;}
   if(this.mode==='career-pitch'&&this.career.startInning){
    const c=this.career;
    this.inning=c.startInning;
    const start=c.scenarios?.[0];
    const own=c.role==='rotation'?0:c.role==='closer'?3:start?.home??(c.role==='mop'?1:3);
    const opp=c.role==='rotation'?0:c.role==='closer'?2:start?.away??(c.role==='mop'?4:2);
    if(this.inning>1){
     this.addCareerInningRuns('home',own,1,this.inning-1,'entry');
     this.addCareerInningRuns('away',opp,1,this.inning-1,'entry');
    }
    this.away[this.inning-1]??=0;
    if(c.fireman){
     this.seedRunners(3,2);
     this.basePitcherIds.fill('career-previous-pitcher');
    }
   }
   this.seedHalf();
   if(this.mode==='career-pitch'){this.offerCareerAppearance();return;}
  }
  if(this.pennantDH===false&&this.defending&&this.pennantNextPitcher!=null){
   // A pitcher who was pinch hit/run for may not re-enter. The actual
   // bullpen assignment is made only when the team takes the field.
   const side=this.userSide,i=this.pennantNextPitcher,old=this.lineups[side][8],sp=this.pitchingStaff[side][i];
   delete this.pennantNextPitcher;
   this.homePitcherIndex=i;this.usedPitchers.push(i);
   this.stamina=100;this.pitchHistory=[];this.pitchType='fast';this.pitch=null;
   this.removedPlayers[side].push(old.id);
   this.syncPennantPitcher(side);
   this.substitutions.push({type:'pitch',inning:this.inning,half:this.half,side,outId:old.id,inId:sp.id,outName:old.name,inName:sp.name});
  }
  if(this.variety&&NightVariety.open(this,'half'))return;
  this.prepare();
 }
 acknowledgeHalf(){
  if(this.startBlocked||this.mirror)return false;
  if(this.phase!=='change'||this.paused)return false;
  // changeHalf has already initialized the next half. Keep its break marker
  // across the intro (including save/restore and online mirror snapshots)
  // so beginHalf never reseeds runners or resets the real match twice.
  if(globalThis.NightIntro?.canHalfIntro(this)){this.touch=null;this.setPhase('intro');this.notify();return true;}
  this.beginHalf();return true;
 }
 beginCareerBat(){
  const c=this.career,situation=c.scenarios?.[c.completed];
  if(c.continuous||!c.scenarios){this.advanceCareer();return;}
  if(!situation){this.finish();return;}
  const previous=c.scenarios[c.completed-1];
  this.inning=situation.inning;
  let rallyRuns=0;
  if(c.weakSchool&&c.completed&&c.pendingRally){
   const chances=Math.max(2,(situation.inning-previous.inning)*3);
   const rng=NightCareerLeagues.random(c.teamSeed+'/'+c.fixtureId+'/rally/'+c.completed);
   const rally=NightCareerLeagues.rallyRuns(rng,c.pendingRally,chances);
   c.pendingRally*=.62;
   c.teammateHits=(c.teammateHits||0)+rally.hits;
   rallyRuns=rally.runs;
  }
  const loggedHome=this.addCareerInningRuns('home',situation.home+rallyRuns,previous?.inning||1,this.inning,c.completed);
  const loggedAway=this.addCareerInningRuns('away',situation.away,Math.min(this.inning,(previous?.inning||0)+1),this.inning,c.completed);
  c.simulatedRuns=previous?[...loggedAway,...loggedHome].sort((a,b)=>a.inning-b.inning||Number(a.side==='home')-Number(b.side==='home')):[];
  this.resetCount();
  // Each featured appearance starts with its own runners and game situation.
  this.battingIndex.home=Math.max(0,this.lineups.home.findIndex(p=>p.id===c.playerId));
  this.batFinished=false;
  this.bunt=false;
  this.seedRunners(situation.bases,situation.outs);
  this.offerCareerAppearance();
 }
 canSwitchWorldBatting(playerId){
  return !!this.worldFixture&&this.mode==='match'&&!this.pendingWorldBatting&&this.phase!=='ended'&&this.next!=='finish'&&
   (this.lineups[this.userSide].some(p=>p.id===playerId)||this.bench().some(p=>p.id===playerId));
 }
 switchWorldBatting(activity){
  if(!activity||activity.pitching||activity.fixtureId!==this.worldFixture||!this.canSwitchWorldBatting(activity.playerId))return false;
  this.pendingWorldBatting=activity;
  if(['intro','change','aim'].includes(this.phase)||this.phase==='windup'&&!this.pitch?.delivered)this.applyWorldBatting();
  return true;
 }
 applyWorldBatting(){
  const activity=this.pendingWorldBatting;
  delete this.pendingWorldBatting;
  const pinching=!this.lineups[this.userSide].some(p=>p.id===activity.playerId);
  this.career={...activity,pinching,opportunities:null,completed:this.box[activity.playerId]?.pa||0};
  this.mode='career-bat';
  this.autoDefense=false;
  this.halfBreak=null;
  this.touch=null;
  this.advanceCareer(false,true);
 }
 advanceCareer(auto=false,keepCount=false){
  const c=this.career;
  this.field=null;this.hit=null;this.pitch=null;this.bunt=false;
  if(!keepCount)this.resetCount();
  c.simulatedRuns=[];
  for(let plates=0;plates<3000;plates++){
   if(this.batFinished){this.advanceBattingIndex();this.batFinished=false;}
   const regulation=this.inning>=this.totalInnings;
   if(regulation&&this.half==='bottom'&&this.homeScore>this.awayScore||
    this.outs>=3&&regulation&&(this.half==='top'?this.homeScore>this.awayScore||this.drawDecidesSeries&&this.homeScore===this.awayScore:this.homeScore!==this.awayScore||this.maxInnings&&this.inning>=this.maxInnings)){
    c.simulationFinal=true;this.finish();return;
   }
   if(this.outs>=3){
    if(c.pitching&&this.defending&&c.pitchActive){
     c.completed++;
     if(c.completed>=c.opportunities){
      c.pitchActive=false;c.pitchDone=true;
      this.homePitcherIndex=this.nextCareerReliever();
     }
    }
    if(this.half==='top')this.half='bottom';else{this.half='top';this.inning++;}
    this.outs=0;this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];
    this.stamina=Math.min(100,this.stamina+15);
    if(this.inning>this.totalInnings&&!this.worldFixture){
     const order=this.lineups[this.side],idx=this.battingIndex[this.side];
     this.bases[1]=true;this.baseIds[1]=order[(idx+8)%9].id;
     this.basePitcherIds[1]=this.pitcher.id;
    }
   }
   this[this.side][this.inning-1]??=0;
   const canEnter=c.role!=='inactive'&&this.inning>=c.entryInning;
   if(c.pitching&&this.defending&&canEnter&&!c.pitchDone&&!c.pitchActive&&
    (!c.fireman||this.outs===2&&this.bases.some(Boolean)||this.inning>=c.entryInning+1)){
    c.pitchActive=true;this.homePitcherIndex=0;this.usedPitchers.push(0);this.stamina=100;this.pitchHistory=[];
    const lead=this.userScore-this.opponentScore;
    c.saveEligible=c.role==='closer'&&lead>0&&(lead<=3||lead<=this.bases.filter(Boolean).length+2);
   }
   if(!c.pitching&&!this.defending&&canEnter&&c.pinching&&!c.batEntered&&this.battingIndex[this.side]===c.slot&&
    !this.balls&&!this.strikes&&!this.baseIds.includes(this.batter.id)){
    const player=this.bench().find(p=>p.id===c.playerId);
    if(player){this.replaceBatter(c.slot,player);c.batEntered=true;}
   }
   if(!this.defending&&!this.balls&&!this.strikes)this.cpuRelief();
   else if(!c.pitchActive){
    const pitcher=this.pitcher,limit=pitcher.role==='SP'?74:24;
    if(this.pitcherRecord(pitcher).pitches>=limit)this.homePitcherIndex=this.nextCareerReliever();
   }
   const live=!auto&&(c.opportunities==null||c.completed<c.opportunities)&&(c.pitching?this.defending&&c.pitchActive:!this.defending&&this.batter.id===c.playerId);
   const key=c.important&&this.inning>=7||this.inning>=7&&Math.abs(this.homeScore-this.awayScore)<=2||
    (this.inning>=5&&(this.bases[1]||this.bases[2]));
   if(live&&(!c.keyOnly||key||c.firstAppearance&&c.completed===0)){this.offerCareerAppearance();return;}
   this._simulatingCareerPlate=true;try{this.simulateCareerPlate();}finally{this._simulatingCareerPlate=false;}
   this.resetCount();
  }
  // The simulation can yield in a very long extra-inning game instead of leaving the UI blocked.
  this.setPhase('result');this.next='career';this.notify();
 }
 nextCareerReliever(){
  const c=this.career,staff=this.pitchingStaff[this.userSide];
  const unused=staff.map((p,i)=>({p,i})).filter(({i})=>!this.usedPitchers.includes(i)&&(!c.pitching||i!==0));
  const preferred=this.inning>=8?'CP':'RP';
  const next=unused.find(({p})=>p.role===preferred)||unused.find(({p})=>p.role!=='SP')||unused[0];
  if(next){this.usedPitchers.push(next.i);return next.i;}
  return this.homePitcherIndex===0&&c.pitching?c.reservePitcher:this.homePitcherIndex;
 }
 simulateCareerPlate(){
  const c=this.career,side=this.side,bat=this.batter,pitch=this.pitcher,record=this.pitcherRecord();
  const rng=NightCareerLeagues.random(c.teamSeed+'/'+c.fixtureId+'/plate/'+(c.simulatedPlates=(c.simulatedPlates||0)+1));
  const attack=this.matchup(bat),command=pitch.control+this.conditionFor(pitch)*3,movement=pitch.movement;
  const fatigue=clamp((record.pitches-pitch.stamina*.65)/75,0,.55);
  const defense=NightGame.POS.map(([pos])=>this.fielder(pos));
  const field=defense.reduce((n,f)=>n+f.field,0)/defense.length;
  const own=!this.defending,player=bat.id===c.playerId,weakLift=own&&!player?(c.pendingRally||0):0;
  const bb=clamp(.070+(58-command)*.0015+(attack.contact-56)*.0004+fatigue*.06+this.balls*.032-this.strikes*.008,.028,.29);
  const k=clamp(.175+(movement-57)*.0013+(pitch.velocity-138)*.0025-(attack.contact-55)*.002-fatigue*.06+this.strikes*.065-this.balls*.012,.085,.43);
  const hit=clamp(.237+(attack.contact-58)*.00215-(command-58)*.00085-(movement-56)*.00078-
   (field-58)*.00075+(own?(c.teamAttack||0):-(c.teamDefense||0))*.022+weakLift*.025+fatigue*.08,.09,.47);
  const power=clamp(.020+(attack.power-55)*.0012+(pitch.velocity<130?.011:0),.003,.12);
  const roll=rng(),before=this.battingScore;
  record.pitches+=Math.round(2+rng()*5);record.workload=(record.workload||0)+5;
  let kind='groundout';
  if(roll<bb){kind='walk';this.walk();}
  else if(roll<bb+k){kind='strikeout';record.outs++;this.outs++;}
  else if(roll<bb+k+hit){
   const extra=rng(),bases=this.hitAdvance(extra<power*3?4:extra<power*3+.027+(bat.run-40)*.00045?3:extra<power*3+.235?2:1);
   kind=['','single','double','triple','hr'][bases];record.h++;
   this[side+'Hits']++;
   this.advance(bases);
   if(bases<3&&this.bases[2]&&this.outs<3&&!(this.half==='bottom'&&this.inning>=this.totalInnings&&this.homeScore>this.awayScore)){
    const runner=this.lineups[side].find(p=>p.id===this.baseIds[2]);
    if(rng()<clamp(.28+((runner?.run??55)-55)*.006+(this.outs===2?.17:0)+(bases===2?.10:0),.10,.71)){
     this.run(this.baseIds[2],this.basePitcherIds[2]);
     this.bases[2]=false;this.baseIds[2]=null;this.basePitcherIds[2]=null;
    }
   }
   if(weakLift)c.teammateHits=(c.teammateHits||0)+1;
   if(player&&c.weakSchool)c.pendingRally=Math.min(3,(c.pendingRally||0)*.72+NightCareerLeagues.rallyStrength(1,bases,this.battingScore-before));
  }else{
   const fielder=defense[2+Math.floor(rng()*(defense.length-2))],ownFielder=!c.pitching&&fielder.id===c.playerId;
   const tracking=ownFielder?c.fieldStats||={fieldChances:0,fieldOuts:0,errors:0}:null;
   if(tracking)tracking.fieldChances++;
   if(rng()<clamp(.022+(64-fielder.field)*.00075,.006,.061)){
    kind='error';const club=side==='home'?'away':'home';this[club+'Errors']++;
    if(tracking)tracking.errors++;
    this.walk();
   }else{
    if(tracking)tracking.fieldOuts++;
    this.outs++;record.outs++;
    if(this.bases[0]&&this.outs<3&&rng()<.12){
     kind='doubleplay';this.outs++;record.outs++;this.bases[0]=false;this.baseIds[0]=null;this.basePitcherIds[0]=null;
    }
   }
  }
  if(weakLift)c.pendingRally*=.83;
  const runs=this.battingScore-before;
  if(runs){
   const last=c.simulatedRuns.at(-1);
   if(last?.side===side&&last.inning===this.inning)last.runs+=runs;
   else c.simulatedRuns.push({side,inning:this.inning,runs});
  }
  this.endAtBat(kind,runs,true);
  this.battingIndex[side]=(this.battingIndex[side]+1)%9;
  this.batFinished=false;
 }
 addCareerInningRuns(side,runs,from,to,key){
  const c=this.career;
  const changes=NightCareerLeagues.inningRuns(this[side],runs,from,to,[c.teamSeed,c.fixtureId,side,key].join('/'));
  this[side+'Score']+=runs;
  return changes.map(change=>({...change,side}));
 }
 offerCareerAppearance(){
  if(!this.career?.presentation){this.prepare();return;}
  this.field=null;this.hit=null;this.pitch=null;
  this.setPhase('career-ready');
  this.emit('clear');
  this.notify();
  this.emit('career-ready',this);
 }
 acknowledgeCareerAppearance(){
  if(this.phase!=='career-ready')return false;
  this.prepare();
  return true;
 }
 changeHalf(){
  this.characterHalfEnd();
  if(this.variety){this.settleVarietyBet(true);this.checkEnd();if(this.next==='finish'){this.finish();return;}}
  this.steal=false;this.stealTiming=0;this._visualSteal=null;
  const endedHalf={inning:this.inning,half:this.half,runs:this[this.side][this.inning-1]||0,
   ...(this.halfSummary?.key===this.inning+this.half?this.halfSummary:{})};
  if(this.batFinished){this.advanceBattingIndex();this.batFinished=false;this.bunt=false;this.steal=false;}
  if(this.mode==='career-pitch'){
   this.career.completed++;
   if(this.career.completed===this.career.opportunities){this.finish();return;}
  }
  if(this.mode==='pitching'||this.mode==='career-pitch'){
   const c=this.career;
   if(c?.teamSeed){
    const rng=NightCareerLeagues.random(c.teamSeed+'/'+c.fixtureId+'/support/'+this.inning);
    const runs=Number(rng()<.31+c.teamAttack*.11)+Number(rng()<.10+c.teamAttack*.035);
    c.simulatedRuns=this.addCareerInningRuns('home',runs,this.inning,this.inning,'support');
   }
   this.inning++;this.outs=0;this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];
   this.stamina=Math.min(100,this.stamina+20);this.resetCount();
   if(c){this.away[this.inning-1]??=0;this.offerCareerAppearance();}else this.prepare();
   return;
  }
  if(this.timeAttack){
   // Time attack never switches sides: the completed half's outs are
   // banked (pitching kind), the bases clear, and the same half starts
   // again as the next set. No 'change' break — the clock is running.
   const ta=this.timeAttack;
   if(ta.kind==='pitch')ta.outs+=this.outs;
   ta.halves++;
   this.inning++;if(this.home.length<this.inning){this.home.push(null);this.away.push(null);}
   this.outs=0;this.defense='normal';this.remoteDefense='normal';this.remoteShift='none';this.shift='none';this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];this.resetCount();this.cursor={x:0,y:0};this.field=null;this.hit=null;this.stamina=Math.min(100,this.stamina+12);
   this.message('TIME ATTACK',`${ta.halves+1}セット目 · ${ta.kind==='bat'?'あなたの攻撃':'あなたの投球'}`,'3アウトでも時間内は続きます');
   this.prepare();return;
  }
  if(this.half==='top'){
   if((this.inning>=this.totalInnings&&this.homeScore>this.awayScore)||(this.drawDecidesSeries&&this.homeScore===this.awayScore)||(this.mercyRule&&this.homeScore-this.awayScore>=10)){this.finish();return;}this.half='bottom';
  }else{if((this.inning>=this.totalInnings&&(!(this.mode==='pennant'||this.apbcFixtureId||this.worldFixture)||this.homeScore!==this.awayScore)&&!(this.tiebreak&&this.homeScore===this.awayScore&&this.inning<this.totalInnings+3))||(this.maxInnings&&this.inning>=this.maxInnings)||(this.mercyRule&&Math.abs(this.homeScore-this.awayScore)>=10)){this.finish();return;}this.inning++;if(this.home.length<this.inning){this.home.push(null);this.away.push(null);}this.half='top';if(!this.regularPlay)this.stamina=Math.min(100,this.stamina+12);}
  if(this.boardLocal)this.userHome=this.half==='bottom';this.outs=0;this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];this.resetCount();this.cursor={x:0,y:0};this.field=null;this.hit=null;this.halfBreak={...endedHalf,nextInning:this.inning,nextHalf:this.half};this.setPhase('change');
  if(this.tiebreak&&this.inning>this.totalInnings&&!this.loadedStart&&!this.career){const side=this.side,order=this.lineups[side],runner=order[((this.battingIndex[side]-1)%9+9)%9];if(runner){this.bases[1]=true;this.baseIds[1]=runner.id;this.basePitcherIds[1]=this.pitcher.id;}}
  if(this.handicap)this.outsNeeded=this.side===this.userSide?this.handicap.userOuts:this.handicap.cpuOuts;
  this.seedHalf();this.message('CHANGE',`${this.inning}回${this.half==='top'?'オモテ':'ウラ'} · ${this.defending?'あなたの投球':'あなたの攻撃'}`,this.loadedStart?'2アウト満塁から再開':this.apbcFixtureId&&this.inning>this.totalInnings?'無死一・二塁から再開':this.defending?'球種を選び、画面で狙って離す':'カーソルを合わせて SWING');this.notify();
 }
 // A persisted, match-local stream only for seasons which opt into it.
 // No global random override; calls in other modes still go straight to Math.random.
 gameDraw(){
  if(this.pennantRng===undefined)return Math.random();
  let x=this.pennantRng=(this.pennantRng+0x6D2B79F5)>>>0;
  x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);
  return ((x^(x>>>14))>>>0)/4294967296;
 }
 gameRange(a,b){return a+this.gameDraw()*(b-a);}
 syncPennantPitcher(side,opening=false){
  const order=this.lineups[side],i=order.findIndex(x=>x.fieldPos==='DH');
  if(i>=0&&i!==8)[order[i],order[8]]=[order[8],order[i]];
  const sp=this.pitchingStaff[side][side===this.userSide?this.homePitcherIndex:this.awayPitcherIndex];
  if(!sp)return;
  order[8]={...sp,fieldPos:'P',contact:sp.contact??32,power:sp.power??28,run:sp.run??40,field:sp.field??65,arm:sp.arm??68};
  if(opening)this.participants[side]=order.map(p=>p.id);
  else if(!this.participants[side].includes(sp.id))this.participants[side].push(sp.id);
 }
 pennantHook(){
  const p=this.pennantPlan;
  if(!p)return false;
  // Include completed PA count, not pitch count: a foul, save or pinch hitter
  // cannot re-trigger an intervention in the middle of the same turn.
  const key=this.inning+'/'+this.half+'/'+Object.values(this.box).reduce((n,b)=>n+(b.pa||0),0);
  if(key===p.key)return p.awaiting;
  if(p.previousDefense){this.defense=p.previousDefense;delete p.previousDefense;}
  p.command=null;p.key=key;
  const lead=this.userScore-this.opponentScore,margin=Math.abs(lead),loaded=this.loadedStart;
  const close=margin<=1&&this.inning>=Math.max(1,this.totalInnings-1);
  const onBase=this.bases.filter(Boolean).length;
  const chase=(this.defending?lead:-lead)>0&&margin<=onBase+1;
  const danger=close||chase||(!loaded&&(this.bases[1]||this.bases[2]));
  if(this.defending&&p.mode!=='manager'&&!loaded){
   const side=this.userSide,current=this.pitcher,remaining=this.pitchingStaff[side].map((v,i)=>({v,i})).filter(({v,i})=>this.onPitchingRoster(side,i)&&!this.usedPitchers.includes(i)&&!this.pennantUnavailable?.[side]?.includes(v.id));
   const rec=this.pitcherRecord(),d=NightGame.reliefDecision(this.managerForSide(side),{role:current.role,pitches:rec.pitches,runs:rec.runs,stamina:current.stamina,inning:this.inning,total:this.totalInnings,lead,hasCloser:remaining.some(x=>x.v.role==='CP')});
   if(d.change&&remaining.length){
    const choice=remaining.find(x=>x.v.role===d.prefer)||remaining.find(x=>x.v.role!=='SP')||remaining[0];
    this.setPhase('aim');this.changePitcher(choice.i);
   }
  }
  p.live=p.mode==='focus'?!!p.id&&p.id===(this.defending?this.pitcher:this.batter).id:
   p.mode==='chance'&&!!danger&&(p.side==='both'||p.side===(this.defending?'pitch':'bat'));
  p.awaiting=p.mode==='manager';
  this.fastForward=this.autoDefense=this.autoBatting=!p.live&&!p.awaiting;
  this.manualRunning=p.manualRunning&&p.live;
  if(p.awaiting){this.setPhase('aim');this.notify();return true;}
  return false;
 }
 pennantCommand(command){
  const p=this.pennantPlan;
  if(!p||!p.awaiting||this.phase!=='aim'||this.paused)return false;
  if(!['cpu','bunt','steal','ibb','normal','in','double','deep','outfield-in'].includes(command))return false;
  if(command==='steal'&&!this.setStealIntent(true))return false;
  if(command==='bunt'&&(this.defending||this.outs>=2||!this.bases.some(Boolean)))return false;
  if(command==='ibb'&&!this.canIntentionalWalk)return false;
  if(DEFENSE_ALIGNMENTS.includes(command)){
   if(!this.defending)return false;
   p.previousDefense=this.defense;this.defense=command;
  }
  p.awaiting=false;p.command=command;
  this.autoBatting=this.autoDefense=this.fastForward=true;
  if(command==='ibb')return this.intentionalWalk(true);
  if(this.defending)this.cpuLateBench();else this.prepareCpuPitch();
  return true;
 }
 delegatePennantPA(){
  const p=this.pennantPlan;
  if(!p||!p.live||this.batFinished||!['aim','windup'].includes(this.phase))return false;
  p.live=false;this.manualRunning=false;this.autoBatting=this.autoDefense=this.fastForward=true;
  if(this.phase==='aim'&&!this.defending)this.prepareCpuPitch();
  return true;
 }
 stopPennantPlan(){
  const p=this.pennantPlan;
  if(!p)return;
  if(p.previousDefense)this.defense=p.previousDefense;
  this.manualRunning=p.manualRunning;delete this.pennantPlan;
 }
 prepare(){
  // Never start another plate appearance in a completed half.
  if(this.derby?.festival&&this.derby.festival.used>=this.derby.festival.total){this.finishDerbyTurn();return;}
  if(this.derby?.enhanced&&!this.derby.festival&&this.derby.mode!=='simulation'&&!this.derby.remaining){this.finishDerbyTurn();return;}
  if(this.inMatch&&this.outs>=this.outsNeeded){if(this.challenge)return;if(this.career?.continuous){this.advanceCareer();return;}this.changeHalf();return;}
  if(this.batFinished){this.advanceBattingIndex();this.batFinished=false;this.bunt=false;}
  this.field=null;this.hit=null;this.pitch=null;this._momongaRunCut=null;this._visualSteal=null;this.normalizeDefenseAlignments();this.runningDemo=false;this.next='pitch';this.emit('clear');if(this.variety){NightVariety.beforePitch(this);this._varietyResultSeen=false;this._varietyUndo=null;this._varietyReplay=null;}
  const fieldSide=this.side==='home'?'away':'home';this.remotePitching=!!this.remoteSide&&fieldSide===this.remoteSide;this.remoteBatter=!!this.remoteSide&&this.side===this.remoteSide;
  if(this.pennantPlan&&this.pennantHook())return;
  if(this.variety){
   this._varietyCpuReady=!this.defending&&!this.remotePitching;this.cpuShiftNow=false;
   if(this.remotePitching&&(!this.balls&&!this.strikes))this.cpuRelief();
   this.setPhase('aim');
   if(NightVariety.open(this,'pitch',{autoOnly:true}))return;
   this.notify();return;
  }
  if(this.defending){this.cpuLateBench();this.cpuShiftNow=false;if((this.autoDefense||this.spectate||this.fastForward)&&this.cpuWantsIBB()&&this.intentionalWalk(true))return;this.setPhase('aim');this.notify();return;}
  if(this.remotePitching){this.cpuShiftNow=false;if(!this.career?.continuous||!this.balls&&!this.strikes)this.cpuRelief();this.setPhase('aim');this.notify();return;}
  // Interactive batting gets a short setup window so the selected swing
  // style can be changed before the actual delivery animation begins.
  if(this.batStylePause&&!this.derby&&!this.variety&&!this.autoBatting&&!this.spectate&&!this.fastForward&&!this.umpireMode){
   this._batStyleReady=true;this.pitch=null;this.setPhase('aim');this.notify();return;
  }
  this.prepareCpuPitch();
 }
 prepareCpuPitch(){
  this._batStyleReady=false;
  const fieldSide=this.side==='home'?'away':'home';
  if(this.variety){this._varietyCpuReady=false;this.saveVarietyPitch();}
  if(this.derby){this.createPitch(TYPES[0],this.derby.festival?NightFestival.pitch(this.derby.festival):{x:this.gameRange(-.45,.45),y:this.gameRange(-.13,.36)});return;}
  if(!this.career?.continuous||!this.balls&&!this.strikes)this.cpuRelief();
  this.cpuLateDefense();
  const plan=this.cpuPitchPlan();
  const type=this.mode==='practice'&&this.practicePitch!=='random'?(TYPES.find(p=>p.id===this.practicePitch)||plan.type):plan.type;
  const target=this.isFixture||this.mode==='career-bat'
   ?plan.target:{x:this.gameRange(-.9,.9),y:this.gameRange(-.88,.88)};
  const challenge=this.regularPlay&&this.strikes===2&&this.pitchFatigue()<.72&&
   (this.lateGame||this.bases[1]||this.bases[2])&&this.gameDraw()<.28;
  this.createPitch(type,target,challenge);
  if(!this.balls&&!this.strikes){
   this.cpuShiftNow=this.gameDraw()<NightGame.managerTactics(this.managerForSide(fieldSide),this.managerContext()).shift;
   if(this.cpuAdvanced('field',fieldSide)){
    // Set alignment before contact from known past batted balls; never use this pitch's spray.
    const history=this.cpuScouting().filter(r=>Number.isFinite(r.spray)&&Math.abs(r.spray)>8);
    const right=history.filter(r=>r.spray>0).length;
    this.cpuShiftDirection=history.length>=3?(right/history.length>=.67?1:right/history.length<=.33?-1:0):0;
    this.cpuShiftNow=false;
   }
  }
  if(this.cpuWantsIBB())this.intentionalWalk(true);
 }
 windNow(){return NightGame.isIndoorPark(this.park)?0:((this.park.customSpec?.windMode==='fixed'?this.park.customSpec.windSpeed:this.wind??this.park.wind)||0)+(this.weather==='rain'?-1.2:0);}
 windVector(){if(this.derby?.festival&&NightFestival.special(this.derby.festival)==='wind')return {x:8,y:3};const s=this.park.customSpec;if(s?.windMode==='fixed'&&!NightGame.isIndoorPark(this.park)){const a=s.windDirection*Math.PI/180;return {x:Math.sin(a)*s.windSpeed,y:Math.cos(a)*s.windSpeed+(this.weather==='rain'?-1.2:0)};}return this.windNow();}
 pitchFatigue(){
  if(this.realBoard)return 0;
  if(this.regularPlay)return this.fatigueFor(this.pitcher);
  const record=this.pitchingStats[this.pitcher.id],workload=record?.workload??(record?.pitches??0)*1.65;
  const cumulative=clamp(workload*.84/Math.max(35,this.pitcher.stamina),0,1);
  if(this.defending)return clamp(1-this.stamina/100,0,1);
  return cumulative;
 }
 situationalControl(show=false){
  const base=globalThis.NightEffects26?.control(this,show)??this.pitcher.control;
  return globalThis.NightHistorySkills?.control(this,base,show)??base;
 }
 cpuPitchPlan(){
  const p=this.pitcher,skill=this.cpuSkill('pitch',this.side==='home'?'away':'home')??0,control=clamp(this.situationalControl()+this.conditionFor(p)*3-this.commandPenalty(),10,99),b=this.activeBatter,recent=this.pitchTrace.filter(x=>x.pitcherId===p.id).slice(-3),two=this.strikes===2,behind=this.balls>this.strikes;
  const read=this.mode==='career-bat'?this.career.opponentPlan:null;
  const advanced=this.cpuAdvanced('pitch',this.side==='home'?'away':'home'),scout=advanced||this.regularPlay?this.cpuScouting(b):[],Q=globalThis.NightMatchQuality,qualityCpu=Q?.regularCpu(this);
  const plate=(this.atBatPitches||[]).slice(-4),history=plate.length?plate:recent;
  const discipline=NightGame.cpuDiscipline(b).walk,risp=!!(this.bases[1]||this.bases[2]);
  const lateClose=(this.regularPlay?this.lateGame:this.inning>=Math.max(3,this.totalInnings-2))&&Math.abs(this.homeScore-this.awayScore)<=2;
  const tactics={balls:this.balls,strikes:this.strikes,recent:history,power:b.power,discipline,risp,lateClose,control};
  const counter=(read?.byPitcher?.[p.id]??(read?.byPitcher?0:read?.inner??0))>=2;
  const pitcherStyle=this.mode==='career-bat'?Number(p.id.charCodeAt(p.id.length-1))%3:-1;
  let weighted=p.pitches.map(id=>{
   const detail=p.pitchDetails?.[id]||{};
   let weight=Number.isFinite(detail.usage)?Math.max(.1,detail.usage):id==='fast'?3:1.4;
   if(two&&['fork','split','slider','vslider','curve','change'].includes(id))weight*=1.6;
   if(behind&&id==='fast')weight*=1.6;
   weight*=NightGame.cpuPitchWeight(id,tactics);if(this.regularPlay)weight*=pitchReadWeight(scout,id);if(advanced)weight*=NightGame.cpuWeakness(scout,id);if(qualityCpu)weight*=Q.pitchAdjustment(scout,id);if(history.at(-1)?.id===id)weight*=clamp(1-skill*.28,.6,1.2);
   if(b.power>=85&&id==='fast')weight*=.85;
   if(counter)weight*=id==='fast'?.66:1.35;
   if(pitcherStyle===0&&id==='fast')weight*=1.4;
   if(pitcherStyle===1&&['sinker','fork','change'].includes(id))weight*=1.5;
   if(pitcherStyle===2&&['slider','cutter','curve'].includes(id))weight*=1.45;
   return {type:TYPES.find(t=>t.id===id),weight};
  }).filter(x=>x.type);
  const fx=globalThis.NightEffects26;
  if(fx)weighted=fx.weights(this,weighted,history);
  // No-breaking variant rule: both pitchers throw fastballs only. The
  // user's own pitch selection is forced the same way in throwPitch().
  if(this.variantRules?.noBreaking)weighted=[{type:TYPES[0],weight:1}];
  let draw=this.gameDraw()*weighted.reduce((n,x)=>n+x.weight,0),choice=weighted.at(-1);
  for(const x of weighted){draw-=x.weight;if(draw<=0){choice=x;break;}}
  const type=choice?.type||TYPES[0],wasteBase=clamp(.42-(discipline-.085)*1.5-(lateClose&&this.bases.every(Boolean)?.12:0),.16,.50);
  const waste=two&&this.balls<3&&this.gameDraw()<(fx?.pitchAim(this,wasteBase,true)??wasteBase);
  const fatigue=this.pitchFatigue(),lostCommand=this.regularPlay?fatigueProfile(fatigue).commandLoss:fatigue*fatigue;
  const baseline=this.balls===3?.86:behind?.78:two?.58:.70;
  const attack=clamp(baseline+(control-70)*.004-lostCommand*.19,.33,.95);
  const strike=!waste&&this.gameDraw()<(fx?.pitchAim(this,attack,false)??attack);
  const handed=this.battingHand==='L'?-1:1,outside=handed;
  let x=(this.gameDraw()<(counter?.86:pitcherStyle===0?.49:.68)?outside:-outside)*this.gameRange(.48,.9),y=this.gameRange(-.85,.85);
  const last=history.at(-1);if(last&&this.gameDraw()<clamp(.56+skill*.25,.35,.88)){if(Math.abs(last.x)>.42&&Math.sign(x)===Math.sign(last.x))x=-x;if(Math.abs(last.y)>.40&&Math.sign(y)===Math.sign(last.y))y=-y;}
  if(skill>0&&strike&&this.gameDraw()<skill*.45){x=Math.sign(x)*this.gameRange(.74,.99);y=(y<0?-1:1)*this.gameRange(.40,.85);}
  if(counter&&type.id!=='fast')y=Math.max(.18,y);
  if(two&&['fork','split','change','vslider','curve'].includes(type.id))y=this.gameRange(.5,.93);
  // Reuse previous difficult courses probabilistically, while retaining a
  // pitcher's repertoire, count tactics, and fatigue-dependent scatter.
  if((advanced||this.regularPlay&&scout.length>=4)&&strike&&this.gameDraw()<(this.regularPlay?(advanced?.54:.32):.42)){
   const weak=scout.filter(r=>r.id===type.id&&['miss','foul','strike'].includes(r.result)&&Math.max(Math.abs(r.x),Math.abs(r.y))<=1.06);
   if(weak.length>=2){const candidates=weak.slice(-8).sort((a,b)=>weak.filter(q=>Math.hypot(q.x-b.x,q.y-b.y)<.42).length-weak.filter(q=>Math.hypot(q.x-a.x,q.y-a.y)<.42).length);const r=candidates[Math.floor(this.gameDraw()*Math.min(3,candidates.length))];x=clamp(r.x+this.gameRange(-.16,.16),-.99,.99);y=clamp(r.y+this.gameRange(-.16,.16),-.99,.99);}
  }
  if(qualityCpu&&strike&&Q.courseAdjustment(scout,type.id,x,y)<-.12){const alternatives=[[-x,y],[x,-y],[-x,-y]].sort((a,b)=>Q.courseAdjustment(scout,type.id,b[0],b[1])-Q.courseAdjustment(scout,type.id,a[0],a[1]));const best=alternatives[0];if(Q.courseAdjustment(scout,type.id,best[0],best[1])>Q.courseAdjustment(scout,type.id,x,y)+.12){x=best[0];y=best[1];}}
  if(!strike){if(['fork','split','change','vslider','curve'].includes(type.id))y=this.gameRange(1.14,1.51)+lostCommand*.16;else x=outside*(this.gameRange(1.14,1.53)+lostCommand*.16);}
  // Control scatter (v184, direct user request: "make the ball miss
  // by more, depending on control"). Two-part shape, mirroring
  // throwPitch(): at control 70+ the long-standing precision is kept
  // exactly (an S-grade arm scatters ~0.6 cm, so the screenshot's
  // S-control pitcher stays a surgeon), while below 70 the aim error
  // grows on a second, steeper slope, and below 65 a wild chance can
  // shove the target clear out of the zone on one axis — a wild arm
  // now visibly cannot find the zone, instead of every arm spraying
  // the same token amount. Fatigue (lostCommand) feeds both parts.
  const error=(.025+(100-control)*.0045+Math.max(0,70-control)*.004+lostCommand*.25)*clamp(1-skill*.30,.60,1.20);
  const target={x:x+this.gameRange(-error,error),y:y+this.gameRange(-error,error)};
  const wildChance=(clamp((65-control)*.0035,0,.12)+lostCommand*.08)*clamp(1-skill*.24,.65,1.2);
  if(this.gameDraw()<wildChance){
   const axis=Math.abs(target.x)>Math.abs(target.y)?'x':'y';
   const sign=Math.sign(target[axis])||(this.gameDraw()<.5?-1:1);
   target[axis]=sign*this.gameRange(1.19,1.52);
  }
  return {type,target};
 }

 toggleEffort(){
  if(!this.regularPlay||!this.defending||this.phase!=='aim'||this.paused||this.autoDefense||this.startBlocked||this._mirrorThrew||this._mirrorIbbPending||this.remainingFor(this.pitcher)===0)return false;
  this.effortPitcher=this.pitcher.id;this.effortPlate=this.plateAppearanceKey;
  this.maxEffort=!this.maxEffort;
  return true;
 }
 createPitch(type,target,requestEffort=false,release=null){
  if(this.variety)this.variety.halfStarted=true;
  if(this.bases[1]||this.bases[2])this.atBatRisp=true;
  if(this.derby||this.variety?.effects.straight)type=TYPES[0];
  const effort=this.regularPlay&&requestEffort===true&&this.remainingFor(this.pitcher)>0;
  this.maxEffort=false;
  // Count actual deliveries only. A called-off windup never costs command.
  // A centred release offsets fatigue on this pitch only. It never
  // refunds workload or resets the consecutive maximum-effort counter.
  const nice=release?.grade==='nice',deliveryFatigue=this.regularPlay?this.pitchFatigue()*(nice ? .4 : 1):0;
  const repeats=effort?Math.min(3,this.pitchingLine(this.pitcher)?.effortStreak||0):0;
  if(repeats){
   const scatter=repeats*(.075+.035*deliveryFatigue)*(nice ? .35 : 1);
   target={...target,x:target.x+this.gameRange(-scatter,scatter),y:target.y+this.gameRange(-scatter,scatter)};
  }
  const boostKmh=effort?3:0;
  const mistake=this.regularPlay?NightGame.commandOutcome(target,type.id,this.situationalControl(true)-this.commandPenalty(),deliveryFatigue,nice?1:this.gameDraw()/(release?.scale??1)):null;
  if(mistake?.kind)target={x:mistake.x,y:mistake.y};
  const base={casual:1150,standard:900,pro:760}[this.difficulty],pitcher=this.pitcher,spec=NightGame.pitchSpec(pitcher,type.id),pitchAdj=this.side===this.userSide&&!this.mirror?this.customAdj('pitch'):0;
  const observedMax=pitcher.pitchDetails?.[type.id]?.measuredMax??(type.id==='fast'?pitcher.velocityEvidence?.fastMax:undefined);
  const boost=clamp(pitchAdj*.35,-3,2);
  const ceiling=Math.min(165,Number.isFinite(observedMax)?observedMax:spec.speed+(type.id==='fast'?3:2)+Math.max(0,boost));
  const velocity=this.realBoard?spec.speed:this.derby?150:Math.round(Math.max(50,Math.min(ceiling,spec.speed+boost+boostKmh-(release?.grade==="wild"?5:release?.grade==="miss"?2:0)+this.gameRange(-1.6,1.6)-Math.round(this.regularPlay?fatigueProfile(deliveryFatigue).velocityLoss:Math.pow(this.pitchFatigue(),2)*6))));
  // Preserve the previous perceptual pace without inflating radar readings.
  const flightSpeed=this.derby?150:NightGame.stretchPitchSpeed(velocity);
  const flightPace=1+Math.max(0,flightSpeed-135)*.016;
  this.pitch={labCount:[this.balls,this.strikes],...spec,...NightGame.delivery(pitcher,this.inMatch&&this.bases.some(Boolean),!!this.derby),throwHand:pitcher.hand==='L'?'L':'R',bx:spec.bx*(pitcher.hand==='L'?-1:1)*(1+pitchAdj*.015),by:spec.by*(1+pitchAdj*.015),spinRpm:Math.round((spec.spinRpm||0)*(1+pitchAdj*.01)),targetX:target.x,targetY:target.y,isStrike:Math.abs(target.x)<=1.06&&Math.abs(target.y)<=1.06,speed:velocity,duration:base*148/(flightSpeed*flightPace),progress:0,swung:false,cpuActed:false};
  if(this.regularPlay){
   this.pitch.tunnel=type.id!=='knuckle';
   if(globalThis.NightEffects26?.enabled(this))this.pitch.runnersAtStart=this.bases.some(Boolean);
   if(release){
    this.pitch.releaseGrade=release.grade;
    this.pitch.releasePosition=release.position;
    this.pitch.releaseWidth=release.halfWidth;this.pitch.releaseGold=release.gold;
   }
   this.pitch.maxEffort=effort;this.pitch.effortRepeats=repeats;
   const factor=fatigueProfile(deliveryFatigue).breakScale*(effort?1.085:1);this.pitch.bx*=factor;this.pitch.by*=factor;this.pitch.spinRpm=Math.round((this.pitch.spinRpm||0)*factor);}
  if(this.regularPlay){const rhythm=NightGame.deliveryRhythm(pitcher,this.pitch.fromSet);this.pitch.deliveryRhythm=rhythm.kind;this.pitch.windupMs=rhythm.ms;this.pitch.deliveryLeg=rhythm.leg;if(mistake?.kind){this.pitch.commandMiss=mistake.kind;this.pitch.bx*=mistake.breakScale;this.pitch.by*=mistake.breakScale;this.pitch.spinRpm=Math.round((this.pitch.spinRpm||0)*(mistake.kind==='hang'?.72:1));}}
  if(this.realBoard){this.pitch.speed=spec.speed;this.pitch.releaseX=0;this.pitch.releaseY=0;this.pitch.windupMs=650;}
  const pitcherPerks=pitcher.careerPerks||{};
  if(this.career&&this.defending&&this.strikes===2&&type.id!=='fast'&&pitcherPerks.closer){
   this.pitch.bx*=1+pitcherPerks.closer*.12;
   this.pitch.by*=1+pitcherPerks.closer*.12;
  }
  const mastery=this.masteryFor(pitcher.id,type.id);
  if(mastery>0){const m=1+mastery*.0025;this.pitch.bx*=m;this.pitch.by*=m;this.pitch.spinRpm=Math.round((this.pitch.spinRpm||0)*m);}
  if(this.qualityMatch)this.pitch.curve383=NightGame.pitchCurve383(this.pitch,pitcher);
  if((this.defending||this.autoBatting||this.umpireMode)&&!this.remoteBatter){
   const repeated=this.career?.opponentPlan?.repeat===type.id;
   const recent=(this.atBatPitches||[]).slice(-4),advanced=this.cpuAdvanced('bat');
   const learned=advanced?(this.pitchMemory?.[this.batter.id]?.recent||[]).slice(-6):[];
   const repeat=recent.filter(p=>p.id===type.id).length+(advanced?Math.min(2,learned.filter(id=>id===type.id).length*.35):0),locationRepeat=recent.filter(p=>Math.hypot(p.x-target.x,p.y-target.y)<.4).length;
   // Read more pitches early, protect with two strikes, and punish repetition.
   const contact=this.matchup().contact,profile=NightGame.cpuDiscipline(this.batter),kRate=profile.strikeout,edge=Math.max(Math.abs(target.x),Math.abs(target.y));
   const breakAmount=Math.hypot(this.pitch.bx,this.pitch.by),opponentSkill=this.cpuSkill('bat');
   const Q=globalThis.NightMatchQuality,batTactics=Q?.regularCpu(this)&&this.side===this.opponentSide?Q.situationalBat(this.managerContext()):null;
   const swingRoll=this.gameDraw(),swingBase=clamp(NightGame.cpuSwingOdds({balls:this.balls,strikes:this.strikes,edge,isStrike:this.pitch.isStrike,walk:profile.walk,contact,repeat,locationRepeat,breakAmount,skill:opponentSkill})-(batTactics?.selective??0)*(this.pitch.isStrike?.4:1),0,1);
   const tactics=NightGame.managerTactics(this.managerForSide(this.side),this.managerContext());
   this.pitch.cpuBunt=!this.realBoard&&this.inMatch&&edge<1.18&&this.gameDraw()<tactics.bunt;if(!this.defending&&this.pennantPlan?.command==='bunt')this.pitch.cpuBunt=edge<1.18&&this.strikes<2;
   if(!this.defending&&this.pennantPlan?.command==='steal'&&this.steal){this.pitch.cpuBunt=false;this.pitch.cpuSwing=false;}
   const fx=globalThis.NightEffects26,plan=fx?.cpuBat(this,swingBase,edge);
   if(!this.pitch.cpuBunt&&this.pitch.cpuSwing!==false)this.pitch.cpuSwing=swingRoll<(plan?.swing??swingBase);
   else this.pitch.cpuSwing=false;
   const skill=opponentSkill==null?{casual:.09,standard:0,pro:-.07}[this.difficulty]-this.customAdj('bat')*.01:0;
   let error=clamp(.35+(80-contact)*.004+(kRate-.16)*.75+skill+.17*Math.hypot(this.pitch.bx,this.pitch.by)+Math.max(0,velocity-145)*.004-.05*repeat-.025*locationRepeat-(repeated?(this.career.scouted?.025:.085):0),.17,.88);
   if(opponentSkill!=null)error=clamp(error*(1-opponentSkill*.47),.075,.95);
   const xError=this.gameRange(-error,error),yError=this.gameRange(-error,error);
   this.pitch.cpuAim={x:target.x+xError-this.pitch.bx*.16,y:target.y+(plan?.ground?fx.intent(yError,error,plan.ground):yError)-this.pitch.by*.12+(batTactics?.contactBias??0)};
   let timingSpread=Math.max(.05,.11+Math.max(0,kRate-.14)*.3+breakAmount*.04+Math.max(0,velocity-145)*.002-this.customAdj('bat')*.004-Math.min(.025,repeat*.008));
   if(opponentSkill!=null)timingSpread*=clamp(1-opponentSkill*.42,.45,1.25);
   timingSpread*=plan?.spread??1;
   const timingSample=this.gameRange(-timingSpread,timingSpread);
   this.pitch.cpuTime=1+(plan?.pull?fx.intent(timingSample,timingSpread,plan.pull):timingSample)+(this.gameDraw()<clamp(.22*(1-(opponentSkill??0)*.65),.035,.33)?this.gameRange(-.17,.17):0);
   this.pitchHistory.push({id:type.id,x:target.x,y:target.y});if(this.pitchHistory.length>12)this.pitchHistory.shift();
  }
  if(!this.realBoard&&this.inMatch&&this.defending&&!this.steal&&!this.remoteBatter){
   const from=this.bases[1]&&!this.bases[2]?2:this.bases[0]&&!this.bases[1]?1:0;
   if(from){const runner=this.lineups[this.side].find(p=>p.id===this.baseIds[from-1]);if(runner){const tactics=NightGame.managerTactics(this.managerForSide(this.side),{...this.managerContext(),run:runner.run});const stealBase=clamp(tactics.steal*(1+this.customAdj('run')*.035+(this.cpuSkill('run')??0)*.38),0,.28);
    if(this.gameDraw()<Math.min(.28,globalThis.NightEffects26?.steal(this,runner,from,stealBase)??stealBase)){this.steal=true;this.stealTiming=0;}}}
  }
  if(!this.realBoard&&!this.derby&&!this.variety&&this.inMatch){
   this.pitch.bounceAt=NightGame.pitchBounceAt(this.pitch);
   // CPU batters react to genuinely dangerous inside pitches instead of chasing them.
   if(this.pitchBodyRisk()>.08){this.pitch.cpuSwing=false;this.pitch.cpuBunt=false;}
  }
  this.setPhase('windup');this.emit('clear');this.notify();
 }
 cpuWantsIBB(){
  if(this.defending&&this.pennantPlan?.mode==='manager'||this.realBoard||!this.isFixture||this.career||this.batFinished||this.remotePitching||this.balls||this.strikes||this.outs>=this.outsNeeded)return false;
  const fieldSide=this.side==='home'?'away':'home';
  return this.gameDraw()<NightGame.managerTactics(this.managerForSide(fieldSide),this.managerContext()).ibb;
 }

 // Crowd excitement 0..1 from the game situation: later innings, a close
 // score, runners in scoring position and a final-inning comeback chance
 // all raise it. app.js feeds it to the stadium audio bed and cheers.
 masteryFor(pitcherId,typeId){const v=this.mastery?.[pitcherId]?.[typeId];return Number.isFinite(v)?clamp(v,0,100):0;}
 crowdExcitement(){
  if(this.derby)return this.derby.enhanced?clamp(.45+this.derby.streak*.09+(this.derby.pendingFinish?.25:0)+(this.derby.remaining<15000?.15:0),0,1):.3;
  const total=Math.max(1,this.totalInnings);
  const late=clamp((this.inning-1)/Math.max(1,total-1),0,1);
  const diff=Math.abs(this.homeScore-this.awayScore);
  const close=diff===0?1:diff===1?.82:diff===2?.55:diff<=4?.28:.08;
  const runners=(this.bases[1]||this.bases[2])?.5:this.bases[0]?.22:0;
  const finalChance=this.half==='bottom'&&this.inning>=total&&this.homeScore<=this.awayScore&&diff<=3?.3:0;
  return clamp(late*.3+close*.35+runners*.25+finalChance,0,1);
 }
 // A plate-appearance key also changes after a pitchless intentional walk.
 get plateAppearanceKey(){return [this.inning,this.half,this.batter?.id,this.box?.[this.batter?.id]?.pa||0].join('/');}
 get stealAvailable(){return !this.variety?.effects.solo&&!this.realBoard&&this.inMatch&&!this.batFinished&&!this.umpireMode&&!this.spectate&&!this.autoBatting&&this.outs<this.outsNeeded&&['aim','windup','pitch'].includes(this.phase)&&
  (this.bases[0]&&!this.bases[1]&&!!this.baseIds[0]||this.bases[1]&&!this.bases[2]&&!!this.baseIds[1]);}
 setStealIntent(on,remote=false){
  if(this.paused||!this.stealAvailable||(remote?!this.remoteBatter:this.defending))return false;
  if(this.mirror)return !!this.mirrorSend?.({t:'steal',on:!!on,phase:this.phase,atBat:this.plateAppearanceKey});
  this.steal=!!on;this.stealTiming=on&&this.phase==='pitch'?clamp(this.pitch?.progress??0,0,1.2):0;
  return true;
 }
 runnerLeadMeters(base){
  if(!this.regularPlay||!this.bases[base-1]||!this.baseIds[base-1])return 0;
  const p=this.lineups[this.side].find(p=>p.id===this.baseIds[base-1]);
  if(!p)return 0;
  return clamp(runnerReadProfile(p.run,this.conditionFor(p)).lead,1.15,3.4);
 }
 get canIntentionalWalk(){
  return !this.realBoard&&this.inMatch&&!this.batFinished&&!this.paused&&!this.broadcastIntro&&this.defending&&this.phase==='aim'&&this.outs<this.outsNeeded&&
   !this.umpireMode&&!this.autoDefense&&!this.spectate&&!this.fastForward&&!(this.mirror&&(this._mirrorThrew||this._mirrorIbbPending));
 }
 intentionalWalk(internal=false,remote=false){
  if(this.realBoard)return false;
  if(this.umpireMode&&!internal)return false;
  if(!this.inMatch||this.batFinished||this.outs>=this.outsNeeded||this.paused)return false;
  if(!internal&&(remote?(!this.remotePitching||this.phase!=='aim'||this.broadcastIntro):!this.canIntentionalWalk))return false;
  if(this.mirror){
   if(internal||remote||!this.mirrorSend?.({t:'pitch-decision',ibb:true,atBat:this.plateAppearanceKey}))return false;
   this._mirrorThrew=true;this._mirrorIbbPending=true;return true;
  }
  if(this.variety){this.saveVarietyPitch();this.variety.halfStarted=true;}
  const before=this.battingScore;
  this.walk();this.endAtBat('walk',this.battingScore-before);this.resetCount();
  this.message('INTENTIONAL WALK','申告敬遠','勝負を避けて一塁を埋めた');this.checkEnd();this.setPhase('result');this.notify();
  return true;
 }
 // Position-dependent HBP. Coordinates are catcher-facing, positive X for a left-handed batter.
 static hbpRisk(x,y,hand,control=70,fatigue=0){
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(y)>1.24)return 0;
  const inside=x*(hand==='L'?1:-1);
  if(inside<1.27)return 0;
  const depth=clamp((inside-1.27)/.53,0,1),height=clamp(1-Math.max(0,Math.abs(y)-.72)*1.15,.25,1);
  return clamp((.045+.43*depth*depth)*height*(1+(70-control)*.004+clamp(fatigue,0,1)*.24),0,.52);
 }
 pitchBodyRisk(){
  const p=this.pitch;if(!p||p.isStrike||p.bounceAt||!this.inMatch||this.realBoard||this.derby||this.umpireMode||this.variety||!Number.isFinite(p.targetX)||!Number.isFinite(p.targetY))return 0;
  const end=this.pitchAt(1);
  return NightGame.hbpRisk(end.x,end.y,this.battingHand,this.pitcher.control??70,this.pitchFatigue());
 }
 rollHbp(){
  const p=this.pitch;
  if(!p||this.mirror||this.batFinished||p.swung||p.hbpChecked)return false;
  p.hbpChecked=true;
  const chance=this.pitchBodyRisk();if(chance<=0)return false;
  p.avoidBatter=true;
  if(this.gameDraw()>=chance)return false;
  p.hitBatter=true;p.loosePitch=null;
  this.completePitch('hbp');
  this.emit('sound','hbp');this.characterVoice('gue');
  const before=this.battingScore;
  this.walk();this.endAtBat('hbp',this.battingScore-before);this.resetCount();
  this.message('HIT BY PITCH','死球','打者は一塁へ');this.checkEnd();this.setPhase('result');this.notify();
  return true;
 }
 // Dirt contact occurs before the plate only for exceptionally low pitches.
 static pitchBounceAt(p){
  if(!p||p.isStrike||!Number.isFinite(p.targetY)||p.targetY<(p.by>.45?1.43:1.65))return null;
  return clamp(.94-Math.max(0,p.targetY-1.43)*.10,.82,.94);
 }
 pitchVisualHeight(u){
  const p=this.pitch,q=this.pitchAt(u),raw=2.10-.85*u-q.y*.62,b=p?.bounceAt;
  if(!b)return p?.curve383?.v===383?Math.max(.037,raw):raw;
  if(u<=b){const t=clamp((u-b+.20)/.20,0,1);return Math.max(.037,raw*(1-t*t)+.037*t*t);}
  const t=clamp((u-b)/Math.max(.06,1-b),0,1),end=Math.max(.13,1.25-p.targetY*.62);
  return Math.max(.037,.037+(end-.037)*t+Math.sin(Math.PI*t)*.11-(u>1?(u-1)*.18:0));
 }
 pitchBounceSound(u){
  const p=this.pitch;if(!p?.bounceAt||p.bounceSound||u<p.bounceAt)return false;
  p.bounceSound=true;this.emit('sound','pitch-bounce');return true;
 }
 pitchReaction(){
  const p=this.pitch;if(!p||this.realBoard||this.derby||this.variety||this.replayView||p.swung&&this.phase!=='result')return null;
  const inside=this.battingHand==='L'?1:-1;
  if(this.phase==='pitch'&&!p.swung&&this.pitchBodyRisk()>0){
   const t=clamp((p.progress-.77)/.23,0,1);return {kind:'avoid',weight:t*t*(3-2*t),inside};
  }
  if(this.phase!=='result')return null;
  const kind=p.hitBatter?'hbp':p.avoidBatter?'avoid':p.resultKind==='miss'?(p.swung?'miss':'called'):p.resultKind==='ball'&&Math.max(Math.abs(p.targetX||0),Math.abs(p.targetY||0))<=1.22?'close':null;
  if(!kind)return null;
  const t=clamp(this.phaseTime/(kind==='hbp'?1050:680),0,1),weight=kind==='hbp'||kind==='avoid'?Math.max(0,1-t*t):Math.sin(Math.PI*t);
  return {kind,weight,inside};
 }
 loosePitchRoll(){
  if(this.realBoard||!this.inMatch||this.challenge||this.variety?.effects.solo||this.batFinished||this.outs>=this.outsNeeded||this.next==='half'||!this.bases.some(Boolean))return null;
  const catcher=this.fielder('C'),rainMul=this.weather==='rain'?1.6:1;
  const bounced=!!this.pitch?.bounceAt;
  const wp=clamp((70-(this.pitcher.control||70))*.002*rainMul,0,.05)+(bounced?clamp((.065+(85-(catcher.field||70))*.0015+(80-(this.pitcher.control||70))*.0009)*rainMul,.035,.18):0),pb=clamp((70-(catcher.field||70))*.0020*rainMul,0,.045);
  if(wp+pb<=0)return null;
  const roll=this.gameDraw();return roll<wp+pb?(roll<wp?'wild-pitch':'passed-ball'):null;
 }
 rollWildPitch(notify=true){
  const kind=this.pitch&&Object.hasOwn(this.pitch,'loosePitch')?this.pitch.loosePitch:this.loosePitchRoll();
  return kind?this.startLoosePitch(kind):false;
 }
 startLoosePitch(kind){
  const fielders=this.liveFielders(),catcher=fielders.findIndex(p=>p.name==='C');
  if(catcher<0)return false;
  const p=fielders[catcher],stealing=this.steal;this.steal=false;
  const runners=[];
  for(let i=0;i<3;i++)if(this.bases[i]&&this.baseIds[i]){
   const start=i+1,id=this.baseIds[i],pos=this.baseCoords[start];
   runners.push({id,start,progress:start,base:start,furthest:start,x:pos.x,y:pos.y,batter:false,
    speed:RUNNER_SPEED(this.runnerRating(this.lineups[this.side].find(p=>p.id===id))),autoTarget:start,command:start,waiting:true,out:false,scored:false,needsTag:false,chargedPitcherId:this.basePitcherIds[i]||this.pitcher.id,touchedAt:{[start]:0}});
  }
  if(this.variety){const legs=this.baseCoords.slice(0,4).map((b,i)=>dist(b,this.baseCoords[i+1]));for(const r of runners)r.legLengths=legs;}
  if(stealing){const r=runners.find(r=>r.start===2&&!this.bases[2])||runners.find(r=>r.start===1&&!this.bases[1]);if(r){r.progress+=.18;r.command=r.start+1;r.waiting=false;this.projectRunner(r);}}
  const ball={x:p.x,y:p.y-.5,z:.65,vx:this.gameRange(-4.2,4.2),vy:-this.gameRange(12,17),vz:-1.5,bounces:0,physicsV302:true,realGround:true,wetField:this.weather==='rain'};
  this.playEvents=[];
  this.field={ball,landing:{x:ball.x+ball.vx,y:ball.y-8},fielders,chaser:catcher,elapsed:0,foul:false,fairStatus:'fair',cpu:this.defending,trail:[],runners,characterSecondBefore:this.baseIds[1],characterThirdBefore:this.baseIds[2],outsAtContact:this.outs,throw:null,resolved:false,outcome:null,maxTravel:0,landingTime:.5,batterName:this.batter.name,trajectory:'ground',pitchLoose:kind,looseBall:'pitch',wallHit:false,
   manual:{userControlled:this.runnersCommanded(),selection:runners.map(r=>r.id),secured:false,holder:null,bag:null,initialBases:this.bases.slice(),initialIds:this.baseIds.slice(),outs:[],lastOut:null,fly:false,recovery:0}};
  p.recoverAt=.28;
  this.hit={distance:0,kind:'live',exitKmh:0,launchAngle:0,sprayAngle:0};
  this.setPhase('field');this.message(kind==='wild-pitch'?'WILD PITCH':'PASSED BALL',kind==='wild-pitch'?'暴投':'捕逸','ボールが後方にそれた');
  this.emit('field',this.field);this.notify();return true;
 }
 finishLoosePitch(){
  const f=this.field,m=f.manual;
  const eligible=this.manualRuns(),needed=this.runsToEndGame;
  const walkoff=this.manualWalkoffReady(),scorers=walkoff?this.winningScorers(eligible,needed).scorers:eligible;
  this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];
  for(const r of f.runners){
   if(!r.out&&!r.scored&&r.base>0&&r.base<4){this.bases[r.base-1]=true;this.baseIds[r.base-1]=r.id;this.basePitcherIds[r.base-1]=r.chargedPitcherId;}
   r.running=false;r.target=r.progress;
  }
  for(const r of scorers)this.run(r.id,r.chargedPitcherId);
  if(f.pitchLoose==='wild-pitch')this.pitcherRecord().wp=(this.pitcherRecord().wp||0)+1;
  else{const id=this.fielder('C').id;if(this.box[id])this.box[id].pb=(this.box[id].pb||0)+1;}
  f.resolved=true;f.outcome=f.pitchLoose;this.hit.kind=f.pitchLoose;
  this.checkEnd();
  this.message(f.pitchLoose==='wild-pitch'?'WILD PITCH':'PASSED BALL',f.pitchLoose==='wild-pitch'?'暴投':'捕逸',scorers.length?scorers.length+'点':m.outs.length?'走者アウト':'プレー終了');
  this.characterFieldResult(...(m.outs.length?['out']:[]));
  this.setPhase('result');this.emit('hit',this.hit);this.notify();
 }
 resolveSteal(notify=true){
  if(!this.steal||!this.inMatch||this.variety?.effects.solo)return;this.steal=false;
  if(this.outs>=this.outsNeeded||this.batFinished)return;
  const from=this.bases[1]&&!this.bases[2]?2:this.bases[0]&&!this.bases[1]?1:0;
  if(!from)return;
  // A base flag without a runner id is an inconsistent state: drop the steal
  // instead of moving a phantom runner (bases[from]=true with a null id),
  // which corrupts base state for every later play of the game.
  const runnerId=this.baseIds[from-1];if(!runnerId)return;
  const runner=this.lineups?.[this.side]?.find(p=>p.id===runnerId);
  if(!runner)return;
  const catcher=this.fielder('C');
  // v129 steal rebalance: the old line (.58 base, run-arm slope .008) left
  // even fast runners below break-even against a typical catcher (arm 81,
  // ~148 km/h pitch: run 50 -> ~28%, 80 -> ~47%, 95 -> ~59% over N=300
  // paired-seed attempts). Anchor the curve at run 70 / arm 70 / 140 km/h,
  // flatten the runner slope so speed still matters without deciding alone,
  // and keep the catcher-arm and pitch-speed terms working against the
  // runner: the same matchup now measures roughly 50 -> 60%, 65 -> 66%,
  // 80 -> 73%, 95 -> 80% (real-baseball success sits near 70%).
  const chance=this.regularPlay?stealReadProfile(runner.run??65,this.conditionFor(runner),0,this.stealTiming??0,catcher?.arm??70,catcher?.field??70,this.pitch?.speed??140,this.pitch?.duration??900,this.pitcher.hand==='L').chance:clamp(.77-(this.variety?.effects.far&&from===1?.20:0)+((runner?.run??60)-70)*.0045-((catcher?.arm??70)-70)*.007-((this.pitch?.speed??140)-140)*.0008,.30,.92);
  const id=this.baseIds[from-1],pid=this.basePitcherIds[from-1];
  this.bases[from-1]=false;this.baseIds[from-1]=null;this.basePitcherIds[from-1]=null;
  const jump=from===1?globalThis.NightHistorySkills?.bonus(this,runner,'T06')||0:0;
  if(this.gameDraw()<(jump?Math.min(.97,chance+jump):chance)){
   this.bases[from]=true;this.baseIds[from]=id;this.basePitcherIds[from]=pid;
   if(from===1)this.characterSecondBase(null);
   else if(from===2)this.miichanPinch();
   if(this.regularPlay)this._visualSteal={safe:true,side:this.side,playerId:id,name:runner.name,base:from+1,inning:this.inning,half:this.half,seen:false};
   this.message('STEAL','盗塁成功',`${runner?.name||'走者'}が${from+1}塁へ`);
  }else{
   this.addOut('caughtstealing',catcher?.id);
   if(this.regularPlay)this._visualSteal={safe:false,side:this.side,playerId:id,name:runner.name,base:from+1,inning:this.inning,half:this.half,seen:false};
   this.message('STEAL OUT','盗塁失敗',`${runner?.name||'走者'}はタッチアウト · ${this.outs}アウト`,'out');
  }
  if(notify)this.notify();
 }
 setAutoDefense(active){
  if(this.umpireMode)return false;
  if(!this.isFixture||!this.defending||this.phase==='ended'||this.paused)return false;
  this.autoDefense=!!active;this.touch=null;this.notify();return true;
 }
 autoPitch(){
  if(!(this.autoDefense||this.umpireMode)||!this.defending||this.phase!=='aim')return false;
  const plan=this.cpuPitchPlan();this.pitchType=plan.type.id;this.cursor=plan.target;return this.throwPitch(plan.target);
 }

 deliveryTarget(control,lostCommand,release){
  const nice=release?.grade==='nice',scale=release?.scale??1;
  const error=(.03+(100-control)*.006+Math.max(0,70-control)*.004+lostCommand*(nice ? .08 : .4))*scale;
  const target={x:this.cursor.x+this.gameRange(-error,error),y:this.cursor.y+this.gameRange(-error,error)};
  if(release?.grade==='wild'&&this.gameDraw()<.55)return {x:target.x*.32,y:target.y*.32};
  const missChance=nice?0:clamp(.01+(70-control)*.0045+lostCommand*.18,.005,.32)*scale;
  if(Math.abs(this.cursor.x)<=1.06&&Math.abs(this.cursor.y)<=1.06&&this.gameDraw()<missChance){
   const axis=Math.abs(this.cursor.x)>Math.abs(this.cursor.y)?'x':'y';
   const sign=Math.sign(this.cursor[axis])||(this.gameDraw()<.5?-1:1);
   target[axis]=sign*this.gameRange(1.19,1.52+lostCommand*.20);
  }
  return target;
 }
 throwPitch(autoTarget=null,heldMs=null){
  if(this.startBlocked)return false;
  if(this.umpireMode&&!autoTarget)return false;
  if(this.mirror){if(this.paused||!this.defending||this.phase!=='aim'||this._mirrorThrew||this._mirrorIbbPending)return false;this._mirrorThrew=true;if(this.mirrorSend?.({t:'pitch-decision',pitchType:this.pitchType,heldMs,maxEffort:this.regularPlay&&!!this.maxEffort,aim:{x:this.cursor.x,y:this.cursor.y},shift:this.shift==='pull',alignment:this.resolveDefenseAlignment(this.defense)})===false){this._mirrorThrew=false;return false;}return true;}
  if(this.paused||!this.defending||this.phase!=='aim')return false;
  if(!this.pitcher.pitches.includes(this.pitchType))this.pitchType=this.pitcher.pitches[0];
  if(this.variantRules?.noBreaking&&this.pitchType!=='fast')this.pitchType='fast';
  if(this.variety?.effects.straight)this.pitchType='fast';
  const type=TYPES.find(t=>t.id===this.pitchType)||TYPES[0];
  const pressure=this.lateGame&&this.bases.some(Boolean)?(this.pitcher.careerPerks?.pressure||0)*5:0;
  const release=this.regularPlay&&Number.isFinite(heldMs)?this.releaseTiming(heldMs):null;
  const control=clamp(this.situationalControl()+pressure-this.commandPenalty()+this.conditionFor(this.pitcher)*3+this.masteryFor(this.pitcher.id,this.pitchType)*.06,0,99),fatigue=this.pitchFatigue(),lostCommand=this.regularPlay?fatigueProfile(fatigue).commandLoss:fatigue*fatigue;
  const target=autoTarget||this.deliveryTarget(control,lostCommand,release);
  if(this.variety)this.saveVarietyPitch();
  if(!this.realBoard&&!this.regularPlay)this.stamina=Math.max(0,this.stamina-type.cost*90/this.pitcher.stamina);
  this.createPitch(type,target,!autoTarget&&this.maxEffort,release);return true;
 }
 remoteThrowPitch(requestEffort=false,heldMs=null){
  if(this.startBlocked||this.paused||!this.remotePitching||this.phase!=='aim')return false;
  if(!this.pitcher.pitches.includes(this.pitchType))this.pitchType=this.pitcher.pitches[0];
  if(this.variety?.effects.straight)this.pitchType='fast';
  const type=TYPES.find(t=>t.id===this.pitchType)||TYPES[0];
  const pressure=this.lateGame&&this.bases.some(Boolean)?(this.pitcher.careerPerks?.pressure||0)*5:0;
  const release=this.regularPlay&&Number.isFinite(heldMs)?this.releaseTiming(heldMs,requestEffort):null;
  const control=clamp(this.situationalControl()+pressure-this.commandPenalty()+this.conditionFor(this.pitcher)*3,0,99),fatigue=this.pitchFatigue(),lostCommand=this.regularPlay?fatigueProfile(fatigue).commandLoss:fatigue*fatigue;
  const target=this.deliveryTarget(control,lostCommand,release);
  if(this.variety)this.saveVarietyPitch();
  this.createPitch(type,target,requestEffort,release);return true;
 }
 // Online guest mirror: the host streams render state; this instance never
 // simulates. applyMirror stores the latest host state, mirrorTick advances
 // local clocks and interpolates field positions between snapshots.
 applyMirror(s,skipField=false){
  const now=performance.now(),samePhase=this.phase===s.phase&&this._mirrorPitchSeq===s.pitchSeq;
  // A stable presentation clock prevents a late packet from rewinding
  // the visible pitch, while a new phase starts on its authoritative time.
  this._ptBase=samePhase&&!s.lock?Math.max(s.pt,Math.min(this.phaseTime,s.pt+80)):s.pt;this._ptAt=now;
  this.phaseTime=this._ptBase;
  if(this.half!==s.half||this.inning!==s.inning){this.defense='normal';this.remoteDefense='normal';this.shift='none';}
  if(!((s.half==='top')===this.userHome))this.remoteDefense=defenseAlignment(s.defenseAlignment);
  this.phase=s.phase;this.boardExtension=s.boardExtension||null;this.boardExtensionUsed=!!s.boardExtensionUsed;this.boardEncorePending=!!s.boardEncorePending;this.boardScheduledInnings=s.boardScheduledInnings??this.totalInnings;if(Number.isInteger(s.totalInnings))this.totalInnings=s.totalInnings;this.broadcastCut=s.cut||null;this.inning=s.inning;this.half=s.half;
  if(s.variety){this.variety=s.variety;this._varietyRepeat=s.variety.repeat||null;this.outsNeeded=s.variety.effects.four?4:3;this.variantRules.noBreaking=!!s.variety.effects.straight;this._varietyUndo=s.variety.canRewind?{key:s.variety.halfKey,state:s.variety.undoPreview||null}:null;this._varietyLastAtBat=s.variety.lastAtBat;this._varietyCpuReady=false;if(this.variantRules.noBreaking)this.pitchType='fast';}
  this.outs=s.outs;this.balls=s.balls;this.strikes=s.strikes;
  this.homeScore=s.hs;this.awayScore=s.as;this.home=s.home;this.away=s.away;
  this.homeHits=s.hh;this.awayHits=s.ah;this.homeErrors=s.he;this.awayErrors=s.ae;
  this.bases=[!!s.bases[0],!!s.bases[1],!!s.bases[2]];this.baseIds=s.baseIds.slice();this.normalizeDefenseAlignments();
  this.battingIndex={home:s.bi.home,away:s.bi.away};this.batFinished=!!s.batFin;
  this.steal=!this.defending&&!!s.steal;;
  // Delta decoding keeps unchanged lineups by reference.
  if(this._mirrorLineupWire!==s.lu){
   this._mirrorLineupWire=s.lu;
   for(const side of ['home','away']){
    const club=this.teams[side];
    this.lineups[side]=s.lu[side].map(([id,pos])=>{const p=club.batters.find(b=>b.id===id);return p?{...p,fieldPos:pos}:this.lineups[side][0];});
   }
  }
  this.homePitcherIndex=s.pi.c;this.awayPitcherIndex=s.pi.u;
  this.usedPitchers=s.usedC.slice();this.usedCpuPitchers=s.usedU.slice();if(s.removed)this.removedPlayers=s.removed;if(s.substitutions)this.substitutions=s.substitutions;
  this.pitchingStats=s.ps||{};this.box=s.box||{};
  if(this.regularPlay){
   this.stamina=this.remainingFor(this.pitcher);
   if(!this.defending||s.phase!=='aim'||this.effortPitcher!==this.pitcher.id||this.effortPlate!==this.plateAppearanceKey)this.maxEffort=false;
  }
  this.absRemaining=s.absCpu;this.absCpuRemaining=s.absU;
  this.playChallenges=s.playCpu;this.playCpuChallenges=s.playU;
  if(s.baseCall)this.baseCall={...s.baseCall,cpu:(s.baseCall.challenger||s.baseCall.batSide)!==this.userSide};else if(this.baseCall)this.baseCall=null;
  this.weather=s.weather;this.wind=s.wind;this.normalizeWeather();this.next=s.next;
  if(s.umpireId!==undefined)this.setUmpire(s.umpireId);else if(s.umpireLabel!==undefined)this.umpireLabel=s.umpireLabel;
  this.halfBreak=s.halfBreak||null;this.hit=s.hit||null;
  if(s.lastPitch)this.lastPitch=s.lastPitch;
  this.atBatPitches=Array.isArray(s.abp)?s.abp.map(p=>({id:p.i,name:p.n||'',x:p.x,y:p.y,result:p.r})):[];
  if(!(samePhase&&this._mirrorSwung&&s.phase==='pitch'&&!s.pitch?.swung))this.swingAge=s.swingAge;
  if(s.pitchSeq!==this._mirrorPitchSeq){this._mirrorPitchSeq=s.pitchSeq;this._mirrorSwung=false;this.pitch=s.pitch;}
  else if(s.pitch&&this.pitch){const prog=this.pitch.progress;Object.assign(this.pitch,s.pitch);this.pitch.progress=prog;}
  else this.pitch=s.pitch;
  if(!samePhase||this._mirrorEpoch!==s.epoch)this._mirrorIbbPending=false;
  if(this.phase==='aim')this._mirrorThrew=false;
  this._mirrorEpoch=s.epoch;
  if(s.absCall){
   // The streamed cpu flag is from the host's perspective ("not the host").
   // Recompute it from this mirror's own perspective with the same formula
   // take() uses (cpu = the challenger is not the local user), so
   // absCanChallenge arms exactly when the guest is the disadvantaged side.
   const ac={...s.absCall,cpu:s.absCall.umpireStrike===this.defending};
   const a=this.absCall;if(!a||a.gap!==ac.gap||a.strike!==ac.strike||a.umpireStrike!==ac.umpireStrike||a.cpu!==ac.cpu)this.absCall=ac;
  }
  else if(this.absCall)delete this.absCall;
  const mp=this.pitcher;if(mp)this.session.thrown=this.pitchingStats[mp.id]?.pitches||0;
   if(!skipField)this.applyMirrorField(s,samePhase);
  }
  // Independent live-pose channel never changes authoritative match metadata.
  applyMirrorField(s,samePhase=true){
   const now=performance.now();
   if(s.field){
    const stamp=Number.isFinite(s.stamp)?s.stamp:now;
   const observed=now-stamp;
   this._mirrorOffset=this._mirrorOffset==null?observed:Math.min(observed,this._mirrorOffset+.15);
   let buffer=this._fieldFrames;
   const last=buffer?.at(-1),samePlay=last?.fsq===s.fsq;
   // Reliable full/keyframes and lock transitions can arrive behind a live
   // pose. Reject older packets before resetting the interpolation buffer.
   if(samePlay&&stamp<=last.stamp)return;
   if(!buffer||!samePlay||!samePhase||s.lock){
    const renderStamp=samePlay?buffer.renderStamp:undefined;
    buffer=this._fieldFrames=[];
    if(Number.isFinite(renderStamp))buffer.renderStamp=renderStamp;
   }
   const t=stamp+this._mirrorOffset;
    const previous=buffer.at(-1);
    if(previous){const gap=stamp-previous.stamp;if(gap>0&&gap<300)this._mirrorFrameGap=(this._mirrorFrameGap||40)*.9+gap*.1;}

   buffer.push({t,stamp,f:s.field,fs:s.fs||1,fsq:s.fsq});
   while(buffer.length>12)buffer.shift();
   this._fieldCurr=buffer.at(-1);
  }else{this._fieldFrames=[];this._fieldCurr=null;this._mirrorThrowVisual=null;}
 }
 mirrorTick(dt){
  if(this.startBlocked)return;
  const now=performance.now();
  if(dt>0&&!this.paused){
   this.time+=dt;this.swingAge+=dt;
   if(this._ptAt!=null)this.phaseTime=Math.min(this._ptBase+(now-this._ptAt),this._ptBase+5000);
   if(this.phase==='pitch'&&this.pitch)this.pitch.progress=Math.min(1.24,this.phaseTime/this.pitch.duration);
  }
  const buffer=this._fieldFrames||[],latest=buffer.at(-1);
  if(!latest){this.field=null;this._mirrorFseq=-1;this._mirrorThrowVisual=null;return;}
  // Interpolate on the host's packet timestamps rather than arrival gaps.
  // Keep a short buffer for jitter; extrapolate for at most 25 ms.
  let cur=latest,prev=null;
  const delay=Math.max(50,Math.min(155,(this._mirrorFrameGap||40)+10+(this.networkJitter||0)*1.3));
  // Jitter can increase faster than the render clock. Hold the last
  // host time instead of replaying the previous pickup or windup.
  const desired=now-delay-this._mirrorOffset;
  const floor=buffer.renderStamp??buffer[0].stamp;
  const target=Math.max(floor,Math.min(desired,latest.stamp+(latest.f.resolved?0:25)));
  buffer.renderStamp=this.paused?latest.stamp:target;
  if(!this.paused&&buffer.length>1){
   const i=buffer.findIndex(v=>v.stamp>=target);
   if(i===0){cur=buffer[0];}
   else if(i>0){cur=buffer[i];prev=buffer[i-1];}
   else{cur=latest;prev=buffer[buffer.length-2];}
  }
  const cf=cur.f,span=prev?Math.max(1,cur.stamp-prev.stamp):0;
  const a=prev?Math.max(0,Math.min(1+(cf.resolved?0:25/span),(target-prev.stamp)/span)):1,lerp=(p,c)=>p+(c-p)*a;
  if(this._mirrorFseq!==cur.fsq||!this.field){
   // New play: fresh field objects exactly once. The 3D camera resets and
   // re-aims whenever the field object identity changes, so identity must
   // stay stable for the whole play or the camera jitters and never
   // follows the ball.
   this._mirrorFseq=cur.fsq;this._mirrorThrowVisual=null;
   this.field={...cf,manual:cf.manual?{...cf.manual,selection:this.initialBatterSelection(cf)}:cf.manual,ball:{...cf.ball,wetField:!NightGame.isIndoorPark(this.park)&&!!cf.ball.wetField},fielders:cf.fielders.map(p=>({...p})),runners:cf.runners.map(r=>({...r})),trail:[]};
   this._mirrorRunners=new Map(this.field.runners.map(r=>[r.id,r]));this._mirrorMetaFrame=cur;this._pendingRunnerCommands=new Map();
  }else{
    const F=this.field,pf=prev?prev.f:null,refresh=this._mirrorMetaFrame!==cur;
    this._mirrorMetaFrame=cur;
    if(refresh){
     const selection=this.selectedRunnerIds();
     for(const k in F)if(!['ball','fielders','runners','trail','elapsed'].includes(k)&&!(k in cf))delete F[k];
     for(const k in cf)if(!['ball','fielders','runners','trail'].includes(k))F[k]=cf[k];
     if(F.manual)F.manual={...F.manual,selection};
     for(const k in F.ball)if(!['x','y','z'].includes(k)&&!(k in cf.ball))delete F.ball[k];
     for(const k in cf.ball)if(!['x','y','z'].includes(k))F.ball[k]=cf.ball[k];
    }
    const pb=pf?pf.ball:cf.ball;
    F.ball.x=lerp(pb.x,cf.ball.x);F.ball.y=lerp(pb.y,cf.ball.y);F.ball.z=lerp(pb.z||0,cf.ball.z||0);
    cf.fielders.forEach((p,i)=>{
     let tf=F.fielders[i];if(!tf)tf=F.fielders[i]={...p};
     const q=pf?.fielders[i]||p;tf.x=lerp(q.x,p.x);tf.y=lerp(q.y,p.y);
     if(refresh){for(const k in tf)if(k!=='x'&&k!=='y'&&!(k in p))delete tf[k];for(const k in p)if(k!=='x'&&k!=='y')tf[k]=p[k];}
    });
    if(refresh)F.fielders.length=cf.fielders.length;
    const order=refresh?[]:F.runners;
    for(const r of cf.runners){
     let tr=this._mirrorRunners.get(r.id);const q=pf?.runners.find(x=>x.id===r.id)||r;
     if(!tr){tr={...r};this._mirrorRunners.set(r.id,tr);}
     tr.x=lerp(q.x,r.x);tr.y=lerp(q.y,r.y);tr.progress=lerp(q.progress||0,r.progress||0);
     if(refresh){
      for(const k in tr)if(!['x','y','progress'].includes(k)&&!(k in r))delete tr[k];
      for(const k in r)if(!['x','y','progress'].includes(k))tr[k]=r[k];
      order.push(tr);
     }
    }
    if(refresh){F.runners=order;for(const id of this._mirrorRunners.keys())if(!cf.runners.some(r=>r.id===id))this._mirrorRunners.delete(id);}
  }
  const F=this.field;
  this.selectedRunnerIds();
   if(this._pendingRunnerCommands)for(const [id,c] of this._pendingRunnerCommands){
    const r=F.runners.find(x=>x.id===id);
    if(!r||r.out||r.scored||r.command===c.base||now>=c.until||this.paused)this._pendingRunnerCommands.delete(id);
   }
   // Interpolate only within one throw. Never edit a buffered snapshot
   // or predict a release before the host confirms it.
   const th=cf.throw,prior=prev?.f.throw;
   const id=th?.visualThrowId,hasId=Number.isSafeInteger(id)&&id>0;
   const sameThrow=th&&prior&&(hasId?prior.visualThrowId===id:
    th.fromIndex===prior.fromIndex&&th.receiver===prior.receiver&&th.base===prior.base&&th.release===prior.release)&&th.t>=prior.t;
   // The clock of a single physical throw never runs backwards even
   // after a full snapshot or a different interpolation bracket. No
   // prediction before the host confirms release.
   if(th){
    let t=sameThrow?prior.t+(th.t-prior.t)*Math.min(a,1):th.t;
    const visual=this._mirrorThrowVisual;
    if(hasId&&visual?.fsq===cur.fsq&&visual.id===id)t=Math.max(visual.t,t);
    if(hasId&&visual?.fsq===cur.fsq&&(id<visual.id||id===visual.id&&visual.ended)){
     F.throw=null;
    }else{
     F.throw={...th,t};
     if(hasId)this._mirrorThrowVisual={fsq:cur.fsq,id,t,ended:false};
    }
   }else{
    F.throw=null;
    if(this._mirrorThrowVisual?.fsq===cur.fsq)this._mirrorThrowVisual.ended=true;
   }
   F.elapsed=prev?lerp(prev.f.elapsed,cf.elapsed):cf.elapsed;
  F.trail.push({x:F.ball.x,y:F.ball.y,z:F.ball.z});if(F.trail.length>40)F.trail.shift();
 }
 pitchAt(u){
  const p=this.pitch,t=clamp(u,0,1.3),shape=p.curve383?.v===383&&Number.isFinite(p.curve383.late+p.curve383.arc)?p.curve383:null,k=Math.pow(t,1.65),late=Math.pow(t,shape?clamp(shape.late,3,6.2):4.4);
  const bend=shape&&u>=0&&u<=1?16*u*u*(1-u)*(1-u)*(u-.42)*clamp(shape.arc,-.25,.38):0;
  const envelope=Math.sin(clamp(u,0,1)*Math.PI),flutter=p.id==='knuckle'?Math.sin(u*31)*(shape?envelope*envelope:envelope)*.23*(p.throwHand==='L'?-1:1):0;
  // Continue the release tangent beyond the plate. Clamping that component
  // at u=1 used to create a lateral corner on the way into the catcher's mitt.
  // Match early flight for pitches headed to the same location. Blend
  // back before the plate to preserve crossing, velocity and bounce.
  const blend=clamp((t-.38)/.49,0,1);
  const movement=(late-k+bend)*(p.tunnel ? .16+.84*blend*blend*(3-2*blend) : 1);
  const release=shape?1-t:1-Math.min(1,Math.max(0,u));
  return{x:(p.releaseX??((p.throwHand||this.pitcher.hand)==='L'?1:-1)*.76/.68)*release+p.targetX*k+p.bx*movement+flutter,y:(p.releaseY??0)*release+p.targetY*k+p.by*movement+flutter*.6};
 }
 // Start at the no-break point on the plate plane, then follow the
 // developing break so the guide and live ball meet at the plate.
 // The cursor already specifies the intended plate crossing. Show the
 // unbroken aim point and its movement toward that crossing, not a second
 // break added to the cursor. This is a nominal prediction, before command error.
 pitchAimPreview(){
  if(!this.defending||this.phase!=='aim'||this.paused||this.autoDefense||this.umpireMode||this.spectate||this.replayView||this.fastForward)return null;
  const p=this.pitcher;if(!p)return null;
  let id=p.pitches.includes(this.pitchType)?this.pitchType:p.pitches[0]||'fast';
  if(this.variantRules?.noBreaking)id='fast';
  const spec=NightGame.pitchSpec(p,id),adj=this.side===this.userSide&&!this.mirror?this.customAdj('pitch'):0;
  let scale=1+adj*.015;
  if(this.career&&this.strikes===2&&id!=='fast'&&p.careerPerks?.closer)scale*=1+p.careerPerks.closer*.12;
  scale*=1+this.masteryFor(p.id,id)*.0025;
  const bx=spec.bx*(p.hand==='L'?-1:1)*scale,by=spec.by*scale;
  const end={x:this.cursor.x,y:this.cursor.y};
  return {id,start:{x:end.x-bx,y:end.y-by},end,bx,by};
 }
 pitchGuidePoint(){
  const p=this.pitch;
  if(!p)return null;
  const t=clamp((p.progress-.52)/(1-.52),0,1);
  const remainingBreak=1-t*t*(3-2*t);
  return {x:p.targetX-p.bx*remainingBreak,y:p.targetY-p.by*remainingBreak};
 }
 swing(input){
  if(this.startBlocked||this.umpireMode||this.paused||this.defending||this.phase!=='pitch'||!this.pitch||this.pitch.swung)return false;
  let delta=this.pitch.progress-1;
  if(this.qualityMatch&&input){
   if(input.rejected||input.pitch!==this.pitch||input.pitchSeq!==this._mirrorPitchSeq||input.plate!==this.plateAppearanceKey||input.inning!==this.inning||input.half!==this.half||input.balls!==this.balls||input.strikes!==this.strikes||!Number.isFinite(input.phaseTime)||input.phaseTime<0||input.phaseTime>this.pitch.duration*1.24+1e-6)return false;
   delta=input.phaseTime/this.pitch.duration-1;
   // Store only simulation information. Browser timestamps never enter saves
   // or the network. A whiff continues from this evaluated ball position.
   this.pitch.inputEvaluation={time:input.phaseTime,source:input.source||'event'};
   this.pitch.progress=delta+1;
  }
  if(this.mirror){
   if(this._mirrorSwung||this.phaseTime>this.pitch.duration*1.24+30)return false;
   this._mirrorSwung=true;const prevSwingAge=this.swingAge;this.swingAge=0;this.pitch.swingTiming=clamp(delta,-.5,.5);
   if(this.mirrorSend?.({t:'swing',aim:{x:this.cursor.x,y:this.cursor.y},power:!!this.power,delta:Math.max(-1.2,Math.min(1.2,delta)),bunt:!!this.bunt,atBat:this.plateAppearanceKey})===false){this._mirrorSwung=false;this.swingAge=prevSwingAge;return false;}return true;
  }
  if(!this.realBoard&&this.bunt&&this.mode!=='derby')this.buntBall();else this.attempt(this.cursor,this.power,delta,false);return true;
 }
 buntBall(aim=this.cursor,delta=this.pitch.progress-1){
  if(this.realBoard)return this.attempt(aim,this.power,delta,false);
  this.pitch.swung=true;this.pitch.swingPower=false;this.swingAge=0;this.session.swings++;
  if(this.usesBatReach()&&!NightGame.batReach(this.pitch.targetX,this.pitch.targetY,false,this.matchup().contact).reachable){
   this.emit('sound','swing');if(!this.defending)this.emit('timing',{text:'バットが届かない'});this.setPhase('miss');this.notify();return;
  }
  this.session.contacts++;
  // One roll per bunt: 90% sacrifice, 5% failed advance, 5% bunt hit.
  const contact3D=this.batContact383?.(aim,false,delta,.18,1,false,true);if(contact3D)contact3D.kind='bunt';
  const roll=this.gameDraw();this.startField(9,1,this.gameRange(-.3,.3),false,false,null,{bunt:true,contact3D});
  const sac=this.outs<2&&(this.bases[0]||this.bases[1])?globalThis.NightHistorySkills?.bonus(this,this.batter,'T07')||0:0;
  this.field.manual=null;this.field.buntResult=roll<.90+sac?'sacrifice':roll<.95?'buntout':'buntsingle';
 }
 cpuBat(){if(this.pitch.cpuBunt){this.buntBall();return;}if(this.pitch.cpuSwing){const m=this.matchup(),edge=Math.max(Math.abs(this.pitch.targetX),Math.abs(this.pitch.targetY)),trailing=this[this.side+'Score']<this[(this.side==='home'?'away':'home')+'Score'];const power=clamp((m.power>80?.50:.27)*(this.managerForSide(this.side).powerMul??1)+(this.balls>=2&&this.strikes===0?.10:0)-(this.strikes===2?.16:0)-(edge>.85?.09:0)+(trailing&&this.inning>=Math.max(3,this.totalInnings-1)?.06:0),.04,.8);const protect=this.cpuAdvanced('bat')&&this.strikes===2,Q=globalThis.NightMatchQuality,t=Q?.regularCpu(this)?Q.situationalBat(this.managerContext()):null;this.attempt(this.pitch.cpuAim,!protect&&this.gameDraw()<power*(t?.powerScale??1),this.pitch.cpuTime-1,true);}}
 // Aim precision and physical bat reach are independent. Measure the latter
 // using the same plate geometry as ABS, equally for CPU and human batters.
 static batReach(x,y,power,contact=70){
  const gap=NightGame.absLocation(x,y).gap,rating=clamp((Number.isFinite(contact)?contact:70)/100,0,1);
  const limit=power ? .026+.014*rating : .041+.022*rating;
  const fraction=clamp(Math.max(0,gap)/limit,0,1);
  return {gap,limit,fraction,reachable:Number.isFinite(gap)&&gap<=limit};
 }
 usesBatReach(){return !this.derby&&!this.realBoard&&!this.variety;}
 static closestBatPoint(grip,tip,ball){
  const dx=tip.x-grip.x,dy=tip.y-grip.y,dz=tip.z-grip.z,length2=dx*dx+dy*dy+dz*dz;
  const s=clamp(((ball.x-grip.x)*dx+(ball.y-grip.y)*dy+(ball.z-grip.z)*dz)/Math.max(length2,1e-12),0,1);
  const point={x:grip.x+s*dx,y:grip.y+s*dy,z:grip.z+s*dz},normal={x:ball.x-point.x,y:ball.y-point.y,z:ball.z-point.z};
  return {s,point,normal,distance:Math.hypot(normal.x,normal.y,normal.z)};
 }
 batContact383(aim,power,delta,timeWindow,core,perfect,bunt=false){
  const p=this.pitch;
  // Old hand-authored fixtures and old saves without flight data retain their
  // previous response; a rendered mesh is never consulted by this solver.
  if(!this.qualityMatch||!Number.isFinite(p?.duration)||p.duration<=0||!Number.isFinite(p.bx+p.by))return null;
  const hand=this.battingHand==='L'?-1:1,form=NightGame.battingForm(this.batter),style=NightGame.BAT_FORMS[form]||NightGame.BAT_FORMS.standard;
  const length=1.02,sweet=.66,arm=length*sweet,turn=.0105*(1+(style.turn-.65)*.20)*(power?1.06:1);
  const tilt=clamp(aim.y*.08+(style.crouch||0)*.08,-.12,.12),height=1.25-aim.y*.62;
  const start=(1+delta)*p.duration,span=clamp(timeWindow*p.duration,70,145);
  const sample=ms=>{
   const u=clamp((start+ms)/p.duration,0,1.24),q=this.pitchAt(u),theta=bunt?0:clamp(ms*turn,-1.35,1.35);
   const len=Math.hypot(1,tilt),axis={x:hand*Math.cos(theta)/len,y:tilt/len,z:Math.sin(theta)/len};
   const grip={x:aim.x*.68-hand*arm/len,y:height-arm*tilt/len,z:.6};
   const tip={x:grip.x+length*axis.x,y:grip.y+length*axis.y,z:grip.z+length*axis.z};
   const ball={x:q.x*.68,y:this.pitchVisualHeight(u),z:17.2*(1-u)+.6};
   const nearest=NightGame.closestBatPoint(grip,tip,ball);
   return {ms,u,grip,tip,ball,axis,theta,...nearest};
  };
  // Seventeen coarse samples plus two bounded refinements. This cost is paid
  // once per accepted swing, independent of display refresh or frame count.
  let best=null,step=span/8,sampleCount=0;
  const consider=ms=>{const s=sample(ms);sampleCount++;if(!best||s.distance<best.distance-1e-12||Math.abs(s.distance-best.distance)<1e-12&&Math.abs(ms)<Math.abs(best.ms))best=s;};
  for(let i=-8;i<=8;i++)consider(i*step);
  for(let round=0;round<2;round++){const center=best.ms;step/=4;for(let i=-3;i<=3;i++)consider(clamp(center+i*step,-span,span));}
  const before=sample(best.ms-.5),after=sample(best.ms+.5),velocity={x:(after.ball.x-after.point.x-before.ball.x+before.point.x)*1000,y:(after.ball.y-after.point.y-before.ball.y+before.point.y)*1000,z:(after.ball.z-after.point.z-before.ball.z+before.point.z)*1000};
  const relativeSpeed=Math.hypot(velocity.x,velocity.y,velocity.z),referenceSpeed=17.2*1000/p.duration+(bunt?0:arm*turn*1000);
  const axisError=clamp((best.s-sweet)/.34,-1.5,1),timing=clamp(delta/Math.max(.001,timeWindow),-1,1);
  const vertical=clamp(best.normal.y/.24,-1,1),side=clamp((sweet-best.s)/.34*hand,-1,1);
  const kind=perfect?'sweet':best.s<.46?'jammed':best.s>.88?'tip':core<.46?'weak':'solid';
  return {worldSpace:'pitch-scene',point:best.ball,grip:best.grip,tip:best.tip,normal:best.normal,axisPosition:best.s,vertical,side,timing,relativeSpeed,kind,form,sampleCount:sampleCount+2,
   closestGap:best.distance,progress:best.u,faceSpray:Math.atan2(-hand*Math.sin(best.theta),Math.cos(best.theta)),
   speedScale:clamp(1+.012*(relativeSpeed/Math.max(1,referenceSpeed)-1)-.035*axisError*axisError,perfect?.991:.94,perfect?1.009:1.01)};
 }
 // A protective swing only rescues a narrow miss. It still has to go
 // through live foul territory, so a catch remains possible.
 static protectiveCut(strikes,power,reach,error,time,contact,roll,bonus=0){
  if(strikes!==2||power||!reach.reachable||reach.fraction>.68)return false;
  const miss=Math.max((error-1.07)/.13,(Math.abs(time)-1)/.14);
  return miss>0&&miss<1&&roll<clamp((1-miss)*clamp(.35+contact*.004,.35,.77)+bonus,0,1);
 }
 static contactFlight({speed,launch,spray,jam,timing,core,offset,vertical,handed,cut,outside}){
  if(cut)return {style:'cut',speed:13,launch:-4,spray:(Math.sign(timing)||1)*handed*1.18};
  const style=jam>.32?'jam':timing<-.54?'reach':timing>.54?'late':offset>.48?'tip':'';
  const weak=clamp((.62-core)/.55,0,1);
  const loss=style==='jam'?4*jam:style==='reach'?3.6:style==='late'?2.8:style==='tip'?4.5*clamp(outside,0,1):0;
  speed-=loss+weak*1.6*Math.min(1,Math.abs(vertical)*2);
  if(weak&&vertical<-.28){
   // Top half of the ball: slow, low chopper.
   speed-=weak*4;
   launch=lerpFlight(launch,-6,weak);
  }else if(weak&&vertical>.2&&vertical<.8){
   // Under the ball: shallow arc, occasionally into the gap.
   speed=lerpFlight(speed,19.5,weak*.78);
   launch=lerpFlight(launch,37,weak*.85);
  }
  return {style,speed:Math.max(8,speed),launch,spray};
  function lerpFlight(a,b,k){return a+(b-a)*k;}
 }
 attempt(aim,power,delta,cpu){
  if(this.paused)return false;if(this.derby){power=true;this.power=true;this.bunt=false;}const p=this.pitch;p.swung=true;p.swingPower=!!power;p.swingTiming=clamp(delta,-.5,.5);this.swingAge=0;this.emit('sound','swing');if(!cpu)this.session.swings++;
  const previousPower=this.power;this.power=power;const {rx,ry}=this.batSize;this.power=previousPower;
  const reach=this.usesBatReach()?NightGame.batReach(p.targetX,p.targetY,power,this.matchup().contact):{gap:0,fraction:0,reachable:true};
  const margin=1-.42*reach.fraction;
  const prior=globalThis.NightEffects26?.contact(this,power,delta);
  const situational=globalThis.NightHistorySkills?.swing(this,power,prior)??prior;
  const contactError=Math.hypot((aim.x-p.targetX)/((rx+.07)*margin*(situational?.x??1)),(aim.y-p.targetY)/((ry+.07)*margin*(situational?.y??1)));
  const form=this.batter.careerForm;
  const tight=!cpu&&this.career?.difficulty!=='relaxed'&&(this.career?.difficulty?1:0);
  const penalty=(!cpu&&p.id!=='fast'&&this.batter.careerWeakness>=2?.018:0)+(form==='legkick'?.024:0);
  const opponentSkill=cpu?this.cpuSkill('bat'):null;
  const baseWindow=(opponentSkill!=null?.21*(1+opponentSkill*.32):(cpu?{casual:.24,standard:.21,pro:.18}:{casual:.22,standard:.185,pro:.16})[this.difficulty])-(tight?.027:0)-penalty
   +(!cpu&&this.career?.scouted?.012:0)+(form==='compact'?.009:0);
  const batProfile=this.regularPlay?battingReadProfile(this.batter):{timing:0,spraySkill:0,pull:0,loft:0};
  const timeWindow=Math.max(.08,(cpu?baseWindow:baseWindow*.93)+batProfile.timing+(this.regularPlay?clamp(this.conditionFor(this.batter),-2,2)*.004:0))*(1-.40*reach.fraction)+(situational?.window??0);
  const missed=!reach.reachable||Math.abs(delta)>timeWindow||contactError>1.07;
  const cut=missed&&this.regularPlay&&this.strikes===2&&!power&&NightGame.protectiveCut(this.strikes,power,reach,contactError,delta/timeWindow,this.matchup().contact,this.gameDraw(),situational?.cut);
  if(missed&&situational?.cut&&reach.reachable&&reach.fraction<=.68&&contactError<1.20&&Math.abs(delta/timeWindow)<1.14)
   this.emit('career-skill',{id:this.batter.id,abilityId:'A03'});
  if(missed&&!cut){p.swingContact3D=this.batContact383?.(aim,power,delta,timeWindow,0,false);if(!cpu)this.emit('timing',{text:!reach.reachable?'バットが届かない':contactError>1.07?'カーソルが合っていない':delta<0?'振り出しが早い':'振り遅れ'});this.setPhase('miss');this.notify();return;}
  const timingOffset=clamp(delta/timeWindow,-1,1);
  const core=Math.min(clamp(1-contactError,0,1),1-.78*reach.fraction),timing=1-Math.abs(timingOffset),quality=core*.82+timing*.18;
  const perfect=reach.gap<=0&&core>.82&&(cpu||timing>.7);
  const contact3D=this.batContact383?.(aim,power,delta,timeWindow,core,perfect);
  if(contact3D)p.swingContact3D=contact3D;
  const inside=p.targetX*(this.battingHand==='L'?1:-1),extra=this.regularPlay?NightGame.contactExtras({inside,core,quality,timing:timingOffset,speed:p.speed,power,metal:!!this.variantRules?.metalBat,roll:this.gameDraw()}):{foulTip:false,brokenBat:false,jam:0};
  if(cut){extra.foulTip=false;extra.brokenBat=false;if(contact3D)contact3D.kind='tip';}
  if(!cpu){this.session.contacts++;if(perfect)this.session.perfect++;this.emit('timing',{text:cut?'カット！':perfect?'芯で捉えた！':core>.45?'ナイスミート':'バットの端に当たった'});}
  if(extra.foulTip){p.foulTip=true;if(contact3D)contact3D.kind='tip';p.loosePitch=null;this.emit('sound','foul-tip');this.setPhase('miss');this.notify();return;}
  // Give small timing offsets more directional effect, tapering that
  // extra sensitivity near the edges of the contact window.
  const timingSpray=cpu?delta*3:delta*(5.4+2.6*timing)+.18*timingOffset**3;
  const courseSpray=cpu?0:clamp(p.targetX,-1,1)*.14;
  const handed=this.battingHand==='L'?-1:1;
  let spray=clamp(timingSpray*handed*(1+batProfile.spraySkill)+courseSpray+(p.targetX-aim.x)*.43+this.gameRange(-.04,.04)+(cpu?this.gameRange(-.24,.24)*(1-batProfile.spraySkill):0)-(cpu?batProfile.pull:batProfile.pull*.25)*handed,-1.35,1.35);
  if(contact3D){const faceWeight=.055*(1-core);spray=clamp(spray*(1-faceWeight)+contact3D.faceSpray*faceWeight,-1.35,1.35);}
  let launch=clamp(13+batProfile.loft+(this.batter.trait==='長距離砲'&&power?3:0)+(aim.y-p.targetY)*77+(power?12:0)+this.gameRange(-4,4),-8,65);
  const impact=globalThis.NightHistorySkills?.impact(this,power,core,launch,cut)??0;
  const exitSpeed=22+quality*19+(this.matchup().power-60)*.12+(power?6:0)+(this.batter.trait==='勝負強い'&&(this.bases[1]||this.bases[2])?1.5:0);
  // Horizontal miss distance signs the side spin: dragging across the ball
  // slices/hooks it in flight (initial spray above stays as modelled).
  const sideMiss=clamp((aim.x-p.targetX)/(rx+.07),-1,1);
  // Keep center contact rewarding, but off-center balls lose velocity
  // smoothly in both swing modes. No extra mishit penalty in HR Derby.
  // The ball contact margin, timing window and batted-ball physics stay intact.
  const offCenter=clamp((.82-core)/.82,0,1);
  const mishitLoss=this.derby?0:Math.max(0,.65-quality)*4+7*offCenter**1.25;
  // Off-centre contact adds small vertical variation without changing the
  // centered swing or the existing exit-speed model in any non-derby mode.
  if(!this.derby){
   const vertical=clamp((aim.y-p.targetY)/(ry+.07),-1,1);
   const edge=offCenter*Math.max(.35,Math.abs(vertical));
   launch=clamp(launch+edge*(vertical*7+timingOffset*2),-8,65);
  }
  const jamLoss=extra.jam*(power?3.6:2.3)+(extra.brokenBat?5.2:0);
  if(contact3D){if(extra.jam>.32||extra.brokenBat)contact3D.kind='jammed';launch=clamp(launch+contact3D.vertical*(1-core)*1.8,-8,65);}
  const contactSide=contact3D?sideMiss*.82+contact3D.side*.18:sideMiss;
  const speed=Math.max(8,(exitSpeed+impact+(this.derby&&power?3:0)-mishitLoss-8*reach.fraction-jamLoss)*(contact3D?.speedScale??1));
  const flight=this.regularPlay&&!perfect?NightGame.contactFlight({speed,launch,spray,jam:extra.jam,timing:timingOffset,
   core,offset:-sideMiss*handed,vertical:(aim.y-p.targetY)/(ry+.07),handed,cut,outside:-inside}):{speed,launch,spray};
  this.startField(flight.speed,flight.launch,flight.spray,cpu,perfect,{style:flight.style,quality,side:contactSide,timing:timingOffset,core,offset:-sideMiss*handed,power:!!power,jam:extra.jam,brokenBat:extra.brokenBat,contact3D});
 }
 liveFielders(launch=0,spray=0){
  const fielders=this.derby||this.realBoard?[]:this.defensiveFieldPositions.map(([name,x,y],i)=>{const profile=this.fielder(name);
   const fieldRating=profile.field,run=profile.run,outfielder=i>=6,condition=clamp(this.conditionFor(profile),-2,2),catchRating=clamp((profile.catch??profile.catching??fieldRating)+condition*2,20,99);
   const read=this.regularPlay?fieldReadProfile(fieldRating,run,condition,outfielder):null;
   let reaction=read?.reaction??Math.max(FIELD_READ_DELAY,(outfielder?.58:.22)+(70-fieldRating)*.009-condition*.018);
   let speedMul=1;
   const fieldSkill=this.cpuSkill('field',this.side==='home'?'away':'home');if(fieldSkill!=null)reaction=Math.max(.12,reaction*(1-fieldSkill*.38));
   if(i>=2&&(this.remotePitching?this.remoteShift==='pull':this.defending?this.shift==='pull':!!this.cpuShiftNow)&&launch<25&&Math.abs(spray)>.08){
    const toPull=(spray>0)===(this.battingHand==='L');
    if(toPull){if(i===3){reaction*=.85;speedMul=1.08;}else if(i===4||i===5){reaction*=.7;speedMul=1.15;}}
    else if(i===3){reaction*=2.2;speedMul=.78;}
    else if(i===2){reaction*=1.3;speedMul=.94;}
    else if(i===(this.battingHand==='L'?6:8))reaction*=1.35;
   }
   const baseSpeed=read?.speed??(6.62+(run-70)*.036+(fieldRating-70)*.025)*(outfielder?1.09:1.07);
   return {name,player:profile.name,x,y,startX:x,startY:y,fieldRating,catchRating,runRating:run,armRating:profile.arm,condition,
    speed:baseSpeed*speedMul,pickSpeed:baseSpeed,arm:armSpeed(profile.arm),armModel:339,
    reach:.79+fieldRating*.008,catchReach:.58+fieldRating*.006,
    reaction,readError:read?.readError,readWindow:read?.readWindow,readRecovery:read?.recovery,target:{x,y},running:false,moveSpeed:0};});
  if(this.side===this.userSide&&!this.mirror){const fa=1+this.customAdj('field')*.012;if(fa!==1)for(const p of fielders){p.speed*=fa;p.pickSpeed*=fa;p.arm*=fa;}}
  return fielders;
 }
 startField(speed,launch,spray,cpu,perfect=false,contact=null,presentation=null){
  const contact3D=contact?.contact3D||presentation?.contact3D||null;
  const fs=this.derby?.festival,eff=fs?NightFestival.special(fs):null;if(fs){if(eff==='rebound')speed*=1.22;if(NightFestival.current(fs).kind==='distance')speed*=1.35;}
  // Metal bat (variant rule): a flat +3% exit-velocity boost, applied
  // only here so the v108 spin/carry model (MAGNUS_LIFT etc.) is
  // untouched. Paired fixed-seed probe (tests/variant-rules-v133.cjs):
  // mean carry of a squared-up fly gains +5.6 m (N=120).
  if(this.variantRules?.metalBat&&!this.derby)speed*=1.03;
  // Low-rebound bat (v180 variant rule): the metal bat's mirror —
  // a flat -3% exit velocity, applied at the same single point so
  // the spin/carry model is untouched. Paired fixed-seed probe
  // (tests/low-rebound-v180.cjs): the reference fly loses 5.42 m
  // of mean carry (metal gains 5.59 m on the same probe), and a
  // mixed-swing probe loses 5.02 m — perceptible, not extreme.
  // normalizeVariantRules guarantees the two never combine.
  if(this.variantRules?.lowReboundBat&&!this.derby)speed*=.97;
  this.playEvents=[];const a=launch*Math.PI/180,flat=speed*Math.cos(a);
  const fly=clamp((launch-12)/30,0,1),flightLift=1-.28*fly;
  const quality=contact?clamp(contact.quality,0,1):(perfect?.88:.5);
  // Every mode, including the board and CPU derby, uses the same flight model.
  const spin=contactSpin302(launch,spray,quality,contact);
  if(this.regularPlay&&contact&&Number.isFinite(contact.timing)){const edge=clamp(Math.abs(spray)/(.25*Math.PI),0,1);spin.spinSide=Math.round(clamp(spin.spinSide*(1+.15*edge*Math.abs(contact.timing)),-2400,2400));}
  const {spinBack}=spin;
  const ball={x:0,y:0,z:1,vx:Math.sin(spray)*flat,vy:Math.cos(spray)*flat,
   vz:Math.sin(a)*speed*flightLift,bounces:0,flightRate:1+.53*fly,flightLift,...spin,liveSpin:this.regularPlay,physicsV302:true,irregular:false,realGround:true,wetField:this.weather==='rain'};
  if(fs&&fs.config.theme==='moon')ball.festivalGravity=.62;
  const landing=this.predictLanding(ball);const foul=!fairPosition(landing);
  const fielders=this.liveFielders(launch,spray);
  const candidate=fielders.map((f,i)=>({i,t:dist(f,landing)/(f.pickSpeed||f.speed)})).sort((a,b)=>a.t-b.t)[0]?.i??0;
  const extraRun=!foul&&Math.hypot(landing.x,landing.y)>=65?globalThis.NightHistorySkills?.bonus(this,this.batter,'T09')||0:0;
  const batterSpeed=this.runnerSpeed*(1+extraRun);
  const runners=[{id:this.batter.id,start:0,progress:0,x:0,y:0,batter:true,speed:batterSpeed}];this.bases.forEach((b,i)=>{if(b)runners.push({id:this.baseIds[i],start:i+1,progress:i+1,x:this.baseCoords[i+1].x,y:this.baseCoords[i+1].y,batter:false,speed:RUNNER_SPEED(this.runnerRating(this.lineups[this.side].find(p=>p.id===this.baseIds[i])))});});
  if(this.variety){const legs=this.baseCoords.slice(0,4).map((p,i)=>Math.hypot(p.x-this.baseCoords[i+1].x,p.y-this.baseCoords[i+1].y));for(const r of runners)r.legLengths=legs;}
  this.field={ball,landing,fielders,chaser:candidate,elapsed:0,foul,fairStatus:this.realBoard?undefined:'pending',cpu,perfect,trail:[],runners:this.derby||this.realBoard?[]:runners,characterSecondBefore:this.baseIds?.[1]??null,characterThirdBefore:this.baseIds?.[2]??null,characterChanceBefore:!!(this.bases[1]||this.bases[2]),outsAtContact:this.outs,throw:null,resolved:false,outcome:null,maxTravel:0,landingTime:landing.time||1, batterName:this.batter.name,runnerSpeed:batterSpeed};
  if(contact3D)this.field.contact3D=contact3D;
  if(contact?.brokenBat){this.field.brokenBat=true;this.field.batFragmentSide=this.battingHand==='L'?-1:1;}
  if(fs){this.field.festivalTargets=NightFestival.targets(fs);this.field.festivalContacts=[];}
  if(!this.realBoard&&(this.inMatch||this.mode==='practice')){this.field.manual={userControlled:(this.isFixture||!!this.challenge||this.mode==='career-bat')&&this.runnersCommanded(),selection:[],secured:false,holder:null,bag:null,initialBases:this.bases.slice(),initialIds:this.baseIds.slice(),outs:[],lastOut:null,fly:false,recovery:0};for(const r of runners)Object.assign(r,{base:r.start,furthest:r.start,autoTarget:r.batter?1:r.start,command:r.batter?1:r.start,waiting:!r.batter,out:false,scored:false,needsTag:false,chargedPitcherId:r.batter?this.pitcher.id:this.basePitcherIds[r.start-1]||this.pitcher.id,touchedAt:{[r.start]:0}});}
  // Presentation only: predict the actual fence crossing with the same integrator.
  // A margin above the fence and away from the pole excludes marginal shots.
  if(this.resultCutsEnabled&&!foul&&launch>12&&!this.replayView){
   const prediction=this.predictNoDoubt(ball);
   if(prediction)this.field.noDoubt={...prediction,variant:((this.batter.no||0)+this.inning+this.outs+Math.round(speed))%3,style:globalThis.NightBroadcastVisuals?.celebration(this.batter,this)||null};
  }
  this.field.trajectory=launch<8?'ground':launch<=22?'liner':launch>=36&&Math.hypot(landing.x,landing.y)<75?'blooper':'fly';this.field.wallHit=false;if(!this.realBoard)this.planIntercepts();
  if(this.field.manual){this.startForcedRunners();if(this.regularPlay&&!presentation?.bunt&&!foul)this.initializeRunnerReads();this.field.manual.selection=this.initialBatterSelection(this.field);}
  this.hit={distance:0,kind:'live',perfect,exitKmh:Math.round(speed*3.6),launchAngle:Math.round(launch),sprayAngle:Math.round(spray*180/Math.PI),spinBack,spinSide:spin.spinSide,contactQuality:quality,contactCore:contact?.core??quality,contactOffset:contact?.offset??0,swingStyle:contact?.style,powerContact:!!contact?.power,buntContact:!!presentation?.bunt,jammed:contact?.jam??0,brokenBat:!!contact?.brokenBat,...(contact3D?{contact3D}:{})};this.setPhase('field');this.emit('clear');this.emit('sound',perfect?'perfect':'hit');if(contact?.brokenBat)this.emit('sound','bat-break');
  if(!foul){if(this.field.trajectory==='ground')this.characterDefenseVoice('ground');else if(['fly','blooper'].includes(this.field.trajectory))this.characterDefenseVoice('fly');if(this.regularPlay)this.emit('sound','field-call');}
  this.emit('field',this.field);this.notify();
 }
 planIntercepts(){
  const f=this.field,b={...f.ball},samples=[];
  for(let t=.025;t<=f.landingTime+.035;t+=.025){
   if(b.physicsV302){for(let j=0;j<3&&!b.bounces;j++)moveBattedBall(b,1/120,this.windVector(),this.park);}else moveBattedBall(b,.025,this.windVector(),this.park);
   if(b.bounces)break;
   if(b.vz<0&&(fairPosition(b)||NightPlayers.insideFoul(this.park,b.x,b.y)))samples.push({x:b.x,y:b.y,z:b.z,t});
  }
  let routine=null,special=null,fallback=null;
  f.fielders.forEach((p,i)=>{
   // Plan an ordinary catch first; a dive/jump is a last resort, not the
   // earliest possible intercept. Use the same chase speed as live movement.
   const reachable=(q,allowSpecial)=>q.t>p.reaction&&catchType(p,q,Math.max(0,dist(p,q)-fielderTravel(p,chaseSpeed(p,i,q),q.t-p.reaction)),allowSpecial);
   const ordinary=samples.find(q=>reachable(q,false));
   const acrobatic=!ordinary&&!f.foul?samples.find(q=>reachable(q,true)):null;
   const point=ordinary||acrobatic;
   p.intercept=point?{x:point.x,y:point.y,time:point.t}:{...f.landing,time:f.landingTime+fielderETA(p,f.landing,chaseSpeed(p,i,f.landing),p.reach)};
   const candidate={i,t:p.intercept.time,air:!!point};
   if(ordinary){if(!routine||candidate.t<routine.t)routine=candidate;}
   else if(acrobatic){if(!special||candidate.t<special.t)special=candidate;}
   else if(!fallback||candidate.t<fallback.t)fallback=candidate;
  });
  const best=routine||special||fallback;
  f.routineCatch=routine;
  f.chaser=best?.i??f.chaser;
  f.catchable=!!best?.air;
 }
 predictNoDoubt(initial){
  const b={...initial},wind=this.windVector(),step=1/120;
  for(let i=1;i<=1200;i++){
   const prev={x:b.x,y:b.y,z:b.z,bounces:b.bounces};
   moveBattedBall(b,step,wind,this.park);
   if(b.bounces)return null;
   const cross=fenceCross302(this.park,prev,b);
   if(!cross)continue;
   const angle=Math.atan2(cross.x,cross.y),height=NightPlayers.fenceHeight(this.park,angle);
   if(Math.abs(angle)>Math.PI/4-.055||cross.z<height+4||!fairPosition(cross))return null;
   return {x:cross.x,y:cross.y,z:cross.z,time:i*step};
  }
  return null;
 }
 // Presentation-only forecast; the renderer supplies the actual seating geometry.
 armFoulWarning(audienceAt){
  const f=this.field;
  if(!f||f.resolved||f.ball?.bounces||!f.foul||f.trajectory==='ground'||this.mirror||this.replayView||this.fastForward||this._simulatingCareerPlate||this.realBoard||typeof audienceAt!=='function')return false;
  const b={...f.ball},step=b.physicsV302?1/120:.01,wind=this.windVector();
  for(let t=step;t<=16;t+=step){
   moveBattedBall(b,step,wind,this.park);
   if(b.bounces)break;
   if(!fairPosition(b)&&b.z>.12&&audienceAt(b.x,b.y,b.z)){
    if(f.routineCatch?.t<t-.45){
     const actor=f.fielders?.[f.routineCatch.i],q=actor?.intercept;
     if(q&&!audienceAt(q.x,q.y,1.9))return false;
    }
   f.fanTarget={x:b.x,y:b.y,z:b.z,time:f.elapsed+t};
    f.foulWarningAt=Math.max(f.elapsed,f.elapsed+t-2.2);
    this.maybeFoulWarning();
    return true;
   }
  }
  return false;
 }
 maybeFoulWarning(){
  const f=this.field;
  if(!f||f.resolved||f.ball?.bounces||f.foulWarningPlayed||!Number.isFinite(f.foulWarningAt)||f.elapsed+1e-6<f.foulWarningAt||this.mirror||this.replayView||this.fastForward||this._simulatingCareerPlate)return;
  f.foulWarningPlayed=true;
  this.emit('sound','foul-ball-warning');
 }
 // Deterministic editor probe. Shares flight, surface/roof, pole, fence ray
 // intersection and bounce code with the live engine. No fielders, errors,
 // random hops or gameplay events; it reports geometry, not a final hit ruling.
 static stadiumTestHit(park,opts={}){
  if(!park?.customSpec)throw new TypeError('Custom park required');
  const presets={liner:[43,15],fly:[49,55],wall:[47,31],ground:[36,-5]};
  const type=Object.hasOwn(presets,opts.type)?opts.type:'wall';
  const direction=Number.isInteger(opts.direction)?clamp(opts.direction,0,4):2;
  const spray=[-.765,-Math.PI/8,0,Math.PI/8,.765][direction];
  const [speed,launch]=presets[type],a=launch*Math.PI/180,flat=speed*Math.cos(a),fly=clamp((launch-12)/30,0,1),flightLift=1-.28*fly;
  const spin=contactSpin302(launch,spray,.88,{side:0,timing:0});
  // A line drill uses an intentionally square, low-hook ball near either pole.
  // Normal batted-ball spin is unchanged, and wind can still push it foul.
  if(direction===0||direction===4)spin.spinSide=0;
  const indoor=NightGame.isIndoorPark(park),rawWeather=opts.weather??park.customSpec.weather;
  const weather=indoor?'clear':(['rain','clear','cloudy'].includes(rawWeather)?rawWeather:'clear');
  const w=opts.wind,validWind=typeof w==='number'?Number.isFinite(w):w&&Number.isFinite(w.x)&&Number.isFinite(w.y);
  const profile={park,weather,wind:0,windNow:NightGame.prototype.windNow};
  let wind=indoor?0:validWind?(typeof w==='number'?clamp(w,-20,20):{x:clamp(w.x,-20,20),y:clamp(w.y,-20,20)}):NightGame.prototype.windVector.call(profile);
  const b={x:0,y:0,z:1,vx:Math.sin(spray)*flat,vy:Math.cos(spray)*flat,
   vz:Math.sin(a)*speed*flightLift,bounces:0,flightRate:1+.53*fly,flightLift,...spin,physicsV302:true,realGround:true,wetField:weather==='rain'};
  const point=t=>({x:b.x,y:b.y,z:b.z,t});
  const samples=[point(0)],events=[],contact={roof:false},dt=1/120;
  let outcome='short',firstBounce=null,wallHit=false,over=false,roofHit=false,mileage=0,crossing=null,last=0;
  for(let i=1;i<=1440;i++){
   const t=i*dt,prev={x:b.x,y:b.y,z:b.z,bounces:b.bounces};last=t;contact.roof=false;
   moveBattedBall(b,dt,wind,park,contact);
   let travel=Math.hypot(b.x,b.y);
   mileage=Math.max(mileage,travel);
   if(contact.roof){roofHit=true;events.push({kind:'roof',...point(t)});}
   if(!firstBounce&&b.bounces){firstBounce=point(t);events.push({kind:'ground',...firstBounce});}
   if(!over){
    const pole=!wallHit&&!prev.bounces?poleContact302(park,prev,b):null;
    const cross=!pole?fenceCross302(park,prev,b):null;
    if(pole){outcome='pole';over=true;crossing=pole;events.push({kind:'pole',...pole,t});}
    else if((cross&&!prev.bounces&&!fairPosition(cross))||(b.bounces&&groundFairDecision302(b,19.4)==='foul')||(!fairPosition(b)&&!NightPlayers.insideFoul(park,b.x,b.y))){
     outcome='foul';break;
    }else if(fairPosition(cross||b)){
     const theta=Math.atan2(b.x,b.y),wall=NightPlayers.wallDistance(park,theta);
     if(cross||travel>=wall){
      const q=cross||point(t),at=Math.atan2(q.x,q.y),clear=!wallHit&&q.z>NightPlayers.fenceHeight(park,at);
      crossing??=q;
      if(clear){outcome=b.bounces?'ground-rule':'over';over=true;events.push({kind:'over',...q,t});}
      else{outcome='wall';wallHit=true;events.push({kind:'wall',...q,t});reboundOffWall(b,park,theta,wall);}
     }
    }
   }
   if(i%4===0||contact.roof) samples.push(point(t));
   if(over&&b.bounces||b.bounces&&b.vz===0&&Math.hypot(b.vx,b.vy)<=GROUND_STOP_SPEED)break;
  }
  if(samples.at(-1).t!==last)samples.push(point(last));
  const theta=crossing?Math.atan2(crossing.x,crossing.y):spray;
  return {samples,events,outcome,wall:{distance:NightPlayers.wallDistance(park,theta),height:NightPlayers.fenceHeight(park,theta),crossingHeight:crossing?.z??null},
   roofHit,firstBounce,weather,wind,mileage,shot:{type,direction,speed,launch,...spin,dt}};
 }
 predictLanding(initial){
  const b={...initial};
  const step=b.physicsV302?1/120:.01;
  for(let i=1;i<=Math.round(16/step);i++){
   moveBattedBall(b,step,this.windVector(),this.park);
   if(b.bounces)return{x:b.x,y:b.y,time:i*step};
  }
  return{x:b.x,y:b.y,time:16};
 }
 readGroundBall(){
  const f=this.field;
  if(f.groundRead&&f.elapsed<f.groundRead.until)return f.groundRead;
  const b={...f.ball},wind=this.windVector();
  let best=null;
  for(let i=0;i<=36&&!best;i++){
   const t=i*.1;
   if(b.z<1.25&&(b.bounces||f.wallHit)){
    f.fielders.forEach((p,index)=>{
     if(f.looseBall==='pitch'&&p.name!=='C')return;
     const eta=fielderETA(p,b,chaseSpeed(p,index,b),p.reach)+Math.max(0,Math.max(p.reaction,p.recoverAt??0)-f.elapsed);
     if(eta<=t+.04&&(!best||eta<best.eta))best={x:b.x,y:b.y,index,t,eta};
    });
   }
   if(!best)for(let j=0;j<(b.physicsV302?12:6);j++)f.looseBall?this.moveLooseBall(b,b.physicsV302?1/120:1/60):moveBattedBall(b,b.physicsV302?1/120:1/60,wind,this.park);
  }
  if(!best){for(let index=0;index<f.fielders.length;index++){const p=f.fielders[index];if(f.looseBall==='pitch'&&p.name!=='C')continue;const eta=fielderETA(p,b,chaseSpeed(p,index,b),p.reach)+Math.max(0,Math.max(p.reaction,p.recoverAt??0)-f.elapsed);if(!best||eta<best.eta)best={x:b.x,y:b.y,index,t:Math.max(3.6,eta),eta};}}
  return f.groundRead={...best,at:f.elapsed+best.t,until:f.elapsed+.12};
 }
 landingIndicator(){
  const f=this.field;if(!f||f.foul||f.resolved||f.manual?.secured||f.wallHit||f.overFence||f.throw||f.ball.bounces>0)return null;
  const kind=f.trajectory==='ground'?'ground':f.trajectory==='liner'?'liner':'fly';
  const remaining=Math.max(0,1-Math.min(1,f.elapsed/(f.landingTime||f.landing.time||1)));
  return {x:f.landing.x,y:f.landing.y,kind,scale:remaining,remaining:Math.max(0,(f.landingTime||f.landing.time||1)-f.elapsed)};
 }
 initializeRunnerReads(){
  const f=this.field,twoOuts=f.outsAtContact>=this.outsNeeded-1;
  for(const r of f.runners){
   const player=r.batter?this.batter:this.lineups[this.side].find(p=>p.id===r.id);
   const read=runnerReadProfile(player?.run??65,this.conditionFor(player),f.trajectory,twoOuts,r.batter);
   r.startDelay=read.delay;r.flyLead=read.flyLead;
   // On contact take a short secondary lead only if a runner is committed.
   // A catchable fly keeps runners near the bag and preserves retouch rules.
   if(!r.batter&&r.command>r.start&&!r.readingFly){
    r.progress=r.start+Math.min(.075,this.runnerLeadMeters(r.start)/legLength(r,r.start)*.65);
    this.projectRunner(r);
   }
  }
 }
 startForcedRunners(){
  for(const r of this.field.runners){
   if(r.batter||r.out||r.scored||r.progress!==r.start||r.command!==r.start)continue;
   const next=this.manualForceBase(r);
   if(next){r.command=next;r.waiting=false;r.contactAdvance=true;r.readingFly=this.holdForCatch();}
  }
 }
 holdForCatch(){
  const f=this.field;
  return f.outsAtContact<this.outsNeeded-1&&f.trajectory!=='ground'&&f.catchable&&!f.wallHit&&!f.ball.bounces&&!f.manual.secured;
 }
 updateRunners(dt){
  const f=this.field;if(f.manual&&!f.resolved){this.updateManualRunners(dt);return;}
  // Lead runners move first. Reserve space on the path so a faster trailing
  // runner cannot pass or stand on the same base as the runner ahead.
  let ahead=Infinity;
  for(const r of [...f.runners].sort((a,b)=>b.start-a.start)){
   if(r.out)continue;
   const forced=f.ball.bounces>0&&!f.foul&&this.bases.slice(0,r.start).every(Boolean);
   const provisional=r.batter?1:((f.outsAtContact===this.outsNeeded-1||forced)&&!f.foul?Math.min(4,r.start+1):r.start);
   const target=Math.min(r.target??provisional,ahead-.12);
   const delta=target-r.progress;r.running=Math.abs(delta)>.01;
   r.progress+=Math.sign(delta)*Math.min(Math.abs(delta),dt*r.speed/legLength(r,delta>=0?Math.floor(r.progress):Math.ceil(r.progress)-1));
   r.progress=clamp(r.progress,0,4);ahead=r.progress>=4?Infinity:r.progress;
   const i=Math.min(3,Math.floor(r.progress)),u=r.progress-i;r.x=this.baseCoords[i].x+(this.baseCoords[i+1].x-this.baseCoords[i].x)*u;r.y=this.baseCoords[i].y+(this.baseCoords[i+1].y-this.baseCoords[i].y)*u;
  }
 }
 playConfirmedHitAudio(){
  const f=this.field;
  if(f?.hitVoicePlayed)return;
  if(f)f.hitVoicePlayed=true;
  // Old in-progress saves may have played the result music before the voice.
  if(!f?.hitMusicPlayed){
   if(f)f.hitMusicPlayed=true;
   this.emit('music-result',{kind:'hit',player:this.batter.id,side:this.side});
  }
  this.characterDefenseVoice('miichan-hit-allowed');
  this.characterVoice('miichan-hit');
 }
 updateLiveHitMusic(){
  const f=this.field,m=f.manual;
  if(!this.inMatch||!m||f.pitchLoose||f.resolved||f.foul||f.fairStatus!=='fair'||f.hitVoicePlayed||f.overFence||!f.ball.bounces||m.fly||this.outs>=this.outsNeeded)return;
  const batter=f.runners.find(r=>r.batter);
  if(!batter||batter.out||batter.furthest<1||f.misplay&&f.errorWouldOut||this.baseCall||m.closeCall&&!m.closeCall.done)return;
  if(m.outs.some(o=>o.type==='force')||f.runners.some(r=>!r.out&&!r.scored&&this.manualForceBase(r)))return;
  // A runner can touch the bag just before the throw creates a challenge.
  const th=f.throw,base=th?.base;
  const contested=base&&f.runners.find(r=>!r.out&&r.start+1===base&&
   (r.batter||m.initialBases.slice(0,r.start).every(Boolean)));
  const touched=contested?.touchedAt?.[base];
  if(touched!=null&&f.elapsed+Math.max(0,th.duration-th.t)-touched<=BASE_REVIEW_WINDOW+.034)return;
  this.playConfirmedHitAudio();
 }
 specialAttempt(index,type,difficulty=1){
  const f=this.field,p=f.fielders[index];f.specialAttempts ||= {};
  if(f.specialAttempts[index]!==undefined)return false;
  const pass=this.gameDraw()<specialFieldChance(p,difficulty*clamp(1-(this.cpuSkill('field',this.side==='home'?'away':'home')??0)*.18,.7,1.2),this.weather==='rain');
  f.specialAttempts[index]=pass?type:'failed';
  // An unsuccessful optional reach must not disable normal pursuit/catches.
  // Actual drops and bobbles still have their separate recovery penalties.
  return pass;
 }
 markGreat(index,type,confirmed=false){
  const f=this.field,p=f.fielders[index],label=SPECIAL_LABELS[type];if(!p||!label||f.foul||f.misplay)return;
  if(f.greatPlay?.confirmed)return;
  f.greatPlay={type,fielder:index,time:f.elapsed,x:p.x,z:p.y,label:label[0],confirmed};
  if(confirmed&&!this.mirror&&!this.fastForward&&!this.spectate&&!this.replayView)this.emit('sound','great');
 }
 tryRobbery(wall,angle,contact=null){
  const f=this.field,manual=this.directedDefense&&this.regularPlay,a=f.catchMove;
  if(manual&&(a?.kind!=='robbery'||f.elapsed-a.at<.09||f.elapsed-a.at>.57))return false;
  const b=contact||f.ball,i=manual?a.i:f.chaser,p=f.fielders[i];if(this.derby||f.foul||b.bounces||i<6||!p||f.ball.vz>=0)return false;
  const height=NightPlayers.fenceHeight(this.park,angle);
  const apex=manual?Math.sin(Math.PI*(f.elapsed-a.at)/.66):1;
  const reach=gloveHeight(p)+(manual?(.88+.35*athleticReach(p))*apex:.9);
  if(height>3.1||b.z>Math.min(height+(manual?.58:.35),reach)||b.z<height||dist(p,b)>catchReach(p)+.65||f.elapsed<p.reaction)return false;
  if(!manual&&!this.specialAttempt(i,'robbery',2.1))return false;
  this.fieldingAction(i,'robbery');if(manual){a.caught=true;p.action.time=a.at;}this.markGreat(i,'robbery',true);
  if(f.manual)this.secureManualBall(i,true);else this.finishBall('flyout');return true;
 }
 fieldingAction(index,type,success=true){
  const f=this.field,actor=f.fielders[index];
  actor.action={type,time:f.elapsed,success,dx:f.ball.x-actor.x,dy:f.ball.y-actor.y,speedKmh:Math.hypot(f.ball.vx||0,f.ball.vy||0,f.ball.vz||0)*3.6};
  const observe=closeObserver(this);
  if(observe&&success&&(type==='pickup'||type==='stop'))noteClose(observe,this,'pickup',[index,type]);
  const calls={...SPECIAL_LABELS,bobble:['MISPLAY','打球を後逸'],wild:['WILD THROW','送球がそれた']};
  if(!calls[type])return;
  if(SPECIAL_LABELS[type]){if(success){this.playEvents.push({type,fielder:index,time:f.elapsed,success:true});f.fieldingNote=calls[type][1];}return;}
  const [en,ja]=calls[type];
  f.fieldingNote=ja;
  this.playEvents.push({type,fielder:index,time:f.elapsed});
  this.message(en,ja,actor.player,type==='wild'||type==='bobble'?'neutral':'out');
 }
 dropFly(index){
  const f=this.field,b=f.ball,p=f.fielders[index];
  if(f.misplay||f.buntResult||this.runningDemo||p.fieldRating==null)return false;
  const reach=dist(p,b)/Math.max(.5,catchReach(p)),moving=(p.moveSpeed||0)/Math.max(1,p.speed),hard=reach>.82||moving>.8||Math.hypot(p.x-p.startX,p.y-p.startY)>9;
  const difficulty=hard?clamp(.85+reach*.55+moving*.35,.8,2.1):.10;
  if(this.gameDraw()>=fieldErrorChance(p,difficulty*clamp(1-(this.cpuSkill('field',this.side==='home'?'away':'home')??0)*.52,.35,1.4),this.weather==='rain'))return false;
  f.errorWouldOut=reach<=1&&b.z<=gloveHeight(p);
  const errors=(this.side==='home'?'away':'home')+'Errors';
  this[errors]=(this[errors]||0)+1;
  f.misplay='drop';f.groundRead=null;p.recoverAt=f.elapsed+.7;
  b.z=0;b.vz=0;b.bounces=Math.max(1,b.bounces);b.vx*=.35;b.vy*=.35;
  this.fieldingAction(index,'bobble');this.emit('sound','bounce');
  return true;
 }
 bobbleGrounder(index){
  const f=this.field,b=f.ball,p=f.fielders[index];
  const speed=Math.hypot(b.vx,b.vy),difficult=speed>23||speed>13&&b.z>.30;
  if(f.misplay||f.buntResult||this.runningDemo||p.fieldRating==null)return false;
  const reach=dist(p,b)/Math.max(.5,p.reach),difficulty=difficult?clamp(.7+speed/36+b.z*.4+reach*.25+(b.irregular?.3:0),.75,2.2):.10;
  if(this.gameDraw()>=fieldErrorChance(p,difficulty*clamp(1-(this.cpuSkill('field',this.side==='home'?'away':'home')??0)*.52,.35,1.4),this.weather==='rain'))return false;
  const runner=f.runners.find(r=>r.batter);f.errorWouldOut=!!runner&&index<6&&this.baseThrow(index,1,.25).duration+.20<runTime(runner,1);
  const errors=(this.side==='home'?'away':'home')+'Errors';
  this[errors]=(this[errors]||0)+1;
  f.misplay='bobble';f.groundRead=null;p.recoverAt=f.elapsed+.48;
  b.vx*=.58;b.vy*=.68;b.vz=Math.max(.5,b.vz);
  this.fieldingAction(index,'bobble');this.emit('sound','bounce');
  return true;
 }
 prepareFieldThrow(plan){
  const f=this.field,p=f.fielders[plan.fromIndex],length=dist(plan.from,plan.to);
  if(!p)return plan;
  const acrobatic=plan.throwStyle==='jump-throw';
  const style=acrobatic&&plan.throwStyle!=='bounce'?'jump-throw':plan.throwStyle||(length>40?'crow-hop':p.pickupStyle==='backhand'?'sidearm':p.pickupStyle==='charge'?'running':'overhand');
  plan={...plan,throwStyle:style};
  if(f.misplay||this.runningDemo||length<(plan.power?8:14)||p.fieldRating==null)return plan;
  const rating=throwRating(p),rangeRisk=1+clamp((plan.throwExcess||0)/45,0,.65),balanceRisk=1+(1-(plan.throwBalance??1))*(this.regularPlay?1.28:.65)+(acrobatic?.52:plan.throwStyle==='running'?.35:0);
  const powerRisk=plan.power?1.25+(100-rating)*.008:1;
  const error=fieldErrorChance({...p,catchRating:Math.round(p.fieldRating*.65+rating*.35)},(length>42?1.3:length>=31?.55:.24)*rangeRisk*balanceRisk*powerRisk,this.weather==='rain');
  if(this.gameDraw()>=error)return plan;
  const offset=this.gameRange(2.5,4.3)*(plan.power?1.16:1)*(this.gameDraw()<.5?-1:1);
  const wanted=plan.to;
  const to={x:wanted.x+(wanted.y-plan.from.y)/length*offset,y:wanted.y-(wanted.x-plan.from.x)/length*offset};
  const errors=(this.side==='home'?'away':'home')+'Errors';
  this[errors]=(this[errors]||0)+1;
  f.misplay='wild';const runner=f.runners.find(r=>r.id===plan.runnerId);f.errorWouldOut=!!runner?.batter&&plan.duration+.15<runTime(runner,1);this.fieldingAction(plan.fromIndex,'wild');
  return {...plan,to,coverAt:wanted,wild:true,duration:plan.duration+(dist(plan.from,to)-length)/Math.max(.1,plan.throwSpeed||armVelocity(p))};
 }
 // Missed throws retain flight momentum. Loose balls are live even in foul
 // ground, and can bank off the playable boundary without becoming a foul hit.
 moveLooseBall(b,dt){
  const before={x:b.x,y:b.y},bounce=moveBattedBall(b,dt,this.windVector(),this.park);
  const angle=Math.atan2(b.x,b.y),rad=Math.hypot(b.x,b.y),fair=fairPosition(b);
  const limit=globalThis.NightStadium?.mochi(this.park)?NightStadium.boundary(this.park,angle):fair?NightPlayers.wallDistance(this.park,angle):Math.min(NightPlayers.wallDistance(this.park,Math.sign(b.x||1)*Math.PI/4), (this.park.foulWidth||18)/Math.max(.12,Math.abs(Math.sin(angle))-Math.cos(angle))*Math.SQRT2);
  const backstop=(!globalThis.NightStadium?.mochi(this.park)?-(this.park.foulWidth||18): -Infinity);
  if(b.y<backstop){b.y=backstop+.2;b.vy=Math.abs(b.vy)*.35;b.vx*=.75;return 'wall';}
  if(rad>limit-.35&&rad>0){
   const q=Math.max(.2,limit-.45)/rad;b.x*=q;b.y*=q;
   const nx=Math.sin(angle),ny=Math.cos(angle),v=b.vx*nx+b.vy*ny;
   if(v>0){b.vx=(b.vx-1.35*v*nx)*.78;b.vy=(b.vy-1.35*v*ny)*.78;}
   return 'wall';
  }
  return bounce?'bounce':null;
 }
 releaseMissedThrow(th,runner){
  const f=this.field,m=f.manual,b=f.ball,receiver=f.fielders[th.receiver];
  m.secured=false;m.holder=null;m.bag=null;f.groundRead=null;f.catchable=false;f.looseBall='throw';
  if(!f.misplay){
   f.misplay='wild';const side=this.side==='home'?'away':'home';
   if(this.inMatch)this[side+'Errors']=(this[side+'Errors']||0)+1;
   f.errorWouldOut=!!runner?.batter&&!runner.out&&runner.furthest<1;
   this.fieldingAction(th.fromIndex,'wild');
  }
  if(receiver){receiver.recoverAt=f.elapsed+.15;f.chaser=th.receiver;}
  this.safeOnThrow(runner,th.base);
  const dx=th.to.x-th.from.x,dy=th.to.y-th.from.y,length=Math.hypot(dx,dy)||1;
  const speed=clamp(length/Math.max(.1,th.duration-(th.release||0))*.74,9,29);
  Object.assign(b,{vx:dx/length*speed,vy:dy/length*speed,vz:-2.5,z:Math.max(.2,b.z),bounces:0,flightRate:1,flightLift:1,spinBack:0,spinSide:0});
  f.landing={x:b.x+b.vx*.4,y:b.y+b.vy*.4};f.wallHit=false;
  this.notify();
 }
 updateLooseBall(dt,move){
  const f=this.field,b=f.ball,kind=this.moveLooseBall(b,dt);
  if(kind){f.groundRead=null;this.emit('sound',kind);}
  const read=this.readGroundBall();if(!read)return;
  f.chaser=read.index;
  const chaser=f.fielders[read.index],used=new Set([read.index]);
  // The pitcher covers home while the catcher retrieves a pitch; other
  // fielders cover bases that a runner could try to reach.
  for(const base of [4,3,2,1]){
   if(!f.runners.some(r=>!r.out&&!r.scored&&r.progress<=base&&r.command>=base-1))continue;
   const index=(COVER[base]||[]).filter(i=>!used.has(i)&&f.fielders[i]).sort((a,c)=>dist(f.fielders[a],this.baseCoords[base])-dist(f.fielders[c],this.baseCoords[base]))[0];
   if(index!=null){used.add(index);f.fielders[index].target=this.baseCoords[base];}
  }
  for(let i=0;i<f.fielders.length;i++){
   const p=f.fielders[i],dest=i===read.index?read:used.has(i)?p.target:{x:p.startX,y:p.startY};
   p.target=dest;if(f.elapsed>=Math.max(p.reaction,p.recoverAt??0))move(p,dest,i===read.index?chaseSpeed(p,i,dest):p.speed);
  }
  if(b.z<1.25&&dist(chaser,b)<=chaser.reach&&f.elapsed>=Math.max(chaser.reaction,chaser.recoverAt??0)){
   f.looseBall=null;f.groundRead=null;this.fieldingAction(read.index,'pickup');this.secureManualBall(read.index);return;
  }
  f.trail.push({x:b.x,y:b.y,z:b.z});if(f.trail.length>14)f.trail.shift();
 }
 // A called foul is dead for gameplay, but its existing velocity is kept
 // for a brief visual follow-through. No fielding, runner or scoring logic.
 updateFoulMotion(dt){
  const f=this.field;
  if(!f||f.outcome!=='foul'||!f.resolved||!(f.foulMotionRemaining>0)||dt<=0)return;
  let remaining=Math.min(dt,f.foulMotionRemaining);
  f.foulMotionRemaining=Math.max(0,f.foulMotionRemaining-remaining);
  const b=f.ball;
  while(remaining>1e-6){
   const step=Math.min(remaining,1/120);
   const landed=moveBattedBall(b,step,this.windVector(),this.park);
   if(landed&&b.bounces<=3)this.emit('sound','bounce');
   remaining-=step;
  }
  f.trail.push({x:b.x,y:b.y,z:b.z});if(f.trail.length>14)f.trail.shift();
 }
 updateBoardField(dt){
  const f=this.field,b=f.ball,prev={x:b.x,y:b.y,z:b.z},bounced=b.bounces>0;
  const impact=moveBattedBall(b,dt,this.windVector(),this.park);
  if(impact&&b.bounces<=3)this.emit('sound','bounce');
  f.maxTravel=Math.max(f.maxTravel,Math.hypot(b.x,b.y));this.hit.distance=Math.round(f.maxTravel);
  const result=NightRealBoard.contact(prev,b,this.park,bounced);
  if(result){Object.assign(b,result.point);f.wallHit=result.source==='wall';f.overFence=result.kind==='hr';f.groundRule=result.source==='over'&&result.kind==='double';if(f.wallHit||result.source==='machine')this.emit('sound','wall');this.finishBoardBall(result);return;}
  f.trail.push({x:b.x,y:b.y,z:b.z});if(f.trail.length>14)f.trail.shift();
  if(b.bounces>0&&!NightRealBoard.fair(b)){f.foul=true;this.finishBoardBall(NightRealBoard.stop(b));return;}
  if(NightRealBoard.settle(b))this.finishBoardBall(NightRealBoard.stop(b));
 }
 finishBoardBall(result){
  const f=this.field;if(f.resolved)return;
  f.boardResult={id:result.id,kind:result.kind,source:result.source,point:result.point};
  f.foul=result.kind==='foul';f.fieldingNote=result.source==='machine'?'投球マシン直撃 · OUT':result.source==='wall'?'フェンス命中':result.source==='target'?'ターゲット命中':result.source==='stop'?'停止位置':'';
  if(result.kind==='doubleplay'){
   const base=this.bases.findIndex(Boolean);
   if(base>=0&&this.outs<this.outsNeeded-1){
    this.bases[base]=false;this.baseIds[base]=null;this.basePitcherIds[base]=null;
    this.addOut();this.addOut();f.resolved=true;f.outcome='doubleplay';this.hit.kind='doubleplay';
    this.completePitch('doubleplay');this.endAtBat('doubleplay');this.resetCount();this.checkEnd();
    this.message('DOUBLE PLAY','ダブルプレー','黒パネル命中 · '+this.outs+'アウト','out');this.characterFieldResult('out');this.emit('cue','out');this.emit('sound','out');this.setPhase('result');this.emit('hit',this.hit);this.notify();return;
   }
   f.boardResult.kind='groundout';this.finishBall('groundout');return;
  }
  this.finishBall(result.kind);
 }
 updateField(dt){
  const f=this.field,b=f.ball;f.elapsed+=dt;
  this.maybeFoulWarning();
  if(this.realBoard){this.updateBoardField(dt);return;}
  const move=(p,target,speed)=>moveFielder(p,target,speed,dt);
  this.updateRunners(dt);
  if(this.phase!=='field')return;
  // Trigger once when the batter actually starts moving on a fair ball.
  if(!f.foul&&!f.resolved&&!f.characterRunPlayed&&f.runners.some(r=>r.batter&&!r.out&&r.progress>0)){
   f.characterRunPlayed=true;this.characterVoice('run');
  }
  this.updateLiveHitMusic();
  if(f.manual?.secured){this.updateManualDefense(dt,move);return;}
  if(f.looseBall){this.updateLooseBall(dt,move);return;}
  if(f.throw){
   const th=f.throw,arrived=this.stepReturn(th,b,dt);
   f.fielders.forEach((p,i)=>{if(i!==th.fromIndex)move(p,i===th.receiver?(th.coverAt||th.to):p.target,p.speed);else p.running=false;});
   if(arrived){
    const receiver=f.fielders[th.receiver],caught=canReceiveThrow(receiver,th.to);
    if(caught)this.emit('sound','catch');
    const base=th.base??this.baseCoords.findIndex((bag,i)=>i>0&&dist(bag,th.to)<.01);
    const runner=f.runners.find(r=>base===2?r.start===1:r.batter);
    const force=['groundout','forceout','doubleplay','buntout','sacrifice'].includes(th.result);
    const observe=closeObserver(this);
    if(observe)noteClose(observe,this,'receive',[th,base,caught,caught&&!!this.baseCoords[base]&&dist(receiver,this.baseCoords[base])<=BAG_REACH,runner]);
    if(!caught&&f.buntResult&&this.inMatch&&f.runners.length){
     f.throw=null;f.manual={userControlled:this.runnersCommanded(),selection:[],secured:false,holder:null,bag:null,initialBases:this.bases.slice(),initialIds:this.baseIds.slice(),outs:[],lastOut:null,fly:false,recovery:0};
     for(const r of f.runners){r.base=r.start;r.furthest=Math.max(r.start,Math.floor(r.progress));r.command=Math.min(4,Math.max(r.start+(r.batter?1:0),Math.ceil(r.progress)));r.waiting=false;r.touchedAt??={[r.start]:0};}
     this.startForcedRunners();this.releaseMissedThrow(th,runner);return;
    }
    if(force&&(!caught||!this.baseCoords[base]||dist(receiver,this.baseCoords[base])>BAG_REACH||!runner||runner.out||runner.progress>=base-1e-6)){
     if(runner&&!runner.out&&runner.progress>=base-1e-6)this.playCall('safe',base);
     this.finishBall(f.forceOutRecorded?'forceout':f.buntResult?'buntsingle':'single');return;
    }
    if(force)this.playCall('out',base);
    if(th.relay&&this.outs<this.outsNeeded-1){
     this.addOut();f.forceOutRecorded=true;
     runner.out=true;runner.running=false;
     f.throw={...th.relay,from:{...th.to},t:0};this.queueThrowSound();this.notify();
    }else this.finishBall(th.result);
   }
   return;
  }
  if(this.derby?.festival&&!f.foul){const fs=this.derby.festival;f.festivalContacts??=[];NightFestival.scan(fs,f.festivalContacts,b,f.elapsed,f.festivalTargets);if(NightFestival.special(fs)==='multi'){if(!f.festivalGhosts){f.festivalGhosts=[-.22,.22].map(a=>({...b,vx:b.vx*Math.cos(a)+b.vy*Math.sin(a),vy:b.vy*Math.cos(a)-b.vx*Math.sin(a)}));}for(const ghost of f.festivalGhosts){moveBattedBall(ghost,dt,this.windVector(),this.park);if(Math.abs(Math.atan2(ghost.x,ghost.y))<=Math.PI/4)NightFestival.scan(fs,f.festivalContacts,ghost,f.elapsed,f.festivalTargets);}}}
  const prevBall={x:b.x,y:b.y,z:b.z,bounces:b.bounces};
  if(moveBattedBall(b,dt,this.windVector(),this.park)&&b.bounces<=2){
   // Irregular hop (v107 physics): ~3% of infield grounders kick sideways
   // or hop on their first bounce. Small enough that the fielder's cached
   // read goes stale and he sometimes reacts late — never a sure error.
   if(b.bounces===1&&!b.irregular&&!f.foul&&!f.buntResult&&!this.derby&&f.trajectory==='ground'&&Math.hypot(b.x,b.y)<42&&this.gameDraw()<clamp(.03*groundFactors(this.park,b).irregular*(b.wetField?1.25:1)*clamp(Math.hypot(b.vx,b.vy)/24,.55,1.5),.01,.055)){
    b.irregular=true;const kick=clamp(Math.hypot(b.vx,b.vy)*.055,.55,1.8);b.vx+=this.gameRange(-kick,kick);b.vz=Math.max(b.vz,this.gameRange(.9,2.25));f.groundRead=null;
   }
   f.impact={type:'bounce',x:b.x,y:b.y,time:f.elapsed};
   this.emit('sound','bounce');
  }
  const travel=Math.hypot(b.x,b.y);f.maxTravel=Math.max(f.maxTravel,travel);this.hit.distance=Math.round(f.maxTravel);
  const pending=f.fairStatus==='pending',baseY=19.4;
  const pole=pending&&!prevBall.bounces?poleContact302(this.park,prevBall,b):null;
  const crossing=pending&&!pole?fenceCross302(this.park,prevBall,b):null;
  if(pole){markFair302(f,'fair');f.overFence=true;f.maxTravel=Math.max(f.maxTravel,Math.hypot(pole.x,pole.y));}
  else if(crossing&&!prevBall.bounces){markFair302(f,fairPosition(crossing)?'fair':'foul');}
  else if(pending&&b.bounces){const decision=groundFairDecision302(b,baseY);if(decision)markFair302(f,decision);}
  if(f.fairStatus==='foul'){
   if(this.derby){f.derbyLanding={x:b.x,y:b.y};this.finishDerbyBall(false);}
   else this.finishBall('foul');
   return;
  }
  if(f.fairStatus==='pending'&&!fairPosition(b)&&!NightPlayers.insideFoul(this.park,b.x,b.y)){
   markFair302(f,'foul');if(this.derby)this.finishDerbyBall(false);else this.finishBall('foul');return;
  }
  const angle=Math.atan2(b.x,b.y),wall=NightPlayers.wallDistance(this.park,angle);
  if(!f.overFence&&(f.fairStatus?fairPosition(crossing||b):!f.foul)&&(crossing||travel>=wall)){
   if(f.fairStatus==='pending')markFair302(f,'fair');
   const crossingAngle=crossing?Math.atan2(crossing.x,crossing.y):angle;
   const clearsWall=!f.wallHit&&(crossing?.z??b.z)>NightPlayers.fenceHeight(this.park,crossingAngle);
   if(clearsWall&&b.bounces&&!this.derby){f.groundRule=true;this.finishBall('double');return;}
   if(clearsWall&&!b.bounces){if(this.tryRobbery(wall,crossingAngle,crossing))return;f.overFence=true;}
   else{
    this.emit('sound','wall');f.impact={type:'wall',x:b.x,y:b.y,time:f.elapsed};f.wallHit=true;f.groundRead=null;f.wallAt=f.elapsed;reboundOffWall(b,this.park,angle,wall);
    if(this.derby){const landing=this.predictLanding(b);f.landing=landing;f.landingTime=f.elapsed+landing.time;}
    else f.landing={x:b.x,y:b.y};
   }
  }
  if(f.overFence&&!this.derby){
   f.trail.push({x:b.x,y:b.y,z:b.z});if(f.trail.length>14)f.trail.shift();
   if(b.bounces>0)this.finishBall('hr');
   return;
  }
  if(!this.derby&&!f.foul&&!f.airReaction&&f.maxTravel>48&&b.z>3&&Math.hypot(f.landing.x,f.landing.y)>80){
   f.airReaction=true;this.emit('sound','flight');
  }
   if(this.derby){
    f.trail.push({x:b.x,y:b.y,z:b.z});if(f.trail.length>14)f.trail.shift();
    if(this.derby.enhanced){
     if(b.bounces>0&&!f.derbyLanding){f.derbyLanding={x:b.x,y:b.y};f.derbyGroundAt=f.elapsed;}
     if(f.overFence&&b.bounces>0){this.finishDerbyBall(true);return;}
      // Derby is a rhythm game, not a fielding play. Keep the ball in motion
      // during the result, but do not spend seconds watching harmless rolls.
      // Only obviously foul airborne balls may be called before first bounce;
      // use the already-computed physical landing for their spray chart.
      if(!f.fairStatus&&!f.overFence&&f.foul&&!b.bounces&&f.elapsed>=1.15&&Math.abs(Math.atan2(b.x,b.y))>Math.PI/4+.13){
       f.derbyLanding={x:f.landing.x,y:f.landing.y};this.finishDerbyBall(false);return;
      }
      if(!f.overFence&&b.bounces>0){
       const groundTime=f.elapsed-f.derbyGroundAt,wallTime=f.wallHit?f.elapsed-f.wallAt:Infinity;
       const tail=f.foul?.12:f.trajectory==='ground'?.30:.18;
       if(groundTime>=tail&&wallTime>.20)this.finishDerbyBall(false);
      }
    }else if(b.bounces>0)this.finishDerbyBall(f.overFence);
    return;
   }
  if(!f.fairStatus&&f.foul&&(b.bounces>0||(this.park.custom&&!NightPlayers.insideFoul(this.park,b.x,b.y)))){this.finishBall('foul');return;}
  if(f.elapsed>FIELD_READ_DELAY){
   const grounded=b.bounces>0||f.wallHit;
   const target=grounded?this.readGroundBall():f.landing;
   const dive=f.catchMove?.kind==='dive'&&!f.catchMove.missed&&!f.catchMove.caught?f.catchMove:null;
   if(dive)f.chaser=dive.i;
   else if(grounded)f.chaser=target.index;
   const second=this.secondBaseCover(f.chaser,target);
   const backup=f.wallHit&&f.chaser>=6?f.fielders.map((p,i)=>({i,d:i>=6&&i!==f.chaser?dist(p,target):Infinity})).sort((a,b)=>a.d-b.d)[0]?.i:null;
   const requested=this.directedDefense&&f.manual?.defenseTarget,relay=requested==='relay'?this.relayCoverPlan(f.chaser,target):null,requestedCover=requested&&requested!=='relay'?this.defenseCoverIndex(requested,f.chaser):null;
   f.fielders.forEach((p,i)=>{
    let dest={x:p.startX,y:p.startY};
    if(i===dive?.i)dest={x:dive.x,y:dive.y};
    else if(i===f.chaser){dest=grounded?target:p.intercept||target;
     if(!grounded&&f.elapsed<p.reaction+(p.readWindow??.20)&&p.fieldRating<78){
      const window=p.readWindow??.20,read=(p.readError??clamp((78-p.fieldRating)/75,0,.25))*(1-clamp((f.elapsed-p.reaction)/window,0,1));
      const dx=dest.x-p.startX,dy=dest.y-p.startY,d=Math.hypot(dx,dy)||1,side=f.ball.vx>=0?1:-1;
      dest={x:dest.x+(f.ball.x-dest.x)*read-dy/d*read*side*(this.regularPlay?5:0),y:dest.y+(f.ball.y-dest.y)*read+dx/d*read*side*(this.regularPlay?5:0)};
     }
    }
    else if(i===relay?.receiver)dest=relay.to;
    else if(i===requestedCover)dest=this.baseCoords[requested];
    else if(i===2)dest=this.baseCoords[1];
    else if(i===second)dest=this.baseCoords[2];
    else if(i===3||i===4)dest={x:target.x*.35,y:Math.min(48,target.y*.5)};
    else if(i===5&&f.chaser!==5&&f.runners.some(r=>r.start>=2&&!r.out))dest=this.baseCoords[3];
    else if(i===0&&target.y>48)dest={x:0,y:-3};
    else if(i>=6){
     const drift=grounded&&target.y>45?.5:.18;dest={x:p.startX+(target.x-p.startX)*drift,y:p.startY+(target.y-p.startY)*drift};
     // Nearest available adjacent outfielder backs up behind the projected
     // pickup, rather than converging on the exact same spot as the chaser.
     if(f.chaser>=6&&(f.wallHit?i===backup:Math.abs(i-f.chaser)===1)&&target.y>55){
      const side=p.startX>target.x?1:-1;
      dest=f.wallHit?{x:target.x+side*5,y:Math.max(25,target.y-4)}:{x:target.x*.72+p.startX*.28+side*2,y:Math.max(p.startY,target.y+7)};
     }
    }
    if(!f.foul&&dest.y>0&&Math.abs(dest.x)<=dest.y){const a=Math.atan2(dest.x,dest.y),limit=NightPlayers.wallDistance(this.park,a)-.75,range=Math.hypot(dest.x,dest.y);if(range>limit&&limit>0)dest={x:dest.x*limit/range,y:dest.y*limit/range};}
    p.target=dest;if(f.elapsed>Math.max(p.reaction,p.recoverAt??0))move(p,dest,i===f.chaser?chaseSpeed(p,i,dest):p.speed*(i<6&&dest.y>p.startY+2?.6:1));else p.running=false;
   });
   if(f.catchMove&&this.tryDive())return;
   const manualReach=this.directedDefense&&this.regularPlay;
   // Allow a difficult reach only if the ordinary-catch window is gone.
   const normalAir=!!f.routineCatch&&f.elapsed<f.routineCatch.t+.025;
   const normalGround=grounded&&b.z<1.3&&f.fielders.some(p=>f.elapsed>=Math.max(p.reaction,p.recoverAt??0)&&dist(p,b)<=p.reach);
   for(let i=0;i<f.fielders.length;i++){
    const p=f.fielders[i];if(f.elapsed<Math.max(p.reaction,p.recoverAt??0))continue;
    if(i===dive?.i)continue;
    const distance=dist(p,b);
    const catchKind=!f.buntResult&&!grounded&&b.vz<0?catchType(p,b,distance,i===f.chaser&&!f.foul&&!normalAir):null;

    if(manualReach&&(catchKind==='dive'||catchKind==='jump'&&i>=6&&NightPlayers.wallDistance(this.park,Math.atan2(b.x,b.y))-travel<2.4))continue;
    if(catchKind){
     const gap=NightPlayers.wallDistance(this.park,Math.atan2(b.x,b.y))-Math.hypot(b.x,b.y);
     const special=catchKind!=='catch'?catchKind:!f.foul&&i>=6&&gap>=0&&gap<2.3&&Math.hypot(p.x-p.startX,p.y-p.startY)>10&&(distance>catchReach(p)*.65||b.z>1.65)?'wall':null;
     if(special&&catchKind!=='catch'&&!this.specialAttempt(i,special,1+Math.max(0,distance-catchReach(p))*.6))continue;
     if(f.fairStatus==='pending')markFair302(f,fairPosition(b)?'fair':'foul');
     if(f.manual&&!f.foul&&this.dropFly(i))return;
     f.pickupBy=i;this.fieldingAction(i,special||catchKind);
     if(special)this.markGreat(i,special,true);
     if(f.manual&&!f.foul)this.secureManualBall(i,true);else this.finishBall('flyout');return;
    }
    const diveStop=!manualReach&&grounded&&!normalGround&&target.at-f.elapsed>.15&&!f.buntResult&&!f.foul&&i===f.chaser&&i>=2&&i<6&&b.z<.65&&distance>p.reach&&distance<=p.reach+.65*athleticReach(p)&&Math.hypot(b.vx,b.vy)>13&&this.specialAttempt(i,'stop',1.2);
    if(grounded&&b.z<1.3&&(distance<=p.reach||diveStop)){
     if(f.fairStatus==='pending')markFair302(f,fairPosition(b)?'fair':'foul');
     if(f.foul&&f.fairStatus){this.finishBall('foul');return;}
     if(f.manual&&!f.foul){
      if(!this.bobbleGrounder(i)){this.fieldingAction(i,diveStop?'stop':'pickup');this.secureManualBall(i);}
      return;
     }
     f.pickupBy=i;
     if(f.buntResult){
      captureThrowBalance(p,f.elapsed,'pickup');
      const info=this.baseThrow(i,1,.18);
      this.emit('sound','pickup');f.throw=this.prepareFieldThrow({...info,t:0,from:{x:b.x,y:b.y},runnerId:f.runners.find(r=>r.batter)?.id,result:f.buntResult});
      this.queueThrowSound();this.notify();return;
     }
     captureThrowBalance(p,f.elapsed,diveStop?'stop':'pickup');
     const doublePlay=this.planDoublePlay(p);
     if(doublePlay){this.emit('sound','pickup');f.throw=doublePlay;this.queueThrowSound();this.notify();return;}
     const deep=outfieldPickup(i,b),first=this.baseThrow(i,1,deep?.82:.23);
     const groundOut=!deep&&travel<47&&f.elapsed+first.duration<27.44/f.runnerSpeed;
     const returnTime=f.elapsed+this.baseThrow(i,2,deep?.96:.4).duration;
     const n=groundOut?0:travel<50?1:clamp(Math.floor((returnTime+.65)/(27.44/f.runnerSpeed)),1,3);
     const result=groundOut?'groundout':n===1?'single':n===2?'double':'triple';
     if(!groundOut)f.runners.forEach(r=>r.target=Math.min(4,r.start+n));
     this.emit('sound','pickup');
     f.throw={...(groundOut?first:this.baseThrow(i,Math.min(n+1,3),.3)),from:{x:b.x,y:b.y},t:0,result};
     p.running=false;this.queueThrowSound();this.notify();return;
    }
   }
  }
  f.trail.push({x:b.x,y:b.y,z:b.z});if(f.trail.length>14)f.trail.shift();
  if(f.fairStatus==='pending'&&f.elapsed>18){markFair302(f,fairPosition(b)?'fair':'foul');if(f.foul){this.finishBall('foul');return;}}
  if(f.manual){if(f.elapsed>25&&!f.manual.secured&&!f.slowBall){f.slowBall=true;b.vx=0;b.vy=0;b.z=0;b.bounces=Math.max(1,b.bounces);f.groundRead=null;}return;}
  if(f.elapsed>18){if(f.buntResult){this.finishBall(f.buntResult);return;}if(f.foul)this.finishBall('foul');else this.finishBall(travel>90?'triple':travel>55?'double':'single');}
 }
 secondBaseCover(chaser,point){
  const f=this.field;
  if(f.foul||!outfieldPickup(chaser,point)||f.fielders.length<2)return null;
  if(this.variety&&(this.variety.effects.all||this.variety.effects.reverse))return f.fielders.map((p,i)=>({i,d:i===chaser?Infinity:dist(p,this.baseCoords[2])})).sort((a,b)=>a.d-b.d)[0].i;
  // The middle infielder opposite the play covers second; the other can relay.
  const leftField=f.landing.x<0;
  return chaser===3?4:chaser===4?3:leftField?3:4;
 }
 baseThrow(holder,base,release,from=this.field.fielders[holder]){
  const cover=base===2?this.secondBaseCover(holder,from):null;
  return this.coverThrow(holder,this.baseCoords[base],cover==null?COVER[base]:[cover],release,from,base);
 }
 coverThrow(holder,to,candidates,release,from,base=null){
  const f=this.field;
  let receiver=null,coverTime=Infinity;
  if(this.variety&&(this.variety.effects.all||this.variety.effects.reverse||this.variety.effects.far))candidates=f.fielders.map((_,i)=>i);
  for(const i of candidates){
   const candidate=f.fielders[i];
   if(i===holder||!candidate)continue;
   const eta=fielderETA(candidate,to,candidate.speed);
   if(eta<coverTime){receiver=i;coverTime=eta;}
  }
  if(f.fielders.length===1)return {to:{...to},base,receiver:null,duration:dist(from,to)/f.fielders[holder].speed+release,release,fromIndex:holder};
  const player=f.fielders[holder],balance=throwBalanceFactor(player,from,to,f.elapsed),profile=throwProfile(throwRating(player),dist(from,to),balance,false,armVelocity(player));
  const flight=profile.flightTime;
  // Use pickup momentum only during the first transfer, never after a relay or a dive.
  const pickup=player.throwBalance,quick=this.regularPlay&&holder>=2&&holder<=5&&pickup?.kind==='pickup'&&
   f.elapsed-pickup.time<.84&&pickup.pace>.46&&!profile.throwStyle&&profile.distance>7;
  const deep=from.y>34||Math.abs(from.x)>24;
  const across=(pickup?.vx||0)*(to.x-from.x)+(pickup?.vy||0)*(to.y-from.y);
  if(quick&&deep&&profile.distance>21&&(across<0||pickup.style==='backhand'))profile.throwStyle='jump-throw';
  else if(quick&&pickup.style!=='backhand'&&(across>0||pickup.style==='charge'))profile.throwStyle='running';
  const saving=profile.throwStyle==='running'?.105:profile.throwStyle==='jump-throw'?.075:0;
  release=saving?Math.max(.09,release+profile.gather-saving):release+profile.gather;
  // Give the covering player time to arrive by holding the release briefly.
  // The actual arrival still requires the ball to meet the receiving glove.
  const extraHold=base==null?.8:outfieldPickup(holder,from)?.48:1.2;
  const windup=release+clamp(coverTime+.09-release-flight,0,extraHold);
  return {to:{...to},base,receiver,...profile,throwStyle:profile.throwStyle||(profile.distance>40?'crow-hop':player.pickupStyle==='backhand'?'sidearm':player.pickupStyle==='charge'&&!this.regularPlay?'running':'overhand'),duration:Math.max(.05,windup+flight),release:windup,fromIndex:holder};
 }
 queueThrowSound(){
  const th=this.field?.throw;
  if(globalThis.NightMatchQuality&&this.isFixture&&!this.variety&&!this.realBoard&&!this.derby&&th&&th.t<(th.release||0)){th.soundAtRelease=true;return;}
  this.emit('sound','throw');
 }
 stepReturn(th,b,dt){
  th.t+=dt;
  const release=th.release||0;if(th.soundAtRelease&&th.t>=release){delete th.soundAtRelease;this.emit('sound','throw');}
  const u=clamp((th.t-release)/Math.max(.001,th.duration-release),0,1),bounce=th.throwStyle==='bounce',time=clamp(th.bounceTime??.82,.25,.92),fraction=clamp(th.bounceFraction??.82,.35,.92);
  const q=u<=time?u/time:(u-time)/(1-time),position=bounce?(u<=time?q*fraction:fraction+q*(1-fraction)):u;
  b.x=th.from.x+(th.to.x-th.from.x)*position;b.y=th.from.y+(th.to.y-th.from.y)*position;
  const arc=th.throwArc??clamp(dist(th.from,th.to)*.07,.35,5.2);
  if(bounce){
   b.z=u<=time?1.65*(1-q)+.08*q+Math.sin(q*Math.PI)*arc*.66:.08+(1.65-.08)*q+Math.sin(q*Math.PI)*.28;
   if(!th.bouncePlayed&&u>=time){th.bouncePlayed=true;this.emit('sound','bounce');}
  }else b.z=1.65+Math.sin(u*Math.PI)*arc+(th.throwStyle==='jump-throw'?.38*(1-u)*clamp(th.t/Math.max(.01,release),0,1):0);
  return th.t>=th.duration-1e-8;
 }
 planDoublePlay(fielder){
  const f=this.field,holder=f.fielders.indexOf(fielder);
  if(holder<0||f.buntResult||f.foul||!this.bases[0]||this.outs>=this.outsNeeded-1||outfieldPickup(holder,f.ball)||Math.hypot(f.ball.x,f.ball.y)>47)return null;
  const runner=f.runners.find(r=>r.start===1),batter=f.runners.find(r=>r.batter);
  if(!runner||!batter)return null;
  const second=this.baseThrow(holder,2,.18);
  if(second.duration>=Math.max(0,2-runner.progress)*27.44/runner.speed)return null;
  const relay=this.baseThrow(second.receiver,1,.22,this.baseCoords[2]);
  const dp=second.duration+relay.duration<Math.max(0,1-batter.progress)*27.44/batter.speed;
  return {...second,from:{x:f.ball.x,y:f.ball.y},t:0,result:'forceout',
   relay:dp?{...relay,result:'doubleplay'}:null};
 }
 finishSmallBall(kind){
  const f=this.field,old=this.baseIds.slice(),oldCharges=this.basePitcherIds.slice();
  const hit=kind==='buntsingle',sac=kind==='sacrifice',dp=kind==='doubleplay',force=kind==='forceout';
  const thirdOut=(f.outsAtContact??this.outs)+(dp?2:1)>=this.outsNeeded;
  const record=hit?'single':sac&&old.some(Boolean)&&!thirdOut?'sacrifice':dp?'doubleplay':force?'forceout':'groundout';
  const before=this.battingScore;
  if(this.inMatch){
   if(hit)this.advance(1);
   else if(dp){
    if(!f.forceOutRecorded)this.addOut();this.addOut();this.bases[0]=false;this.baseIds[0]=null;this.basePitcherIds[0]=null;
   }else{
    if(!force||!f.forceOutRecorded)this.addOut();
    if((sac||force)&&!thirdOut){
     this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];
     for(let i=2;i>=0;i--)if(old[i]&&!(force&&i===0)){
      if(i===2)this.run(old[i],oldCharges[i]);else{this.bases[i+1]=true;this.baseIds[i+1]=old[i];this.basePitcherIds[i+1]=oldCharges[i];}
     }
     if(force){this.bases[0]=true;this.baseIds[0]=this.batter.id;this.basePitcherIds[0]=this.pitcher.id;}
    }
   }
  }
  f.resolved=true;f.outcome=kind;f.plateOutcome=record;
  for(const r of f.runners){
   r.out=!hit&&((r.batter&&!force)||((dp||force)&&r.start===1));
   r.target=hit?Math.min(4,r.start+1):thirdOut?r.progress:(sac||force?Math.min(4,r.start+1):r.start);
   r.running=false;
  }
  const runs=this.battingScore-before;
  if(hit){this[this.side+'Hits']++;this.pitcherRecord().h++;if(!this.defending)this.session.hits++;}
  this.completePitch(record);
  if(this.inMatch){this.endAtBat(record,runs);this.resetCount();this.checkEnd();}
  this.hit.kind=kind;
  const label=hit?['BUNT HIT','バントヒット']:dp?['DOUBLE PLAY','ダブルプレー']:force?['FORCE OUT','二塁フォースアウト']:sac?['SACRIFICE BUNT','送りバント']:['BUNT OUT','バント失敗'];
  this.message(label[0],label[1],`${this.outs}アウト${runs?' · '+runs+'点':''}`,hit?'hit':'out');
  this.characterFieldResult(hit?'success':'out');this.emit('cue',hit?'hit':'out');this.emit('sound',hit?'safe':'out');this.setPhase('result');this.emit('hit',this.hit);this.notify();
 }
 // Runners are human-commanded when the batting side is a person using
 // manual running. Offline that is the local user while batting. In an
 // online game the batting side may be the remote player: the host then
 // takes the remote player's own manual-running choice (remoteRunning,
 // synced from the guest) instead of its local one.
 runnersCommanded(){
  if(this.realBoard)return false;
  if(this.remoteSide)return this.remoteBatter?!!this.remoteRunning:this.manualRunning&&!this.defending;
  return this.manualRunning&&!this.defending;
 }
 canControlRunner(id){
  return !!this.field?.manual?.userControlled&&(this.mode!=='career-bat'||id===this.career?.playerId&&this.field.runners.some(r=>r.id===id&&r.batter));
 }
 get manualPlay(){
  return !!(this.field?.manual?.userControlled&&!this.field.foul&&!this.umpireMode&&!this.field.resolved&&this.phase==='field'&&!this.defending&&
   (this.mode!=='career-bat'||this.field.runners.some(r=>!r.out&&!r.scored&&this.canControlRunner(r.id))));
 }
 setRunningMode(manual){
  if(this.paused||this.field&&['field','result'].includes(this.phase))return false;
  this.manualRunning=!!manual;this.notify();return true;
 }
 // Selection is manual on every fresh play, including the guest.
 initialBatterSelection(){return [];}
 // Selection is local input state, independent of a runner's current command.
 // Accept a scalar selection in v270 and earlier saved games.
 selectedRunnerIds(){
  const f=this.field,m=f?.manual;if(!m)return [];
  const raw=Array.isArray(m.selection)?m.selection:m.selection==null?[]:[m.selection];
  const valid=[...new Set(raw)].filter(id=>f.runners.some(r=>r.id===id&&!r.out&&!r.scored)&&this.canControlRunner(id));
  if(!Array.isArray(m.selection)||valid.length!==raw.length||valid.some((id,i)=>id!==raw[i]))m.selection=valid;
  return valid;
 }
 selectRunner(id){
  if(!this.manualPlay||this.paused||!this.canControlRunner(id)||!this.field.runners.some(r=>r.id===id&&!r.out&&!r.scored))return false;
  const selected=this.selectedRunnerIds();
  this.field.manual.selection=selected.includes(id)?selected.filter(x=>x!==id):[...selected,id];
  this.notify();return true;
 }
 commandRunner(id,base){
  if(this.mirror){
   // Guest: the host owns the simulation, so forward the command instead
   // of applying it locally; the host re-validates it against the
   // authoritative runner state (remoteCommandRunner).
   if(!this.manualPlay||!this.canControlRunner(id)||this.paused||!Number.isInteger(base))return false;
   const r=this.field.runners.find(x=>x.id===id&&!x.out&&!x.scored);if(!r)return false;
   if(!this.runnerCommandValid(r,base))return false;
   if(this.mirrorSend?.({t:'runner-command',id,base})===false)return false;this.noteMirrorRunnerCommands([{id,base}]);return true;
  }
  if(!this.manualPlay||!this.canControlRunner(id)||this.paused||!Number.isInteger(base))return false;
  const r=this.field.runners.find(x=>x.id===id&&!x.out&&!x.scored);if(!r)return false;
  return this.applyRunnerCommand(r,base);
 }
 runnerCommandValid(r,base){
  const at=Math.abs(r.progress-Math.round(r.progress))<.000001;
  const forward=at?Math.round(r.progress)+1:Math.ceil(r.progress),backward=at?Math.round(r.progress)-1:Math.floor(r.progress);
  return !(base<(this.field?.pitchLoose?r.start:1)||base>4||base!==forward&&base!==backward||r.needsTag&&(base>=r.progress||base<r.start));
 }
 applyRunnerCommand(r,base,notify=true){
  if(!this.runnerCommandValid(r,base))return false;
  if(r.command!==base){if(Math.abs(r.progress-Math.round(r.progress))>.015&&Math.sign((r.command??r.progress)-r.progress)!==Math.sign(base-r.progress))r.runTurn={time:this.field.elapsed,from:r.command,to:base};clearRunBoost(r);}
  r.command=base;r.target=base;r.waiting=false;r.running=Math.abs(base-r.progress)>.001;
  if(notify)this.notify();return true;
 }
 // Host side of online play: apply a baserunning command the guest sent
 // for the guest's own runners. Mirrors commandRunner's validation, but
 // the "user" at the controls is the remote batter, not the local player.
 remoteCommandRunner(id,base){return this.remoteCommandRunners([{id,base}]);}
 remoteCommandRunners(commands){
  if(this.paused||!this.remoteSide||!this.remoteBatter||this.umpireMode)return false;
  if(this.phase!=='field'||!this.field||this.field.resolved||!this.field.manual?.userControlled)return false;
  if(!Array.isArray(commands)||commands.length<1||commands.length>4)return false;
  const seen=new Set();let changed=false;
  for(const command of commands){
   if(!command||!Number.isInteger(command.base)||seen.has(command.id))continue;
   const r=this.field.runners.find(x=>x.id===command.id&&!x.out&&!x.scored);if(!r)continue;
   seen.add(r.id);
   changed=this.applyRunnerCommand(r,command.base,false)||changed;
  }
  if(changed)this.notify();return changed;
 }
 commandRunners(action){
  if(!this.manualPlay||this.paused||!['advance','return'].includes(action))return false;
  const selected=new Set(this.selectedRunnerIds());
  const runners=this.field.runners.filter(r=>selected.has(r.id)).sort((a,b)=>action==='advance'?b.progress-a.progress:a.progress-b.progress);
  const commands=[];let changed=false;
  for(const r of runners){
   // Retain the existing career-only request for second while running to first.
   if(!this.mirror&&this.mode==='career-bat'&&r.batter&&r.progress<1&&action==='advance'){
    if(!r.requestNext){r.requestNext=2;changed=true;}continue;
   }
   if(!this.mirror&&action==='return'&&r.requestNext){delete r.requestNext;changed=true;}
   const at=Math.abs(r.progress-Math.round(r.progress))<.000001;
   const base=action==='advance'?(at?Math.round(r.progress)+1:Math.ceil(r.progress)):(at?Math.round(r.progress)-1:Math.floor(r.progress));
   if(this.runnerCommandValid(r,base))commands.push({id:r.id,base});
  }
  if(this.mirror){
   if(!commands.length||!this.mirrorSend)return false;
   // The host applies a multi-runner command atomically in one simulation tick.
   if(this.mirrorSend(commands.length===1?{t:'runner-command',...commands[0]}:{t:'runner-commands',commands})===false)return false;
   this.noteMirrorRunnerCommands(commands);return true;
  }
  for(const command of commands){const r=this.field.runners.find(x=>x.id===command.id);changed=this.applyRunnerCommand(r,command.base,false)||changed;}
  if(changed)this.notify();return changed;
 }
 // Advance taps can continue into the next leg after touching a base. Return retains its rapid-tap guard.
 applyRunningButton(r,action){
  const dir=action==='advance'?1:-1,t=this.field.elapsed,rate=Math.max(1,this.fieldSpeed||1);
  const moving=Math.abs((r.command??r.progress)-r.progress)>.00001;
  const at=Math.abs(r.progress-Math.round(r.progress))<.00001;
  const same=r.runButtonAction===action,rapid=same&&t-(r.runButtonAt??-Infinity)<.32*rate;
  if(action==='return'&&!moving&&at&&rapid){r.runButtonAt=t;return true;}
  const base=dir>0?(at?Math.round(r.progress)+1:Math.ceil(r.progress)):(at?Math.round(r.progress)-1:Math.floor(r.progress));
  if(!this.runnerCommandValid(r,base))return false;
  if(r.command!==base&&!this.applyRunnerCommand(r,base,false))return false;
  if(r.runBoostTarget!==base){clearRunBoost(r);r.runBoostTarget=base;}
  r.runButtonAt=t;r.runButtonAction=action;
  if(t-(r.runBoostAt??-Infinity)>=.075*rate){
   r.runBoost=Math.min(.06,(r.runBoost||0)+.02);r.runBoostAt=t;
  }
  return true;
 }
 tapRunningButton(action){
  if(!this.manualPlay||this.paused||!['advance','return'].includes(action))return false;
  const selected=new Set(this.selectedRunnerIds());
  const runners=this.field.runners.filter(r=>selected.has(r.id)).sort((a,b)=>action==='advance'?b.progress-a.progress:a.progress-b.progress);
  if(!runners.length)return false;
  if(this.mirror)return !!this.mirrorSend&&this.mirrorSend({t:'runner-button',action,ids:runners.map(r=>r.id),atBat:this.plateAppearanceKey})!==false;
  let changed=false;for(const r of runners)changed=this.applyRunningButton(r,action)||changed;
  if(changed)this.notify();return changed;
 }
 remoteRunningButton(action,ids){
  if(this.paused||this.startBlocked||!this.remoteSide||!this.remoteBatter||this.umpireMode||this.phase!=='field'||!this.field?.manual?.userControlled||this.field.resolved||this.field.foul)return false;
  if(!['advance','return'].includes(action)||!Array.isArray(ids)||!ids.length||ids.length>4)return false;
  const selected=new Set(ids);let changed=false;
  for(const r of this.field.runners.filter(r=>selected.has(r.id)&&!r.out&&!r.scored&&this.canControlRunner(r.id)).sort((a,b)=>action==='advance'?b.progress-a.progress:a.progress-b.progress))changed=this.applyRunningButton(r,action)||changed;
  if(changed)this.notify();return changed;
 }
 noteMirrorRunnerCommands(commands){
  const until=performance.now()+Math.max(250,Math.min(800,(this.networkRtt||160)+180));
  this._pendingRunnerCommands??=new Map();
  for(const c of commands)this._pendingRunnerCommands.set(c.id,{base:c.base,until});
 }
 pendingRunnerCommand(id){const c=this._pendingRunnerCommands?.get(id);return c&&performance.now()<c.until&&!this.paused?c.base:null;}
 manualForceBase(r){
  const f=this.field,m=f.manual;if(m.fly||f.pitchLoose)return 0;
  const base=r.batter?1:m.initialBases.slice(0,r.start).every(Boolean)?r.start+1:0;
  if(!base||r.furthest>=base)return 0;
  const chain=f.runners.filter(p=>p.start<r.start);
  return chain.some(p=>p.out)?0:base;
 }
 projectRunner(r){
  r.progress=clamp(r.progress,0,4);const i=Math.min(3,Math.floor(r.progress)),u=r.progress-i;
  r.x=this.baseCoords[i].x+(this.baseCoords[i+1].x-this.baseCoords[i].x)*u;r.y=this.baseCoords[i].y+(this.baseCoords[i+1].y-this.baseCoords[i].y)*u;
 }

 playCall(verdict,base){
  const last=verdict==='out'&&!['play-call','play-review'].includes(this.phase)?this.lastOutState():null;this.emit('play-call',{verdict,base,...(last?{lastPending:true}:{})});
 }
 safeOnThrow(r,base){
  if(!r||r.out||!base)return;
  if(!r.needsTag&&(r.base===base&&!(r.command===base&&r.progress>base+.015)||r.scored&&base===4)){
   this.playCall('safe',base);
   r.contestedBase=null;
  }else r.contestedBase=base;
 }
 manualOut(r,type,base=r.target??Math.ceil(r.progress)){
  if(!r||r.out||this.outs>=this.outsNeeded)return;
  if(r.batter&&r.furthest<1&&type!=='catch')type='batter';
  // A close throw is adjudicated before committing an out (see reviewBaseArrival).
  r.out=true;r.running=false;r.waiting=false;r.target=r.progress;r.scored=false;clearRunBoost(r);this.selectedRunnerIds();
  const m=this.field.manual,th=m.lastThrow;
  const observe=closeObserver(this);
  if(observe&&!this._committingBaseReview&&['tag','batter','force'].includes(type))noteClose(observe,this,'contact',[base,this.field.elapsed,r.touchedAt?.[base],type,r,m.holder]);
  if(type==='tag'&&m.holder!=null){const p=this.field.fielders[m.holder];if(p&&dist(p,r)<1.6){r.taggedAt=this.field.elapsed;p.tagPose={time:this.field.elapsed,x:r.x,y:r.y};}}
  if(type!=='catch'&&type!=='appeal'&&th&&th.runnerId===r.id&&th.base===base&&this.field.elapsed-th.time<2.5){if(th.fromIndex!==m.groundDive&&th.fromIndex>=6&&th.distance>=42&&th.armRating>=76&&r.start>0)this.markGreat(th.fromIndex,'laser',true);}
  m.outs.push({id:r.id,type,time:this.field.elapsed});m.lastOut=m.outs.at(-1);
  this.playEvents.push({type:'out',runnerId:r.id,method:type,time:this.field.elapsed});if(this.inMatch)this.addOut();this.emit('sound','out');
  if(type!=='catch'&&!this._committingBaseReview)this.playCall('out',Number.isInteger(base)?base:null);
  this.notify();
 }
 // Evaluate arrival using the same simulation clock as runner and throw.
 // A positive gap means the ball/tag got there first; negative means safe.
 reviewBaseArrival(r,th,receiver,onBag){
  const f=this.field,m=f.manual,base=th.base;
  if(!Number.isInteger(base)||base<1||base>4||th.appeal||r.needsTag||r.out||r.scored&&base!==4)return false;
  const force=!m.fly&&!f.pitchLoose&&base===r.start+1&&(r.batter||m.initialBases.slice(0,r.start).every(Boolean)&&!f.runners.some(p=>p.start<r.start&&p.out));
  // A force needs possession on the bag; a tag needs actual glove/runner contact.
  if(force?!onBag:!receiver||dist(receiver,r)>1.35||dist(receiver,this.baseCoords[base])>2)return false;
  if(Math.abs(r.progress-base)>.085||r.progress>base+.015)return false;
  const arrival=Number.isFinite(th.arrival)?th.arrival:f.elapsed-Math.max(0,(th.t||0)-(th.duration||0));
  let touch=r.touchedAt?.[base];
  // An old visit to this bag must not be mistaken for a new return/advance.
  if(touch!=null&&r.command===base&&Math.abs(r.progress-base)>.00001&&touch<arrival-BASE_REVIEW_WINDOW)touch=null;
  if(touch==null){
   if(r.command!==base||Math.abs(r.progress-base)<.000001)return false;
   touch=f.elapsed+runTime(r,base);
  }
  const gap=touch-arrival;
  if(!Number.isFinite(gap)||Math.abs(gap)>BASE_REVIEW_WINDOW)return false;
  const type=force?(r.batter?'batter':'force'):'tag',truth=gap>0?'out':'safe';
  const observe=closeObserver(this);
  if(observe)noteClose(observe,this,'contact',[base,arrival,touch,type,r,m.holder]);
  f.reviewMoment={base,time:arrival,runnerId:r.id,gap};
  const eligible=this.inMatch&&this.playChallenges!==undefined&&!this.runningDemo;
  const called=eligible&&!this.umpireMode&&this.gameDraw()<baseErrorRate(gap)?(truth==='out'?'safe':'out'):truth;
  const challenger=called==='out'?this.side:this.side==='home'?'away':'home';
  const call={runnerId:r.id,base,type,called,truth,gap,time:arrival,touch,batSide:this.side,challenger,pending:true,done:false};
  m.closeCall=call;
  if(eligible&&this.beginPlayCall())return true;
  this.commitBaseArrival(call,called);return true;
 }
 commitBaseArrival(call,verdict){
  const f=this.field,m=f?.manual,r=f?.runners.find(x=>x.id===call.runnerId);
  if(!r||!m)return;
  if(m.closeCall)m.closeCall.done=true;
  if(verdict==='out'){
   if(call.base===4)r.crossedAt=null;
   // A force overturned to out must not retain the just-awarded hit/base/run.
   if(call.type==='batter'||call.type==='force'){
    r.furthest=Math.min(r.furthest??0,call.base-1);
    if(r.touchedAt)delete r.touchedAt[call.base];
   }
   this._committingBaseReview=true;
   try{this.manualOut(r,call.type,call.base);}finally{this._committingBaseReview=false;}
   if(m.lastOut?.id===r.id&&Number.isFinite(call.time))m.lastOut.time=call.time;
  }else{
   const home=call.base===4,alreadyBeyond=r.progress>call.base;
   r.out=false;r.scored=home;r.furthest=Math.max(r.furthest||0,call.base);r.touchedAt||={};
   r.touchedAt[call.base]??=call.touch??call.time??f.elapsed;
   if(home)r.crossedAt=r.touchedAt[4];
   if(!alreadyBeyond||home){
    r.base=call.base;r.command=call.base;r.progress=call.base;r.target=call.base;
    r.waiting=!home;r.running=false;r.contestedBase=null;r.blocked=false;clearRunBoost(r);
    this.projectRunner(r);
   }
  }
 }
 // A runner's coach reads the actual throw/relay and pickup, not just hit depth.
 // A throw to another base still requires a catch, transfer and second throw.
 autoReturnETA(base,conservative=false){
  const f=this.field,m=f.manual,th=f.throw,to=this.baseCoords[base];
  const release=base===4?.72:base===2?.62:.53;
  const fromHolder=(index,from,delay,releaseTime)=>{
   const holder=f.fielders[index];
   if(!holder||!from)return Infinity;
   const direct=this.baseThrow(index,base,releaseTime,from).duration;
   return delay+Math.min(direct,dist(from,to)/holder.speed);
  };
  if(th&&f.fielders[th.receiver]){
   const remaining=Math.max(0,th.duration-th.t);
   if(th.base===base)return remaining;
   return fromHolder(th.receiver,th.to,remaining+.22,.27);
  }
  const read=m.secured?null:this.readGroundBall();
  const index=m.secured?m.holder:read?.index,pickup=m.secured?f.fielders[index]:read;
  if(!pickup||!f.fielders[index])return Infinity;
  const depth=Math.max(f.maxTravel,Math.hypot(pickup.x,pickup.y));
  const deep=outfieldPickup(index,pickup),beaten=Math.abs(pickup.x-pickup.y*.025)>pickup.y*.23||f.wallHit;
  const delay=m.secured?Math.max(0,m.recovery):Math.max(0,read.at-f.elapsed)+(deep?(base===2?(Math.hypot(f.landing.x,f.landing.y)>=57&&f.trajectory!=='ground'?2.45:.88):.54):.24);
  const direct=fromHolder(index,pickup,delay,deep?release:.24);
  // Before the pickup, anticipate the usual cutoff on a drive in a gap.
  // After the throw starts, ALWAYS use its real destination and arrival.
  if(!conservative&&deep&&depth>=57&&(beaten||depth>=68)){
   const relayPt={x:pickup.x*.39,y:clamp(pickup.y*.60,36,47)};
   const relay=this.coverThrow(index,relayPt,[3,4,0].filter(i=>i!==index),.38,pickup);
   if(relay.receiver!=null)return delay+relay.duration+.34+this.baseThrow(relay.receiver,base,.27,relayPt).duration;
  }
  return direct;
 }
 updateAutoTargets(){
  const f=this.field,m=f.manual,b=f.ball;
  if(m.userControlled&&this.mode!=='career-bat')return;
  const down=b.bounces>0||f.wallHit,read=!m.secured&&down?this.readGroundBall():null;
  const pickup=m.secured?f.fielders[m.holder]:read,pickupIndex=m.secured?m.holder:read?.index;
  const depth=pickup?Math.max(f.maxTravel,Math.hypot(pickup.x,pickup.y)):f.maxTravel;
  const deep=pickup&&outfieldPickup(pickupIndex,pickup);
  const twoOuts=f.outsAtContact>=this.outsNeeded-1;
  const runSkill=this.cpuSkill('run'),advanced=this.cpuAdvanced('run'),risk=advanced?(m.secured?-.15:-.04):runSkill!=null?.12-runSkill*.29:({casual:.23,standard:.08,pro:-.12}[this.difficulty]??.08);
  const live=r=>!r.out&&!r.scored;
  const clearAhead=(r,base)=>!f.runners.some(o=>o!==r&&live(o)&&o.start>r.start&&o.progress<=base+.03&&(o.command??o.base)<=base);
  // The preceding base is not available if a trailing runner already holds
  // it or is committed to taking it. Never reverse into a force or toward home.
  const clearBehind=(r,base)=>base>=(f.pitchLoose?r.start:1)&&!f.runners.some(o=>o!==r&&live(o)&&o.start<r.start&&o.progress<=base+.03&&(o.command??o.base)>=base);
  const readStates=this._autoRunnerReads instanceof WeakMap?this._autoRunnerReads:(this._autoRunnerReads=new WeakMap());
  const cache=new Map(),eta=(base,strict=false)=>{
   const key=base+':'+strict;
   if(!cache.has(key))cache.set(key,this.autoReturnETA(base,strict));
   return cache.get(key);
  };
  const command=(r,target)=>{
   r.command=target;r.target=target;r.waiting=false;
   if(r.contestedBase!==target)r.contestedBase=null;
   delete r.requestNext;
  };
  for(const r of [...f.runners].sort((a,b)=>b.start-a.start)){
   if(!live(r)||this.canControlRunner(r.id))continue;
   if(r.needsTag){command(r,r.start);continue;}
   const forced=this.manualForceBase(r);
   // Forced runners cannot retreat. Still allow a safe extra base to be
   // queued, but actually touch every base before issuing the next leg.
   if(forced&&(r.batter||down||!f.catchable||twoOuts)&&r.command<forced)command(r,forced);
   const enRoute=r.command>r.progress+.00001,returning=r.command<r.progress-.00001;
   if(returning){delete r.requestNext;continue;}
   if(f.foul){delete r.requestNext;continue;}
   // Re-evaluate at 8 Hz, immediately on a new throw or possession change.
   const prior=readStates.get(r);
   if(prior&&prior.until>f.elapsed&&prior.throw===f.throw&&prior.holder===m.holder&&prior.secured===m.secured)continue;
   readStates.set(r,{until:f.elapsed+(advanced?.07:.12),throw:f.throw,holder:m.holder,secured:m.secured});
   if(enRoute&&!forced&&!r.readingFly&&(f.throw||m.secured)&&r.progress>r.base+.015){
    const forward=r.command,back=Math.floor(r.progress+.00001);
    const forwardTime=runTime(r,forward),backTime=runTime(r,back);
    // A visible throw is decisive; a predicted pickup is noisier, so require
    // a larger margin before turning around. Return only if the route is safe.
    const danger=eta(forward,true),safeBack=clearBehind(r,back)&&eta(back,true)>backTime+.18;
    if(forward>back&&safeBack&&forwardTime>danger+(f.throw?.base===forward?.12:.40)*clamp(1-(runSkill??0)*.30,.6,1.3)){
     command(r,back);r.autoRetryAt=f.elapsed+1.0;continue;
    }
   }
   const next=enRoute?r.command+1:r.base+1;
   delete r.requestNext;
   if(next>4||r.batter&&next===4||!clearAhead(r,next)||(r.autoRetryAt??0)>f.elapsed)continue;
   if(m.fly){
    if(enRoute||!m.secured||twoOuts||r.didTag)continue;
    const minimum=r.start===3?48:r.start===2?66:82;
    if(depth<minimum)continue;
    const margin=(r.start===3?-.08:r.start===2?.10:.24)+risk;
    if(eta(next,true)>runTime(r,next)+margin){command(r,next);r.didTag=true;}
    continue;
   }
   // With two outs, or a clearly uncatchable ball, read the contact rather
   // than waiting for the bounce. A catchable fly still uses the lead limit.
   if(!down&&!m.secured&&!enRoute&&!r.batter&&(twoOuts||!f.catchable)&&f.trajectory!=='ground'){
    command(r,next);continue;
   }
   if(!down||!pickup)continue;
   const loose=!m.secured&&!f.throw;
   const minimum=r.batter&&next===3?78:next===4?49:43;
   // A bobble or overthrown relay can open an extra base even in the infield.
   if(!deep&&!(loose&&(f.pitchLoose||f.misplay||f.errorWouldOut||f.wallHit||depth>=43)))continue;
   if(depth<minimum&&!(loose&&(f.pitchLoose||f.misplay||f.errorWouldOut)))continue;
   const onTheRun=Math.abs(pickup.x-pickup.y*.025)>pickup.y*.23||f.wallHit;
   const qualityCpu=globalThis.NightMatchQuality?.regularCpu(this)&&this.side===this.opponentSide,lead=this[this.side+'Score']-this[(this.side==='home'?'away':'home')+'Score'];
   const leverage=qualityCpu&&this.inning>=Math.max(2,this.totalInnings-1)?next===4&&lead<0&&lead>=-1?-.12:lead>1?.18:0:0;
   const arm=pickupIndex==null?70:throwRating(f.fielders[pickupIndex]),posture=m.secured&&pickup?throwBalanceFactor(pickup,pickup,this.baseCoords[next],f.elapsed):1;
   const armMargin=this.regularPlay?clamp((arm-70)*.004-(1-posture)*.12,-.20,.16):0;
   const margin=(next===2?(f.trajectory==='ground'&&!f.wallHit?.45:.03):r.batter&&next===3?.60:next===4?-.04:onTheRun&&depth>=68?-1.24:-.28)+risk+leverage+armMargin;
   const arrival=eta(next),run=runTime(r,next);
   if(arrival>run+margin-(this.side!==this.userSide?this.customAdj('run')*.03:0)){
    if(enRoute)r.requestNext=next;
    else command(r,next);
   }
  }
 }
 updateManualRunners(dt){
  const f=this.field,m=f.manual;this.updateAutoTargets();
  // Move in direction order; collisions stop the moving runner, never push another runner backwards.
  const ordered=[...f.runners].sort((a,b)=>((a.command??a.base)<a.progress?0:1)-((b.command??b.base)<b.progress?0:1)||((a.command??a.base)<a.progress?a.progress-b.progress:b.progress-a.progress));
  for(const r of ordered){
   if(r.out||r.scored){clearRunBoost(r);continue;}
   if(r.runBoost){
    if(r.runBoostTarget!==r.command)clearRunBoost(r);
    else if(f.elapsed-(r.runBoostAt??-Infinity)>.36*Math.max(1,this.fieldSpeed||1))r.runBoost=Math.max(0,r.runBoost-dt*.15);
   }
   if(r.readingFly&&!this.holdForCatch())r.readingFly=false;
   const target=r.command??r.base??r.start,previous=r.progress,delta=target-previous;
   const limit=r.readingFly&&delta>0?Math.max(previous,Math.min(target,r.start+(r.flyLead??FLY_LEAD))):target;
   r.target=target;
   const leg=legLength(r,delta>=0?Math.floor(previous):Math.ceil(previous)-1),remaining=(target-previous)*leg,th=f.throw;
   const held=m.secured&&!th?f.fielders[m.holder]:null,bag=this.baseCoords[target];
   const throwClose=th?.base===target&&th.runnerId===r.id&&Math.abs(th.duration-th.t-runTime(r,target))<.48;
   const tagClose=held&&bag&&dist(held,bag)<2.6&&!this.manualForceBase(r);
   const slidingSurface=this.regularPlay&&bag?fieldSurface(this.park,bag.x,bag.y):'natural';
   const slideDistance=(slidingSurface==='artificial'?3.25:slidingSurface==='dirt'?2.8:this.regularPlay?2.95:2.8)*(this.weather==='rain'?1.07:1);
   if((target>1||delta<0)&&Math.abs(remaining)>.05&&Math.abs(remaining)<slideDistance&&(throwClose||tagClose)&&(!r.slide||r.slide.base!==target||f.elapsed-r.slide.time>.75)){
    r.slide={base:target,time:f.elapsed,returning:delta<0,surface:slidingSurface,span:slideDistance/Math.max(5,r.speed||7)+.08};
   }
   const activeDt=Math.min(dt,Math.max(0,f.elapsed-(r.startDelay??0)));
   const sliding=r.slide?.base===target&&f.elapsed-r.slide.time<r.slide.span;
   const glide=sliding?(r.slide.surface==='artificial'?1.03:r.slide.surface==='natural'?1.01:1):1;
   let next=previous+Math.sign(delta)*Math.min(Math.abs(limit-previous),activeDt*legSpeed(r,target)*glide/leg);
   for(const other of f.runners){
    if(other===r||other.out||other.scored)continue;
    if(delta>0&&other.progress>previous+.001)next=Math.min(next,Math.max(previous,other.progress-.10));
    if(delta<0&&other.progress<previous-.001)next=Math.max(next,Math.min(previous,other.progress+.10));
   }
   const force=this.manualForceBase(r),holder=m.secured?f.fielders[m.holder]:null;
   if(holder&&!f.throw&&m.bag===target&&force===target&&dist(holder,this.baseCoords[target])<=BAG_REACH&&delta>0&&next>=target-.005){r.progress=Math.min(next,target-.005);this.projectRunner(r);if(Number.isFinite(m.bagAt)&&this.reviewBaseArrival(r,{base:target,arrival:m.bagAt},holder,true)){if(this.phase!=='field')return;this.playCall(m.closeCall.called,target);continue;}this.manualOut(r,r.batter?'batter':'force',target);continue;}
   const direction=Math.sign(next-previous);if(direction&&r.lastRunDirection&&r.lastRunDirection!==direction)r.runTurn={time:f.elapsed,from:r.lastRunDirection,to:direction};if(direction)r.lastRunDirection=direction;
   r.progress=clamp(next,0,4);r.running=Math.abs(r.progress-previous)>.000001;r.blocked=activeDt>0&&!r.readingFly&&Math.abs(delta)>.001&&!r.running;
   if(r.progress>previous)r.furthest=Math.max(r.furthest,Math.min(3,Math.floor(r.progress)));
   
   const reached=Math.abs(r.progress-target)<.00001&&Math.abs(delta)>.00001;
   if(reached){
    const touched=target;r.base=touched;r.furthest=Math.max(r.furthest,touched);r.touchedAt ||= {};r.touchedAt[touched]=f.elapsed-activeDt+runTime(r,touched,previous);clearRunBoost(r);
    r.command=touched;r.target=touched;r.running=false;r.waiting=true;r.blocked=false;
    this.playEvents.push({type:'base',runnerId:r.id,base:touched,time:r.touchedAt[touched]});
    if(r.needsTag&&touched===r.start){r.needsTag=false;r.furthest=r.start;}
    if(touched===4&&!r.needsTag){r.scored=true;r.waiting=false;r.crossedAt=r.touchedAt[4];}
    if(touched===r.contestedBase&&!r.needsTag)this.safeOnThrow(r,touched);
    if(r.requestNext===touched+1&&this.outs<this.outsNeeded&&!r.needsTag&&(this.canControlRunner(r.id)||!f.runners.some(o=>o!==r&&!o.out&&!o.scored&&o.start>r.start&&o.progress<=r.requestNext+.03&&(o.command??o.base)<=r.requestNext))){
     r.command=r.requestNext;r.target=r.command;r.waiting=false;
    }
    delete r.requestNext;
   }
   this.projectRunner(r);
  }
  this.selectedRunnerIds();
 }

 catchOutLabel(f=this.field){return !f?.foul&&f?.trajectory==='liner'?'LINE OUT':'FLY OUT';}
 secureManualBall(index,fly=false){
  const f=this.field,m=f.manual,observe=closeObserver(this);
  if(observe)noteClose(observe,this,'pickup',[index,fly?'catch':f.fielders[index]?.action?.type||'pickup']);
  f.pickupBy??=index;
  m.secured=true;m.holder=index;m.bag=null;m.outfield=outfieldPickup(index,f.ball);
  const cover=this.secondBaseCover(index,f.ball);
  if(cover!==null)f.fielders[cover].target=this.baseCoords[2];
  const player=f.fielders[index],acrobatics=['dive','jump','wall','robbery','stop'].includes(player.action?.type);
  if(!fly&&player.action?.type==='stop')m.groundDive=index;
  if(!fly){const cross=(player.moveX||0)*(f.ball.y-player.startY)-(player.moveY||0)*(f.ball.x-player.startX);player.pickupStyle=Math.abs(cross)>4?'backhand':player.moveY<-.5&&(player.moveSpeed||0)>player.speed*.65?'charge':'routine';}else player.pickupStyle='routine';
  captureThrowBalance(player,f.elapsed,player.action?.type||(fly?'catch':'pickup'));
  m.recovery=(fly?.28:m.outfield?(Math.hypot(f.landing.x,f.landing.y)>=57&&f.trajectory!=='ground'?1.1:.24):.24)+(70-(player.fieldRating??70))*.004+(acrobatics?.46:0)+(player.pickupStyle==='backhand'?.09:player.pickupStyle==='charge'?-.045:0)-clamp(player.condition||0,-2,2)*.012+(player.readRecovery??0)+(this.regularPlay?clamp((player.throwBalance?.pace||0)*.06+(acrobatics?.10:0),0,.16):0);m.recovery=Math.max(.12,m.recovery);m.fly=fly||m.fly;m.pickupAt=f.elapsed;m.defenseWaitUntil=f.elapsed+m.recovery+(this.remotePitching?1.05:.65)*this.fieldSpeed;
  f.ball.vx=f.ball.vy=f.ball.vz=0;f.trail=[];this.playEvents.push({type:fly?'catch':'pickup',fielder:index,time:f.elapsed});
  if(fly){
   this.emit('sound','catch');const batter=f.runners.find(r=>r.batter);this.manualOut(batter,'catch');
   if(!m.catchNotice&&batter?.out&&m.outs.some(o=>o.id===batter.id&&o.type==='catch')){
    const label=this.catchOutLabel(f),lastCount=this.lastOutState();
    m.catchNotice={label};
    // The batter is already out, even though runners can still tag up
    // and the ball may be thrown. Do not end the play or log a second PA.
    this.emit('play-call',{verdict:'out',base:null,catchLabel:label,...(lastCount?{lastCount}:{})});
    this.emit('cue','out');
   }
   for(const r of f.runners.filter(r=>!r.batter&&!r.out)){
    r.needsTag=r.progress>r.start+.001;r.scored=false;r.crossedAt=null;delete r.requestNext;
    const autoReturn=r.contactAdvance||!this.canControlRunner(r.id)||this.mode==='career-bat';
    r.readingFly=false;
    if(r.needsTag||Math.abs(r.progress-r.start)<.001){
     r.command=autoReturn||!r.needsTag?r.start:r.progress;r.target=r.command;
     r.autoTarget=r.start;r.base=r.start;r.waiting=!autoReturn||!r.needsTag;
    }
   }
  }else this.emit('sound','pickup');
  this.notify();
 }
 manualRuns(){
  const f=this.field,m=f.manual;
  if(this.outs>=this.outsNeeded&&['force','batter'].includes(m.lastOut?.type))return [];
  return f.runners.filter(r=>r.scored&&!r.out&&!r.needsTag&&(this.outs<this.outsNeeded||r.crossedAt<(m.lastOut?.time??-Infinity))).sort((a,b)=>a.crossedAt-b.crossedAt||b.start-a.start);
 }
 displayScore(){
  const score={away:this.awayScore,home:this.homeScore};
  const f=this.field;
  if(this.phase!=='field'||!f?.manual||f.resolved||!f.runners.some(r=>r.scored))return score;
  if(f.outsAtContact===this.outsNeeded-1&&f.runners.some(r=>!r.out&&this.manualForceBase(r)))return score;
  const eligible=this.manualRuns();let pending=eligible.reduce((n,r)=>n+this.varietyRunValue(r.id),0);
  if((this.isFixture||this.career?.continuous)&&this.half==='bottom'&&this.inning>=this.totalInnings){
   const needed=this.runsToEndGame;
   if(needed>0)pending=this.winningScorers(eligible,needed).points;
  }
  score[this.side]+=pending;
  return score;
 }
 manualWalkoffReady(){
  if(!this.isFixture&&!this.career?.continuous||this.half!=='bottom'||this.inning<this.totalInnings)return false;
  const f=this.field,needed=this.runsToEndGame;
  return needed>0&&this.manualRuns().reduce((n,r)=>n+this.varietyRunValue(r.id),0)>=needed&&(f.pitchLoose||(f.runners.find(r=>r.batter)?.furthest??0)>=1)&&!f.runners.some(r=>!r.out&&this.manualForceBase(r));
 }
 manualThrowPlan(){
  const f=this.field,m=f.manual,holder=f.fielders[m.holder],choices=[];
  const batter=f.runners.find(r=>r.batter&&!r.out&&!r.scored);
  const firstRunner=f.runners.find(r=>r.start===1&&!r.out&&!r.scored);
  for(const r of f.runners){
   if(r.out||r.scored)continue;
   const force=this.manualForceBase(r),appeal=r.needsTag&&r.progress>r.start+.04;
   const atBase=Math.abs(r.progress-Math.round(r.progress))<.015;
   if(!force&&!appeal&&atBase&&!r.running)continue;
   const base=force||(appeal?r.start:clamp(r.target<r.progress?Math.floor(r.progress):Math.ceil(r.progress),1,4));
   const release=m.outfield?.62:base===2?.16:.24;
   const plan=this.baseThrow(m.holder,base,release),{receiver,duration}=plan;
   if(receiver==null||m.bag===base&&dist(holder,this.baseCoords[base])<=BAG_REACH)continue;
   if(m.outfield&&!appeal&&base!==2&&dist(holder,this.baseCoords[base])>(force?57:37))continue;
   if(m.outfield&&base===2&&dist(holder,this.baseCoords[2])>40)continue;
   const runnerETA=runTime(r,base);
   const advanced=this.cpuAdvanced('field',this.side==='home'?'away':'home');
   const safeMargin=m.outfield?.27:.035;
   if(!((appeal&&duration<runnerETA)||
        (force&&duration<runnerETA-safeMargin)||
        (!force&&r.running&&duration<runnerETA+.15)))continue;

   // First choose a possible TWO-OUT play rather than sorting targets by base
   // number. Especially on a 4/6 grounder with runners on first and second,
   // the usual pivot must be SECOND -> FIRST, not an unnecessary throw to third.
   let doublePlay=false;
   if(force&&base===2&&firstRunner===r&&batter&&this.outs<this.outsNeeded-1&&!m.fly&&!m.outfield){
    const relay=this.baseThrow(receiver,1,.18,this.baseCoords[2]);
    if(relay.receiver!=null&&relay.receiver!==receiver){
     doublePlay=duration+.16+relay.duration<runTime(batter,1)-.04;
    }
   }
   let score=(appeal?105:force?112:35)-duration*8.5;
   if(force&&base===2&&firstRunner===r&&this.outs<this.outsNeeded-1&&!m.outfield){
    score+=84; // middle-infield force is the correct pivot before evaluating a relay
    if(doublePlay)score+=270;
   }
   if(force&&base===3&&firstRunner&&this.outs<this.outsNeeded-1)score-=42;
   // With loaded bases and a runner about to score, keep a feasible play at
   // home competitive when the second-base double play is not available.
   if(force&&base===4&&this.bases.every(Boolean)&&this.outs<this.outsNeeded-1)score+=56;
   if(appeal)score+=13; // retouch appeals after a caught fly
   if(globalThis.NightMatchQuality?.regularCpu(this)&&advanced&&force&&this.outs===this.outsNeeded-1)score+=Math.max(0,runnerETA-duration)*55;
   if(advanced){const margin=runnerETA-duration;score+=clamp(margin,0,1.4)*35;if(base===4&&r.start>0&&this.outs<this.outsNeeded-1&&Math.abs(this.homeScore-this.awayScore)<=1&&this.inning>=Math.max(2,this.totalInnings-1))score+=95;}
   choices.push({...plan,runnerId:r.id,appeal,score,doublePlay});
  }
  const choice=choices.sort((a,b)=>b.score-a.score||a.duration-b.duration)[0];
  if(!choice)return null;
  return {...choice,from:{x:f.ball.x,y:f.ball.y},to:{...this.baseCoords[choice.base]},t:0,manual:true};
 }
 rundownRunner(holder){
  const f=this.field;if(!holder||!f)return null;
  return f.runners.filter(r=>!r.out&&!r.scored&&!this.manualForceBase(r)&&r.progress>1.025&&r.progress<3.975&&Math.abs(r.progress-Math.round(r.progress))>.025&&dist(holder,r)<9&&r.runTurn&&f.elapsed-r.runTurn.time<2.2).sort((a,b)=>dist(holder,a)-dist(holder,b))[0]||null;
 }
 updateManualDefense(dt,move){
  const f=this.field,m=f.manual,b=f.ball;
  if(this.outs>=this.outsNeeded||this.manualWalkoffReady()&&!(f.throw?.base===4&&f.runners.some(r=>r.id===f.throw.runnerId&&r.scored&&!r.out))){this.finishManualPlay();return;}
  if(f.throw){
   if(f.throw.pendingPrepare&&f.throw.t+dt>=(f.throw.release||0)){
    const staged=f.throw;delete staged.pendingPrepare;f.throw=this.prepareFieldThrow(staged);
   }
   const th=f.throw,arrived=this.stepReturn(th,b,dt);
   f.fielders.forEach((p,i)=>{if(i!==(th.fromIndex??m.holder))move(p,i===th.receiver?(th.coverAt||th.to):p.target,p.speed);else p.running=false;});
   if(arrived){
    const receiver=f.fielders[th.receiver],runner=th.runnerId==null?null:f.runners.find(r=>r.id===th.runnerId);
    const observe=closeObserver(this);
    if(observe){const caught=canReceiveThrow(receiver,th.to);noteClose(observe,this,'receive',[th,th.base,caught,caught&&Number.isInteger(th.base)&&dist(receiver,this.baseCoords[th.base])<=BAG_REACH,runner]);}
    f.throw=null;m.lastThrow={fromIndex:th.fromIndex,runnerId:th.runnerId,base:th.base,time:f.elapsed,distance:dist(th.from,th.to),armRating:f.fielders[th.fromIndex]?.armRating||0};this.playEvents.push({type:'throw-arrival',base:th.base,time:f.elapsed,caught:canReceiveThrow(receiver,th.to)});
    if(!canReceiveThrow(receiver,th.to)){
     this.releaseMissedThrow(th,runner);return;
    }
    this.fieldingAction(th.receiver,'catch');receiver.pickupStyle='routine';captureThrowBalance(receiver,f.elapsed,'catch');this.emit('sound','catch');m.holder=th.receiver;m.pickupAt=f.elapsed;m.bag=Number.isInteger(th.base)&&dist(receiver,this.baseCoords[th.base])<=BAG_REACH?th.base:null;m.bagAt=m.bag==null?null:f.elapsed-Math.max(0,th.t-th.duration);m.recovery=(th.continueBase||th.manualRelay)?.22:th.base==null?.85:.22;m.outfield=false;if(th.continueBase&&!m.defenseTarget){m.defenseTarget=th.continueBase;m.defensePower=false;}
         m.defenseWaitUntil=f.elapsed+m.recovery+(this.remotePitching?1.05:.65)*this.fieldSpeed;
     if(runner&&!runner.out&&(!runner.scored||th.base===4)&&Number.isInteger(th.base)){
      const onBag=dist(receiver,this.baseCoords[th.base])<=BAG_REACH;
      if(this.resolveDefenseArrival(runner,th,receiver,onBag)){this.notify();return;}
     }
    this.notify();
   }
   return;
  }
  const holder=f.fielders[m.holder];b.x=holder.x;b.y=holder.y;b.z=2;m.recovery-=dt;
  for(const p of f.fielders)p.running=false;
   if(this.directedDefense){
    if(this.performDirectedDefense(dt,move))return;
   }else{m.defenseTarget=null;m.defensePower=false;m.defenseRun=null;}
   if(this.variety?.effects.solo){
   m.outfield=false;
   const live=f.runners.filter(r=>!r.out&&!r.scored);
   if(m.recovery>0)return;
   const force=live.map(r=>({r,base:this.manualForceBase(r)})).filter(o=>o.base&&o.r.progress<o.base).sort((a,b)=>dist(holder,this.baseCoords[a.base])-dist(holder,this.baseCoords[b.base]))[0];
   if(force&&dist(holder,this.baseCoords[force.base])/holder.speed<runTime(force.r,force.base)+.1){move(holder,this.baseCoords[force.base],holder.speed);if(dist(holder,this.baseCoords[force.base])<=BAG_REACH)this.manualOut(force.r,force.r.batter?'batter':'force',force.base);return;}
   const runner=live.filter(r=>Math.abs(r.progress-Math.round(r.progress))>.04).sort((a,b)=>dist(holder,a)-dist(holder,b))[0];
   if(runner&&f.elapsed<55){move(holder,runner,holder.speed);if(dist(holder,runner)<1.35)this.manualOut(runner,'tag');return;}
   if(live.every(r=>!r.running&&!r.needsTag)||f.elapsed>=55)this.finishManualPlay();return;
  }
  const cover=m.outfield?this.secondBaseCover(m.holder,holder):null;
  if(cover!==null)f.fielders[cover].target=this.baseCoords[2];
  const trap=this.directedDefense&&!this.variety&&!m.outfield?this.rundownRunner(holder):null;
  // Cover bases while the ball-holder gathers, rather than waiting for the
  // arm animation to finish. Assign only one available player to each base.
  const used=new Set([m.holder]);if(cover!==null)used.add(cover);
  const required=new Set();
  for(const r of f.runners){if(r.out||r.scored)continue;const base=this.manualForceBase(r)||(r.needsTag?r.start:0);if(base)required.add(base);}
  if(trap){required.add(Math.floor(trap.progress));required.add(Math.ceil(trap.progress));}
  for(const base of required){
   if(base===2&&cover!==null)continue;
   const candidate=COVER[base].filter(i=>!used.has(i)&&f.fielders[i]).sort((a,b)=>fielderETA(f.fielders[a],this.baseCoords[base],f.fielders[a].speed)-fielderETA(f.fielders[b],this.baseCoords[base],f.fielders[b].speed))[0];
   if(candidate!=null){used.add(candidate);f.fielders[candidate].target=this.baseCoords[base];}
  }
  used.delete(m.holder);
  for(const i of used){const p=f.fielders[i];if(f.elapsed>Math.max(p.reaction,p.recoverAt??0))move(p,p.target,p.speed);}
  const settled=f.runners.every(r=>r.out||r.scored||
   !r.needsTag&&!r.running&&Math.abs(r.progress-r.base)<.015&&(r.command??r.base)===r.base);
  const tagDrill=this.challenge==='tag'&&m.fly&&f.elapsed-m.pickupAt<1.8;
  const waitingInOutfield=m.outfield&&(!m.fly||f.runners.some(r=>!r.out&&!r.scored));
  if(settled&&!waitingInOutfield&&!tagDrill){this.finishManualPlay();return;}
  if(trap&&m.recovery<=0&&f.elapsed>=(m.defenseWaitUntil??0)){
   // Both end bags are covered. Pursue the actual runner until a new throw
   // is chosen; touching a bag is not a tag in a non-force situation.
   m.bag=null;move(holder,trap,holder.speed);b.x=holder.x;b.y=holder.y;
   if(dist(holder,trap)<1.18&&Math.abs(trap.progress-Math.round(trap.progress))>.001)this.manualOut(trap,'tag');
   return;
  }
  if(m.bag&&dist(holder,this.baseCoords[m.bag])<=BAG_REACH){
    const approaching=f.runners.find(r=>!r.out&&!r.scored&&r.running&&r.command===m.bag&&!this.manualForceBase(r));
   if(approaching){
    holder.running=false;
    if(dist(holder,approaching)<1.35){if(!this.reviewBaseArrival(approaching,{base:m.bag,arrival:f.elapsed},holder,true))this.manualOut(approaching,'tag',m.bag);else if(this.phase!=='play-call')this.playCall(m.closeCall.called,m.bag);}
    return;
   }
  }
  const stranded=f.runners.filter(r=>!r.out&&!r.scored&&Math.abs(r.progress-Math.round(r.progress))>.04).sort((a,c)=>dist(holder,a)-dist(holder,c))[0];
  if(m.recovery<=0){
    if(this.directedDefense&&f.elapsed<(m.defenseWaitUntil??0))return;
    const forceRunner=f.runners.find(r=>{
    if(r.out||r.scored)return false;
    const base=this.manualForceBase(r);
    return base&&r.progress<base&&dist(holder,this.baseCoords[base])<Math.min(4.6,runTime(r,base)*holder.speed*.9);
   });
   if(forceRunner){
    const base=this.manualForceBase(forceRunner);
    move(holder,this.baseCoords[base],holder.speed);b.x=holder.x;b.y=holder.y;
    if(dist(holder,this.baseCoords[base])<=BAG_REACH){m.bag=base;m.bagAt=f.elapsed;this.resolveDefenseArrival(forceRunner,{base,arrival:f.elapsed},holder,true);}
    return;
   }
   const plan=this.manualThrowPlan();
   if(plan){if(this.directedDefense)this.stageDirectedThrow(plan,plan.continueBase??plan.base??'relay');else{f.throw=this.prepareFieldThrow(plan);this.queueThrowSound();}m.bag=null;this.notify();return;}
   if(waitingInOutfield){
    const relay={x:holder.x*.39,y:clamp(holder.y*.60,36,47)};
    const cutoff=this.coverThrow(m.holder,relay,[3,4,0].filter(i=>i!==cover),.38,holder);
    const plan={...cutoff,from:{x:b.x,y:b.y},t:0,manual:true};
    if(this.directedDefense)this.stageDirectedThrow(plan,'relay');else{f.throw=this.prepareFieldThrow(plan);this.queueThrowSound();}
    m.bag=null;this.notify();return;
   }
   if(stranded){
    // A runner who stops between bases can be chased and tagged.
    m.bag=null;move(holder,stranded,holder.speed);b.x=holder.x;b.y=holder.y;
    if(dist(holder,stranded)<1.35&&Math.abs(stranded.progress-Math.round(stranded.progress))>.001)this.manualOut(stranded,'tag');
   }
  }
 }
 finishManualPlay(){
  const f=this.field,m=f.manual;if(f.resolved)return;
  if(m?.closeCall&&!m.closeCall.done&&!this.baseCall&&this.beginPlayCall())return;
  if(f.pitchLoose){this.finishLoosePitch();return;}
  const batter=f.runners.find(r=>r.batter),distance=Math.round(f.maxTravel),outs=m.outs.length;
  const eligible=this.manualRuns(),needed=this.runsToEndGame,winning=this.winningScorers(eligible,needed);
  const walkoff=(this.isFixture||this.career?.continuous)&&this.half==='bottom'&&this.inning>=this.totalInnings&&needed>0&&winning.points>=needed;
  const scorers=walkoff?winning.scorers:eligible;
  const sacFly=m.fly&&scorers.length>0&&this.outs<this.outsNeeded;
  let kind=m.fly?(sacFly?'sacrificefly':'flyout'):m.outs.some(o=>o.type==='force')?(outs>=2?'doubleplay':'forceout'):batter.furthest<1?(outs>=2?'doubleplay':'groundout'):['','single','double','triple'][Math.min(3,batter.furthest)];
  const reachedOnError=kind==='single'&&f.misplay&&f.errorWouldOut&&batter.furthest>=1&&!batter.out;
  if(reachedOnError)kind='error';
  const hit=['single','double','triple'].includes(kind);
  this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];
  for(const r of f.runners){
   if(!r.out&&!r.scored&&r.base>0&&r.base<4){this.bases[r.base-1]=true;this.baseIds[r.base-1]=r.id;this.basePitcherIds[r.base-1]=r.chargedPitcherId;}
   r.target=walkoff||this.outs>=this.outsNeeded?r.progress:r.scored?4:r.base;r.running=false;
  }
  for(const r of scorers)this.run(r.id,r.chargedPitcherId);
  if(hit&&!this.runningDemo){this[this.side+'Hits']++;this.pitcherRecord().h=(this.pitcherRecord().h||0)+1;if(!this.defending){this.session.hits++;this.session.maxDistance=Math.max(this.session.maxDistance,distance);}}
  this.completePitch(kind);if(this.inMatch){this.endAtBat(kind,scorers.length);this.resetCount();this.checkEnd();}
  f.resolved=true;f.outcome=kind;this.hit.kind=kind;this.hit.contactType=this.contactType(kind);
  const label=reachedOnError?['ERROR','失策で出塁']:outs>=2?['DOUBLE PLAY','ダブルプレー']:m.fly?[sacFly?'SACRIFICE FLY':this.catchOutLabel(f),scorers.length?'タッチアップで生還':this.catchOutLabel(f)==='LINE OUT'?'ライナーアウト':'フライアウト']:hit?[kind.toUpperCase(),{single:'ヒット',double:'ツーベース',triple:'スリーベース'}[kind]]:['OUT',m.lastOut?.type==='tag'?'タッチアウト':m.lastOut?.type==='force'?'フォースアウト':'アウト'];
  const catchPresented=!!m.catchNotice&&outs===1&&!sacFly&&label[0]===m.catchNotice.label;
  this.message(label[0],label[1],`${f.fieldingNote?f.fieldingNote+' · ':''}${this.contactType(kind)} · ${distance} m · ${this.outs}アウト${scorers.length?' · '+scorers.length+'点':''}`,reachedOnError?'neutral':hit?'hit':'out','',0,null,catchPresented?{catchPresented:true}:null);
  // At this point all close calls have been resolved. An accepted hit can
  // coexist with a runner out. Reactions are emitted once for each outcome.
  this.characterFieldResult(...(hit||reachedOnError?['success']:[]),...(outs||(!hit&&!reachedOnError)?['out']:[]));
  if(!catchPresented){this.emit('cue',hit||reachedOnError?'hit':'out');this.emit('sound',hit||reachedOnError?'safe':'out');}this.setPhase('result');this.emit('hit',this.hit);this.notify();
 }
 completePitch(kind){
  if(this.pitch)this.pitch.resultKind=kind;
  if(this.pitch)this.lastPitch={name:this.pitch.name,speed:this.pitch.speed,id:this.pitch.id,breakCm:Math.round(Math.hypot(this.pitch.bx||0,this.pitch.by||0)*20.4),spinRpm:this.pitch.spinRpm??null};
  if(this.inMatch&&this.pitch){const book=this.pitchMemory||(this.pitchMemory={});const mem=book[this.batter.id]||(book[this.batter.id]={recent:[]});mem.recent.push(this.pitch.id);if(mem.recent.length>6)mem.recent.shift();}
  if(this.pitch&&!this.pitch.logged){
   globalThis.NightLab?.capture(this,kind);
   this.rememberCpuPitch(kind);
   this.pitch.logged=true;
   globalThis.NightCard26?.reveal(this);
   const goal=this.career?.trainingGoal;
   if(goal){
    const batting=!this.defending&&this.batter.id===this.career.playerId;
    const pitching=this.defending&&this.pitcher.id===this.career.playerId;
    const fair=['single','double','triple','hr','groundout','flyout','forceout','doubleplay'].includes(kind);
    const attempt=goal==='discipline'?batting&&this.pitch.id!=='fast'&&!this.pitch.isStrike:
     goal==='gap'?batting&&fair:pitching&&(goal==='command'||this.pitch.id!=='fast');
    if(attempt){
     const metrics=this.career.metrics||={},count=metrics.training||={attempts:0,success:0};
     count.attempts++;
     count.success+=Number(goal==='discipline'?kind==='ball':goal==='gap'?['single','double','triple','hr'].includes(kind):this.pitch.isStrike);
    }
   }
   if(this.career&&this.defending){
    const m=this.career.metrics||={},counts=m.pitches||={};
    counts[this.pitch.id]=(counts[this.pitch.id]||0)+1;
   }
   this.pitchTrace.push({id:this.pitch.id,name:this.pitch.name,x:this.pitch.targetX,y:this.pitch.targetY,result:kind,pitcherId:this.pitcher.id,half:this.half,inning:this.inning});if(this.pitchTrace.length>20)this.pitchTrace.shift();const pu=this.pitchUsage[this.pitcher.id]??={};pu[this.pitch.id]=(pu[this.pitch.id]||0)+1;
   const trace={id:this.pitch.id,name:this.pitch.name,x:this.pitch.targetX,y:this.pitch.targetY,result:kind};
   if(globalThis.NightEffects26?.enabled(this))Object.assign(trace,{pitcherId:this.pitcher.id,batterId:this.batter.id,speed:this.pitch.speed,
    runners:this.atBatPitches[0]?.runners??this.pitch.runnersAtStart});
   this.atBatPitches.push(trace);if(this.atBatPitches.length>24)this.atBatPitches.shift();}
  if(!this.defending&&!this.runningDemo){this.session.pitches++;this.session.history.push(kind);}
  if(this.derby?.enhanced&&['take','miss','strike'].includes(kind)){const result=this.derby.record({hr:false,kind,distance:0});this.emit('derby-ball',result);}
 }
 // All renderers use the same deterministic plan, including remote spectator
 // frames and CPU clips. Ordinary homers cycle through distinct stadium shows.
 static get DERBY_SHOWS(){return ['landing','outfield','sweep','fan','vision','stands','field','sideline'];}
 static derbyShowPlan(g){
  const f=g?.field,c=f?.homerCelebration||{},n=Math.max(1,Math.floor(g?.derby?.turnHR||1)),victory=g?.derbyVictory,level=victory?3:c.level||1;
  const kinds=NightGame.DERBY_SHOWS;
  const kind=victory?'victory':c.walkoff?'finale':kinds.includes(c.presentation)?c.presentation:kinds[(n-1)%kinds.length];
  const a=clamp(Math.atan2(f?.ball?.x||0,f?.ball?.y||1),-.70,.70),direction=a<0?-1:1;
  const wide=['outfield','finale','victory'].includes(kind),count=kind==='victory'?11:kind==='finale'?9:kind==='outfield'?7:kind==='landing'?(level>=3?5:level>=2?4:3):5;
  const step=wide?1.40/(count-1):kind==='sweep'?.083:kind==='fan'?.073:.064;
  const half=(count-1)*step*.5,center=wide||kind==='vision'?0:kind==='stands'?direction*Math.max(.40,Math.min(.75-half,Math.abs(a))):clamp(a,-.75+half,.75-half);
  const theme=victory?(victory.champion?'rainbow':'team'):['team','rainbow','team','gold','team','rainbow','team','rainbow'][(n-1)%8];
  const lanes=Array.from({length:count},(_,i)=>{
   const offset=i-(count-1)*.5;
   let delay=i*.035,height=1,tilt=0,pulses=1,site='wall';
   if(wide){delay=Math.abs(offset)*.023;height=kind==='outfield'?1.42:1.55;
     if(kind==='victory')site=i%3===0?'field':i%3===1?'stands':'vision';
     else if(i%3===1)site='stands';else if(kind==='finale'&&i%3===2)site='field';}
   else if(kind==='sweep'){delay=(direction>0?i:count-1-i)*.085;height=.9+Math.abs(offset)*.08;}
   else if(kind==='fan'){delay=Math.abs(offset)*.048;height=1.18-Math.abs(offset)*.13;tilt=offset*.88;pulses=i%2===0?2:1;}
   else if(kind==='vision'){site='vision';height=.88;delay=Math.abs(offset)*.038;}
   else if(kind==='stands'){site='stands';height=1.03;delay=Math.abs(offset)*.045;}
   else if(kind==='field'||kind==='sideline'){site='field';height=.91+Math.abs(offset)*.11;delay=(direction>0?i:count-1-i)*.035;tilt=offset*.38;}
   else height=1-Math.abs(offset)*.055;
   return {angle:center+offset*step,delay,height,tilt,pulses,site,index:i,fraction:count===1?0:offset/((count-1)*.5)};
  });
  return {kind,center,angle:a,level,count,lanes,direction,wide,theme,victory:!!victory};
 }
 static derbyResultDuration(field,hit,walkoff=false){
  if(walkoff)return 3600;
   if(hit?.derbyResult?.festival?.points&&!hit.derbyResult.hr)return 950;
   if(hit?.kind==='hr')return (field?.homerCelebration?.level||1)>=2?1900:1200;
   return field?(field.foul?180:220):180;
 }
 updateDerbyRoll(dt){
  const f=this.field;if(!f?.resolved||!f.ball||f.outcome==='hr')return;
  let left=Math.min(dt,.24);
  while(left>1e-6){const step=Math.min(left,1/120);moveBattedBall(f.ball,step,this.windVector(),this.park);left-=step;}
  f.trail.push({x:f.ball.x,y:f.ball.y,z:f.ball.z});if(f.trail.length>14)f.trail.shift();
 }
 finishDerbyBall(homeRun){
  const f=this.field;if(f.resolved)return;f.resolved=true;f.outcome=homeRun?'hr':f.foul?'foul':'in-play';
  this.hit.kind=f.outcome;this.completePitch(f.outcome);
  if(this.derby.enhanced){const pos=f.derbyLanding||f.ball;if(homeRun||f.foul)this.hit.distance=Math.round(Math.hypot(pos.x,pos.y));
   this.hit.derbyResult=this.derby.record({hr:!!homeRun,kind:f.outcome,distance:this.hit.distance,exitKmh:this.hit.exitKmh,launchAngle:this.hit.launchAngle,sprayAngle:this.hit.sprayAngle,x:pos.x,y:pos.y,...(this.derby.festival?{contacts:f.festivalContacts||[]}: {})});
  }
  if(homeRun){
   this.derby.turnHR++;this.session.hr++;this.session.hits++;
   this.session.maxDistance=Math.max(this.session.maxDistance,this.hit.distance);
   if(this.derby.enhanced){
     const walkoff=this.derby.clinched,streak=this.derby.streak,deep=this.hit.distance>=140;
     f.homerCelebration={presentation:NightGame.DERBY_SHOWS[(this.derby.turnHR-1)%NightGame.DERBY_SHOWS.length],level:walkoff||deep||streak>=5?3:streak>=3?2:1,walkoff,streak,distance:this.hit.distance,tag:walkoff?'WALK-OFF HOME RUN':deep?'MONSTER SHOT':streak>=3?streak+' IN A ROW':'HOME RUN'};
    }
    this.message('HOME RUN','ホームラン！',this.hit.distance+' m','homer');this.characterVoice('success');this.emit('sound','homer');
  }else if(f.foul)this.emit('sound','foul');
  this.setPhase('result');this.emit('hit',this.hit);
  if(homeRun&&this.derby.clinched){
    if(this.derby.matchup)this.derby.matchup.walkOff=true;
    if(this.derby.enhanced){this.derby.pendingFinish=true;this.emit('derby-walkoff',this);this.notify();return;}
    if(!this.onlineDerby){this.finishDerbyTurn();return;}
   }
  this.notify();
 }
 finishDerbyTurn(){
  const d=this.derby;
   if(d.mode==='online'){this.setPhase('derby-break');this.notify();this.emit('derby-online-turn',this);return;}
   this.derbyTransition=d.finishTurn();this.pitch=null;this.field=null;this.hit=null;
  this.setPhase('derby-break');this.emit('clear');this.notify();this.emit('derby-turn',this);
 }
 continueDerby(){
  if(this.phase!=='derby-break'||this.derbyTransition==='finish')return false;
  this.derby.continue(this.derbyTransition);
  this.derbyTransition=null;this.setPhase('intro');this.notify();return true;
 }
 finishBall(kind){
  const f=this.field;if(f.resolved)return;if(f.manual&&(kind==='hr'||kind==='foul'||f.groundRule||kind==='flyout'&&f.foul)){f.manual=null;for(const r of f.runners){r.target=undefined;r.out=false;}}if(['sacrifice','buntout','buntsingle','doubleplay','forceout'].includes(kind)){this.finishSmallBall(kind);return;}const originalAdvance={single:1,double:2,triple:3,hr:4}[kind];if(originalAdvance&&originalAdvance<4)kind=['','single','double','triple'][this.hitAdvance(originalAdvance)];if(kind==='flyout')this.emit('sound','catch');f.resolved=true;f.outcome=kind;const advance={single:1,double:2,triple:3,hr:4}[kind]||0;
  const thirdOut=['flyout','groundout'].includes(kind)&&(f.outsAtContact??this.outs)===this.outsNeeded-1;
  f.runners.forEach(r=>{r.target=advance?Math.min(4,r.start+advance):thirdOut?r.progress:r.start;if(!advance&&r.batter)r.out=true;r.running=false;});this.hit.kind=kind;
  const distance=Math.round(f.maxTravel),out=kind==='flyout'||kind==='groundout';let runs=0;const leadBefore=this.battingScore-(this.side==='home'?this.awayScore:this.homeScore);
  if(kind==='foul'){
   f.foul=true;if(f.fairStatus)f.fairStatus='foul';f.foulMotionRemaining=.85;for(const p of f.fielders){p.running=false;p.moveSpeed=0;}
   this.emit('cue','foul');this.emit('sound','foul');this.steal=false;if(this.inMatch)this.strikes=Math.min(2,this.strikes+1);this.completePitch('foul');this.message('FOUL','ファウル',this.strikes===2?'2ストライク。もう一度。':'次の1球へ。');
  }else{
   if(!this.defending){if(!out){this.session.hits++;this.session.maxDistance=Math.max(this.session.maxDistance,distance);}if(kind==='hr')this.session.hr++;}
   if(!out){this[this.side+'Hits']++;this.pitcherRecord().h=(this.pitcherRecord().h||0)+1;}
   this.completePitch(kind);
   if(this.inMatch){if(out)this.addOut();else{const before=this.battingScore;this.advance({single:1,double:2,triple:3,hr:4}[kind]);runs=(this.battingScore)-before;if(!this.defending&&runs===4&&kind==='hr')this.session.grandSlam=true;}this.endAtBat(kind,runs);this.resetCount();this.checkEnd();}
   if(kind==='hr'){const leadAfter=leadBefore+runs,walkoff=!!this.walkoffWin,tag=walkoff?'WALK-OFF HOME RUN':runs===4?'GRAND SLAM':leadBefore<0&&leadAfter>0?'GO-AHEAD HOME RUN':leadBefore<0&&leadAfter===0?'GAME-TYING HOME RUN':null;const level=walkoff||runs===4||leadBefore<0&&leadAfter>0?3:tag||leadBefore===0||distance>=135?2:1;f.homerCelebration={runs,level,tag,distance,variant:distance>=135?'deep':(this.hit?.launchAngle??this.hit?.launch??0)>=32?'tower':(this.hit?.exitKmh??0)>=155?'liner':'standard',walkoff};if(this.regularPlay)f.homerCelebration.director=globalThis.NightBroadcastVisuals?.homerPlan(this,f.homerCelebration);}
    const label={single:['SINGLE','ヒット'],double:f.groundRule?['GROUND-RULE DOUBLE','エンタイトルツーベース']:['DOUBLE','ツーベース'],triple:['TRIPLE','スリーベース'],hr:['HOME RUN','ホームラン！'],flyout:[this.catchOutLabel(f),this.catchOutLabel(f)==='LINE OUT'?'ライナーをキャッチ！':'フライをキャッチ！'],groundout:this.realBoard?['OUT','アウト']:['OUT AT FIRST','一塁へ送球、アウト！']}[kind];
   this.message(label[0],label[1],`${f.fieldingNote?f.fieldingNote+' · ':''}${distance} m${runs?' · '+runs+'点':''}${out?' · '+this.outs+'アウト':''}`,kind==='hr'?'homer':out?'out':'hit','',kind==='hr'?runs:0,kind==='hr'?f.homerCelebration:null);
   this.characterFieldResult(out?'out':'success');this.emit('cue',kind==='hr'?'homer':out?'out':'hit');this.emit('sound',kind==='hr'?'homer':out?'out':'safe');
  }
  this.setPhase('result');this.emit('hit',this.hit);this.notify();
 }
 static ABS_TIMING=Object.freeze({call:1700,calledK:3000,cpuCall:650,pitchResult:980,reviewReveal:4200,reviewEnd:5450});

 // Retain the game's strike zone. Convert its axes to a 43.2 cm plate and
 // a 60 cm high zone for the review graphic and for the Statcast distance bins.
 static absLocation(x,y){
  const edge=1.06,halfWidth=.216,halfHeight=.30;
  const dx=(Math.abs(x)/edge-1)*halfWidth,dy=(Math.abs(y)/edge-1)*halfHeight;
  const gap=dx>0||dy>0?Math.hypot(Math.max(0,dx),Math.max(0,dy)):Math.max(dx,dy);
  return {x:x/edge*halfWidth,y:halfHeight-y/edge*halfHeight,gap};
 }
 // Umpire mode scoring: a correct ball/strike call earns more the closer
 // the pitch finished to the zone edge (gap from absLocation, in metres).
 static umpirePoints(gap){
  const inches=Math.abs(gap)/.0254;
  return inches<=1?50:inches<=2?35:inches<=3?25:inches<=5?15:10;
 }
 static UMPIRE_PLAY_POINTS=30;
 // Sabermetrics for a set of accumulated player rows (pennant playerStats
 // or the all-mode career totals). League context (average wOBA / ERA) is
 // derived from the same rows, so the indices stay self-consistent.
 // WAR here is a game-specific conversion, documented in the UI:
 //  batting  wRAA = (wOBA - league wOBA) / 1.15 * PA, plus a replacement
 //           credit of 20 runs per 600 PA, at 10 runs per win;
 //  pitching runs saved vs league ERA over the pitcher's innings, plus a
 //           replacement credit of 1.2 runs per 9 innings, at 10 per win.
 // OBP uses (H+BB)/(AB+BB): HBP and sacrifice flies are not separated in
 // the accumulated rows. Pitching rows may carry earned or plain runs.
 static saberMetrics(rows){
  let ab=0,bb=0,single=0,dbl=0,tpl=0,hr=0,outs=0,earned=0;
  for(const r of rows||[]){
   ab+=r.ab||0;bb+=r.bb||0;dbl+=r.doubles||0;tpl+=r.triples||0;hr+=r.hr||0;
   single+=Math.max(0,(r.h||0)-(r.doubles||0)-(r.triples||0)-(r.hr||0));
   outs+=r.outs||0;earned+=(r.earned??r.runs??0);
  }
  const denom=ab+bb;
  const lgWoba=denom?(0.69*bb+0.89*single+1.27*dbl+1.62*tpl+2.10*hr)/denom:0;
  const lgEra=outs?earned*27/outs:0;
  const calc=r=>{
   const s=Math.max(0,(r.h||0)-(r.doubles||0)-(r.triples||0)-(r.hr||0));
   const d=(r.ab||0)+(r.bb||0);
   const obpRate=d?((r.h||0)+(r.bb||0))/d:0;
   const tb=s+2*(r.doubles||0)+3*(r.triples||0)+4*(r.hr||0);
   const slg=(r.ab||0)?tb/(r.ab||0):0;
   const woba=d?(0.69*(r.bb||0)+0.89*s+1.27*(r.doubles||0)+1.62*(r.triples||0)+2.10*(r.hr||0))/d:0;
   const wraa=(woba-lgWoba)/1.15*(r.pa||0);
   const batWar=(wraa+(r.pa||0)*(20/600))/10;
   const era=(r.outs||0)?(r.earned??r.runs??0)*27/(r.outs||0):0;
   const pitWar=(r.outs||0)?(((lgEra-era)*(r.outs||0)/27)+((r.outs||0)/3)*(1.2/9))/10:0;
   return {obp:obpRate,slg,ops:obpRate+slg,woba,batWar,pitWar,era,
    rispAb:r.rispAb||0,risp:(r.rispAb||0)?(r.rispH||0)/(r.rispAb||0):null,
    gs:r.gs||0,qs:r.qs||0,qsRate:(r.gs||0)?(r.qs||0)/(r.gs||0):null};
  };
  return {lgWoba,lgEra,calc};
 }
 static absUmpireStrike(gap,roll,uncertainty=1){
  // Baseball Savant league called-strike rates for takes 0–1, 1–2, and 2–3
  // inches from the edge. Outside the near-edge band, use the official zone.
  // https://baseballsavant.mlb.com/leaderboard/catcher-framing
  const u=clamp(uncertainty,.7,1.3),inside=gap<=0,band=Math.floor(Math.abs(gap)/(.0254*u));
  const rate=(inside?[.63,.84,.94]:[.38,.17,.06])[band];
  return rate===undefined?inside:roll<clamp(.5+(rate-.5)/u,0,1);
 }
 shouldCpuChallenge(gap){
  if(!(this.absCpuRemaining>0)||Math.abs(gap)>.0762)return false;
  // A batter reads the outside of the zone; the catcher's view is more precise.
  // Tune their estimates against the 2026 MLB Statcast 49%/58% overturn rates.
  // https://baseballsavant.mlb.com/abs?gameType=regular&level=mlb&year=2026
  const batter=this.defending;
  const terminal=batter?this.strikes===2:this.balls===3;
  const late=this.inning>=Math.max(3,this.totalInnings-2)&&Math.abs(this.homeScore-this.awayScore)<=2;
  const saving=this.absCpuRemaining===1&&!late;
  const perceived=(batter?gap:-gap)+this.gameRange(batter?-.09:-.068,batter?.09:.068);
  const threshold=.015-(terminal?.006:0)-(late?.005:0)+(saving?.006:0);
  if(perceived<threshold)return false;
  const attempt=(batter?.14:.20)*(terminal?(batter?2.6:1.8):1)*(late?1.45:1)*
   (this.bases[1]||this.bases[2]?1.15:1)*(saving?.67:1);
  return this.gameDraw()<attempt;
 }
 beginPlayCall(){
  const m=this.field?.manual,call=m?.closeCall;
  if(!call||this.baseCall)return false;
  if(!call.pending){
   const snap=call.snapshot;
   if(!snap||m.outs.length!==snap.mOutsLen+1||this.homeScore+this.awayScore!==snap.score){call.done=true;return false;}
  }
  const batSide=this.side,challenger=call.challenger||batSide,userSideCall=challenger===this.userSide;
  const remaining=userSideCall?this.playChallenges:this.playCpuChallenges;
  if(!this.umpireMode&&!(remaining>0)){call.done=true;return false;}
  this.baseCall={...call,batSide,challenger,cpu:!userSideCall,auto:!this.onlineGame&&!userSideCall&&!this.umpireMode,willChallenge:false};
  // CPU has an imperfect estimate, not direct access to the correct verdict.
  if(this.baseCall.auto)this.baseCall.willChallenge=this.gameDraw()<.42*Math.max(.2,1-Math.abs(call.gap||0)/.20);
  this.setPhase('play-call');
  if(!this.umpireMode)this.playCall(call.called,call.base);
  this.notify();return true;
 }
 get playCanChallenge(){return this.phase==='play-call'&&!!this.baseCall&&!this.baseCall.cpu&&this.playChallenges>0&&!this.paused;}
 requestPlayChallenge(remote=false){
  if(this.umpireMode)return false;
  if(this.mirror){if(this.phase!=='play-call'||!this.baseCall||this.baseCall.cpu||this.paused)return false;this.mirrorSend?.({t:'play-challenge'});return true;}
  if(this.paused||this.phase!=='play-call'||!this.baseCall)return false;
  if(remote?!this.baseCall.cpu:this.baseCall.cpu)return false;
  if(!(remote?this.playCpuChallenges>0:this.playChallenges>0))return false;
  this.setPhase('play-review');this.notify();return true;
 }
 resolvePlayCall(reviewed){
  const call=this.baseCall;if(!call)return;this.baseCall=null;
  if(reviewed&&!this.umpireMode&&call.truth===call.called)this.characterVoiceFor(call.challenger||call.batSide,'enboo');
  const m=this.field?.manual;if(m?.closeCall){m.closeCall.done=true;m.closeCall.reviewed=!!reviewed;}
  if(call.pending){
   const verdict=reviewed?call.truth:call.called,overturn=verdict!==call.called;
   if(reviewed&&!overturn&&!this.umpireMode){
    if(call.challenger===this.userSide)this.playChallenges=Math.max(0,(this.playChallenges||0)-1);
    else this.playCpuChallenges=Math.max(0,(this.playCpuChallenges||0)-1);
   }
   this.setPhase('field');
   this.commitBaseArrival(call,verdict);
   if(reviewed&&!this.umpireMode)this.emit('challenge-result',{verdict,base:call.base,overturn});
   this.notify();return;
  }
  if(reviewed){
   const overturn=call.truth!==call.called;
   if(overturn)this.applyPlayOverturn(call);
   else if((call.challenger||call.batSide)===this.userSide)this.playChallenges=Math.max(0,(this.playChallenges||0)-1);
   else this.playCpuChallenges=Math.max(0,(this.playCpuChallenges||0)-1);
   this.message(overturn?'CHALLENGE SUCCESS':'CHALLENGE',overturn?'判定変更！':'判定維持',overturn?call.base+'塁はセーフに変更':call.base+'塁のアウトは維持 · チャレンジ1回消費');
  }
  if(this.field&&!this.field.resolved)this.finishManualPlay();
 }
 applyPlayOverturn(call){
  const f=this.field,m=f?.manual,s=call.snapshot;if(!f||!m||!s)return;
  const r=f.runners.find(x=>x.id===call.runnerId);if(!r)return;
  this.outs=s.outs;const pr=this.pitchingStats[s.pitcherId];if(pr)pr.outs=s.pitcherOuts;
  this.next=s.next;m.outs.length=s.mOutsLen;m.lastOut=m.outs.at(-1)||null;this.playEvents.length=s.playEventsLen;
  r.out=false;r.base=call.base;r.command=call.base;r.progress=call.base;r.target=call.base;r.waiting=true;r.running=false;r.furthest=Math.max(r.furthest||0,call.base);this.projectRunner(r);
  this.playCall('safe',call.base);
 }
 get absCalledStrikeout(){return this.phase==='abs-call'&&!!this.absCall?.umpireStrike&&this.inMatch&&this.strikes>=2;}
 get absCallDuration(){return this.absCalledStrikeout?NightGame.ABS_TIMING.calledK:NightGame.ABS_TIMING.call;}
 get absCanChallenge(){
  return this.phase==='abs-call'&&!!this.absCall&&!this.absCall.cpu&&this.absRemaining>0&&!(this.autoDefense&&this.defending);
 }

 requestAbsChallenge(remote=false){
  if(this.umpireMode)return false;
  if(this.mirror){if(!this.absCanChallenge||this.paused)return false;this.mirrorSend?.({t:'abs-challenge'});return true;}
  if(remote){
   // Host accepting the online guest's challenge: valid only while the
   // open call is flagged as the guest's to challenge (see take()).
   if(this.paused||this.phase!=='abs-call'||!this.absCall?.remote||!(this.absCpuRemaining>0))return false;
   this.setPhase('abs-review');this.notify();return true;
  }
  if(!this.absCanChallenge||this.paused)return false;
  this.setPhase('abs-review');this.notify();
  return true;
 }
 resolveAbsCall(reviewed){
  const call=this.absCall;
  if(!call)return;
  delete this.absCall;
  if(reviewed&&call.umpireStrike&&!call.strike)this.cancelStrikeoutMusic();
  if(reviewed&&call.strike===call.umpireStrike){
   this.characterVoiceFor(call.umpireStrike?this.side:this.side==='home'?'away':'home','enboo');
   if(call.cpu)this.absCpuRemaining--;
   else this.absRemaining--;
  }
  if(!reviewed&&call.umpireStrike&&this.strikes>=2&&this.pitch)this.pitch.calledKPreview=true;
  this.commitCalledPitch(reviewed?call.strike:call.umpireStrike);
  if(!reviewed&&!this.batFinished)this.phaseTime=NightGame.ABS_TIMING.pitchResult;
 }
 // v160: mitt sound for a pitch that reaches the catcher, exactly once
 // per pitch. update() fires it at the arrival frame (progress 1.0, or
 // the extended travel in the miss phase); the call-resolution paths
 // below call it as a fallback so direct take()/strike()/
 // commitCalledPitch() calls (tests, restores) still sound exactly once.
 catchPitchSound(force=false){
  const p=this.pitch;if(!p||p.catchSound||p.hitBatter)return false;
  this.pitchBounceSound(1);
  if(!Object.hasOwn(p,'loosePitch'))p.loosePitch=this.balls>=3&&this.strikes>=2||p.swung&&this.strikes>=2?null:this.loosePitchRoll();
  if(p.loosePitch&&!force)return false;
  p.catchSound=true;this.emit('sound','catch');return true;
 }
 take(){
  if(this.rollHbp())return;
  if(!this.inMatch)this.catchPitchSound();
  if(this.derby){this.completePitch('take');this.setPhase('result');this.notify();return;}
  if(!this.inMatch){this.completePitch('take');this.message('TAKE','見送り','カーソルをコースへ動かそう');this.setPhase('result');this.notify();return;}
  if(this.umpireMode){
   // Umpire mode: hold the game on this taken pitch until the player umpire
   // makes the call. Truth is the engine's own isStrike; closeness to the
   // zone edge is the same gap the ABS review uses.
   const location=NightGame.absLocation(this.pitch.targetX,this.pitch.targetY);
   this.umpirePending={strike:this.pitch.isStrike,gap:location.gap,x:this.pitch.targetX,y:this.pitch.targetY};
   this.setPhase('umpire-call');this.notify();return;
  }
  const location=NightGame.absLocation(this.pitch.targetX,this.pitch.targetY);
  if(this.absRemaining===undefined){
   let call=this.pitch.isStrike;
   if(this.umpireId==='shirai'&&this.isFixture)call=this.calledStrike(location.gap,this.gameDraw());
   else if(this.umpireBias&&Math.abs(location.gap)<=.0254&&(this.umpireBias>0)!==call&&this.gameDraw()<.5)call=!call;
   this.commitCalledPitch(call);return;
  }
  const umpireStrike=this.calledStrike(location.gap,this.gameDraw());
  const cpu=umpireStrike===this.defending;
  // Online: the "other side" is the human guest, not the CPU. Their
  // challenge must not be decided by the CPU's random challenge model:
  // the window opens whenever they have challenges left, and the call is
  // flagged remote so update() waits for their input (with round-trip
  // grace) instead of auto-reviewing it as a CPU challenge.
  const remote=cpu&&!!this.remoteSide;
  const umpire=NightGame.UMPIRES.find(u=>u.id===this.umpireId),reviewRange=.0762*clamp(umpire?.uncertainty??1,.7,1.3)+Math.abs(this.umpireBias||0);
  // Do not invite challenges on obvious pitches. The range depends only on
  // location and umpire profile, never on whether the ruling was wrong.
  const borderline=Math.abs(location.gap)<=reviewRange;
  const challenge=borderline&&(remote?this.absCpuRemaining>0:cpu?this.shouldCpuChallenge(location.gap):this.absRemaining>0&&!(this.autoDefense&&this.defending)&&!this.autoBatting);
  if(!challenge){
   this.commitCalledPitch(umpireStrike);
   return;
  }
  this.absCall={...location,strike:this.pitch.isStrike,umpireStrike,cpu,remote};
  this.setPhase('abs-call');
  // Announce the umpire's initial ruling as it appears, while keeping the
  // count/plate appearance provisional until the ABS decision is committed.
  this.catchPitchSound();
  if(umpireStrike){if(this.inMatch&&this.strikes>=2)this.strikeoutMusic();else this.strikeCallSound();}
  this.notify();
 }
 // Strike-zone reveal for umpire mode: the zone frame and the pitch's true
 // crossing point stay hidden from the moment a pitch starts until the
 // player umpire has made the call. Only then is the reveal recorded (in
 // umpireCall, from the pending pitch's true target — the same data
 // isStrike / absLocation use), and it is visible solely while the game
 // sits in the post-call 'result' phase. setPhase clears it on entering
 // any other phase, so it can never leak into the next pitch.
 umpireCallReveal(){
  return this.umpireMode&&this.phase==='result'&&this.umpireReveal?this.umpireReveal:null;
 }
 // The player umpire's call is the call of record: it is committed to the
 // count exactly as made, and scored against the engine truth afterwards.
 umpireCall(strike){
  if(!this.umpireMode||this.paused||this.phase!=='umpire-call'||!this.umpirePending)return false;
  const pending=this.umpirePending;this.umpirePending=null;
  const called=!!strike,correct=called===pending.strike;
  const points=correct?NightGame.umpirePoints(pending.gap):0;
  const stats=this.umpireStats;stats.calls++;if(correct)stats.correct++;stats.score+=points;
  stats.lastCall={called,truth:pending.strike,correct,points,gap:pending.gap};
  stats.last={kind:'pitch',...stats.lastCall};
  this.umpireReveal={x:pending.x,y:pending.y,strike:pending.strike,called,correct,gap:pending.gap};
  this.commitCalledPitch(called);
  return true;
 }
 // Close play on the bases: the player umpire's verdict replaces the call on
 // the field (an overturn reuses the challenge snapshot machinery), and is
 // scored against the play's recorded truth.
 umpirePlayCall(safe){
  if(!this.umpireMode||this.paused||this.phase!=='play-call'||!this.baseCall)return false;
  const call=this.baseCall,verdict=safe?'safe':'out',truth=call.truth;
  const correct=verdict===truth,points=correct?NightGame.UMPIRE_PLAY_POINTS:0;
  const stats=this.umpireStats;stats.playCalls++;if(correct)stats.playCorrect++;stats.score+=points;
  stats.lastPlay={verdict,truth,correct,points,base:call.base};
  stats.last={kind:'play',...stats.lastPlay};
  if(call.pending){call.called=verdict;this.resolvePlayCall(false);}
  else if(verdict!==call.called){call.truth=verdict;this.resolvePlayCall(true);}
  else this.resolvePlayCall(false);
  return true;
 }
 commitCalledPitch(strike){
  if(this.rollHbp())return;
  if(strike){this.strike(false);return;}
  this.pitch.callResult=true;
  this.emit('cue','ball');
  this.catchPitchSound();this.balls++;this.completePitch('ball');
  const before=this.battingScore;
  if(this.balls>=4){this.catchPitchSound(true);const loaded=this.bases.every(Boolean);this.walk();this.endAtBat('walk',this.battingScore-before);this.resetCount();this.message('WALK','',loaded?'押し出しで1点':'走者が進塁','','フォアボール。'+(loaded?'押し出しで1点':'走者が進塁'));this.checkEnd();}else{this.message('BALL','','','','ボール。');if(!this.rollWildPitch(false)){this.catchPitchSound(true);this.resolveSteal(false);}}
  this.emit('sound','ball');if(this.phase!=='field')this.setPhase('result');
  if(this.phase!=='field'&&this.battingScore>before)this.emit('scoring-walk');
  this.notify();
 }
 // A per-pitch guard shared by the initial call, overturned call and
 // final commit. Third strikes always use only the existing K sound.
 strikeoutMusic(){
  if(this.pitch?.kMusicPlayed||this.fastForward||this.spectate||this.replayView||this.mirror)return false;
  if(this.pitch)this.pitch.kMusicPlayed=true;
  this.emit('sound','strikeout-music');return true;
 }
 cancelStrikeoutMusic(){
  if(!this.pitch?.kMusicPlayed||this.pitch.kMusicCancelled)return false;
  this.pitch.kMusicCancelled=true;this.emit('sound','strikeout-cancel');return true;
 }
 strikeCallSound(){
  if((this.inMatch&&this.strikes>=2)||this.pitch?.strikeVoicePlayed)return false;
  if(this.pitch)this.pitch.strikeVoicePlayed=true;
  this.emit('sound','strike');return true;
 }
 strike(swung){
  this.emit('cue','strike');
  if(this.pitch)this.pitch.callResult=true;
  this.completePitch('miss');this.catchPitchSound();this.strikeCallSound();
  if(this.inMatch){this.strikes++;if(this.strikes>=3){this.catchPitchSound(true);const risp=!!(this.bases[1]||this.bases[2]),loaded=this.bases.every(Boolean),third=this.outs+1===this.outsNeeded,side=this.side==='home'?'away':'home';this.addOut('strikeout',this.pitcher.id);if(this.defending)this.session.ks++;this.endAtBat('strikeout');this.resetCount();const ks=this.pitcherRecord().k||0,streak=this._strikeStreak?.n||1,level=third&&loaded||streak===3||ks===10||third&&risp&&this.inning>=this.totalInnings?3:third&&risp||risp&&Math.abs(this.homeScore-this.awayScore)<=2||streak===2?2:1;const k={side,playerId:this.pitcher.id,name:this.pitcher.name,swung:!!swung,ks,streak,level,third,speed:this.pitch?.speed||this.lastPitch?.speed||0};if(this.characterClub(side,this.pitcher)?.customModel==='momonga')k.momongaReaction=this.momongaStrikeoutReaction();if(this.pitch){if(this.pitch.calledKPreview)k.seen=true;this.pitch.strikeCelebration=k;}this.message('STRIKEOUT',this.pitch?.foulTip?'ファールチップで三振！':swung?'空振り三振！':'見逃し三振！',`${this.outs}アウト`,'out','',0,k);this.strikeoutMusic();this.emit('sound','strikeout');}else{this.message(this.pitch?.foulTip?'FOUL TIP':swung?'SWING & MISS':'STRIKE',this.pitch?.foulTip?'ファールチップ':swung?'空振り':'','','',`${this.pitch?.foulTip?'ファールチップ、ストライク':swung?'空振り':'ストライク'}。`);if(!this.rollWildPitch(false)){this.catchPitchSound(true);this.resolveSteal(false);}}}
  else if(!this.derby)this.message('SWING & MISS','空振り','ボールの位置とカーソルを合わせよう');
  if(this.phase!=='field')this.setPhase('result');this.notify();
 }
 addOut(kind='out',player){
  this.pitcherRecord().outs++;this.outs++;this.normalizeDefenseAlignments();if(this.outs>=this.outsNeeded)this.next='half';
  const f=this.field,actor=f?.fielders?.[f?.manual?.holder??f?.throw?.receiver??f?.chaser];
  this.emit('music-result',{kind,player:player??(actor?this.fielder(actor.name).id:null),side:this.side==='home'?'away':'home',thirdOut:this.outs===this.outsNeeded});
  // Batted-ball outs are emitted with the final result, after any review.
  if(kind==='strikeout'||kind==='caughtstealing'){
   this.characterVoice(kind==='strikeout'?(this.bases[1]||this.bases[2]?'chanceOut':'strikeout'):'out');
   this.characterDefenseVoice(kind==='strikeout'?'strikeoutPraise':'praise');
   if(kind==='strikeout')this.characterVoice('miichan-retired-batter');
   this.characterHalfEnd();
  }
 }
 resetCount(){if(this.variantRules?.fullCount){this.balls=2;this.strikes=2;}else{this.balls=0;this.strikes=0;}}
 pitcherForSide(side){return this.pitchingStaff[side][side===this.userSide?this.homePitcherIndex:this.awayPitcherIndex];}
 run(id=null,chargedPitcherId=null){
  const side=this.side,opponent=side==='home'?'away':'home',before=this[side+'Score']-this[opponent+'Score'];
  const charge=chargedPitcherId||this.pitcher.id,pr=this.pitchingStats[charge] ||= {pitches:0,batters:0,outs:0,runs:0,k:0,bb:0,h:0};pr.runs++;
  if(id){const st=this.box[id] ||= {pa:0,ab:0,h:0,hr:0,rbi:0,k:0,bb:0,r:0};st.r=(st.r||0)+1;}
  const superRun=this.variety?.effects.super,amount=superRun&&!superRun.paid&&superRun.id===id?3:1;if(amount===3){superRun.paid=true;this.variety.tally[side].super+=2;}
  this[side+'Score']+=amount;this[side][this.inning-1]=(this[side][this.inning-1]||0)+amount;
  if(this.field&&this.phase==='field'&&!this.mirror&&!this.fastForward&&!this.spectate&&!this.replayView&&!this._simulatingCareerPlate&&!this.derby&&!this.realBoard)this.emit('sound','run-score');
  // Only committed runs in a live play. Career's simulated plates are excluded,
  // and a multi-run play is batched into one reaction after the result.
  if(this.resultCutsEnabled&&!this.mirror&&this.characterClub(opponent,this.pitcher)?.id==='custom-team-momonga'&&['aim','pitch','miss','abs-call','abs-review','field','play-call','play-review'].includes(this.phase)&&!this._simulatingCareerPlate){
   const p=this.pitcher,previous=this._momongaRunCut;
   this._momongaRunCut={side:opponent,playerId:p.id,name:p.name,runs:(previous?.side===opponent?previous.runs:0)+amount};
  }
  // Runs on a live batted ball are batched until its final verdict; walks,
  // wild pitches and other non-batted-ball scores are celebrated immediately.
  const scorer=id?{id}:this.batter;
  if(this.inMatch&&!this.derby&&!this.mirror&&!this.fastForward&&this.characterClub(side,scorer)?.id==='custom-team-momonga'){
   if(this.field&&['field','play-call','play-review'].includes(this.phase)){this.field.characterScored=true;if(this.teams[side]?.onlineDraft||this.teams[side]?.id==='dream-custom')this.field.characterScorePlayerId=scorer.id;}
   else this.characterVoiceForPlayer(side,scorer,'score');
  }
  if(this.inMatch&&!this.derby&&!this.mirror&&!this.fastForward&&!this._simulatingCareerPlate&&this.characterClub(opponent,this.pitcher)?.id==='custom-team-momonga'){
   if(this.field&&['field','play-call','play-review'].includes(this.phase))this.field.characterConceded=true;
   else this.characterDefenseVoice('conceded');
  }
  if((before===0||this.variety&&before<0&&before+amount>0)&&(this.isFixture||this.career?.continuous)&&this.half==='bottom'&&this.inning>=this.totalInnings)this.walkoffWin=true;
  if(before===0||this.variety&&before<0&&before+amount>0)this.leadDecision={side,winner:this.pitcherForSide(side).id,loser:charge};
  else if(before+amount===0)this.leadDecision=null;
  if(this.defending)this.session.allowed++;else this.session.runs++;
 }
 contactType(kind){
  const f=this.field;if(kind==='hr')return '本塁打';if(!f)return '';
  return f.wallHit?'フェンス直撃':kind==='single'&&f.maxTravel<47?'内野安打':f.trajectory==='blooper'&&['single','double'].includes(kind)?'ポテンヒット':f.trajectory==='liner'?'ライナー':f.trajectory==='ground'?'ゴロ':'フライ';
 }
 matchSummary(){
  const sides=['away','home'],all=sides.flatMap(side=>[...this.teams[side].batters,...this.teams[side].pitchers].map(p=>({...p,side})));
  const decision=this.homeScore===this.awayScore?null:this.leadDecision;
  const heroes=all.map(p=>{const b=this.box[p.id],q=this.pitchingStats[p.id];return {player:p,bat:b,pitch:q,score:b?(b.rbi*2+b.h+(b.hr||0)*2+(b.r||0)*.5):q?(q.outs*.35+(q.k||0)*.8-q.runs*1.7):0};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
  return {decision:decision?{winner:all.find(p=>p.id===decision.winner),loser:all.find(p=>p.id===decision.loser)}:null,heroes};
 }

 hitAdvance(n){
  if(this.realBoard)return n;
  if(n===4||!this.isFixture&&!this.career?.continuous||this.half!=='bottom'||this.inning<this.totalInnings)return n;
  const needed=this.runsToEndGame,scorers=[2,1,0].filter(i=>this.bases[i]&&i+n>=3);
  if(this.variety&&needed>0){const eligible=scorers.map(i=>({i,id:this.baseIds[i]})),win=this.winningScorers(eligible,needed);return win.points>=needed?Math.min(n,3-win.scorers.at(-1).i):n;}
  return needed>0&&scorers.length>=needed?Math.min(n,3-scorers[needed-1]):n;
 }
 advance(n){
  n=this.hitAdvance(n);for(let i=2;i>=0;i--)if(this.bases[i]){const id=this.baseIds[i],charge=this.basePitcherIds[i];this.bases[i]=false;this.baseIds[i]=null;this.basePitcherIds[i]=null;if(i+n>=3)this.run(id,charge);else{this.bases[i+n]=true;this.baseIds[i+n]=id;this.basePitcherIds[i+n]=charge;}}
  if(n===4)this.run(this.batter.id);else{this.bases[n-1]=true;this.baseIds[n-1]=this.batter.id;this.basePitcherIds[n-1]=this.pitcher.id;}
 }
 walk(){
  const secondBefore=this.baseIds[1],scoreBefore=this.battingScore;
  if(this.bases[0]){if(this.bases[1]){if(this.bases[2])this.run(this.baseIds[2],this.basePitcherIds[2]);this.bases[2]=true;this.baseIds[2]=this.baseIds[1];this.basePitcherIds[2]=this.basePitcherIds[1];}this.bases[1]=true;this.baseIds[1]=this.baseIds[0];this.basePitcherIds[1]=this.basePitcherIds[0];}
  this.bases[0]=true;this.baseIds[0]=this.batter.id;this.basePitcherIds[0]=this.pitcher.id;
  if(scoreBefore===this.battingScore)this.characterSecondBase(secondBefore);
 }

 settleVarietyBet(force=false){const bet=this.variety?.effects.bet;if(!bet||bet.settled||bet.term==='half'&&!force)return;bet.settled=true;const side=bet.side||this.side,delta=this[side+'Score']>bet.start?bet.amount:-Math.min(bet.amount,this[side+'Score']);this[side+'Score']+=delta;this[side][this.inning-1]=(this[side][this.inning-1]||0)+delta;this.variety.lastBet=delta;this.variety.tally[side].bet+=delta;}
 get runsToEndGame(){const needed=this.awayScore-this.homeScore+(this.drawDecidesSeries?0:1),bet=this.variety?.effects.bet;return needed>0&&bet&&!bet.settled?Math.max(1,needed-bet.amount):needed;}
 varietyRunValue(id){const sp=this.variety?.effects.super;return sp&&!sp.paid&&sp.id===id?3:1;}
 winningScorers(runners,needed){let points=0;const scorers=[];for(const r of runners){scorers.push(r);points+=this.varietyRunValue(r.id);if(needed>0&&points>=needed)break;}return {scorers,points};}
 checkEnd(){if(this.variety?.effects.bet&&!this.variety.effects.bet.settled){if(this.half==='bottom'&&this.inning>=this.totalInnings&&this.homeScore+this.variety.effects.bet.amount>this.awayScore&&this.homeScore>this.variety.effects.bet.start)this.settleVarietyBet(true);else return;}if((this.isFixture||this.career?.continuous)&&this.half==='bottom'&&((this.inning>=this.totalInnings&&this.homeScore>this.awayScore)||(this.drawDecidesSeries&&this.homeScore===this.awayScore)||(this.mercyRule&&this.homeScore-this.awayScore>=10)))this.next='finish';}
 finishTimeAttack(){
  if(this.phase==='ended'||!this.timeAttack||this.timeAttack.result)return false;
  const ta=this.timeAttack,userRuns=this.userHome?this.homeScore:this.awayScore,oppRuns=this.userHome?this.awayScore:this.homeScore;
  ta.result=ta.kind==='pitch'
   ?{kind:'pitch',outs:ta.outs+(this.defending?this.outs:0),allowed:oppRuns,ks:this.session.ks,runs:userRuns,halves:ta.halves}
   :{kind:'bat',runs:userRuns,hits:this.session.hits,hr:this.session.hr,allowed:oppRuns,halves:ta.halves};
  this.finish();return true;
 }
 // A secret eight-tap gesture during the final on-field animation is
 // the only player-facing route to the extension request.
 boardTap(side){
  const e=this.boardExtension;if(this.mirror||this.paused||this.startBlocked||this.phase!=='board-extension'||e?.stage!=='offer'||!e.round||e.loser!==side||this.phaseTime>=4500)return false;
  const now=this.phaseTime;if(e.tapAt!=null&&now-e.tapAt<45)return false;
  if(e.tapStart==null||now-e.tapStart>2500){e.tapStart=now;e.taps=0;}e.tapAt=now;e.taps=(e.taps||0)+1;
  return e.taps>=8?this.boardRequest(side,true):true;
 }
 // In a real-board match a decision is provisional until the losing side
 // declines, the winner refuses, or the extension opportunities are exhausted.
 boardRequest(side,ask){
  const e=this.boardExtension;if(this.mirror||this.startBlocked||this.phase!=='board-extension'||e?.stage!=='offer'||!e.round||e.loser!==side)return false;
  if(ask&&this.variety?.config.bowRule==='card'){const v=this.variety;if(!v.config.enabled.includes('bow')||(v.usedMatch[side].bow||0)>=v.config.rules.bow.max)return false;const hand=this.variety.hands[side];if(!['free','chaos','roulette'].includes(this.variety.config.mode)){const i=hand.indexOf('bow');if(i<0)return false;hand.splice(i,1);}v.usedMatch[side].bow=(v.usedMatch[side].bow||0)+1;}
  if(ask&&this.variety){const v=this.variety;v.tally[side].bow++;v.last={id:'bow',side,serial:++v.serial,at:this.time,detail:null};v.log.push({...v.last,inning:this.inning,half:this.half});}
  this.boardExtensionUsed=true;e.stage=ask?'request':'declined';e.reason=ask?null:'no-request';this.phaseTime=0;this.notify();return true;
 }
 boardRespond(side,accept,reason=null){
  const e=this.boardExtension;if(this.mirror||this.startBlocked||this.phase!=='board-extension'||e?.stage!=='request'||e.winner!==side||e.response)return false;
  // The guest may see the pose before a slow host has rendered it. Keep
  // a valid first response and apply it after the minimum bow duration.
  if(this.phaseTime<1100){e.response={accept,reason};return true;}
  e.stage=accept?'accepted':'declined';e.reason=reason;this.phaseTime=0;this.notify();return true;
 }
 updateBoardExtension(dt){
  const e=this.boardExtension;if(!e)return;
  // This ceremony has no physics; use elapsed time even on slow renderers.
  this.phaseTime+=dt;this.time+=dt;
  const cpu=side=>!this.onlineGame&&!this.boardLocal&&side!==this.userSide;
  const timeout=true;
  if(e.stage==='offer'){
   if(this.phaseTime>=4500){this.boardExtension=null;this._finalCeremonyDone=true;this.finish();}
  }else if(e.stage==='final'){
   if(this.phaseTime>=4500){this.boardExtension=null;this._finalCeremonyDone=true;this.finish();}
  }else if(e.stage==='request'){
   if(e.response&&this.phaseTime>=1100){const r=e.response;delete e.response;this.boardRespond(e.winner,r.accept,r.reason);}
   else if(cpu(e.winner)&&this.phaseTime>=2500)this.boardRespond(e.winner,this.gameDraw()<.7);
   else if(timeout&&this.phaseTime>=30000)this.boardRespond(e.winner,false,'timeout');
  }else if(this.phaseTime>=1800){
   if(e.stage==='accepted'){
    // Only accepting the first request unlocks a single future encore roll.
    this.boardEncorePending=e.round!==2;
    this.beginBoardExtraInning();
   }else{if(this.variety)this.variety.bowDeclined=true;this.boardExtension=null;this._finalCeremonyDone=true;this.finish();}
  }
 }
 beginBoardExtraInning(){
  if(this.batFinished){this.advanceBattingIndex();this.batFinished=false;}
    const endedHalf={inning:this.inning,half:this.half,runs:this[this.side][this.inning-1]||0,
   ...(this.halfSummary?.key===this.inning+this.half?this.halfSummary:{})};
    this.boardScheduledInnings??=this.totalInnings;this.totalInnings=this.inning+1;this.inning=this.totalInnings;this.half='top';this.home.length=this.away.length=this.inning;this.home[this.inning-1]=this.away[this.inning-1]=null;
    this.outs=0;this.outsNeeded=3;this.bases=[false,false,false];this.baseIds=[null,null,null];this.basePitcherIds=[null,null,null];this.resetCount();this.cursor={x:0,y:0};this.field=this.hit=this.pitch=null;this.next=null;this.touch=null;this.steal=this.bunt=this.walkoffWin=false;this._walkoffCutDone=false;this._walkoffVisualShown=false;this._finalCeremonyDone=false;
    if(this.boardLocal)this.userHome=false;
    this.boardExtension=null;this.halfBreak={...endedHalf,nextInning:this.inning,nextHalf:'top'};this.seedHalf();this.setPhase('change');
    this.message('EXTENSION',this.inning+'回 表','延長1イニング開始');this.notify();
 }
 finish(){if(this.phase==='ended'||this.phase==='cinematic'||this.boardExtension||this.mirror)return;
  if(this.next==='finish')this.characterHalfEnd();
  if((this.realBoard||this.variety)&&this.homeScore===this.awayScore){this.beginBoardExtraInning();return;}
  const normal=this.mode==='match'&&!this.realBoard&&!this.variety&&!this.career&&!this.derby&&!this.challenge&&!this.timeAttack&&!this.apbcFixtureId&&!this.worldFixture&&!this.ctFixture&&!this.conquest&&!this.survival&&!this.umpireMode&&!this.competition&&!this.spectate&&!this.fastForward&&!this.autoDefense&&!this.autoBatting;
  if(!this._finalCeremonyDone&&(normal||this.realBoard||this.variety)){
   const draw=this.homeScore===this.awayScore,bow=!draw&&(normal||this.realBoard||this.variety?.config.bow&&!this.variety.bowDeclined);
   let round=bow?(this.variety?.config.bowRule==='unlimited'?1:this.boardExtensionUsed?0:1):0;
   if(bow&&this.boardEncorePending){this.boardEncorePending=false;if(this.gameDraw()<BOARD_ENCORE_CHANCE)round=2;}
   if(round&&this.variety?.config.bowRule==='card'){const loser=this.homeScore>this.awayScore?'away':'home';if(!NightVariety.inventory(this.variety,loser).includes('bow')||!this.variety.config.enabled.includes('bow')||(this.variety.usedMatch[loser].bow||0)>=this.variety.config.rules.bow.max)round=0;}
   const winner=this.homeScore>=this.awayScore?'home':'away';
   this.boardExtension={id:this.inning+':'+this.homeScore+':'+this.awayScore,round,stage:round?'offer':'final',winner,loser:winner==='home'?'away':'home',draw,...normal?{finale:finalCast(this,winner,draw)}:{}};this.touch=null;this.field=null;this.hit=null;this.pitch=null;this.emit('clear');this.setPhase('board-extension');this.notify();return;
  }
  if(!this._finalCeremonyDone&&this.liveCutsEnabled&&this.walkoffWin&&!this._walkoffCutDone&&this.startBroadcastCut('walkoff',{side:'home',playerId:this.batter.id,name:this.batter.name},2200))return;delete this.pendingWorldBatting;this.setPhase('ended');this.emit('end',this);
 }
};
})();

