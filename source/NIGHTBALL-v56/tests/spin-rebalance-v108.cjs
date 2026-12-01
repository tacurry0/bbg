// v302: retain calibrated carry with the new effective spin model; derby now shares match physics.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
global.window=global;
for(const file of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','game','career-leagues','career-development','career-life','career-extras','squad','career']){
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8'),{filename:file+'.js'});
}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function seeded(seed){const orig=Math.random;Math.random=mulberry32(seed);return()=>{Math.random=orig;};}
function game(mode,seed){
 const restore=seeded(seed);
 const g=new NightGame(mode,'standard',()=>{},{userHome:true,manualRunning:false});
 g.half='bottom';restore();return g;
}
function start(g,seed,...args){
 const restore=seeded(seed);
 g.startField(...args);
 restore();
 return g.field.ball;
}

// ---------- carry calibration ----------
{
 const g=game('match',11);
 const ball=start(g,777,44,35,0,false,true,{quality:.9,side:0});
 assert(ball.spinBack>2000,'squared-up fly still spins');
 assert.equal(g.hit.spinBack,ball.spinBack);
 const withSpin=g.predictLanding(ball);
 const noSpin=g.predictLanding({...ball,spinBack:0,spinSide:0});
 const legacy=g.predictLanding({...ball,physicsV302:false,spinBack:0,spinSide:0});
 const gain=Math.hypot(withSpin.x,withSpin.y)-Math.hypot(noSpin.x,noSpin.y);
 const drift=Math.abs(Math.hypot(withSpin.x,withSpin.y)-Math.hypot(legacy.x,legacy.y));
 assert(gain>0&&gain<25,'backspin gives bounded carry ('+gain+'m)');
 assert(drift<9,'calibrated well-hit carry near legacy ('+drift+'m)');
}

// ---------- derby uses the same spin model ----------
{
 const d=game('derby',11);
 const ball=start(d,888,44,32,0,false,true,{quality:1,side:.5});
 assert(ball.spinBack>2000,'derby ball has backspin');
 assert(ball.spinSide!==0,'derby ball has side spin');
 assert.equal(d.hit.spinBack,ball.spinBack,'derby rpm readout matches spin');
 // The same contact in a match uses the same physical spin.
 const m=game('match',11);
 const mBall=start(m,888,44,32,0,false,true,{quality:1,side:.5});
 assert.equal(mBall.spinBack,ball.spinBack);assert.equal(mBall.spinSide,ball.spinSide);
 // A derby swing still resolves as a derby ball (over-fence judgement intact).
 const d2=game('derby',13);
 start(d2,999,63,29,-.6,false);
 let guard=0;
 while(d2.phase==='field'&&guard++<2000)d2.update(16);
 assert.equal(d2.hit.kind,'hr','derby moonshot still clears for a home run');
 assert.equal(d2.session.hr,1,'derby HR counted');
}
console.log('spin-rebalance-v108: all assertions passed');
