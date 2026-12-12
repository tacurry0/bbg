import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {guardFieldCamera,stabilizeFieldCamera} from '../dist/field-camera.js';
globalThis.window=globalThis;
globalThis.NightPlayers={roofSurface:()=>Infinity};
const {StadiumRenderer}=await import('../dist/stadium3d.js');
const roof=()=>Infinity;
// An infield rundown across the diamond, then an outfield relay to home.
for(const aspect of [390/844,16/9]){
 for(const route of [[[-16,30],[0,38.8],[19.4,19.4],[-19.4,19.4],[0,0]],[[37,85],[18,46],[0,0]]]){
  const c=new T.PerspectiveCamera(54,aspect,.8,750),r=Object.assign(Object.create(StadiumRenderer.prototype),{
    scene:new T.Scene(),camera:c,cameraFocus:new T.Vector3(),fieldFocus:new T.Vector3(),fieldPosition:new T.Vector3(),canvas:{dataset:{}},lastTime:0
  });
  const f={ball:{x:route[0][0],y:route[0][1],z:1,bounces:1},landing:{x:route[0][0],y:route[0][1]},trajectory:'ground',maxTravel:route[0][1],runners:[],fielders:[]};
  const g={phase:'field',field:f,park:{id:'night',center:122,foulWidth:18}};
  let maxTurn=0,total=0,off=0,zoom=0;
  const frame=()=>{
    const prev=r.cameraPlay===f?{p:c.position.clone(),t:r.cameraFocus.clone(),fov:c.fov}:null;
    const q=c.quaternion.clone();
    if(c.view?.enabled)c.clearViewOffset();
    r.followPlay(g,r.lastTime+1000/60);guardFieldCamera(r,g,roof);stabilizeFieldCamera(r,g,prev,1/60,roof);
    r.lastTime+=1000/60;
    if(!prev)return;
    const angle=T.MathUtils.radToDeg(q.angleTo(c.quaternion));
    maxTurn=Math.max(maxTurn,angle);total+=angle;zoom=Math.max(zoom,Math.abs(c.fov-prev.fov));
    const b=f.ball,p=new T.Vector3(b.x,b.z+.08,-b.y).project(c);
    if(!(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1))off++;
  };
  frame();
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[tx,ty]=route[i],n=Math.round(Math.hypot(tx-x,ty-y)*60/36);
    f.throw={to:{x:tx,y:ty},base:i,release:.18,t:0};
    for(let k=-10;k<=n;k++){
      const u=Math.max(k/n,0);f.throw.t=(k+10)/60;
      Object.assign(f.ball,{x:x+(tx-x)*u,y:y+(ty-y)*u,z:1+Math.sin(u*Math.PI)*1.5});
      frame();
    }
  }
  assert.equal(off,0,'ball must remain visible');
  assert(maxTurn<1&&total<25,'throws should not turn the camera at each base');
  assert(zoom<.5,'no abrupt zoom when the target changes');
  const prev={p:c.position.clone(),t:r.cameraFocus.clone(),fov:c.fov};
  const orientation=c.quaternion.clone();
  if(c.view?.enabled)c.clearViewOffset();
  stabilizeFieldCamera(r,g,prev,0,roof);
  assert(orientation.angleTo(c.quaternion)<1e-6,'stationary on pause');
  g.replayView='infield';
  const matrix=c.projectionMatrix.clone();
  stabilizeFieldCamera(r,g,prev,1/60,roof);
  assert(matrix.equals(c.projectionMatrix),'no interference with replay');
 }
}
console.log('PASS throw camera: portrait and landscape, infield and outfield relays, pause, replay');
