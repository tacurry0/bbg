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
 return {rx:4.8+4.4*u,ry:2.5+1.8*u,alpha:.88-.35*u,scale:1.15+2.3*u,worldAlpha:.82-.34*u};
}
// The mesh has a constant world radius; only the projection changes.
const BALL_MESH_SCALE=.80;
function projectedBallRadius(worldRadius,depth,focalPixels,near=.1){
 if(!Number.isFinite(depth+worldRadius+focalPixels)||depth<=near||worldRadius<=0||focalPixels<=0)return 0;
 return worldRadius*focalPixels/depth;
}
function locatorAlpha(radius){return radius>0?clamp((2.5-radius)/1.4,0,1):0;}
function drawBallLocator(c,p,radius){
 const alpha=locatorAlpha(radius);if(!alpha||!Number.isFinite(p?.x+p?.y))return;
 // Open arcs are a location aid, not a false white ball of constant size.
 c.save();c.globalAlpha=alpha*.85;c.beginPath();
 for(const a of [-.68,Math.PI-.68]){c.moveTo(p.x+Math.cos(a)*4.1,p.y+Math.sin(a)*4.1);c.arc(p.x,p.y,4.1,a,a+1.36);}
 c.lineCap='round';c.strokeStyle='#17252e';c.lineWidth=2.8;c.stroke();c.strokeStyle='#fff1bd';c.lineWidth=1.15;c.stroke();c.restore();
}
function flatBallRadius(z,distance){return 3.6/(1+Math.max(0,distance)/65+height(z)/30);}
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
 c.fillStyle=s.imminent?'rgba(255,218,105,.22)':'rgba(255,228,149,.09)';c.fill();
 circle(rx,'#18282ce8',4.6);
 circle(rx,s.imminent?'#fff5b3':'#ffdc69',2.3);
 // A light inner ring shrinks towards the center as time runs out.
 const inner=Math.max(2.5,rx*s.inner);
 if(inner<rx-1){
  circle(inner,'#18282ce0',3.8);circle(inner,'#fffef1',1.9);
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
 const h=(returning?17:ground?15:liner?19:deep?25:21)+range*.15+Math.min(6,z*.12);
 const back=(returning?29:ground?26:liner?32:deep?43:36)+range*(portrait?.53:.37)+z*(portrait?.83:.62);
 const lookY=z*(returning?.42:.46);
 // Choose a consistent side from the planned spray direction, not momentary z.
 const direction=(landing?.x??ball.x)<0?1:-1;
 return {height:h,back:back*(portrait?1.10:1),focusHeight:lookY,side:direction*(ground?6:liner?10:12),fov:portrait?(aerial?58:54):(aerial?49:46),aerial,deep};
}
globalThis.NightFieldVisuals=Object.freeze({BALL_MESH_SCALE,projectedBallRadius,locatorAlpha,drawBallLocator,flatBallRadius,shadowStyle,landingStyle,liveBall,drawShadow,drawLanding,cameraPlan});
})();
