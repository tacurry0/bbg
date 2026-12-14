const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');global.window=global;
for(const n of ['ratings-data','players','pennant','game'])vm.runInThisContext(read(n+'.js'),{filename:n+'.js'});
const G=NightGame;
for(const x of [-1.06,0,1.06])for(const y of [-1.06,0,1.06])for(const power of [true,false])assert(G.batReach(x,y,power,70).reachable);
for(const [x,y] of [[1.55,0],[-1.55,0],[0,1.4],[0,-1.4],[1.3,1.3]])for(const power of [true,false])assert(!G.batReach(x,y,power,99).reachable);
assert(G.batReach(1.12,0,false,70).reachable);assert(G.batReach(1.27,0,false,70).reachable);assert(!G.batReach(1.27,0,true,70).reachable);
assert(G.batReach(1.1,0,false,99).limit>G.batReach(1.1,0,false,30).limit);
function probe(x,y,power=false,cpu=false,delta=0,extra={}){
 let hit=null,phase=null,feedback='';
 const game={gameDraw:G.prototype.gameDraw,gameRange:G.prototype.gameRange,paused:false,pitch:{targetX:x,targetY:y,id:'fast'},power,batter:{},bases:[false,false,false],battingHand:'R',session:{swings:0,contacts:0,perfect:0},batSize:{rx:power?.19:.44,ry:power?.19:.31},difficulty:'standard',matchup:()=>({contact:70,power:70}),cpuSkill:()=>null,usesBatReach:G.prototype.usesBatReach,emit:(k,v)=>{if(k==='timing')feedback=v.text;},setPhase:p=>{phase=p;},notify(){},startField:(...args)=>{hit=args;},...extra};
 const random=Math.random;Math.random=()=>.5;try{G.prototype.attempt.call(game,{x,y},power,delta,cpu);}finally{Math.random=random;}return {hit,phase,feedback};
}
const center=probe(0,0),edge=probe(1.06,0),near=probe(1.12,0),far=probe(1.27,0);
assert(center.hit&&edge.hit&&near.hit&&far.hit);assert.equal(center.hit[0],edge.hit[0]);assert(near.hit[0]<center.hit[0]&&far.hit[0]<near.hit[0]);assert.equal(near.hit[4],false);
for(const cpu of [false,true])for(const power of [false,true])for(const [x,y] of [[1.55,0],[-1.55,0],[0,1.4],[1.3,1.3]])assert.equal(probe(x,y,power,cpu).phase,'miss');
assert.equal(probe(1.27,0,true).phase,'miss');
assert(probe(1.55,0,true,false,0,{derby:{}}).hit,'special mode retains existing reach');
const bunt={gameDraw:G.prototype.gameDraw,gameRange:G.prototype.gameRange,pitch:{targetX:1.55,targetY:0},session:{swings:0,contacts:0},usesBatReach:G.prototype.usesBatReach,matchup:()=>({contact:70}),emit(){},setPhase(p){this.phase=p;},notify(){}};
G.prototype.buntBall.call(bunt);assert.equal(bunt.phase,'miss');assert.equal(bunt.session.contacts,0);
const aim={usesBatReach:G.prototype.usesBatReach,matchup:()=>({contact:70}),power:false};G.prototype.setCursor.call(aim,1.55,1.55);assert(G.batReach(aim.cursor.x,aim.cursor.y,false,70).gap<=G.batReach(0,0,false,70).limit+1e-9);aim.defending=true;G.prototype.setCursor.call(aim,1.55,1.55);assert.deepEqual(aim.cursor,{x:1.55,y:1.55});
assert(!read('stadium3d.js').includes('NightFieldVisuals.drawLanding(c,center'));assert(read('stadium3d.js').includes('this.landing.visible=!!marker'));assert(read('canvas3d.js').includes('obj.userData.fieldGroundMarker'));
console.log('PASS v334 strike preservation, physical reach, quality taper, CPU, bunt, pitching cursor, ground marker wiring');
