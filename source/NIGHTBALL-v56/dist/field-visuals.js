/* Read-only presentation helpers for live batted balls. No game state writes.
   Loaded as a classic script for Canvas2D and as a side-effect module for 3D. */
(()=>{
'use strict';
if(globalThis.NightFieldVisuals)return;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const height=z=>Math.max(0,Number.isFinite(z)?z:0);
function shadowStyle(z){
 const h=height(z),u=clamp(h/35,0,1);
 // Keep the contact shadow recognizable even at the apex of a high fly.
 // Its center never moves away from the true ground projection.
 return {rx:4.8+4.4*u,ry:2.5+1.8*u,alpha:.88-.40*u,scale:1.18+2.9*u,worldAlpha:.76-.46*u};
}
// The mesh has a constant world radius; only the projection changes.
const BALL_MESH_SCALE=.80;
function projectedBallRadius(worldRadius,depth,focalPixels,near=.1){
 if(!Number.isFinite(depth+worldRadius+focalPixels)||depth<=near||worldRadius<=0||focalPixels<=0)return 0;
 return worldRadius*focalPixels/depth;
}
// Perspective-correct visible sphere, not a HUD symbol.
function visibleBallRadius(radius){return radius>0?Math.hypot(radius,1.30):0;}
function meshBallScale(radius){return radius>0?BALL_MESH_SCALE*clamp(visibleBallRadius(radius)/radius,1,6):BALL_MESH_SCALE;}
function flatBallRadius(z,distance){return visibleBallRadius(3.6/(1+Math.max(0,distance)/65+height(z)/30));}
function landingStyle(indicator){
 if(!indicator||!['fly','liner'].includes(indicator.kind))return null;
 const progress=clamp(Number.isFinite(indicator.scale)?indicator.scale:0,0,1);
 const remaining=Number.isFinite(indicator.remaining)?Math.max(0,indicator.remaining):Infinity;
 return {progress,inner:.12+.88*progress,imminent:remaining<=.32||progress<=.09};
}
function liveBall(field){return !!field&&!field.resolved&&(!field.manual?.secured||!!field.throw);}
function drawShadow(c,p,z){
 if(!Number.isFinite(p?.x+p?.y))return;
 const s=shadowStyle(z);
 c.save();
 c.beginPath();c.ellipse(p.x,p.y,s.rx,s.ry,0,0,Math.PI*2);
 c.fillStyle='rgba(8,17,20,'+s.alpha+')';c.fill();
 // Thin neutral edge works on dark turf, bright dirt and character art.
 c.lineWidth=.9;c.strokeStyle='rgba(235,245,239,'+(.62-.24*clamp(height(z)/35,0,1))+')';c.stroke();
 c.restore();
}
function drawLanding(c,p,rx,ry,indicator){
 const s=landingStyle(indicator);
 if(!s||!Number.isFinite(p?.x+p?.y+rx+ry)||rx<=0||ry<=0)return;
 c.save();c.translate(p.x,p.y);c.scale(1,ry/rx);
 const circle=(r,color,width)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=color;c.stroke();};
 // The outer ring is stationary and marks the predicted landing location.
 c.beginPath();c.arc(0,0,rx,0,Math.PI*2);
 c.fillStyle=s.imminent?'rgba(255,218,105,.15)':'rgba(255,228,149,.05)';c.fill();
 circle(rx,'#18282cb8',3.2);
 circle(rx,s.imminent?'#fff5b3':'#ffdc69',1.6);
 // A light inner ring shrinks towards the center as time runs out.
 const inner=Math.max(2.5,rx*s.inner);
 if(inner<rx-1){
  circle(inner,'#18282caa',2.6);circle(inner,'#fffef1',1.4);
 }
 c.beginPath();c.arc(0,0,2.5,0,Math.PI*2);c.fillStyle='#fffef1';c.fill();c.lineWidth=1.1;c.strokeStyle='#18282c';c.stroke();
 c.restore();
}
function cameraPlan(field,ball,span,portrait,returning){
 const z=height(ball.z),landing=field.landing,dist=Math.hypot(landing?.x??ball.x,landing?.y??ball.y);
 const aerial=['fly','blooper'].includes(field.trajectory),liner=field.trajectory==='liner';
 const deep=dist>56;
 // A stable ground-referenced shot for the whole flight: vertical rise is
 // deliberately small; add horizontal distance rather than climb with the ball.
 const range=clamp(span||0,0,35),ground=!aerial&&!liner&&!returning;
 const h=(returning?15:ground?12:liner?17:deep?25:21)+range*.14+Math.min(6,z*.12);
 const back=(returning?25:ground?20:liner?28:deep?40:33)+range*(portrait?.49:.34)+z*(portrait?.77:.60);
 const lookY=z*(returning?.42:.46);
 // Choose a consistent side from the planned spray direction, not momentary z.
 const direction=(landing?.x??ball.x)<0?1:-1;
 return {height:h,back:back*(portrait?1.10:1),focusHeight:lookY,side:direction*(ground?6:liner?10:12),fov:portrait?(aerial?58:54):(aerial?49:46),aerial,deep};
}
globalThis.NightFieldVisuals=Object.freeze({BALL_MESH_SCALE,projectedBallRadius,visibleBallRadius,meshBallScale,flatBallRadius,shadowStyle,landingStyle,liveBall,drawShadow,drawLanding,cameraPlan});
})();
