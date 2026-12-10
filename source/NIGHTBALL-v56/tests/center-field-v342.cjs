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
const flat=r.centerFrame();for(const [x,y] of [[1,1],[-1,-1],[0,0]]){const point=r.screenToAim(flat.x+flat.s*(300-60*x),flat.y+flat.s*(259+56*y),g);assert(Math.abs(point.x-x)<1e-9&&Math.abs(point.y-y)<1e-9);}
assert.deepEqual(r.screenToAim(340,464,{...g,centerFieldView:false}),{x:1,y:1});
assert(read('app.js').includes('renderer.screenToAim(x,y,game)'));assert(read('stadium3d.js').includes('this.followPlay(g,time);guardFieldCamera'));
console.log('PASS v342 local/guest camera roles, special-view exclusions, mirrored pitch slots, flat input mapping and field camera preservation');

// Every viewport reserves a deterministic lane, independent of chart or players.
for(const [w,h] of [[320,432],[375,471],[320,522],[375,619],[412,754],[538,364],[800,360],[538,672]]){
 const d=P.fixedDefenseDeck(w,h),z={left:d.left+d.width+20,right:w,top:d.bottom+20,bottom:h};
 const a=P.defenseDeckLayout(w,h,z,[],{left:0,top:0},8),b=P.defenseDeckLayout(w,h,z,[{left:0,right:w,top:0,bottom:h}],{left:w,top:h},8);
 assert.deepEqual(a,b);assert(d.row>=32&&d.width>=Math.min(172,Math.floor(w*.42)));
 assert(d.left>=0&&d.left+d.width<=w&&d.top>=0&&d.bottom<=h);
 assert(Math.abs(d.left+d.width/2-w*(w<h?.5:.45))<=1);
 assert(a.clear);
}
console.log('PASS v347: fixed phone and landscape picker lanes; no chart/player-dependent movement or shrinking');
