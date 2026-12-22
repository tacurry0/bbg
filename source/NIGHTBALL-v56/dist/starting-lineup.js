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
 const style=frame?.lineupRole==='attack'&&frame.lineupStyle===10?'trio':styles[Number.isInteger(frame?.lineupStyle)?((frame.lineupStyle%styles.length)+styles.length)%styles.length:hash(frame?.seed)%styles.length];
 return {style,side,elapsed,role:frame?.lineupRole||'',roleMotions:frame?.lineupRoleMotion===true,seed:frame?.seed??0,motionOverride:frame?.lineupPreviewMotion||''};
}
// Distinct shot grammars: pair portrait, solo hero, continuous bench entry and solo defense.
const shotTypes=Object.freeze({'3d-team':'pair-portrait','3d-hero':'solo-hero','3d-entrance':'tracking-entry','3d-defense':'position-feature'});
function groupCount(sel,rows){
 if(sel.style==='trio')return Math.max(1,Math.ceil((rows?.length||9)/3));
 if(sel.style==='3d-entrance')return Math.max(1,rows?rows.length:10);
 if(sel.style==='3d-defense'&&sel.role==='defense')return (rows?rows.length:9)+1;
 const count=['3d-hero','3d-defense','spotlight','slide'].includes(sel.style)?10:['3d-team','catalog'].includes(sel.style)?5:4;
 return rows?Math.max(1,Math.min(rows.length,count)):count;
}
function groupBounds(sel,rows){
 const n=groupCount(sel,rows);
 // Entrance is individual introductions only; the final team shot is gone.
 let weights=Array(n).fill(1);
 if(sel.role==='defense'&&sel.style==='3d-defense'&&n>1)weights=[...Array(n-1).fill(20/(n-1)),3];
 const total=weights.reduce((a,b)=>a+b,0);let at=0;
 return weights.map(w=>{const start=at/total;at+=w;return [start,at/total];});
}
function groupFor(sel,rows){const b=groupBounds(sel,rows),i=b.findIndex(q=>sel.elapsed<q[1]);return i<0?b.length-1:i;}
function groupProgress(sel,rows){const b=groupBounds(sel,rows)[groupFor(sel,rows)];return clamp((sel.elapsed-b[0])/Math.max(1e-9,b[1]-b[0]),0,1);}
function entryOverview(sel,rows){
 const cut=groupFor(sel,rows);
 if(sel.style==='3d-defense'&&sel.role==='defense')return cut===rows.length?'field-ready':'';
 return '';
}
function membersFor(rows,sel){
 const n=groupCount(sel,rows),group=groupFor(sel,rows),ids=rows.map((_,i)=>i);
 if(sel.style==='3d-entrance')return [group].filter(i=>i>=0&&i<rows.length);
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
// A complete shot grammar per player: distance, travel rhythm, stop,
 // finishing action and camera preference. All nine cuts are equally long.
// Distinct silhouettes from the first frame, not just different gestures
// at the end of the same run. Camera yaw is relative to the travel direction.
const arrivalProfiles=Object.freeze({
 'ready':       {label:'守備姿勢',distance:3.7,stop:.65,pace:.85,curve:'ease',gait:'jog',yaw:0,tilt:.32,fov:43,zoom:0},
 'dash-brake':  {label:'横からダッシュ・急停止',distance:4,stop:.63,pace:1.25,curve:'brake',gait:'dash',yaw:1.57,tilt:.15,fov:49,zoom:0},
 'walk-wave':   {label:'スター・両手で歓声に応える',distance:1.6,stop:.76,pace:.36,curve:'walk',gait:'walk',yaw:0,tilt:.08,fov:46,zoom:2},
 'hop-land':    {label:'大ジャンプ・着地',distance:3.1,stop:.74,pace:.79,curve:'ease',gait:'hop',yaw:.52,tilt:.17,fov:48,zoom:0},
 'fist-pump':   {label:'気合い・両腕を広げる',distance:1.0,stop:.52,pace:.42,curve:'ease',gait:'walk',yaw:0,tilt:.06,fov:44,zoom:3},
 'shuffle':     {label:'横向きサイドステップ',distance:2.6,stop:.69,pace:.68,curve:'walk',gait:'shuffle',yaw:1.35,tilt:.46,fov:50,zoom:0},
 'glove-salute':{label:'職人・グラブを叩く',distance:1.6,stop:.72,pace:.36,curve:'walk',gait:'walk',yaw:.86,tilt:.38,fov:47,zoom:0},
 'cool-fold':   {label:'クール・腕組み',distance:.9,stop:.64,pace:.30,curve:'walk',gait:'walk',yaw:.94,tilt:.35,fov:45,zoom:0},
 'back-turn':   {label:'背番号・振り返り',distance:2.5,stop:.61,pace:.56,curve:'walk',gait:'walk',yaw:Math.PI,tilt:.30,fov:48,zoom:0},
 'skip-step':   {label:'軽快・スキップ',distance:3.1,stop:.71,pace:.76,curve:'walk',gait:'skip',yaw:1.48,tilt:.25,fov:51,zoom:0},
 'spin-land':   {label:'回転・決めポーズ',distance:2.3,stop:.72,pace:.57,curve:'ease',gait:'spin',yaw:.15,tilt:.60,fov:52,zoom:0},
 'mascot-cheer':{label:'両手を上げて連続ジャンプ',distance:1.8,stop:.70,pace:.55,curve:'walk',gait:'cheer',yaw:0,tilt:.14,fov:50,zoom:0},
 'pitch-windup':{label:'投手・シャドーピッチング',distance:1.6,stop:.50,pace:.45,curve:'ease',gait:'walk',yaw:1.02,tilt:.26,fov:47,zoom:0},
 'catcher-set': {label:'捕手・ミットとしゃがみ',distance:1.2,stop:.52,pace:.43,curve:'brake',gait:'jog',yaw:.08,tilt:.40,fov:45,zoom:0},
 'first-stretch':{label:'一塁手・伸びて捕球',distance:2.2,stop:.55,pace:.67,curve:'brake',gait:'shuffle',yaw:1.05,tilt:.30,fov:49,zoom:0},
 'quick-throw': {label:'二遊間・素早い送球',distance:2.7,stop:.58,pace:.78,curve:'brake',gait:'shuffle',yaw:.80,tilt:.48,fov:48,zoom:0},
 'ground-ball': {label:'三塁手・ゴロ捕球',distance:2.5,stop:.56,pace:.80,curve:'brake',gait:'shuffle',yaw:.64,tilt:.62,fov:50,zoom:0},
 'backhand':    {label:'遊撃手・逆シングル捕球',distance:2.8,stop:.57,pace:.76,curve:'brake',gait:'shuffle',yaw:-.72,tilt:.58,fov:49,zoom:0},
 'relay-throw': {label:'右翼手・中継へ返球',distance:2.9,stop:.60,pace:.81,curve:'brake',gait:'jog',yaw:-1.05,tilt:.22,fov:50,zoom:0},
 'fly-catch':   {label:'外野手・後退してフライ捕球',distance:3.2,stop:.67,pace:.82,curve:'ease',gait:'retreat',yaw:Math.PI-.50,tilt:.16,fov:51,zoom:0}
});
const arrivalMotions=Object.freeze(Object.keys(arrivalProfiles));
const groups=[['dash-brake','ready','shuffle'],['walk-wave','glove-salute','cool-fold'],['hop-land','skip-step','mascot-cheer'],['back-turn','spin-land'],['fist-pump']];
const infield=new Set(['1B','2B','3B','SS']),outfield=new Set(['LF','CF','RF']);
const specialFor=pos=>pos==='P'?'pitch-windup':pos==='C'?'catcher-set':pos==='1B'?'first-stretch':pos==='3B'?'ground-ball':infield.has(pos)?'quick-throw':outfield.has(pos)?'fly-catch':'';
function arrivalMotion(sel,i,rows=[]){
 if(arrivalMotions.includes(sel.motionOverride))return sel.motionOverride;
 if(sel.roleMotions&&sel.role==='defense'){
  const byPosition={P:'pitch-windup',C:'catcher-set','1B':'first-stretch','2B':'quick-throw','3B':'ground-ball',SS:'backhand',LF:'back-turn',CF:'fly-catch',RF:'relay-throw'};
  if(byPosition[rows[i]?.pos])return byPosition[rows[i].pos];
 }
 const seed=String(sel.seed??0)+'/'+(sel.side||'home')+'/arrival',pos=rows[i]?.pos;
 const fixed=new Map();
 for(let j=0;j<rows.length;j++)if(['P','C'].includes(rows[j].pos))fixed.set(j,specialFor(rows[j].pos));
 for(const [positions,tag] of [[infield,'infield'],[outfield,'outfield']]){
  const ids=rows.flatMap((row,j)=>positions.has(row.pos)?[j]:[]);
  if(ids.length){const j=ids[hash(seed+'/'+tag)%ids.length];fixed.set(j,specialFor(rows[j].pos));}
 }
 if(fixed.has(i))return fixed.get(i);
 // A team always has sprint, walk, jump, rotation and an expressive shot,
 // rather than hoping random independent choices happen to look different.
 const categories=groups.slice();
 for(let j=categories.length-1;j>0;j--){const k=hash(seed+'/order/'+j)%(j+1);[categories[j],categories[k]]=[categories[k],categories[j]];}
 let rank=0;for(let j=0;j<i;j++)if(!fixed.has(j))rank++;
 const category=categories[rank%categories.length],round=Math.floor(rank/categories.length);
 return category[(hash(seed+'/group/'+rank%categories.length)+round)%category.length];
}
const ease01=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// Conservative surface height in the existing flat-field geometry. The
// mound/rubber and base pads are raised; feather their edge before the foot
// reaches it to avoid introducing a height snap.
function arrivalGround(x,z,park={}){
 const inner=1-ease01((z-42)/8),flat=(park.custom?.05:.075)*inner+.025*(1-inner);
 const mound=.202*(1-ease01((Math.hypot(x,z-18.4)-3.65)/.95));
 const pads=Math.max(...[[19.4,19.4],[0,38.8],[-19.4,19.4]].map(([a,b])=>.15*(1-ease01((Math.hypot(x-a,z-b)-1.1)/.8))));
 const home=.09*(1-ease01((Math.hypot(x,z)-1.0)/.65));
 return Math.max(flat,mound,pads,home);
}
function groundCorrection(lowest,floor){return Number.isFinite(lowest+floor)?Math.max(0,floor+.012-lowest):0;}
function arrivalTravel(curve,t){
 if(curve==='brake'){const a=.76;if(t<a)return t/(a+(1-a)/2);const q=(t-a)/(1-a);return (a+(1-a)*(q-q*q/2))/(a+(1-a)/2);}
 if(curve==='walk')return t<.8?t/.9:(.8+.2*((t-.8)/.2-((t-.8)/.2)**2/2))/.9;
 return t*(2-t);
}
function entryFormation(rows,sel,large,still,positions,park){
 const visible=membersFor(rows,sel),progress=still?1:groupProgress(sel,rows),route=entryRoute(park,sel.side,large);
 return visible.map(i=>{
  const row=rows[i],target=positions.find(p=>p[0]===row.pos);
  const motion=arrivalMotion(sel,i,rows),profile=arrivalProfiles[motion];
  // Generic preview may include a DH; real defensive rosters use actual positions.
  const to=target?target.slice(1):route.to;
  const dx=to[0]-route.from[0],dz=to[1]-route.from[1],length=Math.hypot(dx,dz);
  const ux=length>.001?dx/length:route.dx,uz=length>.001?dz/length:route.dz;
  const from=[to[0]-ux*profile.distance,to[1]-uz*profile.distance];
  const t=clamp(progress/profile.stop,0,1),k=arrivalTravel(profile.curve,t);
  const x=t===1?to[0]:from[0]+(to[0]-from[0])*k,z=t===1?to[1]:from[1]+(to[1]-from[1])*k,heading=Math.atan2(ux,uz);
  const run=!still&&progress<profile.stop,poseProgress=still?0:clamp((progress-profile.stop)/(1-profile.stop),0,1),sign=i%2?1:-1;
  let angle=heading;
  if(motion==='back-turn')angle+=sign*Math.PI*ease01(poseProgress/.66);
  else if(motion==='spin-land')angle+=sign*2*Math.PI*ease01((t-.36)/.64);
  else if(profile.gait==='shuffle')angle+=sign*Math.PI/2*(1-ease01((t-.72)/.28));
  else if(profile.gait==='retreat')angle+=Math.PI;
  if(still&&motion==='back-turn')angle=heading+sign*Math.PI;
  // Use distance, not an elapsed-time * changing-pace product, for the
  // stride clock. Ease the running pose to a planted stance before arrival.
  const settle=clamp((t-.68)/.32,0,1),gaitWeight=still?0:1-settle*settle*(3-2*settle);
  const step=profile.gait==='walk'?1.12:profile.gait==='shuffle'?1.05:profile.gait==='dash'?1.85:['skip','cheer'].includes(profile.gait)?1.35:1.50;
  const gaitPhase=k*profile.distance/step*Math.PI*2;
  return {row,i,x,z,run,angle,progress,anchorX:to[0],entry:{overview:'',segment:'arrival',from,to,dx:ux,dz:uz,motion,poseProgress,travelProgress:t,pace:profile.pace,gait:profile.gait,gaitWeight,gaitPhase,facing:angle,camera:profile}};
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
 // The ninth card arrives at 5.6 seconds of the seven-second live board.
 const visible=Math.min(n,Math.floor(p/.8*Math.max(0,n-1)+1e-9)+1);
 // Clear the reveal highlight once the full batting order is visible.
 return {visible,highlight:visible>0&&visible<n?visible-1:-1};
}
function appearance(g,side,p){
 const base=g.teams[side],draft=G.NightOnlineDraft;
 const club=(base.onlineDraft?draft?.appearance(base,p):G.NightDream?.appearance(base,p))||base;
 const wire=base.onlineDraft?draft?.uniform(base,p,side,g.uniformKits?.[side]):g.uniformKits?.[side];
 const c=color(club.color);
 const kit=G.NightUniforms?.resolvedKit(club,side,wire)||{shirt:side==='home'?'#f5f5f3':c,cap:c,visor:c,helmet:c,trim:c,letters:c,number:c,wordmark:club.short||club.name||'TEAM',capMark:club.mark||club.scoreMark||'N'};
 const model=club.customModel==='studio-ug'?'ug-'+G.NightCustomTeams.studioUGTypeFor(club,p):club.customModel==='yosi'?'yosi-'+(club.yosiModels?.[p.no]||p.mascot||'rabbit'):club.customModel||'human';
 const form=G.NightCustomTeams?.characterFormFor(club,p,g.conditionSeed,side)||'normal';
 return {club,kit,model,form};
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
 const {kit,model,form}=appearance(g,side,p),tmp=document.createElement('canvas');
 let sw=512,sh=512,draw;
 if(model==='momonga'&&G.NightMomongaFace){sw=sh=640;draw=ctx=>G.NightMomongaFace.drawBody(ctx,expr,kit,p.no,false,0,form);}
 else if(model.startsWith('ug-')&&G.NightStudioUG){sw=sh=640;draw=ctx=>G.NightStudioUG.drawBody(ctx,model.slice(3));}
 else if(model.startsWith('yosi-')&&G.NightYosiFace){sw=sh=640;const type=model.slice(5);draw=ctx=>G.NightYosiFace.drawBody(ctx,G.NightYosiFace.types.includes(type)?type:'rabbit',expr);}
 else if(model==='mie'&&G.NightMieFace){draw=ctx=>G.NightMieFace.drawBody(ctx,expr,kit,p.no,false,0,form);}
 else if(model.startsWith('mochi')&&G.NightMochiFace){draw=ctx=>G.NightMochiFace.drawBody(ctx,expr,kit,p.no);}
 c.save();
 try{
  if(!draw){c.scale(PORTRAIT_SIZE/256,PORTRAIT_SIZE/256);if(model!=='human'||!G.NightDrawRosterCard?.(c,g,side,p,kit,expr))human(c,p,kit,expr);return;}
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
 board.style.setProperty('--nbsl-club',color(club.color));board.style.setProperty('--nbsl-accent',color(club.accent,'#d5eaff'));
 const header=el('header','nbsl-header'),title=el('div','nbsl-title'),name=el('strong','nbsl-team',club.name),mark=el('span','nbsl-side',side==='away'?word(lang,'先攻','先攻','원정'):word(lang,'後攻','後攻','홈'));
 title.append(name);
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
 }else if(style==='catalog'||style==='slide'||style==='trio'){
  const deck=el('div','nbsl-feature-deck');rows.forEach((r,i)=>{const card=rowCard(g,side,r,lang,'nbsl-feature-card');card.dataset.row=String(i);
   if(style==='trio')card.style.setProperty('--lane',String(i%3));
   if(style==='catalog')card.querySelector('.nbsl-info').append(featureStats(r.player));deck.append(card);});
  main.append(deck);result.deck=deck;
  if(style==='trio'){
   result.chapter=el('span','nbsl-chapter');
   header.insertBefore(result.chapter,mark);
  }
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
  result.overviewEnabled=style==='3d-defense'&&role==='defense';
  main.append(stack);result.names=names;result.fallback=fallback;result.window=window;
 }else{
  const diamond=el('div','nbsl-diamond'),svg=el('div','nbsl-field-art');
  svg.innerHTML='<svg viewBox="0 0 300 230" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="nbsl-mow" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="24" height="24" fill="#326950"/><rect width="12" height="24" fill="#285b46"/></pattern><linearGradient id="nbsl-dirt" x2="0" y2="1"><stop stop-color="#c49f70"/><stop offset="1" stop-color="#957045"/></linearGradient></defs><path d="M150 222 5 64 Q150 -42 295 64 Z" fill="url(#nbsl-mow)" stroke="#b7d4bc" stroke-width="1.1"/><path d="M150 220 53 136 Q150 25 247 136 Z" fill="url(#nbsl-dirt)"/><path d="M150 201 87 133 150 72 213 133 Z" fill="#32634a" stroke="#f2e4cd" stroke-width="1.3"/><circle cx="150" cy="151" r="13" fill="#b99564" stroke="#dbc59e" stroke-width=".7"/><path d="M150 222 5 64 M150 222 295 64" fill="none" stroke="#f4eedc" stroke-width="1.5"/><path d="M150 75 154 79 150 83 146 79Z M88 129 92 133 88 137 84 133Z M212 129 216 133 212 137 208 133Z M146 200H154V204L150 208 146 204Z" fill="#fffaf1"/><path d="M24 71 Q150 -14 276 71" stroke="#dbe8d0" stroke-width="1" opacity=".5" fill="none"/></svg>';
  diamond.append(svg);main.append(diamond);
  const used=new Set();rows.forEach(r=>{const point=fieldPoints[r.pos];if(!point||used.has(r.pos))return;used.add(r.pos);const card=rowCard(g,side,r,lang,'nbsl-field-card');card.style.left=point[0]+'%';card.style.top=point[1]+'%';diamond.append(card);});
 }
 return result;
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
 }
 if(s.names||s.deck){
  if(s.names){const expected=presentationKey(frame,s.rows);if(s.expectedKey!==expected){s.expectedKey=expected;delete s.names.dataset.positioned;mode(root,'fallback');}}
  const index=groupFor(sel,s.rows);
  if(index!==s.active){
   s.active=index;const members=membersFor(s.rows,sel),active=new Set(members);
   if(s.chapter)s.chapter.textContent=String(members[0]+1).padStart(2,'0')+' – '+String(members.at(-1)+1).padStart(2,'0');
   for(const list of [s.names,s.fallback,s.deck].filter(Boolean)){
    list.style.setProperty('--nbsl-visible',String(members.length||1));Array.from(list.children).forEach((node,i)=>{node.classList.toggle('nbsl-current',active.has(i));node.style.order=String(members.indexOf(i));});
   }
   if(s.overviewEnabled){
    const overview=entryOverview(sel,s.rows),isWide=!!overview;
    if(isWide){s.names.dataset.overview=overview;s.fallback.dataset.overview=overview;s.board.dataset.overview=overview;}else{delete s.names.dataset.overview;delete s.fallback.dataset.overview;delete s.board.dataset.overview;}
    s.names.style.setProperty('--nbsl-visible','1');
    Array.from(s.names.children).forEach((node,i)=>node.classList.toggle('nbsl-current',!isWide&&active.has(i)));
   }
   if(s.shotCaption&&members.length){
    const r=s.rows[members[0]],p=r.player;
    if(s.jersey)s.jersey.textContent='#'+(p.no??'—');
    if(s.positionMap){
     for(const dot of s.positionMap.querySelectorAll('[data-pos]'))dot.classList.toggle('nbsl-map-active',dot.dataset.pos===r.pos);
     s.positionMap.setAttribute('aria-label',fullPos(r.pos,lang)+(r.pos==='DH'?' / '+word(lang,'守備位置なし','無守備位置','수비 위치 없음'):''));
    }
    s.shotCaption.textContent=sel.style==='3d-defense'?fullPos(r.pos,lang):r.order?word(lang,r.order+'番打者','第'+r.order+'棒',r.order+'번 타자'):word(lang,'先発投手','先發投手','선발 투수');
    s.shotMeta.textContent=sel.style==='3d-defense'?(r.pos==='DH'?word(lang,'守備位置なし','無守備位置','수비 위치 없음'):''):fullPos(r.pos,lang);
   }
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
G.NightStartingLineup=Object.freeze({styles,selection,presentationKey,formation,groupCount,groupFor,groupProgress,membersFor,packWidths,rectGap,shotTypes,labelLayout,previewSeed,roster,fitRect,appearance,fieldPoints,mapPoints,fullPos,entryRoute,entryOverview,arrivalMotions,arrivalProfiles,arrivalMotion,arrivalGround,groundCorrection,groupBounds,scoreboardReveal,render,syncModels,clear});
})();
