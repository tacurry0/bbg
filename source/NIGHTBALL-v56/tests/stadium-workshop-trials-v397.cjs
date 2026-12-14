const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;global.localStorage={getItem:()=>null,setItem:()=>assert.fail('Unexpected save during ball simulation')};
for(const file of ['ratings-data','players','pro-parks','stadium-editor','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','game','career-leagues','career-development','career-life','career-extras','squad','career'])
 vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist',file+'.js'),'utf8'),{filename:file+'.js'});
const park=s=>NightStadium.makePark(s,'custom-probe');
const b=park({name:'試験場',left:80,leftCenter:86,center:96,rightCenter:86,right:80,wallHeight:2.2,weather:'clear'});
const plays=['ground','liner','wall','fly'];
for(let direction=0;direction<5;direction++)for(const type of plays){
 const opts={direction,type};
 const before=NightGame.stadiumTestHit(b,opts),after=NightGame.stadiumTestHit(park({...b.customSpec,wallColor:'#451b21',roofColor:'#997c40',adText:'Workshop',seatColor:'#8d2722',mow:'plain'}),opts);
 assert.deepEqual(before,after,'appearance keeps ball physics');
 assert.equal(before.shot.dt,1/120);
 assert.equal(before.wall.distance,NightPlayers.wallDistance(b,before.events.find(e=>e.kind==='over'||e.kind==='wall'||e.kind==='pole')?Math.atan2(before.events.find(e=>e.kind==='over'||e.kind==='wall'||e.kind==='pole').x,before.events.find(e=>e.kind==='over'||e.kind==='wall'||e.kind==='pole').y):[-.765,-Math.PI/8,0,Math.PI/8,.765][direction]));
 assert(before.samples.every(q=>Object.values(q).every(Number.isFinite)));
 assert(before.samples.length>1);
}
const high=h=>({...b.customSpec,center:90,wallHeight:h,detailShape:false,...Object.fromEntries(NightStadium.HEIGHTS.map(k=>[k,h]))});
const over=NightGame.stadiumTestHit(park(high(2)),{type:'wall',direction:2});
const wall=NightGame.stadiumTestHit(park(high(25)),{type:'wall',direction:2});
assert.equal(over.outcome,'over');assert.equal(wall.outcome,'wall');
assert(wall.events.find(a=>a.kind==='wall'));
assert(wall.samples.some((p,i)=>i>0&&p.y<wall.samples[i-1].y),'physical reflection');
const closed=park({...b.customSpec,venue:'retractable',roofOpen:'closed',roofHeight:30,weather:'rain',windMode:'fixed',windSpeed:13,windDirection:90});
const open=park({...closed.customSpec,roofOpen:'open'});
const allWeather=[closed,open].map(p=>NightGame.stadiumTestHit(p,{type:'fly',direction:2}));
assert.equal(allWeather[0].weather,'clear');assert.equal(allWeather[0].wind,0);
assert.equal(allWeather[0].roofHit,true);assert.equal(allWeather[1].roofHit,false);
assert.equal(allWeather[1].weather,'rain');assert.equal(allWeather[1].wind.x,13);
assert.notDeepEqual(allWeather[0].samples,allWeather[1].samples);
assert.equal(NightPlayers.parks.some(x=>x.id==='custom-probe'),false);
console.log('PASS 20 deterministic paired appearance probes, fence cross/rebound, explicit open/closed weather, no stadium save or selection mutation');
console.log(JSON.stringify({over:over.wall,wall:wall.wall,weather:allWeather.map(q=>({weather:q.weather,wind:q.wind,roofHit:q.roofHit,mileage:q.mileage}))}));
