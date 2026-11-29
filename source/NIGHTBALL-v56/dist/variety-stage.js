import * as T from './vendor/three.module.min.js';
/* Lightweight stadium-native visual effects; use the authoritative card effect state.
   No game physics, no pose traffic, no extra player assets. */
function build(s){
 const group=new T.Group();group.name='variety-effects';s.scene.add(group);
 const ring=(color,r)=>{const m=new T.Mesh(new T.RingGeometry(r*.82,r,36),new T.MeshBasicMaterial({color,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;group.add(m);m.visible=false;return m;};
 const rings=Array.from({length:4},()=>ring(0xffd564,3.3)),halo=ring(0xffdf68,1.55);
 const arrows=[];for(let i=0;i<12;i++){const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0xbceaff,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));group.add(mesh);mesh.visible=false;arrows.push(mesh);}
 const rewind=new T.Mesh(new T.TorusGeometry(3.4,.09,10,48,Math.PI*1.7),new T.MeshBasicMaterial({color:0xa7ecff,transparent:true,opacity:.85,depthWrite:false}));rewind.rotation.x=-Math.PI/2;group.add(rewind);rewind.visible=false;
 const trail=new T.Mesh(new T.SphereGeometry(.17,14,12),new T.MeshBasicMaterial({color:0xc4f5ff}));group.add(trail);trail.visible=false;
 return {group,rings,halo,arrows,rewind,trail,route:null};
}
const lerp=(a,b,t)=>a+(b-a)*t;
function route(x,bases,reverse){
 const key=bases.map(p=>[p.x,p.y].join(',')).join('/')+'/'+reverse;if(x.route===key)return;x.route=key;
 for(let i=0;i<x.arrows.length;i++){const n=Math.floor(i/3),t=(i%3+1)/4,a=bases[n],b=bases[n+1],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,px=-uz,pz=ux,cx=lerp(a.x,b.x,t),cz=lerp(a.y,b.y,t),w=1.2;
  const p=(f,l)=>[cx+ux*f+px*l,.23,cz+uz*f+pz*l],vertices=[...p(1.3,0),...p(-.6,-w),...p(-.25,0),...p(1.3,0),...p(-.25,0),...p(-.6,w)];
  const m=x.arrows[i];m.geometry.dispose();m.geometry=new T.BufferGeometry();m.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));m.material.color.set(reverse?0x89e5ff:0xffdb76);
 }
}
export function renderVarietyStage(s,g,time){
 if(!g?.variety){if(s.varietyFx3d)s.varietyFx3d.group.visible=false;return;}
 const v=g.variety,x=s.varietyFx3d??=build(s);x.group.visible=true;const e=v.effects,bases=g.baseCoords;
 const w=g.phase==='variety-window'?v.window:null,active=w&&v.last?.window===w.id&&g.phaseTime<w.revealUntil,progress=active?Math.max(0,Math.min(1,1-(w.revealUntil-g.phaseTime)/950)):1,card=active?v.last.id:null;
 const p=1-Math.pow(1-progress,2),motion=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 for(const r of x.rings)r.visible=false;x.rewind.visible=x.trail.visible=false;x.halo.visible=false;
 const geometryChanged=!!(e.reverse||e.far);if(geometryChanged)route(x,bases,!!e.reverse);for(const m of x.arrows){m.visible=geometryChanged;m.material.opacity=.67+.18*Math.sin(time*.004);}
 if(card==='loaded'||card==='reverse'||card==='far'){for(let i=0;i<4;i++){const r=x.rings[i],b=bases[i+1];r.position.set(b.x,.25,b.y);r.scale.setScalar(1+progress*.7);r.material.opacity=(1-progress)*.85;r.visible=true;}}
 if(card==='far'&&motion){const b=bases[1];for(const pad of s.basePads?.[0]||[]){pad.position.x=lerp(19.4,b.x,p);pad.position.z=lerp(19.4,b.y,p);}if(s.varietyDirt){s.varietyDirt.position.set(lerp(19.4,b.x,p),.18,lerp(19.4,b.y,p));}}
 else if(s.varietyDirt)s.varietyDirt.position.set(38.8,.18,38.8);
 if(card==='loaded'&&motion){g.bases.forEach((occupied,i)=>{if(!occupied)return;const b=bases[i+1],a=s.runners[i];s.animatePlayer(a,lerp(-6-i*2,b.x,p),lerp(2,b.y,p),Math.atan2(b.x+6+i*2,b.y-2),time,true,0,1.25);});}
 if(card==='all'&&motion){const positions=g.varietyFieldPositions;for(let i=9;i<positions.length;i++){const [,bx,bz]=positions[i],a=s.fielders[i],sx=(i%2?1:-1)*30,sz=4+(i%5)*.8;s.animatePlayer(a,lerp(sx,bx,p),lerp(sz,bz,p),Math.atan2(bx-sx,bz-sz),time,true,0,1.4);}}
 if(card==='solo'&&motion){const positions=g.constructor.positions(g.park);for(let i=2;i<Math.min(s.fielders.length,positions.length);i++){const [,bx,bz]=positions[i],actor=s.fielders[i],sx=bx<0?-30:30;s.animatePlayer(actor,lerp(bx,sx,p),lerp(bz,4,p),Math.atan2(sx-bx,4-bz),time,true,0,1.45);}}
 if(card==='straight'){const r=x.rings[0];r.position.set(0,.2,18.4);r.scale.setScalar(.5+p);r.material.color.set(0xc9a3ff);r.material.opacity=1-progress;r.visible=true;x.trail.visible=true;x.trail.position.set(0,1.5,18.4*(1-p));}
 if(card==='repeat'&&motion){const a=s.batter,bx=g.battingHand==='L'?1.65:-1.65;s.animatePlayer(a,lerp(bx*6,bx,p),-.25,Math.PI,time,true,0,1.2);}
 if(card==='rewind'){x.rewind.visible=true;x.rewind.position.set(0,1.5,2);x.rewind.rotation.set(-Math.PI/2,0,-progress*Math.PI*4);x.rewind.scale.setScalar(1+progress*2);x.rewind.material.opacity=1-progress;x.trail.visible=true;const d=v.last.detail||[0,18.4,1.5];x.trail.position.set(d[0]*(1-p),Math.max(.5,d[2]*(1-p)+.7*p),d[1]*(1-p));}
 if(card==='four'||card==='bet'){const r=x.rings[0];r.position.set(0,.21,0);r.material.color.set(card==='four'?0xffd185:0xffaf5e);r.scale.setScalar(.6+p*1.6);r.material.opacity=1-progress;r.visible=true;}
 if(e.super&&!e.super.paid){const id=e.super.id,r=g.field?.runners?.find(r=>r.id===id&&!r.out&&!r.scored),i=g.baseIds.indexOf(id),pos=r?{x:r.x,y:r.y}:i>=0?bases[i+1]:null;if(pos){x.halo.position.set(pos.x,.24,pos.y);x.halo.scale.setScalar(1+.12*Math.sin(time*.012));x.halo.material.opacity=.85;x.halo.visible=true;}}
}
