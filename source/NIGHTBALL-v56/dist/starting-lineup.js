/* v352: deterministic, presentation-only starting lineup. Existing mascot art is never circular-cropped. */
(()=>{
'use strict';
const G=globalThis, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const styles=['cards','spotlight','field','scoreboard','catalog','slide','3d-team','3d-hero','3d-entrance','3d-defense'];
const fieldPoints={LF:[16,27],CF:[50,12],RF:[84,27],SS:[31,45],'2B':[69,45],'3B':[13,65],'1B':[87,65],P:[50,65],C:[50,89],DH:[85,89]};
const positions={P:['投','投','투'],C:['捕','捕','포'],'1B':['一','一','1루'],'2B':['二','二','2루'],'3B':['三','三','3루'],SS:['遊','游','유'],LF:['左','左','좌'],CF:['中','中','중'],RF:['右','右','우'],DH:['指','指定','DH']};
const boards=new WeakMap(), portraits=new WeakMap();
const locale=lang=>/^zh/i.test(lang||'')?1:/^ko/i.test(lang||'')?2:0;
const word=(lang,ja,tw,ko)=>[ja,tw,ko][locale(lang)];
const posLabel=(pos,lang)=>positions[pos]?.[locale(lang)]||pos||'—';
const color=(x,fallback='#3469a0')=>/^#[\da-f]{3,8}$/i.test(x||'')?x:fallback;
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function selection(frame){
 const progress=clamp(Number(frame?.progress)||0,0,1),side=progress<.5?'away':'home';
 const elapsed=clamp(progress*2-(side==='home'?1:0),0,1);
 return {style:styles[Number.isInteger(frame?.lineupStyle)?((frame.lineupStyle%styles.length)+styles.length)%styles.length:hash(frame?.seed)%styles.length],side,elapsed};
}
// Introduce the whole roster in close, small-group shots, not a distant wide shot.
function groupCount(sel){return sel.style==='3d-hero'?4:3;}
function groupFor(sel){const n=groupCount(sel);return Math.min(n-1,Math.floor(sel.elapsed*n));}
function membersFor(rows,sel){
 const n=groupCount(sel),group=groupFor(sel),ids=rows.map((_,i)=>i);
 if(sel.style==='3d-defense'){
  const order=['P','C','3B','SS','2B','1B','LF','CF','RF','DH'],rank=i=>{const p=order.indexOf(rows[i].pos);return p<0?order.length:p;};
  ids.sort((a,b)=>rank(a)-rank(b)||a-b);
 }
 return ids.slice(Math.floor(group*ids.length/n),Math.floor((group+1)*ids.length/n));
}
function presentationKey(frame){
 const sel=selection(frame);return [frame?.seed,frame?.index,sel.style,sel.side,sel.style.startsWith('3d-')?groupFor(sel):'all'].join('/');
}
function formation(rows,sel,portrait,large,still=false){
 const group=groupFor(sel),spacing=large?2.45:1.68,visible=membersFor(rows,sel),n=visible.length,progress=clamp(sel.elapsed*groupCount(sel)-group,0,1);
 return visible.map((i,j)=>{
  const row=rows[i],cols=portrait?Math.min(2,n):n,line=Math.floor(j/cols),count=Math.min(cols,n-line*cols);
  const offset=portrait&&n>2?(line?.21:-.21)*spacing:0;
  let x=(j%cols-(count-1)/2)*spacing+offset,z=25+line*spacing*1.35,run=false;
  if(sel.style==='3d-defense')z+=Math.abs(j%cols-(count-1)/2)*.48;
  if(sel.style==='3d-entrance'&&!still){const k=clamp((progress-j*.04)/.75,0,1),p=k*k*(3-2*k);x-=(1-p)*.85;z-=(1-p)*.4;run=k<.99;}
  return {row,i,x,z,run};
 });
}
function previewSeed(game,style){
 const n=Number(style);
 if(!Number.isInteger(n)||n<0||n>=styles.length)throw Error('Invalid lineup style');
 for(let i=0;i<2048;i++){
  const conditionSeed='lineup-preview-'+n+'-'+i;
  if(G.NightIntro.plan({conditionSeed,park:game.park,teams:game.teams}).lineupStyle===n)return conditionSeed;
 }
 throw Error('Lineup preview seed unavailable');
}
function roster(g,side){
 const order=(g?.lineups?.[side]||[]).slice(0,9).filter(Boolean).map((player,i)=>({player,order:i+1,pos:player.fieldPos||player.pos||''}));
 const starter=g?.introStarter?.(side);
 if(starter&&!order.some(r=>r.pos==='P'))order.push({player:starter,order:0,pos:'P'});
 return order;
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
 c.fillStyle=cap;c.beginPath();c.moveTo(53,95);c.bezierCurveTo(48,26,82,16,128,16);c.bezierCurveTo(174,16,208,26,203,95);c.closePath();c.fill();
 oval(c,128,18,8,4,visor);oval(c,128,94,81,13,visor);
 c.font='900 29px Arial,sans-serif';c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='#15243b';c.lineWidth=3;const mark=String(k.capMark||'N').slice(0,4);c.strokeText(mark,128,67,64);c.fillText(mark,128,67,64);
 for(const x of [100,156]){
  oval(c,x+(x<128?-10:10),145,15,7,'#e6a08b');
  c.strokeStyle='#574237';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x-9,105);c.lineTo(x+9,104);c.stroke();
  if(expr==='blink'){c.strokeStyle='#25242c';c.beginPath();c.moveTo(x-10,123);c.quadraticCurveTo(x,129,x+10,123);c.stroke();}
  else{oval(c,x,123,12,15,'#25242c');oval(c,x-3,117,4,4.6,'#fffaf0');}
 }
 oval(c,128,140,5,4,'#b98066');c.strokeStyle='#70463f';c.lineWidth=4;c.beginPath();c.moveTo(118,155);c.quadraticCurveTo(128,165,138,155);c.stroke();
 c.fillStyle=color(k.letters,cap);c.font='italic 900 15px Arial';c.fillText(String(k.wordmark||'').slice(0,14),128,235,112);
 c.restore();
}
function fitRect(sw,sh,dx,dy,dw,dh){
 const s=Math.min(dw/sw,dh/sh);return {x:dx+(dw-sw*s)/2,y:dy+(dh-sh*s)/2,w:sw*s,h:sh*s};
}
function drawPortrait(c,g,side,p,expr='neutral'){
 const {kit,model}=appearance(g,side,p);
 const tmp=document.createElement('canvas');
 let sw=512,sh=512,bounds=[0,0,512,452],draw;
 if(model==='momonga'&&G.NightMomongaFace){sw=sh=640;bounds=[0,0,640,640];draw=ctx=>G.NightMomongaFace.drawBody(ctx,expr,kit,p.no);}
 else if(model.startsWith('yosi-')&&G.NightYosiFace){sw=sh=640;bounds=[0,0,640,505];const type=model.slice(5);draw=ctx=>G.NightYosiFace.drawBody(ctx,G.NightYosiFace.types.includes(type)?type:'rabbit',expr);}
 else if(model==='mie'&&G.NightMieFace){draw=ctx=>G.NightMieFace.drawBody(ctx,expr,kit,p.no);}
 else if(model.startsWith('mochi')&&G.NightMochiFace){draw=ctx=>G.NightMochiFace.drawBody(ctx,expr,kit,p.no);}
 if(!draw){human(c,p,kit,expr);return;}
 tmp.width=sw;tmp.height=sh;draw(tmp.getContext('2d'));
 const [x,y,w,h]=bounds,d=fitRect(w,h,7,7,242,242);
 c.drawImage(tmp,x,y,w,h,d.x,d.y,d.w,d.h);
}
function portrait(g,side,row,expr='neutral'){
 let cache=portraits.get(g);if(!cache){cache=new Map();portraits.set(g,cache);}
 const p=row.player,key=[side,p.id??p.no,row.pos,expr].join('/');
 let art=cache.get(key);
 if(!art){
  art=document.createElement('canvas');art.width=art.height=256;
  const c=art.getContext('2d');
  try{drawPortrait(c,g,side,p,expr);}catch{c.clearRect(0,0,256,256);human(c,p,appearance(g,side,p).kit,expr);}
  cache.set(key,art);
 }
 const out=document.createElement('canvas');out.width=out.height=256;out.className='nbsl-face';out.setAttribute('aria-hidden','true');out.getContext('2d').drawImage(art,0,0);return out;
}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;}
function append(parent,...children){parent.append(...children);return parent;}
function rowCard(g,side,r,lang,cls){
 const p=r.player,n=el('div','nbsl-card '+cls);
 const info=el('div','nbsl-info');
 const top=el('span','nbsl-meta',(r.order?r.order+' · ':word(lang,'先発','先發','선발')+' · ')+posLabel(r.pos,lang));
 const name=el('strong','nbsl-name',p.name??'—');name.title=String(p.name??'');
 append(info,top,name,el('small','nbsl-num',p.no!=null?'#'+p.no:''));
 append(n,portrait(g,side,r),info);return n;
}
function makeBoard(g,sel,lang,rows){
 const {style,side}=sel,club=g.teams[side],board=el('div','nbsl nbsl-'+style);
 board.style.setProperty('--nbsl-club',color(club.color));
 const header=el('header','nbsl-header'),title=el('div','nbsl-title'),name=el('strong','nbsl-team',club.name);
 const mark=el('span','nbsl-side',side==='away'?word(lang,'先攻','先攻','원정'):word(lang,'後攻','後攻','홈'));
 append(title,el('small','',style==='field'?'STARTING DEFENSE':'STARTING LINEUP'),name);
 if(club.logo){const logo=el('img','nbsl-logo');logo.src=club.logo;logo.alt='';header.append(logo);}
 append(header,title,mark);board.append(header);
 const main=el('div','nbsl-main');board.append(main);
 const starter=rows.find(r=>!r.order&&r.pos==='P'),batters=rows.filter(r=>r.order);
 const result={board,main,rows,hero:null,active:-1,expression:''};
 if(['cards','scoreboard','catalog'].includes(style)){
  if(style!=='cards')board.classList.add('nbsl-cards');
  const grid=el('div','nbsl-grid');
  batters.forEach((r,i)=>{const card=rowCard(g,side,r,lang,'nbsl-grid-card');card.style.setProperty('--nbsl-order',String(i));if(style==='catalog'){const p=r.player,values=[['CON',p.contact],['PWR',p.power],['SPD',p.speed]].filter(x=>Number.isFinite(x[1]));if(values.length)card.querySelector('.nbsl-info').append(el('small','nbsl-stat',values.map(x=>x[0]+' '+Math.round(x[1])).join(' · ')));}grid.append(card);});
  main.append(grid);
  if(starter)main.append(rowCard(g,side,starter,lang,'nbsl-starter'));
 }else if(style==='spotlight'||style==='slide'){
  if(style==='slide')board.classList.add('nbsl-spotlight');
  const hero=el('div','nbsl-hero'),list=el('div','nbsl-list');
  rows.forEach(r=>list.append(rowCard(g,side,r,lang,'nbsl-list-card')));
  append(main,hero,list);result.hero=hero;result.list=list;
 }else if(style.startsWith('3d-')){
  board.classList.add('nbsl-3d');
  const window=el('div','nbsl-model-window'),fallback=el('div','nbsl-model-fallback'),names=el('div','nbsl-3d-names');
  fallback.setAttribute('aria-hidden','true');
  rows.forEach(r=>{
   const cell=el('div','nbsl-fallback-cell');append(cell,portrait(g,side,r),el('small','',r.order||posLabel('P',lang)));fallback.append(cell);
   const n=el('div','nbsl-3d-name'),name=el('strong','',r.player.name??'—');name.title=String(r.player.name??'');append(n,el('small','',r.order?r.order+' '+posLabel(r.pos,lang):posLabel('P',lang)),name);names.append(n);
  });
  window.append(fallback);append(main,window,names);result.names=names;
 }else{
  const diamond=el('div','nbsl-diamond');
  const field=document.createElementNS('http://www.w3.org/2000/svg','svg');field.setAttribute('viewBox','0 0 300 230');field.setAttribute('preserveAspectRatio','none');field.setAttribute('aria-hidden','true');
  for(const [tag,attrs] of [['path',{d:'M150 222 5 64 Q150 -42 295 64 Z',fill:'#255a48',stroke:'#a6c9a5','stroke-width':'1'}],['path',{d:'M150 220 60 132 Q150 35 240 132 Z',fill:'#aa865e'}],['path',{d:'M150 201 87 133 150 72 213 133 Z',fill:'#316d52',stroke:'#e1d5ae','stroke-width':'1'}],['circle',{cx:'150',cy:'151',r:'12',fill:'#ac8864'}],['path',{d:'M150 222 5 64 M150 222 295 64',fill:'none',stroke:'#f4eedc','stroke-width':'1.2'}]]){
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);field.append(node);
  }
  diamond.append(field);main.append(diamond);
  const used=new Set();
  rows.forEach(r=>{const point=fieldPoints[r.pos];if(!point||used.has(r.pos))return;used.add(r.pos);const card=rowCard(g,side,r,lang,'nbsl-field-card');card.style.left=point[0]+'%';card.style.top=point[1]+'%';diamond.append(card);});
 }
 const footer=el('footer','nbsl-footer');append(footer,el('span','',side==='away'?'AWAY ●  /  ○ HOME':'AWAY ○  /  ● HOME'),el('span','',word(lang,'スターティングメンバー','先發球員','선발 명단')));board.append(footer);
 return result;
}
function mode(root,value){
 const layer=root.closest?.('.match-intro');
 if(layer&&layer.dataset.lineupMode!==value)layer.dataset.lineupMode=value;
}
function syncModels(root,readyKey){
 const s=boards.get(root);if(!s?.names||root.firstElementChild!==s.board)return false;
 const ready=!!readyKey&&readyKey===s.expectedKey;
 mode(root,ready?'live':'fallback');return ready;
}
function render(root,g,frame,lang){
 const sel=selection(frame);let s=boards.get(root);
 if(!s||s.game!==g||s.style!==sel.style||s.side!==sel.side||s.lang!==lang||root.firstElementChild!==s.board){
  const rows=roster(g,sel.side);
  s={...makeBoard(g,sel,lang,rows),game:g,style:sel.style,side:sel.side,lang};
  boards.set(root,s);root.replaceChildren(s.board);
  mode(root,s.names?'fallback':'cards');
 }
 if(s.names){
  const expected=presentationKey(frame);
  if(s.expectedKey!==expected){s.expectedKey=expected;mode(root,'fallback');}
  const index=groupFor(sel);
  if(index!==s.active){
   s.active=index;const members=new Set(membersFor(s.rows,sel));
   Array.from(s.names.children).forEach((node,i)=>node.classList.toggle('nbsl-current',members.has(i)));
  }
 }
 if(s.hero&&s.rows.length){
  const index=Math.min(s.rows.length-1,Math.floor(sel.elapsed*s.rows.length)),r=s.rows[index];
  const blink=!(G.matchMedia?.('(prefers-reduced-motion: reduce)').matches)&&((sel.elapsed*s.rows.length)%1>.76)&&index%3===1,expr=blink?'blink':'neutral';
  if(index!==s.active){
   s.active=index;s.expression=expr;
   for(let i=0;i<s.list.children.length;i++)s.list.children[i].classList.toggle('nbsl-current',i===index);
   const face=portrait(g,sel.side,r,expr),label=el('div','nbsl-hero-label');
   append(label,el('small','',r.order?r.order+' · '+posLabel(r.pos,lang):word(lang,'先発投手','先發投手','선발 투수')),el('strong','',r.player.name??'—'),el('span','',r.player.no!=null?'#'+r.player.no:''));
   s.hero.replaceChildren(face,label);
  }else if(expr!==s.expression){s.expression=expr;s.hero.firstElementChild.replaceWith(portrait(g,sel.side,r,expr));}
 }
}
function clear(root){const s=boards.get(root);if(s)portraits.delete(s.game);boards.delete(root);if(root.firstElementChild?.classList.contains('nbsl'))root.replaceChildren();const layer=root.closest?.('.match-intro');if(layer)delete layer.dataset.lineupMode;}
G.NightStartingLineup=Object.freeze({styles,selection,presentationKey,formation,groupCount,groupFor,membersFor,previewSeed,roster,fitRect,appearance,fieldPoints,render,syncModels,clear});
})();
