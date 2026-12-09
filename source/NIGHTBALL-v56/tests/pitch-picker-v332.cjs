const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');global.window=global;
for(const n of ['ratings-data','players','pennant','game','pitch-picker','field-visuals'])vm.runInThisContext(read(n+'.js'),{filename:n+'.js'});
const P=NightPitchPicker,V=NightFieldVisuals;
const types=NightGame.TYPES.map(t=>t.id);
const p={id:'all',hand:'R',pitches:types,movement:82,velocity:148};
const right=P.groups(p,NightGame.pitchSpec),left=P.groups({...p,hand:'L'},NightGame.pitchSpec);
const mirror={up:'up',down:'down',left:'right',right:'left','down-left':'down-right','down-right':'down-left'};
assert(right.length<=6&&left.length<=6);assert.equal(right.flatMap(g=>g.items).length,types.length);
for(const g of right)for(const pitch of g.items)assert(left.find(x=>x.slot===mirror[g.slot])?.items.some(x=>x.id===pitch.id),pitch.id+' mirror');
const drop=right.find(g=>g.slot==='down');assert(drop.items.length>1);const second=drop.items[1].id;
assert.equal(P.primary(drop,second,'fast',false).id,second);assert.equal(P.primary(drop,undefined,second,false).id,second);assert.equal(P.primary(drop,undefined,second,true).id,drop.items[0].id);
assert.deepEqual(P.groups(p,NightGame.pitchSpec,true).map(g=>g.items.map(p=>p.id)),[['fast']]);
let total=0;for(const club of Object.values(NightPlayers.rosters||{}))for(const pitcher of club.pitchers||[]){const gr=P.groups(pitcher,NightGame.pitchSpec);assert(gr.length<=6);assert.equal(gr.flatMap(x=>x.items).length,new Set(pitcher.pitches).size);total++;}
const near=V.projectedBallRadius(.0624,5,600),far=V.projectedBallRadius(.0624,50,600);assert.equal(near,far*10);assert(V.visibleBallRadius(near)>V.visibleBallRadius(far)&&V.visibleBallRadius(far)>1.3);assert(V.meshBallScale(far)>V.meshBallScale(near));assert(!read('stadium3d.js').includes('drawBallLocator'));assert.equal(V.projectedBallRadius(.0624,-1,600),0);
assert(V.flatBallRadius(30,90)<V.flatBallRadius(0,10));assert(!read('stadium3d.js').includes('Math.max(3.25,rawSize)'));
console.log('PASS v332 fixed directions, duplicate pitches, mirrored handedness, no hidden CPU choice, roster coverage '+total+', distance-based ball projection');
