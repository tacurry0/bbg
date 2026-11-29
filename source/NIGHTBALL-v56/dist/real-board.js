/* Real Board: one shared layout for geometry, collision and scoring.
   x is lateral, y is distance from home, z is height, all in metres. */
(()=>{
 const A=Math.PI/4, eps=1e-7;
 const kinds={single:['1BH',0xf3c528],double:['2BH',0xef812e],triple:['3BH',0x9a50bd],doubleplay:['DP',0x20242d],groundout:['OUT',0xd82e38],hr:['HR',0x4fbe7b],foul:['FOUL',0xeeeeee]};
 const panelKinds=['groundout','single','doubleplay','double','triple','double','single','groundout','single','triple','single','groundout','single','double','triple','double','doubleplay','single','groundout'];
 const weights=[5,7,2,8,5,3,9,3,8,4,8,3,9,3,5,8,2,7,5],sum=weights.reduce((a,b)=>a+b,0);
 let edge=-A;
 const panels=panelKinds.map((kind,i)=>{const lo=edge;edge+=2*A*weights[i]/sum;return {id:'wall-'+i,kind,lo,hi:i===weights.length-1?A:edge};});
 const rect=(id,kind,x,y,w,d,h=0)=>({id,kind,x,y,w,d,h});
 const zones=[
  rect('ground-left','single',-53,73,24,10),rect('ground-left-center','single',-31,84,22,14),
  rect('ground-right-center','single',31,84,22,14),rect('ground-right','single',53,73,24,10),
  rect('ground-gap-left','double',-33,96,15,10),rect('ground-gap-right','double',33,96,15,10),
  rect('ground-center','double',0,103,30,10),rect('ground-line-left','double',-49,85,10,10),rect('ground-line-right','double',49,85,10,10)
 ];
 const targets=[
  rect('single-left','single',-32,54,18,3,1.6),rect('single-center','single',0,63,20,3,1.6),rect('single-right','single',32,54,18,3,1.6),
  rect('net-left','groundout',-21,28,9,1.2,3.5),rect('net-short','groundout',-12,42,9,1.2,3.5),
  rect('net-second','groundout',12,42,9,1.2,3.5),rect('net-right','groundout',21,28,9,1.2,3.5)
 ];
 const machineTarget=rect('pitch-machine','groundout',0,18.4,3.6,2.2,3.1);
 const pitchDetails={fast:{speed:140},twoseam:{speed:160},slowball:{speed:90},curve:{speed:110},fork:{speed:125},slider:{speed:130}};
 for(const [id,d] of Object.entries(pitchDetails)){d.measuredAverage=d.speed;if(id==='twoseam')d.label='高速ストレート';}
 const pitches=Object.keys(pitchDetails);
 const machine=p=>({...p,name:'ピッチングマシン',boardMachine:true,hand:'R',velocity:140,control:97,movement:82,stamina:100,role:'SP',pitches,pitchDetails,velocityEvidence:null,careerPerks:null,gameCondition:0});
 const park=()=>({...NightPlayers.parks.find(p=>p.id==='tokyo-dome'),name:'リアル野球盤スタジアム',realBoard:true});
 const fair=p=>p.y>=-eps&&Math.abs(p.x)<=p.y+eps;
 const inside=(p,r)=>Math.abs(p.x-r.x)<=r.w/2+eps&&Math.abs(p.y-r.y)<=r.d/2+eps;
 const ground=p=>zones.find(r=>inside(p,r))||{id:'grass-out',kind:'groundout'};
 const panelAt=a=>panels.find(p=>a>=p.lo-eps&&a<p.hi-eps)||panels.at(-1);
 const point=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t});
 // Swept 3D box intersection prevents fast liners tunnelling through a net.
 function boxTime(p,q,r){
  let lo=0,hi=1;
  for(const [axis,min,max] of [['x',r.x-r.w/2,r.x+r.w/2],['y',r.y-r.d/2,r.y+r.d/2],['z',0,r.h]]){
   const d=q[axis]-p[axis];if(Math.abs(d)<eps){if(p[axis]<min||p[axis]>max)return null;continue;}
   let a=(min-p[axis])/d,b=(max-p[axis])/d;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return null;
  }
  return lo;
 }
 function wallTime(p,q,stadium){
  const d=v=>Math.hypot(v.x,v.y)-NightPlayers.wallDistance(stadium,Math.atan2(v.x,v.y));
  if(d(q)<0||d(p)>eps)return null;
  let a=0,b=1;for(let i=0;i<24;i++){const t=(a+b)/2;if(d(point(p,q,t))<0)a=t;else b=t;}
  return b;
 }
 function contact(p,q,stadium,bounced){
  let best=null;
  for(const r of [machineTarget,...targets]){const t=boxTime(p,q,r);if(t!==null&&(!best||t<best.t))best={...r,t,point:point(p,q,t),source:r===machineTarget?'machine':'target'};}
  const t=wallTime(p,q,stadium);
  if(t!==null&&(!best||t<best.t)){
   const v=point(p,q,t),a=Math.atan2(v.x,v.y);
   if(fair(v)){const panel=panelAt(a),over=v.z>NightPlayers.fenceHeight(stadium,a);
    best={...panel,kind:over?(bounced?'double':'hr'):panel.kind,t,point:v,source:over?'over':'wall'};
   }else best={id:'foul',kind:'foul',t,point:v,source:'foul'};
  }
  return best;
 }
 function stop(p){const r=fair(p)?ground(p):{id:'foul',kind:'foul'};return {...r,point:{x:p.x,y:p.y,z:0},source:'stop'};}
 // Board's roll ends at a genuine near-zero velocity, not an arbitrary
 // elapsed time or its first bounce. Constant rolling resistance is applied
 // in addition to the normal surface/air drag.
 function settle(b,dt){
  if(b.z>.025||b.vz>.08||!b.bounces)return false;
  const v=Math.hypot(b.vx,b.vy),next=Math.max(0,v-2.4*dt);
  if(next<=.16){b.vx=b.vy=b.vz=b.z=0;return true;}
  b.vx*=next/v;b.vy*=next/v;return false;
 }
 globalThis.NightRealBoard={kinds,panels,zones,targets,machineTarget,pitches,machine,park,fair,inside,ground,panelAt,contact,stop,settle};
})();
