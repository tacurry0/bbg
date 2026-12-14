// Selected park only. No sponsor-specific branches, remote sources or display text.
// Artwork uses top-left pixel coordinates. The 3D path samples the original atlas,
// not the small procedural wall raster used for gates and padding.
(function(root){
 'use strict';
 const VERSION=396,states=new WeakMap();
 const number=Number.isFinite;
 function assert(ok,detail){if(!ok)throw Error('Venue artwork: '+detail);}
 function existing(id){
  return typeof id==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(id)&&
    Object.hasOwn(root.BbgBackstopLayout?.profile(id)||{},'half');
 }
 function validate(data,id){
  assert(existing(id)&&data?.parkId===id&&data.version===VERSION,'wrong park or version');
  assert(Array.isArray(data.signs)&&data.signs.length<=512,'invalid signs');
  if(data.signs.length)assert(typeof data.atlas==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,96}\.(webp|png)$/.test(data.atlas),'invalid local atlas name');
  const ids=new Set(),p=root.BbgBackstopLayout.profile(id);
  for(const s of data.signs){
   assert(s&&typeof s.id==='string'&&s.id.trim().length&&s.id.length<=128&&!ids.has(s.id),'invalid/duplicate id');
   ids.add(s.id);
   assert(s.liteOnly==null||typeof s.liteOnly==='boolean'&&(!s.liteOnly||['ads','upper','galleryAds','fence'].includes(s.mount)),s.id+' lite-only surface rule');
   assert(s.led==null||typeof s.led==='boolean',s.id+' lighting mode');
   assert(Array.isArray(s.src)&&s.src.length===4&&s.src.every(Number.isInteger)&&s.src[0]>=0&&s.src[1]>=0&&s.src[2]>1&&s.src[3]>1,s.id+' crop');
   if(s.mount==='quad'){
    assert(Array.isArray(s.corners)&&s.corners.length===4&&s.corners.every(x=>Array.isArray(x)&&x.length===3&&x.every(v=>number(v)&&Math.abs(v)<=300)),s.id+' corners');
   }else if(s.mount==='fence'){
    assert([s.from,s.to,s.bottom,s.top].every(number)&&s.from>=-45&&s.to<=45&&s.to>s.from&&s.bottom>=0&&s.top>s.bottom&&s.top<=12,s.id+' wall coordinates');
   }else{
    assert(['ads','upper','galleryAds'].includes(s.mount),s.id+' mount');
    assert(s.index==null||Number.isInteger(s.index)&&p[s.mount]?.[s.index],s.id+' slot');
    const {center,width,bottom,top,gallery}=slot(s,p);
    assert([center,width,bottom,top].every(number)&&Math.abs(center)<=1&&width>0&&width<=1&&top>bottom&&bottom>=0&&top<=(gallery?1:12)&&(!gallery||p.gallery),s.id+' slot dimensions');
   }
  }
  return data.signs;
 }
 function checkImage(signs,image){
  const {width,height}=image;
  assert(width>=2&&height>=2&&width<=2048&&height<=2048,'atlas dimensions');
  for(const {id,src:[x,y,w,h]} of signs)assert(x+w<=width&&y+h<=height,id+' out of bounds');
 }
 function signal(owner,entry){
  const ds=owner.canvas?.dataset;
  if(ds){
   if(entry){ds.realAdPark=entry.parkId;ds.realAds=entry.status;ds.realAdCount=String(entry.signs.length);}
   else{delete ds.realAdPark;delete ds.realAds;delete ds.realAdCount;}
  }
  owner._bbgBackdrop=null;
  owner.heroRendered=false;
 }
 function release(owner){
  const entry=states.get(owner);
  if(!entry)return;
  states.delete(owner);
  entry.abort.abort();
  entry.status='released';
  entry.image=entry.field=entry.batting=null;
  signal(owner,null);
 }
 async function load(owner,e,retry){
  const active=()=>states.get(owner)===e&&!e.abort.signal.aborted;
  const url=name=>'./assets/real-ads/'+e.parkId+'/'+name+'?v='+VERSION;
  async function read(name){
   const response=await fetch(url(name),{mode:'same-origin',redirect:'error',signal:e.abort.signal,cache:retry?'reload':'default'});
   assert(response.ok,'HTTP '+response.status);
   return response;
  }
  let src;
  const timeout=setTimeout(()=>e.abort.abort(),15000);
  try{
   const data=await (await read('manifest.json')).json();
   if(!active())return;
   const signs=validate(data,e.parkId);
   let image=null;
   if(signs.length){
    const bytes=await (await read(data.atlas)).blob();
    if(!active())return;
    assert(bytes.size>0&&bytes.size<=18*1024*1024,'atlas length');
    image=new Image();
    image.src=src=URL.createObjectURL(bytes);
    await image.decode();
    if(!active())return;
    checkImage(signs,image);
   }
   e.image=image;e.signs=signs;e.hasFence=signs.some(s=>s.mount==='fence');e.status='ready';
   signal(owner,e);
  }catch(error){
   if(states.get(owner)===e){
    e.status='error';e.error=String(error.message||error);
    signal(owner,e);
    console.warn('Venue artwork unavailable; keeping the unbranded surface.',e.parkId,e.error);
   }
  }finally{
   if(src)URL.revokeObjectURL(src);
   clearTimeout(timeout);
   if(states.get(owner)===e&&e.status==='loading'){e.status='error';signal(owner,e);}
  }
 }
 function select(owner,park,retry=false){
  const previous=states.get(owner),id=park?.id;
  if(previous&&previous.parkId===id&&!park.customSpec&&!(retry&&previous.status==='error'))return previous;
  if(previous)release(owner);
  if(!id||owner.hero||park.customSpec||!existing(id))return null;
  const e={parkId:id,status:'loading',signs:[],image:null,abort:new AbortController()};
  states.set(owner,e);signal(owner,e);
  e.ready=load(owner,e,retry);
  return e;
 }
 // Preserve v395's slot convention, but never clip the physical height of a new
 // plate to the height of the old padding. Window/fascia heights use fractions.
 function slot(s,p){
  const a=p[s.mount]?.[s.index]||[],gallery=s.mount==='galleryAds'||s.mount==='upper'&&!!p.gallery;
  let bottom,top;
  if(gallery){bottom=a[4]??.81;top=a[5]??.99;}
  else if(number(a[4])&&number(a[5])){bottom=a[4]-a[5]/2;top=a[4]+a[5]/2;}
  else{
   const [lo,hi]=s.mount==='upper'?[.78,.95]:p.band||[.13,.78];
   bottom=.2+lo*(p.height-.2);top=.2+hi*(p.height-.2);
  }
  return {gallery,center:s.center??a[0],width:s.width??a[1],bottom:s.bottom??bottom,top:s.top??top};
 }
 // Physical seams: split first at each measured metre, aperture and jamb.
 // Do not rescale a logo to fill the space left by a clipped edge or a door.
 function wallPieces(id,s,real,emit,screens=[]){
  const layout=root.BbgBackstopLayout,p=layout.profile(id);
  const {center,width,gallery,bottom,top}=slot(s,p);
  const w=Math.min(40,p.half);
  const limit=gallery?Math.min(w,p.galleryHalf??w*.78):w;
  const start=(width-center)*w,end=(-width-center)*w;
  const x0=Math.max(-limit,end),x1=Math.min(limit,start);
  if(x1<=x0)return;
  const y0=gallery?p.gallery[0]+bottom*(p.gallery[1]-p.gallery[0]):bottom;
  const y1=gallery?p.gallery[0]+top*(p.gallery[1]-p.gallery[0]):top;
  const edges=new Set([x0,x1]),windows=[];
  for(let x=Math.floor(x0)+1;x<x1;x++)edges.add(x);
  function exclude(lo,hi,base,cap){
   if(lo>=x1||hi<=x0||cap<=y0||base>=y1)return;
   windows.push([lo,hi,base,cap]);
   edges.add(Math.max(x0,lo));edges.add(Math.min(x1,hi));
  }
  for(const box of screens)exclude(...box);
  if(!gallery){
   // The selected replacement exists only on the simplified, monitorless wall.
   if(real||!s.liteOnly)for(const [lo,hi] of p.cutouts||[])exclude(lo*w/p.half,hi*w/p.half,0,12);
   const h=p.height-.2;
   for(const [c,b,kind,low,high] of p.gates||[]){
    const window=kind==='window';
    if(window&&p.gallery)continue;
    exclude(-(c+b)*w,-(c-b)*w,low??.2+h*(window?.61:0),high??.2+h*(window?.81:kind==='tunnel'?.93:.85));
   }
  }
  const xs=[...edges].sort((a,b)=>b-a),dz=gallery?.146:.12;
  for(let k=1;k<xs.length;k++){
   const x=xs[k-1],z=xs[k],mid=(x+z)/2;
   if(x-z<1e-5)continue;
   const l=layout.wallSurface(id,p,x,real),r=layout.wallSurface(id,p,z,real);
   if(!l||!r||Math.abs(l.d-r.d)>2.45)continue;
   let spans=[[y0,y1]];
   for(const [lo,hi,base,cap] of windows){
    if(mid<lo||mid>hi)continue;
    spans=spans.flatMap(([a,b])=>[[a,Math.min(b,base)],[Math.max(a,cap),b]]).filter(([a,b])=>b-a>1e-5);
   }
   for(const [a,b] of spans)emit(
    [[x,b,l.d-dz],[z,b,r.d-dz],[z,a,r.d-dz],[x,a,l.d-dz]],
    [(start-x)/(start-end),(y1-b)/(y1-y0),(start-z)/(start-end),(y1-a)/(y1-y0)],w,gallery);
  }
 }
 // Keep the real arc length, not angle, proportional to the image's U.
 // Include all 96 collision knots (including straight-corner joins). Sample
 // both sides of a height transition, clipping only the affected segment.
 function fencePieces(park,s,emit){
  const players=root.NightPlayers,points=[];
  const step=90/192;
  let length=0;
  function add(a){
   const t=a*Math.PI/180,r=players.wallDistance(park,t)-.094;
   const x=Math.sin(t)*r,z=-Math.cos(t)*r;
   const last=points.at(-1);
   if(last)length+=Math.hypot(x-last.x,z-last.z);
   points.push({x,z,t,u:length});
  }
  const angles=new Set([s.from,s.to]);
  for(let k=Math.floor(s.from/step)+1;k*step<s.to;k++)angles.add(k*step);
  for(const [lo,hi] of park.wallSections||[])for(const rad of [lo,hi]){
   const a=rad*180/Math.PI;
   if(a>s.from&&a<s.to)angles.add(a);
  }
  [...angles].sort((a,b)=>a-b).forEach(add);
  for(let k=1;k<points.length;k++){
   const a=points[k-1],b=points[k],height=players.fenceHeight(park,(a.t+b.t)/2);
   const top=Math.min(s.top,height-.018);
   if(top<=s.bottom)continue;
   emit([[a.x,top,a.z],[b.x,top,b.z],[b.x,s.bottom,b.z],[a.x,s.bottom,a.z]],
    [a.u/length,(s.top-top)/(s.top-s.bottom),b.u/length,1],height);
  }
 }
 function paintBackstop(owner,c,start,wallH,gh){
  const e=states.get(owner);
  if(!e?.image)return;
  const p=root.BbgBackstopLayout.profile(e.parkId);
  for(const s of e.signs){
   if(s.mount==='fence'||s.mount==='quad')continue;
   const [x,y,w,h]=s.src;
   wallPieces(e.parkId,s,false,([tl,tr,,bl],[l,t,r,b],span,gallery)=>{
    const left=384*(1-tl[0]/span),right=384*(1-tr[0]/span);
    const range=gallery?p.gallery:[.2,p.height],step=(gallery?gh:wallH)/(range[1]-range[0]);
    const ceil=start+(gallery?0:wallH)-(tl[1]-range[0])*step;
    c.drawImage(e.image,x+l*w,y+t*h,(r-l)*w,(b-t)*h,left,ceil,right-left,(tl[1]-bl[1])*step);
   });
  }
 }
 // The legacy 2D renderer has only a fixed batting wall and a top-down
 // field. Bake its two projections once. No GLB-only boards floating in air.
 function fieldArt(owner,park,project){
  const e=states.get(owner);
  if(!e?.image||!e.hasFence||e.parkId!==park.id)return null;
  const key=project?'field':'batting';
  if(e[key])return e[key];
  // The flat batting view's fascia is only 16 logical pixels high.
  // In plan view the short left/right foul lines can reach y≈316.
  const start=project?132:199;
  const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=3*(project?192:18);
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  ctx.scale(3,3);ctx.translate(0,-start);
  for(const s of e.signs){
   if(s.mount!=='fence')continue;
   const [x,y,w,h]=s.src;
   fencePieces(park,s,([tl,tr,,bl],[l,t,r,b],height)=>{
    const pos=([px,py,pz])=>project?project(px,-pz,py):{x:240+px*3.14,y:216-py*16/height};
    const a=pos(tl),u=pos(tr),v=pos(bl);
    // Affine on each short strip. Align the bottom edge with the drawn pad.
    ctx.save();
    ctx.transform(u.x-a.x,u.y-a.y,v.x-a.x,v.y-a.y,a.x,a.y);
    ctx.drawImage(e.image,x+l*w,y+t*h,(r-l)*w,(b-t)*h,0,0,1.02,1);
    ctx.restore();
   });
  }
  return e[key]=canvas;
 }
 root.BbgRealAds=Object.freeze({version:VERSION,select,release,state:owner=>states.get(owner)||null,
  validate,checkImage,slot,wallPieces,fencePieces,paintBackstop,fieldArt});
})(globalThis);
