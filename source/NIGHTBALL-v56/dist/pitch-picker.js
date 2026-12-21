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
// Word boundaries are preferred to a trailing single character. The measured
// width includes the current locale/font and the arrow's reserved space.
function fitName(full,short,width,measure){
 if(measure(full)<=width)return [full];
 const compounds={'チェンジアップ':['チェンジ','アップ'],'サークルチェンジ':['サークル','チェンジ'],'ナックルカーブ':['ナックル','カーブ'],'パワーカーブ':['パワー','カーブ'],'スローカーブ':['スロー','カーブ'],'カットボール':['カット','ボール'],'スローボール':['スロー','ボール'],'高速スライダー':['高速','スライダー'],'縦スライダー':['縦','スライダー'],'서클체인지업':['서클','체인지업'],'체인지업':['체인지','업']};
 const words=compounds[full]||full.split(/[\s・／]+/u);
 if(words.length===2&&words.every(part=>Array.from(part).length>1&&measure(part)<=width))return words;
 if(short&&short!==full&&measure(short)<=width)return [short];
 const chars=Array.from(full),cuts=[];
 for(let i=2;i<=chars.length-2;i++){const a=chars.slice(0,i).join(''),b=chars.slice(i).join('');if(measure(a)<=width&&measure(b)<=width)cuts.push([a,b]);}
 if(cuts.length)return cuts.sort((a,b)=>Math.abs(measure(a[0])-measure(a[1]))-Math.abs(measure(b[0])-measure(b[1])))[0];
 return [short||full];
}
function arrow(p){if(p.id==='knuckle')return '<span class="pt-arrow-mark pt-wobble" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L7 7l10 5-10 5 5 5m-4-3 4 3 4-3"/></svg></span>';return '<span class="pt-arrow-mark" aria-hidden="true"><span class="pt-arrow-shape" style="transform:rotate('+p.angle.toFixed(1)+'deg)"></span>'+(p.level?'<span class="pt-arrow-num">'+p.level+'</span>':'')+'</span>';}
// Reserve one size-dependent lane, not a per-pitch collision search. In a
// short wide viewport the deck sits slightly left of center, with the plate
// framed on its right. On portrait phones the deck is always exactly centered.
function fixedDefenseDeck(w,h){
 const portrait=w<h;
 const width=Math.round(Math.min(232,w*(portrait?.54:.42)));
 const row=portrait?(h<540?34:h<680?38:42):32;
 const top=portrait?Math.round(Math.max(60,Math.min(112,h*.15))):8;
 const left=Math.round(w*(portrait?.5:.45)-width/2);
 return {left,top,width,row,bottom:top+4*row+9,portrait};
}
// Kept as a diagnostic for the existing camera tests; it never changes position.
function defenseDeckLayout(w,h,zone){
 const p=fixedDefenseDeck(w,h);
 const clear=!zone||p.left+p.width<=zone.left||p.left>=zone.right||p.bottom<=zone.top||p.top>=zone.bottom;
 return {...p,clear};
}
function create({deck,types,stage,spec,onSelect,isLive,onLongPress,onConfirm,getAimBounds,translate=s=>s}){
 const doc=deck.ownerDocument,win=doc.defaultView;
 const measureCanvas=doc.createElement('canvas'),measureContext=measureCanvas.getContext?.('2d');
 let textFitKey='',lastBoundsKey='';
 const boundsKey=b=>b?[b.left,b.top,b.right,b.bottom].map(v=>Math.round((Number(v)||0)*4)).join('/'):'none';
 let lastAimBounds=null,lastCenterZone=null;let game=null,context='',phase='',readOnly=false,enabled=false,visible=false,model=[],memory=new Map(),selected='',signature='',press=null,suppress=null,menu=null,anchor=null,eatClick=null,suppressClick=false;
 // Selecting a pitch can rebuild the grid after the first click. Pair
 // activations by pitch ID and delivery, never by DOM identity or dblclick.
 // A slow frame can queue both touch releases before either click.
 let lastTap=null,contact=null,previous=null;
 function resetTaps(){lastTap=null;contact=null;previous=null;}
 function doubleTap(id,e){
  const queued=previous&&previous.pointer===e?.pointerId;
  const down=queued?previous:contact;
  if(queued)previous=null;else contact=previous=null;
  if(!canChoose()||!game.regularPlay||!e||down?.cancelled||
     (down&&(down.id!==id||(down.up??e.timeStamp)-down.time>=250))){
   resetTaps();return false;
  }
  const time=down?.time??e.timeStamp,plate=game.plateAppearanceKey;
  const kind=down?.kind||e.pointerType||(e.sourceCapabilities?.firesTouchEvents?'touch':'key');
  const count=game.pitchingStats?.[game.pitcher.id]?.pitches||0;
  const pair=lastTap&&lastTap.id===id&&lastTap.plate===plate&&lastTap.count===count&&
   lastTap.kind===kind&&time>=lastTap.time&&time-lastTap.time<=340;
  lastTap=pair?null:{id,time,plate,count,kind};
  return !!pair;
 }
 const tr=s=>escape(translate(s)),find=slot=>model.find(g=>g.slot===slot);
 function displayName(p){return translate(p.name);}
 function fitLabels(){
  if(!measureContext)return;
  const readings=[...types.querySelectorAll('[data-pitch]')].map(button=>{
   const p=model.flatMap(g=>g.items).find(p=>p.id===button.dataset.pitch),el=button.querySelector('.pt-name');
   if(!p||!el)return null;const css=win.getComputedStyle(el);
   return {el,p,width:el.clientWidth,font:`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`};
  }).filter(Boolean);
  const key=readings.map(r=>[r.p.id,translate(r.p.name),r.width,r.font].join(':')).join('/');if(key===textFitKey)return;textFitKey=key;
  for(const {el,p,width,font} of readings){
   measureContext.font=font;const parts=fitName(translate(p.name),translate(p.short||p.name),Math.max(1,width-1),s=>measureContext.measureText(s).width);
   el.innerHTML=parts.map(escape).join('<br>');el.dataset.lines=String(parts.length);
  }
 }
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
  const effort=active&&game.regularPlay&&game.maxEffort;
  const label=translate(p.name)+(effort?' · '+translate('全力'):'')+(p.level?' '+translate('変化量')+p.level:'')+(multiple?' / '+group.items.map(q=>translate(q.name)).join('・'):'');
  return '<button type="button" class="pitch-type pitch-slot '+(p.id==='fast'?'straight':'breaking')+(active?' active':'')+(effort?' pitch-effort':'')+'" data-direction="'+group.slot+'" data-count="'+group.items.length+'" data-pitch="'+escape(p.id)+'" aria-label="'+escape(label)+'"'+(readOnly?'':(' aria-pressed="'+active+'"'))+(multiple?' aria-haspopup="true" aria-expanded="false" aria-keyshortcuts="Alt+ArrowDown"':'')+(!readOnly&&!enabled?' disabled':'')+(readOnly&&!multiple?' aria-disabled="true" tabindex="-1"':'')+'><span class="pt-pill"><span class="pt-name">'+escape(displayName(p))+'</span>'+'</span>'+arrow(p)+'<small hidden>'+p.speed+'km/h</small></button>';
 }
 function render(){
  const effort=!readOnly&&game.regularPlay&&!!game.maxEffort;
  const sig=JSON.stringify([context,readOnly,enabled,effort,model.map(g=>{const p=primary(g,memory.get(keyFor(g.slot)),selected,readOnly);return [g.slot,p.id,displayName(p),translate(p.name),p.speed,p.angle,p.level,g.items.length,!readOnly&&p.id===selected];})]);
  if(sig===signature)return;
  close();clearPress();signature=sig;textFitKey='';
  types.innerHTML=(effort?'<div class="pitch-ball effort-mark" aria-hidden="true">'+tr('全力')+'</div>':'<div class="pitch-ball" aria-hidden="true"></div>')+model.map(g=>itemButton(primary(g,memory.get(keyFor(g.slot)),selected,readOnly),g)).join('');
 }
 function layout(){
  const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
  const score=stage.querySelector('.scoreboard'),pitcher=stage.querySelector('.hud-pitcher'),batter=stage.querySelector('.hud-batter');
  const sr=score?.getBoundingClientRect(),pr=pitcher?.getBoundingClientRect(),br=batter?.getBoundingClientRect();
  if(pr?.height){const bottom=Math.ceil(pr.bottom-r.top)+'px';if(stage.style.getPropertyValue('--hud-pitcher-bottom')!==bottom)stage.style.setProperty('--hud-pitcher-bottom',bottom);}
  if(deck.hidden||!visible)return;
  const pad=Math.max(8,Math.min(16,r.width*.024)),max=readOnly?218:276;
  let left=pad,top=Math.max(98,(sr?.height?sr.bottom-r.top:90)+7),width=Math.min(max,r.width-2*pad);
  if(r.width>r.height&&r.height<480&&sr?.width){
   const x=sr.right-r.left+8,available=(pr?.width?pr.left-r.left:r.width-pad)-x-6;
   if(available>=180){left=x;top=8;width=Math.min(max,available);}
  }
  // Keep opponent repertoire separate from the pitch history, even before pitch one.
  if((readOnly||!game?.centerFieldView)&&left===pad&&r.width<=r.height){
   // Reserve the identical chart lane whether or not a pitch has been logged.
   const chartWidth=Math.min(96*1.44,r.width*.20);
   left=Math.min(pad+chartWidth+10,Math.max(pad,r.width-pad-172));
   width=Math.min(max,r.width-left-pad);
  }
  if((left===pad||readOnly)&&br?.height&&br.top>r.top){const h=deck.offsetHeight||(readOnly?165:202),limit=br.top-r.top-h-5;if(limit>=top-10)top=Math.min(top,limit);}
  // The screen can be extremely short in landscape: keep all six slots
  // on screen even when adjacent HUD cards do not leave a full-width lane.
  top=Math.max(5,Math.min(top,r.height-(deck.offsetHeight||(readOnly?165:202))-5));
  const center=!!(!readOnly&&game?.centerFieldView),bounds=center?getAimBounds?.(game):null;
  lastAimBounds=bounds;lastBoundsKey=boundsKey(bounds);lastCenterZone=null;
  deck.classList.toggle('center-field-deck',center);
  let row=44;
  const fixed=center?fixedDefenseDeck(r.width,r.height):null;
  deck.classList.toggle('fixed-pitch-portrait',!!fixed?.portrait);
  deck.classList.toggle('fixed-pitch-wide',!!fixed&&!fixed.portrait);
  if(fixed){
   ({left,top,width,row}=fixed);
   if(bounds){
    const cv=stage.querySelector('#game-canvas')?.getBoundingClientRect()||r,margin=10;
    const zone={left:bounds.left+cv.left-r.left-margin,right:bounds.right+cv.left-r.left+margin,top:bounds.top+cv.top-r.top-margin,bottom:bounds.bottom+cv.top-r.top+margin};
    lastCenterZone=zone;
    deck.dataset.zoneClear=String(defenseDeckLayout(r.width,r.height,zone).clear);
   }else delete deck.dataset.zoneClear;
  }else delete deck.dataset.zoneClear;
  for(const [name,v] of [['--pitch-left',left],['--pitch-top',top],['--pitch-width',width],['--pitch-row',row]]){const value=Math.round(v)+'px';if(deck.style.getPropertyValue(name)!==value)deck.style.setProperty(name,value);}
  fitLabels();
 }
 function update(g,{show,readOnly:ro,enabled:can}){
  if(game!==g){resetTaps();close();clearPress();memory.clear();game=g;context='';signature='';}
  visible=!!show;readOnly=!!ro;enabled=!!can;
  if(!visible){resetTaps();close();clearPress();lastAimBounds=null;lastCenterZone=null;return;}
  const p=g.pitcher,straight=!!(g.variety?.effects.straight||g.variantRules?.noBreaking);
  const viewSign=!readOnly&&g.centerFieldView?-1:1;
  const next=JSON.stringify([readOnly,p.id,p.hand,p.pitches,p.velocity,p.movement,p.pitchDetails,straight,viewSign]);
  if(context!==next||phase!==g.phase||!live()||(!readOnly&&!enabled)){resetTaps();close();clearPress();}
  if(context!==next){context=next;model=groups(p,spec,straight,viewSign);}
  phase=g.phase;selected=readOnly?'':g.pitchType;
  // A selected pitch from a saved game / external legal action is also the
  // remembered representative, but never consult the CPU's hidden choice.
  if(!readOnly){const chosen=model.find(gr=>gr.items.some(p=>p.id===selected));if(chosen)memory.set(keyFor(chosen.slot),selected);}
  render();layout();
  deck.dataset.multiple=String(model.some(g=>g.items.length>1));
  if(!live()){close();clearPress();}
 }
 function choose(p,slot,fromMenu=false,event=null){
  if(fromMenu)resetTaps();
  if(!live()||!find(slot)?.items.some(i=>i.id===p))return;
  if(readOnly){if(fromMenu){memory.set(keyFor(slot),p);close();render();}return;}
  if(!canChoose())return;
  const toggle=!fromMenu&&doubleTap(p,event);
  memory.set(keyFor(slot),p);close();selected=p;onSelect(game,p,toggle);render();
 }
 function open(b,drag=false){
  const group=find(b?.dataset.direction);
  if(!live()||!group||group.items.length<2||(!readOnly&&!enabled))return false;
  if(menu&&anchor===b)return true;
  resetTaps();close();anchor=b;deck.classList.add('pitch-menu-open');b.setAttribute('aria-expanded','true');
  menu=doc.createElement('div');menu.className='pitch-choice-menu'+(drag?' drag-choosing':'');menu.setAttribute('role','group');menu.setAttribute('aria-label',translate('同方向の球種'));
  menu.innerHTML='<div class="pitch-choice-list">'+group.items.map(p=>'<button type="button" data-pitch-choice="'+escape(p.id)+'" class="pitch-choice'+(!readOnly&&p.id===selected?' current':'')+'">'+arrow(p)+'<span>'+tr(p.name)+'</span><small>'+p.speed+' km/h</small></button>').join('')+'</div>';
  deck.append(menu);
  const bounds=stage.getBoundingClientRect(),parent=deck.getBoundingClientRect(),rect=b.getBoundingClientRect();
  const vp=win.visualViewport,vx=vp?.offsetLeft||0,vy=vp?.offsetTop||0,vw=vp?.width||win.innerWidth,vh=vp?.height||win.innerHeight;
  const left=Math.max(vx+6,bounds.left+6),right=Math.min(vx+vw-6,bounds.right-6),top=Math.max(vy+6,bounds.top+6),bottom=Math.min(vy+vh-6,bounds.bottom-6);
  if(right-left<96||bottom-top<48){close();return false;}
  const columns=group.items.length>3&&bottom-top<group.items.length*47+52&&right-left>=300?2:1;
  menu.style.setProperty('--pitch-columns',String(columns));menu.style.width=Math.min(columns===2?368:226,right-left)+'px';
  menu.style.maxHeight=(bottom-top)+'px';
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
  if(e.button!==0||e.isPrimary===false){resetTaps();return;}
  previous=contact?.up!=null&&contact.pointer!==e.pointerId?contact:null;
  contact={id:b.dataset.pitch,pointer:e.pointerId,kind:e.pointerType,time:e.timeStamp,x:e.clientX,y:e.clientY};
  if(press&&press.id!==e.pointerId)return;
  suppress=null;clearPress();if(find(b.dataset.direction)?.items.length<2||(!readOnly&&!enabled))return;
  press={id:e.pointerId,b,x:e.clientX,y:e.clientY,game,opened:false,moved:false,timer:win.setTimeout(()=>{
   if(press?.b!==b||press.game!==game||!b.isConnected||!live())return;
   if(open(b,true)){press.opened=true;suppress=b.dataset.direction;}
  },250)};
  try{b.setPointerCapture(e.pointerId);}catch{}
 });
 types.addEventListener('pointermove',e=>{
  if(contact?.pointer===e.pointerId&&Math.hypot(e.clientX-contact.x,e.clientY-contact.y)>14){
   contact.cancelled=true;lastTap=null;
  }
  if(press?.id!==e.pointerId)return;
  const moved=Math.hypot(e.clientX-press.x,e.clientY-press.y);
  if(press.opened){e.preventDefault();e.stopPropagation();if(moved>8)press.moved=true;highlight(e.clientX,e.clientY);}
  else if(moved>14){suppress=press.b.dataset.direction;clearPress();}
 });
 types.addEventListener('pointerup',e=>{
  if(contact?.pointer===e.pointerId)contact.up=e.timeStamp;
  if(press?.id!==e.pointerId)return;
  const state=press,slot=state.b.dataset.direction;
  if(!state.opened){clearPress();return;}
  const choice=state.moved?choiceAt(e.clientX,e.clientY):null;
  e.preventDefault();e.stopPropagation();suppress=slot;suppressClick=true;clearPress();
  if(choice){choose(choice.dataset.pitchChoice,slot,true);onConfirm?.();}
  else close();
 });
 for(const event of ['pointercancel','lostpointercapture'])types.addEventListener(event,e=>{
  if(e.type==='pointercancel')resetTaps();
  if(press?.id!==e.pointerId)return;
  resetTaps();suppress=press.b.dataset.direction;if(press.opened){close();suppressClick=true;}clearPress();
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
  if(menu){close();return;}choose(b.dataset.pitch,b.dataset.direction,false,e);
 });
 // An outside tap only dismisses the chooser; it is never a pitch, swing
 // or other game action. The following independent tap works normally.
 doc.addEventListener('pointerdown',e=>{
  if(!types.contains(e.target)||!button(e))resetTaps();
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
 win.addEventListener('resize',()=>{resetTaps();close();clearPress();layout();});
 if(win.ResizeObserver){const observer=new win.ResizeObserver(layout);for(const el of [stage,stage.querySelector('.scoreboard'),stage.querySelector('.hud-pitcher'),stage.querySelector('.hud-batter')])if(el)observer.observe(el);}win.addEventListener('blur',()=>{resetTaps();close();clearPress();});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){resetTaps();close();clearPress();}});
 doc.fonts?.ready?.then(()=>{textFitKey='';layout();});
 return {update,close,refreshLayout(){if(visible&&!readOnly&&game?.centerFieldView&&boundsKey(getAimBounds?.(game))!==lastBoundsKey&&!menu)layout();},isOpen:()=>!!menu,dismiss(){clearPress();close();}};
}
globalThis.NightPitchPicker=Object.freeze({direction,groups,primary,create,fixedDefenseDeck,defenseDeckLayout,fitName});
})();
