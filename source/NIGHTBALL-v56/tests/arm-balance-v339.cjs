const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const name of ['ratings-data','players','pennant','game','online-codec'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',name+'.js'),'utf8'),{filename:name+'.js'});
const near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,a+' != '+b);
const rows=[[20,63,20],[30,69,25],[40,75,30],[50,81,40],[60,87,50],[70,93,60],[80,99,70],[90,105,80]];
for(const [r,kmh,range] of rows){const short=NightGame.throwProfile(r,10),long=NightGame.throwProfile(r,85),power=NightGame.throwProfile(r,85,1,true);near(short.throwSpeed*3.6,kmh);near(short.stableRange,range);assert(long.flightTime>=85/short.throwSpeed);assert(long.flightTime/power.flightTime>=1.05-1e-8&&long.flightTime/power.flightTime<=1.10+1e-8);}
assert.equal(NightGame.throwProfile(50,85).throwStyle,'bounce');assert.equal(NightGame.throwProfile(90,85).throwStyle,null);
assert(NightGame.throwProfile(50,85).flightTime>NightGame.throwProfile(90,85).flightTime*1.6);
const from={x:0,y:0},to={x:0,y:30},pose={x:0,y:0,time:1,vx:0,vy:1,pace:.8,kind:'pickup',style:'routine'};
for(const [p,factor] of [[pose,.95],[{...pose,vx:1,vy:0},.85],[{...pose,vy:-1},.75],[{...pose,style:'backhand'},.80],[{...pose,kind:'dive'},.65],[{...pose,pace:0},1]])near(NightGame.throwBalanceFactor({throwBalance:p},from,to,1),factor);
near(NightGame.throwBalanceFactor({throwBalance:{...pose,kind:'dive'}},from,to,3.2),1);
const random=Math.random;Math.random=()=>.5;
try{
 const g=new NightGame('match','standard',()=>{},{userHome:true,manualRunning:false,controlDefenders:true,weather:'clear'});g.half='top';g.bases=[true,false,false];g.baseIds=[g.lineups[g.side][5].id,null,null];g.startField(28,0,0,true);g.field.ball.bounces=1;g.field.foul=false;g.field.fairStatus='fair';
 const p=g.field.fielders[8];Object.assign(p,{x:45,y:85,moveSpeed:0,armRating:50,arm:NightGame.throwProfile(50,1).throwSpeed,armModel:339});
 Object.assign(g.field.ball,{x:p.x,y:p.y});g.secureManualBall(8,false);g.field.manual.recovery=0;
 const direct=g.coverThrow(8,g.baseCoords[4],[1],.36,p,4),route=g.directedThrowPlan(4);assert.equal(direct.throwStyle,'bounce');assert.equal(route.plan.continueBase,4);
 const plan={...direct,from:{x:p.x,y:p.y},t:0};
 g.stageDirectedThrow(plan,4,true);assert(g.field.throw.power);near(direct.flightTime/(g.field.throw.duration-g.field.throw.release),1.06875);
 assert(g.field.throw.release>direct.release);assert.equal(NightOnlineCodec.fieldWire(g.field).throw.throwStyle,'bounce');
 const b={},th={...plan,t:plan.release+plan.flightTime*plan.bounceTime-.001};g.stepReturn(th,b,.001);near(b.z,.08);g.stepReturn(th,b,plan.duration);near(b.x,plan.to.x);near(b.y,plan.to.y);
 const old={...p,armModel:undefined,arm:22+p.armRating*.12};g.field.fielders[8]=old;const migrated=g.coverThrow(8,g.baseCoords[4],[1],.36,old,4);near(migrated.flightTime,direct.flightTime);
 // Same error roll: a weak-armed player's long charged throw is riskier.
 const errorPlan={...g.coverThrow(8,{x:45,y:40},[1],.18,old,null),from:{x:45,y:85},t:0};old.fieldRating=70;
 Math.random=()=>.055;assert(!g.prepareFieldThrow(errorPlan).wild);assert(g.prepareFieldThrow({...errorPlan,power:true}).wild);
 console.log('PASS v339: rating speed/range scale, long-throw deceleration, power cap, six postures, recovery, automatic cutoff, real hop, wire state, old checkpoints and charged error risk.');
}finally{Math.random=random;}
