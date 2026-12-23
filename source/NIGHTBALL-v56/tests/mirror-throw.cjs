const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let now=0;
const ctx={window:{},performance:{now:()=>now}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/game.js','utf8'),ctx);
const g=Object.create(ctx.window.NightGame.prototype);
g.selectedRunnerIds=()=>[];
function frame(stamp,t,fromIndex=1,fsq=1){
 now=stamp;
 const field={elapsed:stamp/1000,ball:{x:stamp,y:0},fielders:[],runners:[],
  throw:{fromIndex,receiver:3,base:1,t,release:.4,duration:1}};
 g.applyMirrorField({stamp,fsq,field});
 return field;
}
function render(ms,jitter){
 now=ms;g.networkJitter=jitter;g.mirrorTick(0);
 return g.field.throw.t;
}
for(let i=0;i<=6;i++)frame(i*40,i*.04);
const times=[render(240,0),render(250,90),render(260,0),render(270,90)];
console.log(times);
assert(times.every((v,i)=>!i||v>=times[i-1]),'windup rewound');
const snapshot=frame(280,.28);
assert(Math.abs(render(310,0)-.26)<1e-6);
assert.equal(snapshot.throw.t,.28);
frame(320,.01,3);
assert.equal(render(380,0),.01);
frame(400,0,1,2);
assert.equal(render(400,100),0);
