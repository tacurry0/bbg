(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const phases=new Set(['aim','windup','pitch','miss','result','abs-call']);
 const catalog=()=>[root.BbgBackstopJapan,root.BbgBackstopTaiwan,root.BbgBackstopKorea];
 function profile(id){
  for(const map of catalog())if(map?.[id])return map[id];
  return null;
 }
 function active(g){
  return !!(g?.inMatch&&g.regularPlay&&g.centerFieldView&&phases.has(g.phase)&&!g.derby&&!g.training&&!g.practice&&!g.realBoard&&!g.variety&&!g.umpireMode&&!g.spectate&&!g.onlineGame&&!g.onlineMatch&&!g.remoteSide&&!g.mirror&&!g.competition&&!g.apbcFixtureId&&!g.ctFixture&&!g.worldFixture&&!g.scrimmageGame&&!g.campaign&&!g.park?.customSpec&&!g.fastForward&&!g.replayView&&!g.broadcastIntro&&!g.broadcastCut&&!g.field&&!g.pitch?.strikeCelebration&&!g.absCalledStrikeout&&g.park?.id);
 }
 const hash=(n,i)=>((Math.imul((n^i)>>>0,0x9e3779b1)>>>0)%997)/997;
 function frameShape(p,x){
  const u=clamp(x/(p.half||28),-1,1);
  const f=p.style==='straight'?0:p.style==='facet'?Math.abs(u):u*u;
  return {d:(p.depth||18)-(p.curve||0)*f,y: p.height||2};
 }
 function wallSurface(id,p,x,real){
  const f=frameShape(p,x),line=real?(p.anchors||root.BbgBackstopAnchors?.[id]):null;
  if(!line)return f;
  const index=clamp(x+40,0,line.length-1),i=Math.floor(index),a=line[i],b=line[Math.min(i+1,line.length-1)];
  const u=index-i;
  if(!a||(u>1e-6&&(!b||Math.abs(a[0]-b[0])>3)))return null;
  // Visible wall samples can alternately hit a shallow cap or railing.
  // Keep one smooth trim below those variations, never span a depth gap.
  const cap=(k,s)=>Math.min(s[1],...line.slice(Math.max(0,k-1),k+2).filter(q=>q&&Math.abs(q[0]-s[0])<.26&&Math.abs(q[1]-s[1])<.46).map(q=>q[1]));
  if(u<1e-6)return {d:a[0],y:cap(i,a)};
  return {d:a[0]*(1-u)+b[0]*u,y:cap(i,a)*(1-u)+cap(i+1,b)*u};
 }
 function panel(f,lo,hi){const [center,width]=f;return[clamp(center-width,lo,hi),clamp(center+width,lo,hi)];}
 function paintWall(c,p,w,h,gateOpacity=1){
  const ctx=c,base=p.wall||'#2b433e',trim=p.trim||'#82999b';
  ctx.clearRect(0,0,w,h);
  const grad=ctx.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,trim);grad.addColorStop(.052,base);grad.addColorStop(.81,base);grad.addColorStop(1,'#182726');
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgba(0,0,0,.16)';
  for(let x=0;x<w;x+=w/25)ctx.fillRect(Math.round(x),h*.045,1,h*.91);
  const band=p.band||[.13,.78];
  const notices=(list,bottom,top)=>{for(const a of list||[]){
   const refH=Math.max(.4,(p.height||2)-.2);
   const low=Number.isFinite(a[4])&&Number.isFinite(a[5])?clamp((a[4]-a[5]*.5-.2)/refH,0,1):bottom;
   const high=Number.isFinite(a[4])&&Number.isFinite(a[5])?clamp((a[4]+a[5]*.5-.2)/refH,0,1):top;
   const [l,r]=panel(a,-1,1),x=(l+1)*w/2,dx=(r-l)*w/2,y=(1-high)*h,dy=(high-low)*h;
   if(dx<3||dy<2)continue;
   ctx.fillStyle='#27322f';ctx.fillRect(x-2,y-2,dx+4,dy+4);
   ctx.fillStyle=a[2]||'#35483c';ctx.fillRect(x,y,dx,dy);
   ctx.fillStyle='rgba(232,234,219,.77)';ctx.textBaseline='middle';ctx.textAlign='center';
   let type=Math.floor(Math.min(dy*.56,dx*.21,36));if(type<5)continue;
   ctx.font='750 '+type+'px system-ui,sans-serif';
   const label=String(a[3]||'').slice(0,24);
   ctx.fillText(label,x+dx*.5,y+dy*.53,dx*.86);
   if(dx>52){ctx.fillStyle='rgba(233,244,237,.30)';ctx.fillRect(x+dx*.16,y+dy*.81,dx*.68,Math.max(1,h*.008));}
  }};
  notices(p.ads,clamp(+band[0],0,1),clamp(+band[1],0,1));
  if(!p.gallery)notices(p.upper,.78,.95);
  ctx.globalAlpha=gateOpacity;
  for(const a of p.gates||[]){
   if(a[2]==='window'&&p.gallery)continue;
   const [l,r]=panel(a,-1,1),x=(l+1)*w/2,dx=(r-l)*w/2;
   const win=a[2]==='window',span=Math.max(.4,(p.height||2)-.2);
   const y=h*(Number.isFinite(a[4])?1-clamp((a[4]-.2)/span,0,1):win?.19:a[2]==='tunnel'?.07:.15);
   const z=h*(Number.isFinite(a[3])?1-clamp((a[3]-.2)/span,0,1):win?.39:1)-y;
   if(z<2||dx<2)continue;
   ctx.fillStyle=trim;ctx.fillRect(x-2,y-2,dx+4,z+4);
   const gg=ctx.createLinearGradient(x,y,x,y+z);gg.addColorStop(0,'#202b2c');gg.addColorStop(1,win?'#43565c':'#151c1d');
   ctx.fillStyle=gg;ctx.fillRect(x,y,dx,z);
   ctx.fillStyle='rgba(205,217,204,.39)';
   if(win){for(const f of [.33,.67])ctx.fillRect(x+dx*f,y,2,z);}
   else if(a[2]==='door'){ctx.fillRect(x+dx*.76,y+z*.51,Math.max(2,dx*.08),2);}
   else ctx.fillRect(x+dx*.16,y+z*.72,dx*.68,3);
  }
  ctx.globalAlpha=1;
 }
 function paintGallery(c,p,w,h){
  c.fillStyle=p.trim||'#374346';c.fillRect(0,0,w,h);
  const row=c.createLinearGradient(0,0,0,h);row.addColorStop(0,'#14242d');row.addColorStop(.66,'#2b444e');row.addColorStop(1,'#1a2529');
  c.fillStyle=row;c.fillRect(0,h*.22,w,h*.69);
  const gates=(p.gates||[]).filter(g=>g[2]==='window');
  c.fillStyle='#303c42';
  const cuts=gates.length?gates.flatMap(a=>panel(a,-1,1)):[-.9,-.68,-.42,-.18,.08,.34,.61,.87];
  for(const v of cuts)c.fillRect((v+1)*w/2-1,h*.20,3,h*.70);
  const signs=[...(p.upper||[]).map(a=>[...a.slice(0,4),.81,.99]),...(p.galleryAds||[])];
  for(const a of signs){
   const [l,r]=panel(a,-1,1),x=(l+1)*w/2,dx=(r-l)*w/2,y=h*(1-clamp(a[5]??.99,0,1)),dh=h*(1-clamp(a[4]??.81,0,1))-y;
   if(dh<2||dx<3)continue;
   c.fillStyle=a[2];c.fillRect(x,y,dx,dh);
   c.fillStyle='#e0e5df';c.font='700 '+Math.max(4,Math.min(dh*.64,dx*.2))+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(a[3]||'').slice(0,20),x+dx/2,y+dh*.5,dx*.88);
  }
 }
 // One raster per selected Canvas match. Native field paint/actors stay in
 // their original coordinate systems: only the area behind the plate differs.
 function canvasView(g,owner){
  if(!active(g))return null;
  const id=g.park.id,p=profile(id);
  if(!p)return null;
  const fraction=Math.round(Math.min(1,Math.max(0,root.NightGame?.crowdAttendance?.(g)??1))*8)/8,key=id+'/'+fraction+'/'+g.weather;
  if(owner._bbgBackdrop?.key===key)return owner._bbgBackdrop;
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=304;
  const c=canvas.getContext('2d');if(!c)return null;
  const colors=p.seat||['#526370','#3d5059'],wallH=clamp(42+(p.height-1.8)*16,35,69),start=canvas.height-wallH-4;
  const seed=Array.from(id).reduce((a,b)=>a+b.charCodeAt(0),0),count=clamp(p.row?.count??6,3,9),aisles=p.row?.aisles||[];
  c.fillStyle='#252e33';c.fillRect(0,0,canvas.width,start);
  for(let j=0;j<count;j++){
   const y=j*start/count,h=start/count;
   c.fillStyle=j%2?'#39454a':'#333e44';c.fillRect(0,y,768,h-2);
   for(let i=0;i<52;i++){
    const u=(i+.5)/26-1;if(aisles.some(a=>Math.abs(u-a)<.037))continue;
    const x=i*15,y2=y+h*.25,noise=hash(seed,i+j*49);
    c.fillStyle=colors[Math.floor(noise*colors.length)];c.fillRect(x+2,y2+4,11,h*.40);
    if(noise<fraction){c.fillStyle=['#44535b','#b5a89a','#6a737b','#7c7165','#383c42'][(i+j*5+seed)%5];c.fillRect(x+3,y2,9,h*.47);c.fillStyle=['#9c7c69','#b79980','#536576'][i%3];c.fillRect(x+5,y2-3,5,6);}
   }
  }
  const gallery=p.gallery&&p.gallery.length===2;
  if(gallery){const span=clamp((p.galleryHalf??p.half*.78)/Math.max(1,p.half),.08,1),gh=clamp(Math.round((p.gallery[1]-p.gallery[0])*22),26,Math.min(106,start-24));c.save();c.translate(0,start-gh);c.beginPath();c.rect(384*(1-span),0,768*span,gh+1);c.clip();paintGallery(c,p,768,gh);c.restore();}
  c.save();c.translate(0,start);paintWall(c,p,768,wallH+5);c.restore();
  c.fillStyle='rgba(8,18,26,.13)';c.fillRect(0,start-2,768,3);
  if(p.net?.posts?.length){c.strokeStyle='#33434a';c.lineWidth=1;for(const a of p.net.posts){const x=(a+1)*384;c.beginPath();c.moveTo(x,start-wallH*.65);c.lineTo(x,start+2);c.stroke();}}
  return owner._bbgBackdrop={key,canvas,wallH,track:p.track||'#a08160'};
 }
 root.BbgBackstopLayout=Object.freeze({active,profile,wallSurface,paintWall,paintGallery,canvasView});
})(globalThis);
