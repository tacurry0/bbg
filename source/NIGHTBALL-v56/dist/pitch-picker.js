/* v335 fixed six-direction pitch picker with layered buttons and hold-and-drag.
 * Direction is read from the engine, never inferred from a pitch's name.
 * This module changes selection UI only; it never changes pitch physics.
 */
(()=>{
'use strict';
if(globalThis.NightPitchPicker)return;
const slots=['up','left','right','down-left','down-right','down'];
const directions=[['right',0],['down-right',45],['down',90],['down-left',135],['left',180],['up',-90]];
const priority=['fast','slider','shoot','curve','sinker','fork','split','cutter','sweeper','twoseam','oneseam','screw','change','vslider','slowcurve','knucklecurve','powercurve','slurve','palm','knuckle','slowball'];
const rank=id=>{const n=priority.indexOf(id);return n<0?priority.length:n;};
const angleDistance=(a,b)=>Math.abs(((a-b+540)%360)-180);
function direction(id,dx,dy){
 if(id==='fast'||Math.hypot(dx,dy)<.00001)return 'up';
 const a=Math.atan2(dy,dx)*180/Math.PI;
 return directions.reduce((best,d)=>angleDistance(a,d[1])<angleDistance(a,best[1])?d:best)[0];
}
function groups(pitcher,spec,straight=false,viewSign=1){
 const map=new Map(slots.map(k=>[k,[]]));
 const ids=straight?['fast']:[...new Set(pitcher.pitches||[])];
 for(const id of ids){
  const p=spec(pitcher,id),dx=(Number(p.bx)||0)*(pitcher.hand==='L'?-1:1)*(viewSign===-1?-1:1),dy=Number(p.by)||0;
  const slot=direction(id,dx,dy),angle=id==='fast'||Math.hypot(dx,dy)<.00001?-90:Math.atan2(dy,dx)*180/Math.PI;
  map.get(slot).push({id,name:p.name,short:p.short||p.name,speed:Math.round(p.speed),angle,level:id==='fast'?0:Math.max(1,Math.min(7,Math.round(Math.hypot(dx,dy)*82/23.4))),slot});
 }
 return [...map].filter(([,items])=>items.length).map(([slot,items])=>({slot,items:items.sort((a,b)=>rank(a.id)-rank(b.id))}));
}
function primary(group,remember,selected,readOnly){
 return (!readOnly&&group.items.find(p=>p.id===selected))||group.items.find(p=>p.id===remember)||group.items[0];
}
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function arrow(p){if(p.id==='knuckle')return '<span class="pt-arrow-mark pt-wobble" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L7 7l10 5-10 5 5 5m-4-3 4 3 4-3"/></svg></span>';return '<span class="pt-arrow-mark" aria-hidden="true"><span class="pt-arrow-shape" style="transform:rotate('+p.angle.toFixed(1)+'deg)"></span>'+(p.level?'<span class="pt-arrow-num">'+p.level+'</span>':'')+'</span>';}
// Search for the largest comfortable six-direction deck outside the live
// aim rectangle. Preserve the same button arrangement and minimum hit height.
function defenseDeckLayout(w,h,zone,blocks,preferred,pad=8,subjects=[]){
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 let best=null;
 const portrait=w<h,maxWidth=portrait?Math.min(218,Math.max(144,w*.53)):276;
 for(const row of (h<480?[44,40,36,32,28]:[44,40,36]))for(const width of (h<480?[276,250,226,218,204,184,166,152,144,136,124,112]:[276,250,226,218,204,184,166,152,144,136]).filter(v=>v<=w-2*pad&&v<=maxWidth)){
  const height=4*row+9,topLimit=Math.max(pad,h-height-pad);
  const centerLeft=(w-width)/2;
  const xs=[centerLeft,preferred.left,pad,w-pad-width,zone.left-width-10,zone.right+10];
  const ys=[preferred.top,pad,topLimit,zone.top-height-10,zone.bottom+10];
  for(const b of [...blocks,...subjects]){xs.push(b.left-width-5,b.right+5);ys.push(b.top-height-5,b.bottom+5);}
  for(const x of xs)for(const y of ys){
   const left=Math.round(Math.max(pad,Math.min(x,w-pad-width))),top=Math.round(Math.max(pad,Math.min(y,topLimit)));
   const a={left,top,right:left+width,bottom:top+height};
   const z=overlap(a,zone),hit=blocks.reduce((n,b)=>n+overlap(a,b),0),actors=subjects.reduce((n,b)=>n+overlap(a,b),0);
   const mound=subjects.length?overlap(a,subjects[0]):0;
   const score=z*1e9+mound*1e6+hit*1e5+actors*50+Math.max(0,a.bottom-h+pad)*1e9+(maxWidth-width)*4+(44-row)*42+Math.abs(left-centerLeft)*12+Math.abs(top-preferred.top)*1.2;
   if(!best||score<best.score)best={left,top,width,row,score,clear:z===0};
  }
 }
 return best;
}
function create({deck,types,stage,spec,onSelect,isLive,onLongPress,onConfirm,getAimBounds,translate=s=>s}){
 const doc=deck.ownerDocument,win=doc.defaultView;
 let lastAimBounds=null,lastCenterZone=null;let game=null,context='',phase='',readOnly=false,enabled=false,visible=false,model=[],memory=new Map(),selected='',signature='',press=null,suppress=null,menu=null,anchor=null,eatClick=null,suppressClick=false;
 const tr=s=>escape(translate(s)),find=slot=>model.find(g=>g.slot===slot);
 const keyFor=slot=>context+'/'+slot;
 function close(restore=false){
  if(!menu)return;
  const b=anchor;menu.remove();menu=null;anchor=null;deck.classList.remove('pitch-menu-open');
  b?.setAttribute('aria-expanded','false');if(restore&&b?.isConnected)b.focus({preventScroll:true});
 }
 function clearPress(){if(press){win.clearTimeout(press.timer);press=null;}}
 function live(){return visible&&isLive(game,readOnly);}
 function canChoose(){return live()&&!readOnly&&enabled;}
 function itemButton(p,group){
  const multiple=group.items.length>1,active=!readOnly&&p.id===selected;
  const label=translate(p.name)+(p.level?' '+translate('変化量')+p.level:'')+(multiple?' / '+group.items.map(q=>translate(q.name)).join('・'):'');
  return '<button type="button" class="pitch-type pitch-slot '+(p.id==='fast'?'straight':'breaking')+(active?' active':'')+'" data-direction="'+group.slot+'" data-count="'+group.items.length+'" data-pitch="'+escape(p.id)+'" aria-label="'+escape(label)+'"'+(readOnly?'':(' aria-pressed="'+active+'"'))+(multiple?' aria-haspopup="true" aria-expanded="false" aria-keyshortcuts="Alt+ArrowDown"':'')+(!readOnly&&!enabled?' disabled':'')+(readOnly&&!multiple?' aria-disabled="true" tabindex="-1"':'')+'><span class="pt-pill"><span class="pt-name">'+tr(String(p.name).length<=9?p.name:p.short)+'</span>'+'</span>'+arrow(p)+'<small hidden>'+p.speed+'km/h</small></button>';
 }
 function render(){
  const sig=JSON.stringify([context,readOnly,enabled,model.map(g=>{const p=primary(g,memory.get(keyFor(g.slot)),selected,readOnly);return [g.slot,p.id,p.name,p.short,p.speed,p.angle,p.level,g.items.length,!readOnly&&p.id===selected];})]);
  if(sig===signature)return;
  close();clearPress();signature=sig;
  types.innerHTML='<div class="pitch-ball" aria-hidden="true"></div>'+model.map(g=>itemButton(primary(g,memory.get(keyFor(g.slot)),selected,readOnly),g)).join('');
 }
 function layout(){
  if(deck.hidden||!visible)return;
  const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
  const score=stage.querySelector('.scoreboard'),pitcher=stage.querySelector('.hud-pitcher'),batter=stage.querySelector('.hud-batter');
  const sr=score?.getBoundingClientRect(),pr=pitcher?.getBoundingClientRect(),br=batter?.getBoundingClientRect();
  const pad=Math.max(8,Math.min(16,r.width*.024)),max=readOnly?218:276;
  let left=pad,top=Math.max(98,(sr?.height?sr.bottom-r.top:90)+7),width=Math.min(max,r.width-2*pad);
  if(r.width>r.height&&r.height<480&&sr?.width){
   const x=sr.right-r.left+8,available=(pr?.width?pr.left-r.left:r.width-pad)-x-6;
   if(available>=180){left=x;top=8;width=Math.min(max,available);}
  }
  // Keep opponent repertoire separate from the pitch history, even before pitch one.
  if((readOnly||!game?.centerFieldView)&&left===pad&&r.width<=r.height&&(readOnly||!stage.querySelector('.atbat-chart')?.hidden)){
   const cr=stage.querySelector('.atbat-chart')?.getBoundingClientRect();
   const chartWidth=cr?.width||Math.min(115,Math.max(70,r.width*.24));
   left=Math.min(Math.max(pad+chartWidth+12,cr?.width?cr.right-r.left+12:0),Math.max(pad,r.width-pad-172));
   width=Math.min(max,r.width-left-pad);
  }
  if((left===pad||readOnly)&&br?.height&&br.top>r.top){const h=deck.offsetHeight||(readOnly?165:202),limit=br.top-r.top-h-5;if(limit>=top-10)top=Math.min(top,limit);}
  // The screen can be extremely short in landscape: keep all six slots
  // on screen even when adjacent HUD cards do not leave a full-width lane.
  top=Math.max(5,Math.min(top,r.height-(deck.offsetHeight||(readOnly?165:202))-5));
  const center=!!(!readOnly&&game?.centerFieldView),bounds=center?getAimBounds?.(game):null;
  lastAimBounds=bounds;lastCenterZone=null;
  deck.classList.toggle('center-field-deck',center);
  let row=44;
  if(center){left=Math.round((r.width-width)/2);}
  if(center&&bounds){
   const cv=stage.querySelector('#game-canvas')?.getBoundingClientRect()||r;
   const margin=12,zone={left:bounds.left+cv.left-r.left-margin,right:bounds.right+cv.left-r.left+margin,top:bounds.top+cv.top-r.top-margin,bottom:bounds.bottom+cv.top-r.top+margin+12};
   lastCenterZone=zone;
   const blocks=[sr,pr,br,...Array.from(stage.querySelectorAll('.defense-shifts:not([hidden]),.auto-defense-chip:not([hidden]),.speed-chip:not([hidden]),#ibb:not([hidden]),.bench-chip:not([hidden]),.stage-bottom:not([hidden]),.pitch-meta-hud,.atbat-chart:not([hidden]),.pitch-info:not([hidden])')).filter(el=>win.getComputedStyle(el).display!=='none'&&win.getComputedStyle(el).visibility!=='hidden').map(el=>el.getBoundingClientRect())].filter(b=>b?.width&&b?.height).map(b=>({left:b.left-r.left-3,right:b.right-r.left+3,top:b.top-r.top-3,bottom:b.bottom-r.top+3}));
   const subjects=(bounds.subjects||[]).map(b=>({left:b.left+cv.left-r.left-4,right:b.right+cv.left-r.left+4,top:b.top+cv.top-r.top-4,bottom:b.bottom+cv.top-r.top+4}));
   const pick=defenseDeckLayout(r.width,r.height,zone,blocks,{left,top},pad,subjects);
   if(pick){({left,top,width,row}=pick);deck.dataset.zoneClear=String(pick.clear);}
  }else delete deck.dataset.zoneClear;
  for(const [name,v] of [['--pitch-left',left],['--pitch-top',top],['--pitch-width',width],['--pitch-row',row]]){const value=Math.round(v)+'px';if(deck.style.getPropertyValue(name)!==value)deck.style.setProperty(name,value);}
 }
 function update(g,{show,readOnly:ro,enabled:can}){
  if(game!==g){close();clearPress();memory.clear();game=g;context='';signature='';}
  visible=!!show;readOnly=!!ro;enabled=!!can;
  if(!visible){close();clearPress();lastAimBounds=null;lastCenterZone=null;return;}
  const p=g.pitcher,straight=!!(g.variety?.effects.straight||g.variantRules?.noBreaking);
  const viewSign=!readOnly&&g.centerFieldView?-1:1;
  const next=JSON.stringify([readOnly,p.id,p.hand,p.pitches,p.velocity,p.movement,p.pitchDetails,straight,viewSign]);
  if(context!==next||phase!==g.phase||!live()){close();clearPress();}
  if(context!==next){context=next;model=groups(p,spec,straight,viewSign);}
  phase=g.phase;selected=readOnly?'':g.pitchType;
  // A selected pitch from a saved game / external legal action is also the
  // remembered representative, but never consult the CPU's hidden choice.
  if(!readOnly){const chosen=model.find(gr=>gr.items.some(p=>p.id===selected));if(chosen)memory.set(keyFor(chosen.slot),selected);}
  render();layout();
  deck.dataset.multiple=String(model.some(g=>g.items.length>1));
  if(!live()){close();clearPress();}
 }
 function choose(p,slot,fromMenu=false){
  if(!live()||!find(slot)?.items.some(i=>i.id===p))return;
  if(readOnly){if(fromMenu){memory.set(keyFor(slot),p);close();render();}return;}
  if(!canChoose())return;
  memory.set(keyFor(slot),p);close();selected=p;onSelect(game,p);render();
 }
 function open(b,drag=false){
  const group=find(b?.dataset.direction);
  if(!live()||!group||group.items.length<2||(!readOnly&&!enabled))return false;
  if(menu&&anchor===b)return true;
  close();anchor=b;deck.classList.add('pitch-menu-open');b.setAttribute('aria-expanded','true');
  menu=doc.createElement('div');menu.className='pitch-choice-menu'+(drag?' drag-choosing':'');menu.setAttribute('role','group');menu.setAttribute('aria-label',translate('同方向の球種'));
  menu.innerHTML='<div class="pitch-choice-list">'+group.items.map(p=>'<button type="button" data-pitch-choice="'+escape(p.id)+'" class="pitch-choice'+(!readOnly&&p.id===selected?' current':'')+'">'+arrow(p)+'<span>'+tr(p.name)+'</span><small>'+p.speed+' km/h</small></button>').join('')+'</div>';
  deck.append(menu);
  const bounds=stage.getBoundingClientRect(),parent=deck.getBoundingClientRect(),rect=b.getBoundingClientRect();
  const left=Math.max(6,bounds.left+6),right=Math.min(win.innerWidth-6,bounds.right-6),top=Math.max(6,bounds.top+6),bottom=Math.min(win.innerHeight-6,bounds.bottom-6);
  const columns=group.items.length>3&&bottom-top<group.items.length*47+52&&right-left>=300?2:1;
  menu.style.setProperty('--pitch-columns',String(columns));menu.style.width=Math.max(128,Math.min(columns===2?368:226,right-left))+'px';
  menu.style.maxHeight=Math.max(64,bottom-top)+'px';
  const m=menu.getBoundingClientRect();let x=Math.min(Math.max(rect.left,left),Math.max(left,right-m.width));
  const below=rect.bottom+5,above=rect.top-m.height-5;let y=below+m.height<=bottom?below:above>=top?above:Math.max(top,Math.min(below,bottom-m.height));
  if(lastCenterZone){const z={left:lastCenterZone.left+bounds.left,right:lastCenterZone.right+bounds.left,top:lastCenterZone.top+bounds.top,bottom:lastCenterZone.bottom+bounds.top};const candidates=[[x,y],[z.left-m.width-6,y],[z.right+6,y],[x,z.top-m.height-6],[x,z.bottom+6],[left,top],[right-m.width,top],[left,bottom-m.height],[right-m.width,bottom-m.height]].map(([a,b])=>[Math.max(left,Math.min(a,right-m.width)),Math.max(top,Math.min(b,bottom-m.height))]);const cost=([a,b])=>Math.max(0,Math.min(a+m.width,z.right)-Math.max(a,z.left))*Math.max(0,Math.min(b+m.height,z.bottom)-Math.max(b,z.top))*1000+Math.hypot(a-x,b-y);candidates.sort((a,b)=>cost(a)-cost(b));[x,y]=candidates[0];}
  menu.style.left=(x-parent.left)+'px';menu.style.top=(y-parent.top)+'px';
  onLongPress?.();return true;
 }
 function button(e){return e.target.closest?.('button[data-direction]');}
 function choiceAt(x,y){
  const el=doc.elementFromPoint(x,y)?.closest?.('[data-pitch-choice]');
  return menu&&el&&menu.contains(el)?el:null;
 }
 function highlight(x,y){
  const choice=choiceAt(x,y);menu?.querySelectorAll('[data-pitch-choice]').forEach(el=>el.classList.toggle('drag-target',el===choice));return choice;
 }
 types.addEventListener('pointerdown',e=>{
  const b=button(e);if(!b||!live())return;
  if(press&&press.id!==e.pointerId)return;
  suppress=null;clearPress();if(e.button!==0||find(b.dataset.direction)?.items.length<2||(!readOnly&&!enabled))return;
  press={id:e.pointerId,b,x:e.clientX,y:e.clientY,game,opened:false,moved:false,timer:win.setTimeout(()=>{
   if(press?.b!==b||press.game!==game||!b.isConnected||!live())return;
   if(open(b,true)){press.opened=true;suppress=b.dataset.direction;}
  },250)};
  try{b.setPointerCapture(e.pointerId);}catch{}
 });
 types.addEventListener('pointermove',e=>{
  if(press?.id!==e.pointerId)return;
  const moved=Math.hypot(e.clientX-press.x,e.clientY-press.y);
  if(press.opened){e.preventDefault();e.stopPropagation();if(moved>8)press.moved=true;highlight(e.clientX,e.clientY);}
  else if(moved>14){suppress=press.b.dataset.direction;clearPress();}
 });
 types.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return;
  const state=press,slot=state.b.dataset.direction;
  if(!state.opened){clearPress();return;}
  const choice=state.moved?choiceAt(e.clientX,e.clientY):null;
  e.preventDefault();e.stopPropagation();suppress=slot;suppressClick=true;clearPress();
  if(choice){choose(choice.dataset.pitchChoice,slot,true);onConfirm?.();}
  else close();
 });
 for(const event of ['pointercancel','lostpointercapture'])types.addEventListener(event,e=>{
  if(press?.id!==e.pointerId)return;
  suppress=press.b.dataset.direction;if(press.opened){close();suppressClick=true;}clearPress();
 });
 types.addEventListener('contextmenu',e=>{const b=button(e);if(!b)return;e.preventDefault();e.stopPropagation();if(press||suppressClick)return;if(open(b))suppress=b.dataset.direction;});
 types.addEventListener('keydown',e=>{
  const b=button(e);if(!b)return;
  if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'||e.altKey&&e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();if(open(b))menu.querySelector('[data-pitch-choice]')?.focus({preventScroll:true});}
  else if(e.key===' '||e.key==='Enter')e.stopPropagation();
 });
 deck.addEventListener('click',e=>{
  const choice=e.target.closest?.('[data-pitch-choice]');
  if(choice&&menu&&anchor){e.preventDefault();e.stopPropagation();choose(choice.dataset.pitchChoice,anchor.dataset.direction,true);return;}
  if(e.target.closest?.('[data-pitch-close]')){e.preventDefault();e.stopPropagation();close(true);return;}
  const b=button(e);if(!b)return;e.preventDefault();e.stopPropagation();
  if(suppress===b.dataset.direction){suppress=null;return;}
  if(readOnly&&find(b.dataset.direction)?.items.length>1){open(b);return;}
  if(menu){close();return;}choose(b.dataset.pitch,b.dataset.direction);
 });
 // An outside tap only dismisses the chooser; it is never a pitch, swing
 // or other game action. The following independent tap works normally.
 doc.addEventListener('pointerdown',e=>{
  eatClick=null;suppressClick=false;
  if(!menu||menu.contains(e.target))return;
  if(anchor?.contains(e.target)){return;}
  eatClick={target:e.target,id:e.pointerId};close();clearPress();e.preventDefault();e.stopImmediatePropagation();
 },true);
 doc.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();return;}if(eatClick){const a=eatClick;eatClick=null;if(a.target===e.target||a.target?.contains?.(e.target)){e.preventDefault();e.stopImmediatePropagation();}}},true);
 doc.addEventListener('keydown',e=>{
  if(!menu)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();clearPress();close(true);}
 },true);
 // Key activation inside the menu must still reach the native button; stop
 // bubbling at the menu's parent, before the game's global Space handler.
 deck.addEventListener('keydown',e=>{if(menu?.contains(e.target)&&(e.key===' '||e.key==='Enter'))e.stopPropagation();});
 win.addEventListener('resize',()=>{close();clearPress();layout();});
 if(win.ResizeObserver){const observer=new win.ResizeObserver(layout);for(const el of [stage,stage.querySelector('.scoreboard'),stage.querySelector('.hud-pitcher'),stage.querySelector('.hud-batter')])if(el)observer.observe(el);}win.addEventListener('blur',()=>{close();clearPress();});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){close();clearPress();}});
 return {update,close,refreshLayout(){if(visible&&!readOnly&&game?.centerFieldView&&getAimBounds?.(game)!==lastAimBounds&&!menu)layout();},isOpen:()=>!!menu,dismiss(){clearPress();close();}};
}
globalThis.NightPitchPicker=Object.freeze({direction,groups,primary,create,defenseDeckLayout});
})();
