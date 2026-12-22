'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
const read=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const feedback=new Function('game','navigator','settings',`
 const renderPitchDirections={},onlineInputBlocked=()=>false,$=()=>({hidden:true});
 ${read(' function vibrate(v)',' function toast(')}
 ${read(' function swing(event,heldMs=null)', ' const types=NightGame.TYPES;')}
 return {throw:()=>swing({},510),ack:(s)=>{const g=game,skipField=false;
 ${read('      const newRelease=', '     o.remotePitchSeq=')}
 }};
`);
const log=[],prefs={vibration:true},game={regularPlay:true,defending:true,throwPitch(){return true},pitch:{releaseGrade:'normal'},applyMirror(s){this._mirrorPitchSeq=s.pitchSeq;}};
const controls=feedback(game,{vibrate:n=>log.push(n)},prefs);
for(const grade of ['normal','miss','wild','nice']){
 game.pitch.releaseGrade=grade;
 controls.throw();
}
assert.deepEqual(log,[12]);
prefs.vibration=false;controls.throw();assert.equal(log.length,1);
prefs.vibration=true;game.mirror=true;game._mirrorPitchSeq=5;controls.throw();
assert.equal(log.length,1);
for(const pitchSeq of [5,6,6])controls.ack({pitchSeq,pitch:game.pitch});
assert.deepEqual(log,[12,12]);
// Both halves of the wrap must carry the same text, even without a kit atlas.
const renderer=fs.readFileSync(path.join(__dirname,'../dist/uniform-render.js'),'utf8');
const printed=[],canvas=new Proxy({
 fillText:t=>printed.push(t),measureText:()=>({width:80}),createLinearGradient:()=>({addColorStop(){}})
},{get:(o,k)=>o[k]??(()=>{})});
const makeKit=new Function('document','T',renderer.slice(renderer.indexOf('export function drawText('),renderer.indexOf('function sewName(')).replaceAll('export function','function')+'\nreturn uniformTexture;')(
 {createElement:()=>({getContext:()=>canvas})},{CanvasTexture:class{}});
for(const back of ['김도영','OHSHIRO','']){
 printed.length=0;
 makeKit({wordmark:'CLUB'},5,back);
 assert.deepEqual(printed,back?['CLUB',back,'5',back,'5']:['CLUB','5','5']);
}
(async()=>{
 const {BallparkMusic}=await import('../dist/music.js');
 const ctx={currentTime:1,createBufferSource:()=>({start(){},connect(){}}),
  createGain:()=>({connect(){},gain:{setValueAtTime(){},setTargetAtTime(){}}})};
 const music=new BallparkMusic({context:ctx,master:{}});
 music.buffer=async()=>({numberOfChannels:1,getChannelData:()=>[.2,.2]});
 const weight=async(track,loop=false,club=null)=>{
  await music.start('home',track,loop,null,null,club);
  const factor=music.slots.home.factor;
  delete music.slots.home;
  return factor;
 };
 const base=await weight('preset:stadium');
 for(const id of ['preset:ctbc-brothers-hit','preset:taiwan-rally','preset:kbo-ss']){
  assert.equal(await weight(id),base*.30);
  assert.equal(await weight(id,true,'owls'),base*.30);
 }
 assert.equal(await weight('preset:stadium',true,'npb-g'),base);
 assert.equal(await weight('preset:stadium',false,'owls'),base);
 for(const id of ['owls','foxes','falcons','mariners','wolves','comets'])
  assert.equal(await weight('local:custom',true,id),base*.30);
 console.log('PASS: release feedback including vibration off and mirror ACK, CPBL 30% without double attenuation');
})().catch(e=>{console.error(e);process.exitCode=1;});
