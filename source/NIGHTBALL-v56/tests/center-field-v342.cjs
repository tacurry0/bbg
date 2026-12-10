const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
for(const n of ['ratings-data','players','pennant','game','pitch-picker'])vm.runInThisContext(read(n+'.js'),{filename:n+'.js'});
for(const home of [true,false])for(const half of ['top','bottom'])for(const mirror of [true,false]){
 const g=new NightGame('match','standard',()=>{},{userHome:home,conditionSeed:'center-field'});g.half=half;g.phase='aim';g.broadcastIntro=false;g.mirror=mirror;
 assert.equal(g.centerFieldView,(half==='top')===home);
 g.replayView=true;assert(!g.centerFieldView);g.replayView=false;g.spectate=true;assert(!g.centerFieldView);g.spectate=false;
}
const P=NightPitchPicker,mirror={up:'up',down:'down',left:'right',right:'left','down-left':'down-right','down-right':'down-left'};
for(const hand of ['R','L']){
 const p={id:'all',hand,pitches:NightGame.TYPES.map(t=>t.id),movement:82,velocity:145};
 const a=P.groups(p,NightGame.pitchSpec,false,1),b=P.groups(p,NightGame.pitchSpec,false,-1);
 for(const group of a)for(const pitch of group.items){const other=b.find(g=>g.slot===mirror[group.slot])?.items.find(q=>q.id===pitch.id);assert(other,pitch.id);assert.equal(other.level,pitch.level);assert.equal(other.speed,pitch.speed);}
}
vm.runInThisContext(read('renderer.js'),{filename:'renderer.js'});
const r=Object.create(NightRenderer.prototype);r.width=480;r.height=540;
const g={centerFieldView:true,phase:'aim'};
assert.deepEqual(r.screenToAim(147,337,g),{x:1,y:1});assert.deepEqual(r.screenToAim(267,231,g),{x:-1,y:-1});
assert.deepEqual(r.screenToAim(340,464,{...g,centerFieldView:false}),{x:1,y:1});
assert(read('app.js').includes('renderer.screenToAim(x,y,game)'));assert(read('stadium3d.js').includes('this.followPlay(g,time);guardFieldCamera'));
console.log('PASS v342 local/guest camera roles, special-view exclusions, mirrored pitch slots, flat input mapping and field camera preservation');
