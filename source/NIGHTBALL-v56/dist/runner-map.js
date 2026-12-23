// One shared runner state drives the field model, mini diamond and swipe input.
export const MAP_BASES=[[100,180],[180,100],[100,20],[20,100],[100,180]];
const mapBases=g=>{const e=g?.variety?.effects,p=e?.far?[[73,180],[192,61],[73,61],[14,120],[73,180]]:MAP_BASES;return e?.reverse?[p[0],p[3],p[2],p[1],p[4]]:p;};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const setMapAttribute=(el,name,value)=>{if(name==='aria-label')value=globalThis.NightI18n?.text(value)??value;if(el&&el.getAttribute?.(name)!==value)el.setAttribute(name,value);};
export function runnerMapState(g){
 if(!g?.field||!['field','result'].includes(g.phase)||g.field.foul)return [];
 const coords=mapBases(g);
 const raw=g.field.manual?.selection,selected=new Set(g.selectedRunnerIds?.()??(Array.isArray(raw)?raw:raw==null?[]:[raw]));
 return g.field.runners.filter(r=>!r.out&&!r.scored&&(r.progress<3.999999||r.needsTag)).map(r=>{
  const progress=clamp(r.progress,0,4),leg=Math.min(3,Math.floor(progress)),u=progress-leg;
  const x=coords[leg][0]+(coords[leg+1][0]-coords[leg][0])*u,y=coords[leg][1]+(coords[leg+1][1]-coords[leg][1])*u;
  const pending=g.pendingRunnerCommand?.(r.id),delta=(pending??r.target??r.command??progress)-progress,moving=pending!=null?Math.abs(delta)>.001:!!r.running;
  const next=delta>0?Math.min(4,Math.floor(progress+.000001)+1):Math.max(0,Math.ceil(progress-.000001)-1);
  const angle=moving?Math.atan2(coords[next][1]-y,coords[next][0]-x)*180/Math.PI+90:0;
  const name=g.lineups[g.side].find(p=>p.id===r.id)?.name||(r.batter?'打者':r.start+'塁走者');
  return {id:r.id,x,y,progress,moving,returning:delta<-.001,tag:!!r.needsTag,reading:!!r.readingFly,controllable:g.canControlRunner?.(r.id)??true,own:g.career?.playerId===r.id,waiting:!!r.waiting,blocked:!!r.blocked,angle,name,selected:selected.has(r.id),destination:next,coords};
 });
}
export function swipeDestination(marker,dx,dy){
 if(Math.hypot(dx,dy)<24)return null;
 const p=marker.progress,at=Math.abs(p-Math.round(p))<.000001;
 const candidates=[at?Math.round(p)+1:Math.ceil(p),at?Math.round(p)-1:Math.floor(p)].filter(n=>n>=1&&n<=4);
 const length=Math.hypot(dx,dy);
 const scored=candidates.map(base=>{const [x,y]=(marker.coords||MAP_BASES)[base],vx=x-marker.x,vy=y-marker.y,n=Math.hypot(vx,vy);return {base,alignment:n?(dx*vx+dy*vy)/(length*n):-1};}).sort((a,b)=>b.alignment-a.alignment);
 return scored[0]?.alignment>.55?scored[0].base:null;
}
// Project the real ball onto the same base geometry. A deep ball is
// pinned to the edge along its bearing rather than hidden off the map.
export function fieldMapPoint(point,bases,coords=MAP_BASES){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
 bases=bases||[{x:0,y:0},{x:19.4,y:19.4},{x:0,y:38.8},{x:-19.4,y:19.4}];
 const o=bases[0],a=bases[1],b=bases[3],dx=point.x-o.x,dy=point.y-o.y;
 const ax=a.x-o.x,ay=a.y-o.y,bx=b.x-o.x,by=b.y-o.y,det=ax*by-ay*bx;
 if(Math.abs(det)<.001)return null;
 const u=(dx*by-dy*bx)/det,v=(ax*dy-ay*dx)/det;
 const x=coords[0][0]+u*(coords[1][0]-coords[0][0])+v*(coords[3][0]-coords[0][0]);
 const y=coords[0][1]+u*(coords[1][1]-coords[0][1])+v*(coords[3][1]-coords[0][1]);
 const sx=x-100,sy=y-100,q=Math.min(1,94/Math.max(1,Math.abs(sx)),94/Math.max(1,Math.abs(sy)));
 return {x:100+sx*q,y:100+sy*q,edge:q<1};
}
export function renderRunnerMap(el,g,allowDefense=true){
 const visible=!!g.field&&['field','result'].includes(g.phase)&&!g.field.foul&&!g.derby;
 if(el.hidden!==!visible)el.hidden=!visible;if(!visible)return;
 const defense=!!(allowDefense&&g.canDirectDefense),interactive=defense||g.manualPlay&&!g.paused;
 el.classList.toggle('interactive',interactive);el.classList.toggle('defense-map',defense);setMapAttribute(el,'role',interactive?'group':'img');
 const coords=mapBases(g),geometry=JSON.stringify(coords);if((el.dataset?.geometry??el._geometry)!==geometry||!el.querySelector('svg')){if(el.dataset)el.dataset.geometry=geometry;el._geometry=geometry;el._markers=null;el.innerHTML=`<svg viewBox="-12 -12 224 224"><defs><linearGradient id="run-turf" x2="0" y2="1"><stop stop-color="#294738"/><stop offset="1" stop-color="#1c342d"/></linearGradient><linearGradient id="run-frame" x2="1" y2="1"><stop stop-color="#57756b"/><stop offset=".5" stop-color="#243c3b"/><stop offset="1" stop-color="#465f59"/></linearGradient></defs><path d="M100 3 197 100 100 197 3 100Z" fill="url(#run-frame)" stroke="#182b2b" stroke-width="3" stroke-linejoin="round"/><path d="M100 14 186 100 100 186 14 100Z" fill="url(#run-turf)" stroke="#8ba39a" stroke-width="2"/><path d="${'M'+coords.slice(0,4).map(p=>p.join(' ')).join(' L')+'Z'}" fill="none" stroke="#334e46" stroke-width="8"/><path d="${'M'+coords.slice(0,4).map(p=>p.join(' ')).join(' L')+'Z'}" fill="none" stroke="#b4c9b6" stroke-width="2.3"/>${coords.slice(0,4).map(([x,y],i)=>i===0?`<path d="M${x-8} ${y-7}h16v9l-8 6-8-6Z" fill="#efffff" stroke="#617870" stroke-width="2"/>`:`<path d="M${x} ${y-11}l11 11-11 11-11-11Z" fill="#efffff" stroke="#617870" stroke-width="2"/>`).join('')}<g class="runner-map-guide"></g><g class="runner-map-flight" pointer-events="none"><path stroke="#a5eaff" stroke-width="2" stroke-dasharray="4 4" opacity=".70" fill="none"/><circle r="6" fill="#fff" stroke="#2e9cc8" stroke-width="2.5"/></g><g class="runner-map-markers"></g></svg>`;}
 // Actual base buttons provide large, independent touch targets while the
 // original SVG keeps the moving runners visible.
 let controls=el.querySelector('.defense-bases');
 if(defense&&!controls){
  controls=document.createElement('div');controls.className='defense-bases';
  controls.innerHTML=[1,2,3,4].map(base=>{
   const [x,y]=coords[base];return `<button type="button" data-defense-base="${base}" aria-label="${['','一塁','二塁','三塁','本塁'][base]}" aria-pressed="false" style="left:${(x+12)/224*100}%;top:${(y+12)/224*100}%"><span>${base===4?'H':base}</span></button>`;
  }).join('')+`<button type="button" class="relay-button" data-defense-base="relay" aria-label="中継" aria-pressed="false" style="left:${((g.variety?.effects?.far?172:184)+12)/224*100}%;top:${((g.variety?.effects?.far?-1:5)+12)/224*100}%"><span>中継</span></button><button type="button" class="catch-move" data-catch-move hidden></button>`;el.append(controls);
 }
 if(controls){
  if(controls.hidden!==!defense)controls.hidden=!defense;
  const m=g.field.manual,preview=g._defensePreview;
  const queued=preview?.field===g.field&&preview.until>performance.now()?preview.base:m?.defenseTarget;
  const move=controls.querySelector?.('[data-catch-move]'),kind=defense&&g.catchOption;
  if(move){
   move.hidden=!kind;
   if(kind&&move.dataset.catchMove!==kind){
    move.dataset.catchMove=kind;move.textContent=kind==='robbery'?'ジャンプ':'ダイブ';
   }
   if(kind){const p=g.field.fielders[g.field.chaser],b=g.field.ball;
    move.classList.toggle('in-reach',kind==='dive'||!!p&&Math.hypot(p.x-b.x,p.y-b.y)<7&&b.z<(kind==='robbery'?7:3.5));}
  }
  for(const b of controls.querySelectorAll('[data-defense-base]')){
   const base=b.dataset.defenseBase==='relay'?'relay':Number(b.dataset.defenseBase),th=g.field.throw,active=queued!=null?base===queued:base===m?.defenseRun?.base||base===(th?.directedChoice??th?.continueBase??th?.base);
   const pressed=String(active);if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);b.classList.toggle('queued',base===queued);b.classList.toggle('power-throw',active&&((queued!=null?(preview?.field===g.field&&preview.until>performance.now()?preview.power:m?.defensePower):th?.power)===true));
  }
 }
 const flight=el.querySelector('.runner-map-flight');
 if(flight){
  const f=g.field,point=fieldMapPoint(f.ball,g.baseCoords,coords),th=f.throw;
  const target=th?fieldMapPoint(th.to,g.baseCoords,coords):Number.isInteger(f.manual?.defenseTarget)?{x:coords[f.manual.defenseTarget][0],y:coords[f.manual.defenseTarget][1]}:null;
  const path=flight.querySelector('path'),dot=flight.querySelector('circle');
  setMapAttribute(flight,'visibility',point&&!f.resolved?'visible':'hidden');
  if(point){setMapAttribute(dot,'cx',point.x.toFixed(1));setMapAttribute(dot,'cy',point.y.toFixed(1));setMapAttribute(dot,'r',point.edge?'4.5':'6');}
  setMapAttribute(path,'d',point&&target?`M${point.x.toFixed(1)} ${point.y.toFixed(1)}L${target.x.toFixed(1)} ${target.y.toFixed(1)}`:'');
 }
 const markers=runnerMapState(g),markup=markers.map(m=>`<g data-runner-id="${m.id}" data-own="${m.own}" data-motion="${m.moving?'moving':'stopped'}" data-status="${m.tag?'tag':m.reading?'read':m.returning?'return':'normal'}"><circle r="22" fill="transparent"/>${m.selected?'<circle r="14" fill="none" stroke="white" stroke-width="2"/>':''}${m.moving?`<path transform="rotate(${m.angle.toFixed(1)})" d="M0-11 9 9 0 4-9 9Z" fill="${m.tag?'#f26c68':m.returning?'#d4b0ff':m.own?'#1dbffe':'#ff8a26'}" stroke="#fff5be" stroke-width="2.8" stroke-linejoin="round"/>`:`<circle r="9" fill="${g.variety?.effects.super?.id===m.id?'#ffe753':m.own?'#32c9ff':'#ffad29'}" stroke="#fff6c6" stroke-width="3"/>`}${m.tag||m.reading?`<circle r="15" fill="none" stroke="${m.tag?'#ff7777':'#b4f4ff'}" stroke-width="2.5" stroke-dasharray="4 3"/>`:''}</g>`).join('');
 const markerRoot=el.querySelector('.runner-map-markers');if(el._markers!==markup){markerRoot.innerHTML=markup;el._markers=markup;}
 for(let i=0;i<markers.length;i++){const node=markerRoot.children?.[i],m=markers[i];setMapAttribute(node,'transform',`translate(${m.x.toFixed(2)} ${m.y.toFixed(2)})`);}
 const bases=g.variety?.effects.reverse?['本塁','三塁','二塁','一塁','本塁']:['本塁','一塁','二塁','三塁','本塁'];setMapAttribute(el,'aria-label',(defense?'送球先をタップ。ダブルタップで全力送球。':g.manualPlay?'走者をタップして選択・解除。':'走者の位置：')+(markers.map(m=>m.name+' '+(m.tag?'帰塁が必要':m.reading?'捕球を待機':m.moving?(bases[m.destination]+(m.returning?'へ帰塁中':'へ進塁中')):m.blocked?'前の走者を待機':'停止中')).join('、')||'走者なし'));
}
export function bindRunnerMap(el,getGame,onCommand=()=>{},canCommand=()=>true){
 let defensePress=null,lastBase=null;
 const handled=new WeakMap();
 const activate=(button,g,held,stamp)=>{
  const base=button.dataset.defenseBase;
  const pair=!held&&lastBase&&lastBase.field===g.field&&lastBase.base===base&&stamp>=lastBase.stamp&&stamp-lastBase.stamp<=340;
  lastBase=held||pair?null:{base,field:g.field,stamp};
  return sendDefense(button,g,!!(held||pair));
 };
 const sendDefense=(button,g,power)=>{if(!button||!canCommand()||!g?.canDirectDefense)return false;
  const ok=button.dataset.defenseBase==='relay'?g.commandDefenseRelay(false,power):g.commandDefenseBase(Number(button.dataset.defenseBase),false,power);
  if(ok)onCommand();return ok;};
 el.addEventListener('click',e=>{
  const move=e.target.closest?.('[data-catch-move]');
  if(move?.dataset.catchMove){
   e.preventDefault();e.stopPropagation();lastBase=null;
   if((e.detail!==0||e.pointerType||e.sourceCapabilities?.firesTouchEvents)&&performance.now()<(handled.get(move)||0))return;
   const g=getGame();
   if(!move.hidden&&canCommand()&&g?.canDirectDefense&&g.commandCatch(move.dataset.catchMove))onCommand();
   return;
  }
  const button=e.target.closest?.('[data-defense-base]'),g=getGame();
  if(!button||!canCommand()||!g?.canDirectDefense)return;
  e.preventDefault();e.stopPropagation();
  // Both touch releases can arrive before the browser synthesizes either click.
  if((e.detail!==0||e.pointerType||e.sourceCapabilities?.firesTouchEvents)&&performance.now()<(handled.get(button)||0))return;
  activate(button,g,false,e.timeStamp);
 });
 el.addEventListener('contextmenu',e=>{if(e.target.closest?.('[data-defense-base]'))e.preventDefault();});
 let gesture=null;
 const point=e=>{const b=el.getBoundingClientRect();return {x:(e.clientX-b.left)/b.width*224-12,y:(e.clientY-b.top)/b.height*224-12};};
 el.addEventListener('pointerdown',e=>{
  const g=getGame(),button=e.target?.closest?.('[data-defense-base]');
  const move=e.target?.closest?.('[data-catch-move]');
  if(move?.dataset.catchMove){
   e.stopPropagation();
   // Commit while the option is visible, before a touch release or click
   // can fall outside the opportunity. Keep keyboard activation via click.
   if(move.dataset.catchMove==='dive'&&!move.hidden&&e.button===0&&e.isPrimary!==false&&canCommand()&&g?.canDirectDefense){
    e.preventDefault();lastBase=null;handled.set(move,performance.now()+650);
    if(g.commandCatch('dive'))onCommand();
   }
   return;
  }
  if(button&&g?.canDirectDefense&&canCommand()&&e.button===0&&e.isPrimary!==false){defensePress={button,pointer:e.pointerId,game:g,field:g.field,at:e.timeStamp??performance.now(),x:e.clientX,y:e.clientY};button.classList.add('charging');return;}
  if(!g?.manualPlay||g.paused||gesture||e.button!==0||!canCommand())return;
  const p=point(e),hit=runnerMapState(g).filter(m=>m.controllable).map(m=>({m,d:Math.hypot(m.x-p.x,m.y-p.y)})).sort((a,b)=>a.d-b.d)[0];
  if(!hit||hit.d>27)return;e.preventDefault();e.stopPropagation();
  gesture={pointer:e.pointerId,game:g,field:g.field,id:hit.m.id,start:p,moved:false};el.setPointerCapture(e.pointerId);
 });
 el.addEventListener('pointermove',e=>{if(!gesture||e.pointerId!==gesture.pointer)return;e.preventDefault();e.stopPropagation();const p=point(e),guide=el.querySelector('.runner-map-guide');gesture.moved||=Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>=24;if(guide&&gesture.moved)guide.innerHTML=`<path d="M${gesture.start.x} ${gesture.start.y}L${p.x} ${p.y}" stroke="#fff6ac" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;});
 const clear=()=>{gesture=null;const guide=el.querySelector('.runner-map-guide');if(guide)guide.innerHTML='';};
 el.addEventListener('pointerup',e=>{
  if(defensePress&&e.pointerId===defensePress.pointer){
   const saved=defensePress;defensePress=null;saved.button.classList.remove('charging');
   const g=getGame(),button=e.target?.closest?.('[data-defense-base]');
   if(button===saved.button&&g===saved.game&&g.field===saved.field&&Math.hypot(e.clientX-saved.x,e.clientY-saved.y)<28){activate(button,g,(e.timeStamp??performance.now())-saved.at>=320,saved.at);handled.set(button,performance.now()+700);e.preventDefault();e.stopPropagation();}
   return;
  }
  if(!gesture||e.pointerId!==gesture.pointer)return;e.preventDefault();e.stopPropagation();const saved=gesture,p=point(e);clear();
  const g=getGame();if(g!==saved.game||g.field!==saved.field||g.paused||!g.manualPlay||!canCommand())return;
  const marker=runnerMapState(g).find(m=>m.id===saved.id&&m.controllable);if(!marker)return;
  const dx=p.x-saved.start.x,dy=p.y-saved.start.y;
  if(!saved.moved&&Math.hypot(dx,dy)<24){if(g.selectRunner(marker.id))onCommand();return;}
  // Swiping still commands just this runner; it does not toggle selections.
  const base=swipeDestination(marker,dx,dy);if(base!==null&&g.commandRunner(marker.id,base))onCommand();
 });
 const cancel=()=>{if(defensePress)defensePress.button.classList.remove('charging');defensePress=null;clear();};
 el.addEventListener('pointercancel',()=>{lastBase=null;cancel();});el.addEventListener('lostpointercapture',cancel);
}
