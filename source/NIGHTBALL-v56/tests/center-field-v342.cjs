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
assert.deepEqual(r.screenToAim(240,315,g),{x:1,y:1});assert.deepEqual(r.screenToAim(360,203,g),{x:-1,y:-1});
assert.deepEqual(r.screenToAim(340,464,{...g,centerFieldView:false}),{x:1,y:1});
assert(read('app.js').includes('renderer.screenToAim(x,y,game)'));assert(read('stadium3d.js').includes('this.followPlay(g,time);guardFieldCamera'));
console.log('PASS v342 local/guest camera roles, special-view exclusions, mirrored pitch slots, flat input mapping and field camera preservation');

// A deck must stay outside the projected legal aim area even on small phones.
for(const [w,h,z] of [[320,480,{left:145,right:240,top:205,bottom:300}],[375,600,{left:175,right:275,top:290,bottom:400}],[412,720,{left:190,right:300,top:340,bottom:465}],[800,360,{left:340,right:460,top:145,bottom:245}]]){
 const p=P.defenseDeckLayout(w,h,z,[{left:8,top:8,right:145,bottom:105},{left:w-105,top:8,right:w-8,bottom:100}],{left:8,top:110});
 const right=p.left+p.width,bottom=p.top+4*p.row+9;
 assert(p.clear&&p.left>=0&&p.top>=0&&right<=w&&bottom<=h,JSON.stringify(p));
 assert(right<=z.left||p.left>=z.right||bottom<=z.top||p.top>=z.bottom);
}
console.log('PASS v343 clear pitch deck placement on narrow, tall and landscape screens');

// The selected deck stays out of both the plate and pitcher lanes.
const wide=P.defenseDeckLayout(412,720,{left:210,right:300,top:340,bottom:440},[{left:8,right:140,top:8,bottom:110}],{left:8,top:116},8,[{left:28,right:195,top:465,bottom:690}]);
assert(wide.clear&&wide.top+4*wide.row+9<=465);assert(wide.left<210);
console.log('PASS v344 reserved camera subjects and fixed directional control layout');

const centered=P.defenseDeckLayout(412,720,{left:190,right:315,top:350,bottom:450},[{left:8,right:105,top:122,bottom:210},{left:301,right:404,top:8,bottom:150}],{left:95,top:115},8);assert(centered.clear);assert(Math.abs(centered.left+centered.width/2-206)<=2,JSON.stringify(centered));console.log('PASS v345 centered deck in a clear central lane');
