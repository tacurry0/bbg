/* v352: deterministic, presentation-only starting lineup. Existing mascot art is never circular-cropped. */
(()=>{
'use strict';
const G=globalThis, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const styles=['cards','spotlight','field','scoreboard','catalog','slide','3d-team','3d-hero','3d-entrance','3d-defense'];
const fieldPoints={LF:[17,25],CF:[50,12],RF:[83,25],SS:[32,45],'2B':[68,45],'3B':[15,66],'1B':[85,66],P:[50,65],C:[50,89],DH:[83,89]};
const positions={P:['投','投','투'],C:['捕','捕','포'],'1B':['一','一','1루'],'2B':['二','二','2루'],'3B':['三','三','3루'],SS:['遊','游','유'],LF:['左','左','좌'],CF:['中','中','중'],RF:['右','右','우'],DH:['指','指定','DH']};
const fullPositions={P:['投手','投手','투수'],C:['捕手','捕手','포수'],'1B':['一塁手','一壘手','1루수'],'2B':['二塁手','二壘手','2루수'],'3B':['三塁手','三壘手','3루수'],SS:['遊撃手','游擊手','유격수'],LF:['左翼手','左外野手','좌익수'],CF:['中堅手','中外野手','중견수'],RF:['右翼手','右外野手','우익수'],DH:['指名打者','指定打擊','지명타자']};
const mapPoints={LF:[37,48],CF:[100,23],RF:[163,48],SS:[68,83],'2B':[132,83],'3B':[41,111],'1B':[159,111],P:[100,112],C:[100,150],DH:[174,150]};
const boards=new WeakMap(), portraits=new WeakMap(),PORTRAIT_SIZE=512;
const locale=lang=>/^zh/i.test(lang||'')?1:/^ko/i.test(lang||'')?2:0;
const word=(lang,ja,tw,ko)=>[ja,tw,ko][locale(lang)];
const posLabel=(pos,lang)=>positions[pos]?.[locale(lang)]||pos||'—';
const fullPos=(pos,lang)=>fullPositions[pos]?.[locale(lang)]||pos||'—';
function positionMap(lang){
 const map=el('div','nbsl-position-map');
 map.setAttribute('role','img');
 const dots=Object.entries(mapPoints).map(([pos,[x,y]])=>'<g class="nbsl-map-dot" data-pos="'+pos+'" transform="translate('+x+' '+y+')">'+(pos==='DH'?'<rect x="-14" y="-9" width="28" height="18" rx="4"/>':'<circle r="10"/>')+'<text x="0" y=".5" dominant-baseline="central" text-anchor="middle">'+pos+'</text></g>').join('');
 map.innerHTML='<svg viewBox="0 0 200 172" aria-hidden="true"><defs><pattern id="nbsl-position-mow" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="22" height="22" fill="#245641"/><rect width="11" height="22" fill="#2c664d"/></pattern></defs><path d="M100 142 5 48 Q100 -40 195 48Z" fill="url(#nbsl-position-mow)" stroke="#98c5a4" stroke-width="1.2"/><path d="M100 142 45 94 100 43 155 94Z" fill="#ac895b"/><path d="M100 130 57 94 100 55 143 94Z" fill="#316f50"/><circle cx="100" cy="105" r="9" fill="#c49c68"/><path d="M100 142 5 48 M100 142 195 48" stroke="#f2eed6" stroke-width="1.5" fill="none"/><path d="M100 42 104 46 100 50 96 46Z M45 90 49 94 45 98 41 94Z M155 90 159 94 155 98 151 94Z M96 139H104V143L100 147 96 143Z" fill="#fff8df"/><path d="M22 52 Q100 -20 178 52" stroke="#c3e3c8" opacity=".5" fill="none"/><path d="M153 135H196" stroke="#9ac0a8" stroke-dasharray="3 3"/>'+dots+'</svg>';
 return map;
}
const color=(x,fallback='#3469a0')=>/^#[\da-f]{3,8}$/i.test(x||'')?x:fallback;
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function selection(frame){
 const progress=clamp(Number(frame?.progress)||0,0,1),explicit=frame?.lineupSide==='home'||frame?.lineupSide==='away',side=explicit?frame.lineupSide:progress<.5?'away':'home';
 const elapsed=explicit?progress:clamp(progress*2-(side==='home'?1:0),0,1);
 let style=styles[Number.isInteger(frame?.lineupStyle)?((frame.lineupStyle%styles.length)+styles.length)%styles.length:hash(frame?.seed)%styles.length];
 // Even in the individual style preview, away never enters from a dugout.
 if(style==='3d-entrance'&&side==='away')style='3d-defense';
 return {style,side,elapsed,role:frame?.lineupRole||''};
}
// Distinct shot grammars: pair portrait, solo hero, continuous bench entry and solo defense.
const shotTypes=Object.freeze({'3d-team':'pair-portrait','3d-hero':'solo-hero','3d-entrance':'tracking-entry','3d-defense':'position-feature'});
function groupCount(sel,rows){
 if(sel.style==='3d-entrance')return (rows?rows.length:10)+2;
 if(sel.style==='3d-defense'&&sel.role==='defense')return (rows?rows.length:9)+1;
 const count=['3d-hero','3d-defense','spotlight','slide'].includes(sel.style)?10:['3d-team','catalog'].includes(sel.style)?5:4;
 return rows?Math.max(1,Math.min(rows.length,count)):count;
}
function groupBounds(sel,rows){
 const n=groupCount(sel,rows);
 // Hold the two team shots long enough to establish the entrance/field.
 let weights=Array(n).fill(1);
 if(sel.role==='defense'&&sel.style==='3d-entrance'&&n>2)weights=[5,...Array(n-2).fill(20/(n-2)),3];
 else if(sel.role==='defense'&&sel.style==='3d-defense'&&n>1)weights=[...Array(n-1).fill(20/(n-1)),3];
 const total=weights.reduce((a,b)=>a+b,0);let at=0;
 return weights.map(w=>{const start=at/total;at+=w;return [start,at/total];});
}
function groupFor(sel,rows){const b=groupBounds(sel,rows),i=b.findIndex(q=>sel.elapsed<q[1]);return i<0?b.length-1:i;}
function groupProgress(sel,rows){const b=groupBounds(sel,rows)[groupFor(sel,rows)];return clamp((sel.elapsed-b[0])/Math.max(1e-9,b[1]-b[0]),0,1);}
function entryOverview(sel,rows){
 const cut=groupFor(sel,rows);
 if(sel.style==='3d-defense'&&sel.role==='defense')return cut===rows.length?'field-ready':'';
 if(sel.style!=='3d-entrance')return '';
 return cut===0?'departure':cut===rows.length+1?'arrival':'';
}
function membersFor(rows,sel){
 const n=groupCount(sel,rows),group=groupFor(sel,rows),ids=rows.map((_,i)=>i);
 if(sel.style==='3d-entrance'){
  const overview=entryOverview(sel,rows);
  return overview==='departure'?ids.slice(0,Math.min(5,ids.length)):overview==='arrival'?ids:[group-1].filter(i=>i>=0&&i<rows.length);
 }
 if(sel.style==='3d-defense'){
  const order=['P','C','3B','SS','2B','1B','LF','CF','RF','DH'],rank=i=>{const p=order.indexOf(rows[i].pos);return p<0?order.length:p;};
  ids.sort((a,b)=>rank(a)-rank(b)||a-b);
  if(sel.role==='defense')return entryOverview(sel,rows)==='field-ready'?ids:ids.slice(group,group+1);
 }
 return ids.slice(Math.floor(group*ids.length/n),Math.floor((group+1)*ids.length/n));
}
function presentationKey(frame,rows){
 const sel=selection(frame);return [frame?.seed,frame?.index,sel.style,sel.side,sel.style.startsWith('3d-')?groupFor(sel,rows):'all'].join('/');
}
// Pack using measured asymmetric bounds, not a guessed character width.
function packWidths(widths,gap,center=0){
 if(!widths.length)return [];
 const safe=widths.map(w=>({left:Math.max(0,w.left),right:Math.max(0,w.right)})),total=safe.reduce((n,w)=>n+w.left+w.right,0)+Math.max(0,safe.length-1)*gap;
 let x=center-total/2;
 return safe.map(w=>{const p=x+w.left;x+=w.left+w.right+gap;return p;});
}
function rectGap(rects){
 let gap=Infinity;
 for(let i=0;i<rects.length;i++)for(let j=0;j<i;j++){
  const a=rects[i],b=rects[j];
  gap=Math.min(gap,Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom));
 }
 return gap;
}
// Local stadium coordinates are shared with the actual dugout models. The
// visible route begins on the field-facing edge, never inside the solid roof/wall.
function entryRoute(park={},side='home',large=false){
 const sign=side==='home'?1:-1,s=park.customSpec;
 let lateral=21.8,depth=10.6,a=Math.PI/4;
 if(s){const offset=Math.min(s.dugoutOffset??17,(s.foulWidth??28)-.7);lateral=(17+offset)/Math.SQRT2;depth=(17-offset)/Math.SQRT2;}
 else if(park.pro){lateral=44;depth=15;a=.76;}
 else if(['harbor','river','toyama'].includes(park.id)){lateral={harbor:47,river:46,toyama:50}[park.id];depth=park.id==='toyama'?17:18;a=.76;}
 else if(['night','brick','sky','dome','tokyo-dome','taipei-dome','taoyuan'].includes(park.id)){lateral=29;depth=14;a=.76;}
 const dx=-sign*Math.cos(a),dz=Math.sin(a),clearance=large?4.9:3.6;
 const from=[sign*lateral+dx*clearance,depth+dz*clearance],distance=6.8;
 return {sign,dx,dz,from,to:[from[0]+dx*distance,from[1]+dz*distance]};
}
function entryFormation(rows,sel,large,still,positions,park){
 const visible=membersFor(rows,sel),overview=entryOverview(sel,rows),progress=still?.55:groupProgress(sel,rows),route=entryRoute(park,sel.side,large),{dx,dz,sign}=route;
 const spacing=large?5.1:3.4,lerp=(a,b,k)=>a+(b-a)*k;
 return visible.map((i,j)=>{
  const row=rows[i];let from=route.from,to=route.to,k=Math.min(1,progress/.82),run=!still&&progress<.82;
  if(overview==='departure'){
   // A single establishing shot: lead runners ahead, trailing players follow.
   const lead=(visible.length-1-j)*spacing;
   from=[route.from[0]+dx*lead,route.from[1]+dz*lead];
   to=[from[0]+dx*2.8,from[1]+dz*2.8];k=progress;run=!still;
  }else if(overview==='arrival'){
   const target=positions.find(p=>p[0]===row.pos);
   if(sel.side==='home'&&target){
    // Home team takes the field; away team remains on its own foul side.
    const scale=sel.role==='defense'?1:target[2]>40?.78:1;
    to=[target[1]*scale,target[2]*scale];
    const length=Math.max(1,Math.hypot(to[0],to[1]-9)),back=Math.min(3.5,length*.18);
    from=[to[0]-to[0]/length*back,to[1]-(to[1]-9)/length*back];
   }else if(sel.side==='home'){
    from=[sign*17,1];to=[sign*19,0];
   }else{
    const along=(j%5-2)*spacing,rank=Math.floor(j/5);
    const x=route.to[0]+dx*(rank*spacing+2)+sign*dz*along,z=route.to[1]+dz*(rank*spacing+2)+Math.abs(dx)*along;
    from=[x+dx*1.7,z+dz*1.7];to=[x,z];
   }
   k=progress;run=!still&&progress<.92;
  }else{k=k*(2-k);}
  const x=lerp(from[0],to[0],k),z=lerp(from[1],to[1],k),angle=Math.atan2(to[0]-from[0],to[1]-from[1]);
  return {row,i,x,z,run,angle,progress,anchorX:route.from[0],entry:{overview,from,to,dx:Math.sin(angle),dz:Math.cos(angle)}};
 });
}
function formation(rows,sel,portrait,large,still=false,positions=[],park={}){
 if(sel.style==='3d-entrance')return entryFormation(rows,sel,large,still,positions,park);
 const group=groupFor(sel,rows),visible=membersFor(rows,sel),n=visible.length,progress=still?.62:groupProgress(sel,rows),sign=group%2?1:-1;
 const defense=sel.style==='3d-defense',hero=sel.style==='3d-hero';
 const spacing=large?3.7:2.4;
 return visible.map((i,j)=>{
  const row=rows[i],center=j-(n-1)/2,position=defense?positions.find(p=>p[0]===row.pos):null;
  const anchorX=defense?(position?.[1]??-7):0;
  const anchorZ=defense?(position?.[2]??11):hero?20:25;
  const x=defense?anchorX:anchorX+center*spacing,z=anchorZ;
  // The stadium scene mirrors Z: the world-space +Z camera sees local -Z.
  const angle=Math.PI+(hero?sign*.35:defense?sign*.15:center*.09);
  const overview=entryOverview(sel,rows),entry=overview==='field-ready'?{overview,from:[x,z],to:[x,z],dx:0,dz:1}:null;
  return {row,i,x,z,run:false,angle,progress,anchorX,entry};
 });
}
// Follow actual projected feet; keep adjacent labels disjoint.
function labelLayout(tags,width,height,labelHeight){
 if(!tags.length||width<=0||height<=0)return [];
 const sorted=tags.filter(t=>Number.isFinite(t.x+t.y)&&Number.isInteger(t.i)).slice().sort((a,b)=>a.x-b.x),n=sorted.length;
 if(!n)return [];
 const card=Math.min(n===1?420:340,(width-8-(n-1)*5)/n),gap=card+5,half=card/2+4;
 if(card<=0)return [];
 const centers=sorted.map(t=>clamp(t.x*width,half,width-half));
 for(let i=1;i<n;i++)centers[i]=Math.max(centers[i],centers[i-1]+gap);
 if(centers[n-1]>width-half){centers[n-1]=width-half;for(let i=n-2;i>=0;i--)centers[i]=Math.min(centers[i],centers[i+1]-gap);}
 return sorted.map((t,i)=>({i:t.i,x:centers[i]/width*100,y:clamp(t.y*height+4,0,Math.max(0,height-labelHeight-3))/height*100,width:card/width*100}));
}
function previewSeed(game,style){
 const n=Number(style);
 if(!Number.isInteger(n)||n<0||n>=styles.length)throw Error('Invalid lineup style');
 for(let i=0;i<2048;i++){
  const conditionSeed='lineup-preview-'+n+'-'+i;
  if(G.NightIntro.previewPlan({conditionSeed,park:game.park,teams:game.teams}).lineupStyle===n)return conditionSeed;
 }
 throw Error('Lineup preview seed unavailable');
}
function roster(g,side,role=''){
 const order=(g?.lineups?.[side]||[]).slice(0,9).filter(Boolean).map((player,i)=>({player,order:i+1,pos:player.fieldPos||player.pos||''}));
 if(role==='attack')return order;
 const starter=g?.introStarter?.(side);
 if(role==='defense'){
  const field=order.filter(r=>r.pos!=='DH'&&r.pos!=='P');
  const pitcher=order.find(r=>r.pos==='P');
  if(starter||pitcher)field.push({player:starter||pitcher.player,order:pitcher?.order||0,pos:'P'});
  // Only the nine actual field positions belong in a defensive shot.
  const valid=new Set(['P','C','1B','2B','3B','SS','LF','CF','RF']),seen=new Set();
  return field.filter(r=>valid.has(r.pos)&&!seen.has(r.pos)&&seen.add(r.pos));
 }
 if(starter&&!order.some(r=>r.pos==='P'))order.push({player:starter,order:0,pos:'P'});
 return order;
}
function scoreboardReveal(elapsed,count){
 const p=clamp(elapsed,0,1),n=Math.max(0,count);
 const visible=Math.min(n,Math.floor(p/.65*n)+1);
 return {visible,highlight:n?visible===n?0:visible-1:-1};
}
function appearance(g,side,p){
 const base=g.teams[side],draft=G.NightOnlineDraft;
 const club=(base.onlineDraft?draft?.appearance(base,p):G.NightDream?.appearance(base,p))||base;
 const wire=base.onlineDraft?draft?.uniform(base,p,side,g.uniformKits?.[side]):g.uniformKits?.[side];
 const c=color(club.color);
 const kit=G.NightUniforms?.resolvedKit(club,side,wire)||{shirt:side==='home'?'#f5f5f3':c,cap:c,visor:c,helmet:c,trim:c,letters:c,number:c,wordmark:club.short||club.name||'TEAM',capMark:club.mark||club.scoreMark||'N'};
 const model=club.customModel==='yosi'?'yosi-'+(club.yosiModels?.[p.no]||p.mascot||'rabbit'):club.customModel||'human';
 return {club,kit,model};
}
function oval(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function human(c,p,k,expr){
 // Same hairless chibi face proportions, uniform colors and skin palette as the match actor.
 const palette=['#d3a383','#ba896a','#e0ae8d','#b78367'],n=Math.abs(Number(p.no)||hash(p.id)),skin=palette[n%4],identity=hash(p.id??p.no);
 const sx=1+((identity%7)-3)*.012;
 c.save();c.translate(128,0);c.scale(sx,1);c.translate(-128,0);
 const shirt=color(k.shirt,'#f4f4ed'),cap=color(k.cap),visor=color(k.visor,cap);
 c.fillStyle=shirt;c.beginPath();c.moveTo(27,251);c.quadraticCurveTo(31,192,94,186);c.lineTo(162,186);c.quadraticCurveTo(225,192,229,251);c.closePath();c.fill();
 c.strokeStyle=color(k.trim,cap);c.lineWidth=7;c.beginPath();c.moveTo(91,187);c.lineTo(128,210);c.lineTo(165,187);c.moveTo(128,210);c.lineTo(128,252);c.stroke();
 oval(c,128,180,25,22,skin);oval(c,55,123,13,20,skin);oval(c,201,123,13,20,skin);
 const grad=c.createRadialGradient(99,96,12,128,125,90);grad.addColorStop(0,'#ffdfbd');grad.addColorStop(.42,skin);grad.addColorStop(1,skin);
 oval(c,128,120,74,73,grad);
 const crown=c.createLinearGradient(52,30,202,104);crown.addColorStop(0,cap);crown.addColorStop(.56,cap);crown.addColorStop(1,visor);c.fillStyle=crown;c.beginPath();c.moveTo(53,95);c.bezierCurveTo(48,26,82,16,128,16);c.bezierCurveTo(174,16,208,26,203,95);c.closePath();c.fill();
 oval(c,128,18,8,4,visor);oval(c,128,94,81,13,visor);
 c.font='900 29px Arial,sans-serif';c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='#15243b';c.lineWidth=3;const mark=String(k.capMark||'N').slice(0,4);c.strokeText(mark,128,67,64);c.fillText(mark,128,67,64);
 for(const x of [100,156]){
  oval(c,x+(x<128?-10:10),145,15,7,'#e6a08b');
  c.strokeStyle='#574237';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x-9,105);c.lineTo(x+9,104);c.stroke();
  if(expr==='blink'){c.strokeStyle='#25242c';c.beginPath();c.moveTo(x-10,123);c.quadraticCurveTo(x,129,x+10,123);c.stroke();}
  else{oval(c,x,123,12,15,'#25242c');oval(c,x-3,117,4,4.6,'#fffaf0');}
 }
 oval(c,128,140,5,4,'#b98066');c.strokeStyle='#70463f';c.lineWidth=4;c.beginPath();c.moveTo(118,155);c.quadraticCurveTo(128,165,138,155);c.stroke();
 c.fillStyle=color(k.letters,cap);c.font='italic 900 15px Arial';c.fillText(String(k.wordmark||'').slice(0,14),128,230,112);c.font='900 13px Arial';c.fillStyle=color(k.number,cap);c.fillText(String(p.no??''),128,246,60);
 c.restore();
}
function fitRect(sw,sh,dx,dy,dw,dh){
 const s=Math.min(dw/sw,dh/sh);return {x:dx+(dw-sw*s)/2,y:dy+(dh-sh*s)/2,w:sw*s,h:sh*s};
}
function alphaBounds(canvas){
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),w=canvas.width,h=canvas.height,d=ctx.getImageData(0,0,w,h).data;
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>12){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
 return r<l||b<t?[0,0,w,h]:[Math.max(0,l-3),Math.max(0,t-3),Math.min(w,r+4)-Math.max(0,l-3),Math.min(h,b+4)-Math.max(0,t-3)];
}
function drawPortrait(c,g,side,p,expr='neutral'){
 const {kit,model}=appearance(g,side,p),tmp=document.createElement('canvas');
 let sw=512,sh=512,draw;
 if(model==='momonga'&&G.NightMomongaFace){sw=sh=640;draw=ctx=>G.NightMomongaFace.drawBody(ctx,expr,kit,p.no);}
 else if(model.startsWith('yosi-')&&G.NightYosiFace){sw=sh=640;const type=model.slice(5);draw=ctx=>G.NightYosiFace.drawBody(ctx,G.NightYosiFace.types.includes(type)?type:'rabbit',expr);}
 else if(model==='mie'&&G.NightMieFace){draw=ctx=>G.NightMieFace.drawBody(ctx,expr,kit,p.no);}
 else if(model.startsWith('mochi')&&G.NightMochiFace){draw=ctx=>G.NightMochiFace.drawBody(ctx,expr,kit,p.no);}
 c.save();
 try{
  if(!draw){c.scale(PORTRAIT_SIZE/256,PORTRAIT_SIZE/256);human(c,p,kit,expr);return;}
  tmp.width=sw+32;tmp.height=sh+32;const ctx=tmp.getContext('2d',{willReadFrequently:true});ctx.translate(16,16);draw(ctx);
  const [x,y,w,h]=alphaBounds(tmp),d=fitRect(w,h,12,12,PORTRAIT_SIZE-24,PORTRAIT_SIZE-24);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(tmp,x,y,w,h,d.x,d.y,d.w,d.h);
 }finally{c.restore();}
}
function portrait(g,side,row,expr='neutral'){
 let cache=portraits.get(g);if(!cache){cache=new Map();portraits.set(g,cache);}
 const p=row.player,key=[side,p.id??p.no,row.pos,expr].join('/');
 let art=cache.get(key);
 if(!art){
  art=document.createElement('canvas');art.width=art.height=PORTRAIT_SIZE;const c=art.getContext('2d');
  try{drawPortrait(c,g,side,p,expr);}catch{c.clearRect(0,0,PORTRAIT_SIZE,PORTRAIT_SIZE);c.save();c.scale(2,2);human(c,p,appearance(g,side,p).kit,expr);c.restore();}
  cache.set(key,art);
 }
 const out=document.createElement('canvas');out.width=out.height=PORTRAIT_SIZE;out.className='nbsl-face';out.setAttribute('aria-hidden','true');out.getContext('2d').drawImage(art,0,0);return out;
}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;}
function append(parent,...children){parent.append(...children);return parent;}
function orderText(r,lang){return r.order?String(r.order).padStart(2,'0'):word(lang,'先発','先發','선발');}
function rowCard(g,side,r,lang,cls){
 const p=r.player,n=el('div','nbsl-card '+cls),info=el('div','nbsl-info');
 const top=el('span','nbsl-meta',(r.order?r.order+' · ':word(lang,'先発','先發','선발')+' · ')+posLabel(r.pos,lang));
 const name=el('strong','nbsl-name',p.name??'—');name.title=String(p.name??'');
 append(info,top,name,el('small','nbsl-num',p.no!=null?'#'+p.no:''));
 append(n,portrait(g,side,r),info);
 if(/grid-card|feature-card/.test(cls))append(n,el('span','nbsl-order-badge',orderText(r,lang)));
 return n;
}
function featureStats(p){
 const panel=el('div','nbsl-feature-stats'),stats=p.pos==='P'||p.pitches?[['VEL',p.speed,'km/h'],['CTL',p.control],['STA',p.stamina]]:[['CON',p.contact],['PWR',p.power],['SPD',p.speed]];
 for(const [label,v,unit] of stats.filter(q=>Number.isFinite(q[1]))){
  const row=el('div','nbsl-feature-stat'),bar=el('i','nbsl-stat-meter');bar.style.setProperty('--rating',clamp(v/100,0,1)*100+'%');
  append(row,el('b','',label),bar,el('span','',Math.round(v)+(unit?' '+unit:'')));if(unit)bar.hidden=true;panel.append(row);
 }
 return panel;
}
function makeBoard(g,sel,lang,rows){
 const {style,side,role}=sel,club=g.teams[side],board=el('div','nbsl nbsl-'+style);
 if(role)board.dataset.lineupRole=role;
 const titles={cards:'STARTING LINEUP',spotlight:'PLAYER SPOTLIGHT',field:'STARTING DEFENSE',scoreboard:'BALLPARK VISION',catalog:'PLAYER CARDS',slide:'LINEUP PARADE','3d-team':'TEAM PORTRAIT','3d-hero':'PLAYER FOCUS','3d-entrance':'PLAYER ENTRANCE','3d-defense':'ON THE FIELD'};
 board.style.setProperty('--nbsl-club',color(club.color));board.style.setProperty('--nbsl-accent',color(club.accent,'#d5eaff'));
 const header=el('header','nbsl-header'),title=el('div','nbsl-title'),name=el('strong','nbsl-team',club.name),mark=el('span','nbsl-side',side==='away'?word(lang,'先攻','先攻','원정'):word(lang,'後攻','後攻','홈'));
 append(title,el('small','',role==='attack'?'BALLPARK VISION · '+word(lang,'攻撃','進攻','공격'):titles[style]||'STARTING LINEUP'),name);
 if(role)mark.textContent+=' · '+(role==='attack'?word(lang,'攻撃','進攻','공격'):word(lang,'守備','守備','수비'));
 if(club.logo){const logo=el('img','nbsl-logo');logo.src=club.logo;logo.alt='';header.append(logo);}
 append(header,title,mark);board.append(header);
 const main=el('div','nbsl-main');board.append(main);
 const starter=rows.find(r=>!r.order&&r.pos==='P'),batters=rows.filter(r=>r.order);
 const result={board,main,rows,hero:null,active:-1,expression:''};
 board.dataset.direction=shotTypes[style]||style;
 if(style==='cards'){
  const grid=el('div','nbsl-grid');batters.forEach((r,i)=>{const card=rowCard(g,side,r,lang,'nbsl-grid-card');card.style.setProperty('--nbsl-order',String(i));grid.append(card);});
  main.append(grid);if(starter)main.append(rowCard(g,side,starter,lang,'nbsl-starter'));
 }else if(style==='scoreboard'){
  const grid=el('div','nbsl-led-grid');rows.forEach(r=>grid.append(rowCard(g,side,r,lang,'nbsl-led-card')));main.append(grid);if(role==='attack')result.attackGrid=grid;
 }else if(style==='catalog'||style==='slide'){
  const deck=el('div','nbsl-feature-deck');rows.forEach((r,i)=>{const card=rowCard(g,side,r,lang,'nbsl-feature-card');card.dataset.row=String(i);
   if(style==='catalog')card.querySelector('.nbsl-info').append(featureStats(r.player));deck.append(card);});
  main.append(deck);result.deck=deck;
 }else if(style==='spotlight'){
  const hero=el('div','nbsl-hero'),list=el('div','nbsl-list');rows.forEach(r=>list.append(rowCard(g,side,r,lang,'nbsl-list-card')));append(main,hero,list);result.hero=hero;result.list=list;
 }else if(style.startsWith('3d-')){
  board.classList.add('nbsl-3d');
  const stack=el('div','nbsl-model-stack'),window=el('div','nbsl-model-window'),fallback=el('div','nbsl-model-fallback'),names=el('div','nbsl-3d-names');
  fallback.setAttribute('aria-hidden','true');
  rows.forEach((r,i)=>{
   const cell=el('div','nbsl-fallback-cell');cell.dataset.row=String(i);append(cell,portrait(g,side,r));fallback.append(cell);
   const n=el('div','nbsl-3d-name');n.dataset.row=String(i);
   const meta=el('small','',orderText(r,lang)+' · '+posLabel(r.pos,lang)),label=el('strong','',r.player.name??'—');label.title=String(r.player.name??'');
   append(n,meta,label,el('b','nbsl-3d-number',r.player.no==null?'—':'#'+r.player.no));names.append(n);
  });
  append(window,fallback);append(stack,window,names);
  if(style==='3d-hero'||style==='3d-defense'){
   const panel=el('aside','nbsl-shot-panel'),kicker=el('small','nbsl-shot-kicker',style==='3d-hero'?word(lang,'PLAYER PROFILE','球員介紹','선수 소개'):word(lang,'守備位置','守備位置','수비 위치')),visual=el('div','nbsl-shot-visual'),caption=el('strong','nbsl-shot-caption'),meta=el('span','nbsl-shot-meta');
   if(style==='3d-defense'){
    const map=positionMap(lang);visual.append(map);result.positionMap=map;
   }else{result.jersey=el('strong','nbsl-shot-jersey');visual.append(result.jersey);}
   append(panel,kicker,visual,caption,meta);main.append(panel);result.shotCaption=caption;result.shotMeta=meta;
  }
  if(style==='3d-entrance'||style==='3d-defense'&&role==='defense'){
   if(style==='3d-entrance'){
    const rail=el('div','nbsl-entry-rail'),fill=el('i',''),railLabel=el('span','','PLAYER ENTRY');
    append(rail,railLabel,fill,el('b','','››'));window.append(rail);result.entryRail=rail;result.entryRailLabel=railLabel;
   }
   const summary=el('div','nbsl-3d-name nbsl-entry-summary'),caption=el('strong',''),sub=el('small',''),count=el('b','nbsl-3d-number');
   append(summary,sub,caption,count);names.append(summary);result.entrySummary=summary;result.entryCaption=caption;result.entrySub=sub;result.entryCount=count;
  }
  main.append(stack);result.names=names;result.fallback=fallback;result.window=window;
 }else{
  const diamond=el('div','nbsl-diamond'),svg=el('div','nbsl-field-art');
  svg.innerHTML='<svg viewBox="0 0 300 230" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="nbsl-mow" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="24" height="24" fill="#326950"/><rect width="12" height="24" fill="#285b46"/></pattern><linearGradient id="nbsl-dirt" x2="0" y2="1"><stop stop-color="#c49f70"/><stop offset="1" stop-color="#957045"/></linearGradient></defs><path d="M150 222 5 64 Q150 -42 295 64 Z" fill="url(#nbsl-mow)" stroke="#b7d4bc" stroke-width="1.1"/><path d="M150 220 53 136 Q150 25 247 136 Z" fill="url(#nbsl-dirt)"/><path d="M150 201 87 133 150 72 213 133 Z" fill="#32634a" stroke="#f2e4cd" stroke-width="1.3"/><circle cx="150" cy="151" r="13" fill="#b99564" stroke="#dbc59e" stroke-width=".7"/><path d="M150 222 5 64 M150 222 295 64" fill="none" stroke="#f4eedc" stroke-width="1.5"/><path d="M150 75 154 79 150 83 146 79Z M88 129 92 133 88 137 84 133Z M212 129 216 133 212 137 208 133Z M146 200H154V204L150 208 146 204Z" fill="#fffaf1"/><path d="M24 71 Q150 -14 276 71" stroke="#dbe8d0" stroke-width="1" opacity=".5" fill="none"/></svg>';
  diamond.append(svg);main.append(diamond);
  const used=new Set();rows.forEach(r=>{const point=fieldPoints[r.pos];if(!point||used.has(r.pos))return;used.add(r.pos);const card=rowCard(g,side,r,lang,'nbsl-field-card');card.style.left=point[0]+'%';card.style.top=point[1]+'%';diamond.append(card);});
 }
 const footer=el('footer','nbsl-footer'),progress=el('span','nbsl-shot-progress');
 append(footer,el('span','',side==='away'?'AWAY ●  /  ○ HOME':'AWAY ○  /  ● HOME'),progress,el('span','nbsl-footer-title',role==='attack'?word(lang,'打順発表','打序公布','타순 발표'):role==='defense'?word(lang,'守備陣紹介','守備陣容','수비진 소개'):word(lang,'スターティングメンバー','先發球員','선발 명단')));
 board.append(footer);result.progress=progress;return result;
}
function mode(root,value){
 const layer=root.closest?.('.match-intro');
 if(layer&&layer.dataset.lineupMode!==value)layer.dataset.lineupMode=value;
}
function syncModels(root,readyKey){
 const s=boards.get(root);if(!s?.names||root.firstElementChild!==s.board)return false;
 const ready=!!readyKey&&readyKey===s.expectedKey;
 if(!ready){mode(root,'fallback');delete s.names.dataset.positioned;return false;}
 if(s.names.dataset.overview){s.names.dataset.positioned='true';mode(root,'live');return true;}
 let tags=[];try{tags=JSON.parse(root.closest('.game-stage')?.querySelector('#game-canvas')?.dataset.lineupTags||'[]');}catch{}
 const active=Array.from(s.names.children).filter(n=>n.classList.contains('nbsl-current')),rect=s.names.getBoundingClientRect();
 // Nameplates are in a dedicated lane below the 3D viewport, not on top of feet.
 const layout=labelLayout(tags.filter(t=>active.some(n=>Number(n.dataset.row)===t.i)),rect.width,rect.height,rect.height);
 if(layout.length!==active.length||!active.length){mode(root,'fallback');delete s.names.dataset.positioned;return false;}
 for(const q of layout){const node=s.names.children[q.i];node.style.setProperty('--nbsl-x',q.x.toFixed(2)+'%');node.style.setProperty('--nbsl-y','0px');node.style.setProperty('--nbsl-w',q.width.toFixed(2)+'%');}
 s.names.dataset.positioned='true';mode(root,'live');return true;
}
function render(root,g,frame,lang){
 const sel=selection(frame);let s=boards.get(root);
 if(!s||s.game!==g||s.style!==sel.style||s.side!==sel.side||s.role!==sel.role||s.lang!==lang||root.firstElementChild!==s.board){
  const rows=roster(g,sel.side,sel.role);
  s={...makeBoard(g,sel,lang,rows),game:g,style:sel.style,side:sel.side,role:sel.role,lang};
  boards.set(root,s);root.replaceChildren(s.board);
  mode(root,s.names?'fallback':'cards');
 }
 if(s.attackGrid){
  const still=G.matchMedia?.('(prefers-reduced-motion: reduce)').matches,view=scoreboardReveal(still?1:sel.elapsed,s.rows.length);
  Array.from(s.attackGrid.children).forEach((card,i)=>{card.classList.toggle('nbsl-led-revealed',i<view.visible);card.classList.toggle('nbsl-led-highlight',i===view.highlight);});
  s.progress.textContent=view.visible===s.rows.length?word(lang,'先頭打者','首位打者','선두 타자'):(view.visible+' / '+s.rows.length);
 }
 if(s.names||s.deck){
  if(s.names){const expected=presentationKey(frame,s.rows);if(s.expectedKey!==expected){s.expectedKey=expected;delete s.names.dataset.positioned;mode(root,'fallback');}}
  const index=groupFor(sel,s.rows);
  if(index!==s.active){
   s.active=index;const members=membersFor(s.rows,sel),active=new Set(members);
   for(const list of [s.names,s.fallback,s.deck].filter(Boolean)){
    list.style.setProperty('--nbsl-visible',String(members.length||1));Array.from(list.children).forEach((node,i)=>{node.classList.toggle('nbsl-current',active.has(i));node.style.order=String(members.indexOf(i));});
   }
   if(s.entrySummary){
    const overview=entryOverview(sel,s.rows),isWide=!!overview;
    if(isWide){s.names.dataset.overview=overview;s.fallback.dataset.overview=overview;s.board.dataset.overview=overview;}else{delete s.names.dataset.overview;delete s.fallback.dataset.overview;delete s.board.dataset.overview;}
    s.names.style.setProperty('--nbsl-visible','1');
    Array.from(s.names.children).slice(0,s.rows.length).forEach((node,i)=>node.classList.toggle('nbsl-current',!isWide&&active.has(i)));
    s.entrySummary.classList.toggle('nbsl-current',isWide);s.entrySummary.style.order='0';
    s.entryCaption.textContent=overview==='departure'?word(lang,'ベンチから入場','自休息區進場','더그아웃에서 입장'):overview==='field-ready'?word(lang,'守備位置についた選手たち','守備就位','수비 위치 완료'):sel.side==='home'?word(lang,'守備位置へ','前往守備位置','수비 위치로'):word(lang,'攻撃準備へ','準備進攻','공격 준비');
    s.entrySub.textContent=overview==='departure'?'TEAM ENTRY':'PLAY BALL';s.entryCount.textContent=String(s.rows.length);
    if(s.entryRailLabel)s.entryRailLabel.textContent=overview==='departure'?'TEAM ENTRY':overview==='arrival'?'PLAY BALL':word(lang,'選手入場','球員進場','선수 입장')+' '+index+'/'+s.rows.length;
   }
   s.progress.textContent=String(index+1).padStart(2,'0')+' / '+String(groupCount(sel,s.rows)).padStart(2,'0');
   if(s.shotCaption&&members.length){
    const r=s.rows[members[0]],p=r.player;
    if(s.jersey)s.jersey.textContent='#'+(p.no??'—');
    if(s.positionMap){
     for(const dot of s.positionMap.querySelectorAll('[data-pos]'))dot.classList.toggle('nbsl-map-active',dot.dataset.pos===r.pos);
     s.positionMap.setAttribute('aria-label',fullPos(r.pos,lang)+(r.pos==='DH'?' / '+word(lang,'守備位置なし','無守備位置','수비 위치 없음'):''));
    }
    s.shotCaption.textContent=sel.style==='3d-defense'?fullPos(r.pos,lang):r.order?word(lang,r.order+'番打者','第'+r.order+'棒',r.order+'번 타자'):word(lang,'先発投手','先發投手','선발 투수');
    s.shotMeta.textContent=sel.style==='3d-defense'?(r.pos==='DH'?word(lang,'守備位置なし','無守備位置','수비 위치 없음'):r.pos+'  /  '+String(p.name||'—')):fullPos(r.pos,lang);
   }
  }
 }
 if(s.entryRail)s.entryRail.style.setProperty('--entry-progress',(sel.elapsed*100).toFixed(1)+'%');
 if(s.hero&&s.rows.length){
  const index=Math.min(s.rows.length-1,Math.floor(sel.elapsed*s.rows.length)),r=s.rows[index];
  const blink=!(G.matchMedia?.('(prefers-reduced-motion: reduce)').matches)&&((sel.elapsed*s.rows.length)%1>.76)&&index%3===1,expr=blink?'blink':'neutral';
  if(index!==s.active){
   s.active=index;s.expression=expr;s.progress.textContent=String(index+1).padStart(2,'0')+' / '+String(s.rows.length).padStart(2,'0');
   for(let i=0;i<s.list.children.length;i++)s.list.children[i].classList.toggle('nbsl-current',i===index);
   const face=portrait(g,sel.side,r,expr),label=el('div','nbsl-hero-label');
   append(label,el('small','',r.order?r.order+' · '+posLabel(r.pos,lang):word(lang,'先発投手','先發投手','선발 투수')),el('strong','',r.player.name??'—'),el('span','',r.player.no!=null?'#'+r.player.no:''));
   s.hero.replaceChildren(face,label);
  }else if(expr!==s.expression){s.expression=expr;s.hero.firstElementChild.replaceWith(portrait(g,sel.side,r,expr));}
 }
}
function clear(root){const s=boards.get(root);if(s)portraits.delete(s.game);boards.delete(root);if(root.firstElementChild?.classList.contains('nbsl'))root.replaceChildren();const layer=root.closest?.('.match-intro');if(layer)delete layer.dataset.lineupMode;}
G.NightStartingLineup=Object.freeze({styles,selection,presentationKey,formation,groupCount,groupFor,groupProgress,membersFor,packWidths,rectGap,shotTypes,labelLayout,previewSeed,roster,fitRect,appearance,fieldPoints,mapPoints,fullPos,entryRoute,entryOverview,groupBounds,scoreboardReveal,render,syncModels,clear});
})();
