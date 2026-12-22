// PLAYER FILE / 04. A roster ID is NOT a visual key, nor vice versa.
// Never substitute a source player's ID in a game/actor, even for two-way
// players: base runners, scoring, tags and camera locks use the game ID.
import {roleKeys,aliases} from './pack-player-cards.js?v=394';
import {portraits,selectPortrait} from './human-portraits.js?v=398';
import {visualSeed} from './visual-foundation.js?v=383';

export function playerMode(g){
 if(!g?.regularPlay||g.onlineGame||g.mirror||g.variety||g.realBoard||g.derby||g.apbcFixtureId)return false;
 if(g.competition)return g.competition==='apbc2026'&&!g.worldFixture;
 if(g.replayView&&g.closePlayPresentationEnabled===false)return g.playerExhibition04===true;
 return g.qualityMatch!==false;
}
const recipes={
 // cut of jersey, ready hand, running gait, plate habit, pre-pitch ritual
 P:[['tall','lean','classic','broad'],[7,9,12],[5,7,9],[2,4,10],[1,2,7,9,13,15,19]],
 R:[['classic','lean','broad','power'],[1,3,5,12],[1,3,5,9],[2,5,7,14],[3,4,5,8,10,12,16,18]],
 K:[['broad','power','classic'],[1,6,9],[3,6,10],[6,7,9],[2,8,11,14,17,20]],
 C:[['broad','classic','power'],[1,3,6,14],[3,5,6,10],[1,2,8,15,19],[2,5,6,8,12]],
 H:[['power','broad','tall'],[2,7,10,12],[3,4,7,10],[4,5,6,7,9,13,14,18,20],[3,8,12]],
 Q:[['quick','lean','quick','classic'],[3,5,8,9,15],[1,2,8,9],[1,3,8,11,12,16,19],[4,6,10]],
 B:[['broad','classic','power'],[1,6,11,14],[4,5,6,10],[2,5,6,7,10,13,15],[3,7,9]],
 I:[['quick','classic','lean'],[1,3,5,9,12,14],[1,2,5,6,8],[1,2,3,10,11,12,16],[4,8,11]],
 O:[['lean','classic','tall','quick'],[2,4,8,10,13,15],[2,4,7,8,9],[3,6,9,12,14,17,20],[7,8,9]],
 D:[['quick','lean','classic'],[4,8,10,15],[1,2,8],[6,12,16],[5,6,8,15]]
};
const widths={
 // within each of the original six bases: power/room, short stroke, other
 standard:[[1,4,5,7,10],[2,3,6,8,9],1,10],open:[[11,14,15,16],[12,13,17,18],11,18],
 closed:[[19,20,21,23],[22,24,25,26],19,26],legkick:[[27,29,30,32,33],[28,31,34],27,34],
 nostride:[[35,36,38,39,41],[37,40,42],35,42],upright:[[43,44,45,49,50],[46,47,48],43,50]
};
const deliveries={
 // SP: wider arc/two beats. RP/CL: compact or faster hands.
 overhand:[[1,3,4,5,6,8,9],[2,5,7,10]],threequarter:[[11,12,13,16,17,19,20],[14,15,16,18]],
 sidearm:[[21,22,23,26,27,30],[24,25,28,29]],submarine:[[31,32,33,34,36,38,40],[35,37,39,40]]
};
const idOf=(kind,n)=>kind+'-'+String(n).padStart(2,'0');
const cuts={
 // Individual art-direction exceptions. No claim of an athlete likeness.
 'o1':{body:'classic'},'o12':{body:'broad',beard:'chin'},'o5':{body:'quick'},
 'o3':{body:'power'},'o6':{eye:'leaf',hair:'crew',brow:'pencil',beard:'chinstrap'},
 'npb-g-p-extra-2050423':{body:'broad'},
 'npb-db-p4':{body:'broad'},'npb-db-p1':{body:'classic'},
 'npb-f-p-extra-2106284':{body:'quick',eye:'wind',hair:'reed',brow:'ridge',beard:'none'}
};
const glove=[0x442930,0x7d472c,0x2d3442,0xa86436,0x602727,0x683b32,0xbc7c48,0x3e4541];
const timber=[0xdcb780,0x8d5635,0x513532,0x362b29,0xe0c28e,0xb17041,0xc59a68,0x774431];
const cache=new Map();
function card(p,id,key,role){
 const seed=label=>visualSeed('04/bbg/'+key+'/'+label),pick=(label,choices)=>choices[seed(label)%choices.length];
 const [body,ready,run,entry,ritual]=recipes[role],portrait=selectPortrait({id:key});
 portrait.body=pick('build',body);
 // Keep the brow clear of the fringe and the corners of wide mouths clear
 // of moustache tips; retain the original game's palette (not a nationality).
 const highEye=['rookie','amber','round','cedar-nut','orchid'].includes(portrait.eye);
 const shades=!['P','R','K','C'].includes(role)&&seed('optics')%8===0;
 if(highEye||shades){
  portrait.brow=pick('rim',['pencil','pine','seed','bar','soft']);
  portrait.hair=pick('trim',['crew','brush','temple','mullet','slick','wicket','flat']);
 }
 if(['box','handlebar','horseshoe','pencil-stache','spade','anchor'].includes(portrait.beard)&&['grin','bow','grit','smirk'].includes(portrait.mouth))portrait.beard=pick('jaw',['none','chin','chinstrap']);
 Object.assign(portrait,cuts[key]);
 const bat=globalThis.NightGame.battingForm(p),pitch=globalThis.NightGame.pitchingForm(p);
 const b=widths[bat],d=deliveries[pitch],power=['H','B','C'].includes(role),quick=['Q','I','D'].includes(role);
 const short=role==='K'||role==='R';
 const from=(bank,label,n)=>idOf(bank,1+seed(label)%n);
 const handed=p.throwHand||(p.pos==='P'?p.hand:null);
 const equipment={
  pitcher:from('pitcher','web',5),catcher:from('catcher','pocket',3),
  infield:from('infield','slot',5),outfield:from('outfield','reach',3),first:from('first','scoop',3),
  gloveColor:pick('leather',glove),wood:from('wood','timber',8),alloy:from('alloy','alloy',3),
  batColor:pick('barrel',timber),helmet:from('helmet','shell',3),mask:from('mask','cage',3),
  armour:from('armour','padding',3),batting:from('batting','grip',5),cleat:from('cleat','spikes',5),
  elbow:from('elbow','elbow',3),shin:from('shin','shin',3),
  sunglasses:shades?from('shades','frame',5):false,
  wristband:pick('wrist',power?[0,1,3,3]:quick?[0,1,2]:[2,3,handed==='L'?0:1]),
  necklace:false
 };
 const motionIds={
  run:idOf('run',pick('gait',run)),entry:idOf('entry',pick('entry',entry)),
  ritual:idOf('ritual',pick('ritual',ritual)),ready:idOf('ready',pick('ready',ready)),
  strikeout:from('strikeout','strikeout',15),homer:from('homer','homer',15),cheer:from('cheer','cheer',20)
 };
 if(b)motionIds.bat=idOf('bat',power?pick('swing/'+p.hand,b[0]):quick?pick('swing/'+p.hand,b[1]):b[2]+seed('swing/'+p.hand)%(b[3]-b[2]+1));
 if(d)motionIds.pitch=idOf('pitch',pick('delivery/'+handed,d[short?1:0]));
 return {key,role,id,hand:p.hand,throwHand:p.throwHand,pos:p.pos,pitchingForm:p.pitchingForm,battingForm:p.battingForm,portrait,equipment,motionIds};
}
// Renderer views are lightweight and unshared with game snapshots. Fielders
// are new {...profile} objects each frame, so avoid a cache keyed by object.
export function playerView(g,club,p){
 if(!p?.id||!playerMode(g)||club?.customModel&&club.customModel!=='normal'||!globalThis.NightGame)return p;
 const id=p.id,key=Object.hasOwn(aliases,id)?aliases[id]:id;
 // APBC reserve candidates are missing from the original style table.
 let role=Object.hasOwn(roleKeys,key)?roleKeys[key]:null;
 if(!role&&id.includes('-reserve-')&&globalThis.NightRoster26?.info(p)){
  role=p.pos==='P'?(p.role==='SP'?'P':'R'):p.pos==='C'?'C':['OF','LF','CF','RF'].includes(p.pos)?'O':'I';
 }
 if(!role)return p;
 let row=cache.get(id);
 if(!row||row.hand!==p.hand||row.throwHand!==p.throwHand||row.battingForm!==p.battingForm||row.pitchingForm!==p.pitchingForm){
  row=card(p,id,key,role);cache.set(id,row);
 }
 const edit=p.portrait||p.equipment||p.motionIds;
 const signature=edit?JSON.stringify([p.portrait,p.equipment,p.motionIds]):'';
 if(row.view&&row.sig===signature&&row.view.name===p.name&&row.view.no===p.no&&row.view.pos===p.pos&&row.view.fieldPos===p.fieldPos)return row.view;
 const portrait=edit?{...row.portrait,...p.portrait}:row.portrait;
 const equipment=edit?{...row.equipment,...p.equipment}:row.equipment;
 if(p.equipment?.shades!=null&&p.equipment.sunglasses==null)equipment.sunglasses=p.equipment.shades;
 const motionIds=edit?{...row.motionIds,...p.motionIds}:row.motionIds;
 row.sig=signature;
 // Scope the returned data to renderer fields only. Team and game IDs are
 // those captured at this instant, not resolved via a current lineup.
 const marker='04/'+key+'/'+signature;
 return row.view={id,name:p.name,no:p.no,hand:p.hand,throwHand:p.throwHand,fieldPos:p.fieldPos,pos:p.pos,field:p.field,power:p.power,run:p.run,
  portrait,equipment,motionIds,style04:marker,styleKey04:key,role04:row.role};
}

const byId=Object.fromEntries(Object.entries(portraits).map(([k,rows])=>[k,new Map(rows.map(row=>[row[0],row]))]));
const skin=['#e6ad86','#f6c59c','#d49369','#edb489','#f0ba94','#b67555','#a76145','#e5a57c'];
const ink=['#33222a','#362838','#4a3331','#2b2932','#663e33','#251d25','#865b42'];
const fit=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const hex=val=>typeof val==='number'?'#'+val.toString(16).padStart(6,'0'):val;
function ellipse(c,x,y,w,h,color,rot=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,rot,0,2*Math.PI);c.fill();
}
// The card uses the same named shape parameters as the WebGL shell, rather
// than choosing another portrait by uniform number. Only the optional 2D
// edge, textile seams, highlights and jaw marks are screen-space art.
export function drawCard(c,g,side,p,kit,expr='neutral',x=0,y=0,d=256){
 const team=g?.teams?.[side],club=globalThis.NightDream?.appearance(team,p)||team;
 const v=playerView(g,club,p);if(!v?.style04)return false;
 const ids=selectPortrait(v),f=byId.face.get(ids.face),e=byId.eye.get(ids.eye),b=byId.brow.get(ids.brow),m=byId.mouth.get(ids.mouth),h=byId.hair.get(ids.hair),body=byId.body.get(ids.body),beard=byId.beard.get(ids.beard);
 const k=kit||globalThis.NightUniforms?.resolvedKit(club,side,g.uniformKits?.[side])||{},hat=hex(k.cap||club?.color||'#203456'),brim=hex(k.visor||hat),trim=hex(k.trim||brim),shirt=hex(k.shirt||'#f1f1ed');
 const flesh=skin[ids.skin],hair=ink[ids.ink];
 c.save();
 try{
  c.translate(x,y);c.scale(d/256,d/256);
  c.lineJoin=c.lineCap='round';c.textAlign='center';
  // Sleeve curve, V-neck and shirt lettering all follow the player's kit.
  c.save();c.translate(128,0);c.scale(body[1],1);
  c.fillStyle=shirt;c.beginPath();c.moveTo(-96,251);c.quadraticCurveTo(-91,193,-32,178);c.lineTo(32,178);c.quadraticCurveTo(91,193,96,251);c.closePath();c.fill();
  c.strokeStyle=trim;c.lineWidth=6;c.beginPath();c.moveTo(-33,183);c.lineTo(0,207);c.lineTo(33,183);c.stroke();
  c.fillStyle=hex(k.letters||hat);c.font='italic 900 15px sans-serif';c.fillText(String(k.wordmark||club?.short||''),0,226,113);
  c.font='900 15px sans-serif';c.fillStyle=hex(k.number||hat);c.fillText(String(p.no??''),0,244,70);c.restore();
  const chin=118+188*f[3],w=75*f[1];
  for(const s of [-1,1])ellipse(c,128+s*(w-2),123,12*f[6],14*f[6],flesh);
  const grad=c.createRadialGradient(105,105,7,128,118,99);
  grad.addColorStop(0,flesh);grad.addColorStop(.72,flesh);grad.addColorStop(1,'#805140');
  c.beginPath();c.moveTo(128,40);c.bezierCurveTo(165,40,128+w,57,128+w,112);
  c.bezierCurveTo(128+w,157,128+53*f[2],chin,128,chin);
  c.bezierCurveTo(128-53*f[2],chin,128-w,157,128-w,112);c.bezierCurveTo(128-w,57,91,40,128,40);
  c.fillStyle=grad;c.fill();
  c.save();c.clip();
  // Fringe uses the original nine locks and sideburn length.
  c.fillStyle=hair;c.beginPath();c.moveTo(40,74);c.lineTo(40,116-h[2]*1.1);
  for(let i=0;i<9;i++)c.lineTo(128+(i-4)*w*.22,fit(101-h[1][i]*1.7,80,i===0||i===8?129:101));
  c.lineTo(216,116-h[2]*1.1);c.lineTo(216,54);c.closePath();c.fill();
  if(beard&&beard[1]){
   c.strokeStyle=hair;c.lineWidth=beard[2]>.3?19:10;c.beginPath();
   const spread=Math.min(75,beard[3]*57),top=chin-(beard[3]>1?47:12);
   c.moveTo(128-spread,top);c.bezierCurveTo(128-spread*.83,chin+1,128+spread*.83,chin+1,128+spread,top);c.stroke();
  }
  c.restore();
  for(const s of [-1,1]){
   const X=128+s*(27+170*e[7]),Y=125,eye='#20212e',blink=expr==='blink';
   ellipse(c,128+s*44,143,12,4,'#d6766a80',s*.13);
   const rx=e[1]*180,ry=e[2]*188;
   if(blink){c.strokeStyle=eye;c.lineWidth=4;c.beginPath();c.moveTo(X-rx,Y);c.quadraticCurveTo(X,Y+7,X+rx,Y);c.stroke();}
   else{
    ellipse(c,X,Y,rx,ry,eye,-s*e[3]);
    ellipse(c,X-rx*.26,Y-ry*.35,rx*.25,ry*.24,'#fff9ec');
   }
   const width=b[1]*202;c.strokeStyle=hair;c.lineWidth=b[2]*310;
   c.beginPath();c.moveTo(X-s*width,106+b[3]*190);c.quadraticCurveTo(X+b[5]*width,105-b[4]*275,X+s*width,106-b[3]*190);c.stroke();
  }
  ellipse(c,128,144,4,3,'#7a433b61');
  if(beard?.[5])for(const s of [-1,1]){
   c.strokeStyle=hair;c.lineWidth=4.8;c.beginPath();c.moveTo(128+s*2,150);
   c.quadraticCurveTo(128+s*14,148,128+s*182*beard[5],151+beard[6]*182);c.stroke();
  }
  if(beard?.[8])ellipse(c,128,175,7,3+beard[8]*38,hair);
  const mw=m[1]*217,smile=m[2]*288+(expr==='happy'?4:0);
  c.strokeStyle='#692f37';c.lineWidth=3.3;c.beginPath();c.moveTo(128-mw,159-smile*.5+m[3]*144);c.quadraticCurveTo(128,159+smile,128+mw,159-smile*.5-m[3]*144);c.stroke();
  if(v.equipment.sunglasses&&v.equipment.sunglasses!=='none'){
   c.strokeStyle=hat;c.lineWidth=2.5;c.beginPath();c.moveTo(116,122);c.lineTo(140,122);c.stroke();
   for(const s of [-1,1]){ellipse(c,128+s*29,125,21,14,'#3375a534');c.stroke();}
  }
  const fabric=c.createLinearGradient(58,16,197,96);fabric.addColorStop(0,hat);fabric.addColorStop(.75,hat);fabric.addColorStop(1,brim);
  c.fillStyle=fabric;c.beginPath();c.moveTo(51,88);c.bezierCurveTo(52,26,83,13,128,13);c.bezierCurveTo(173,13,204,26,205,88);c.closePath();c.fill();
  c.strokeStyle='#fff3';c.lineWidth=2;c.beginPath();c.moveTo(88,81);c.quadraticCurveTo(92,23,128,14);c.quadraticCurveTo(164,23,168,81);c.stroke();
  ellipse(c,128,14,7,4,brim);ellipse(c,128,85,79,10,brim);
  c.font='900 31px sans-serif';c.strokeStyle='#172036';c.lineWidth=3;c.fillStyle='#fff';const mark=String(k.capMark||club?.mark||'N').slice(0,4);c.strokeText(mark,128,65,68);c.fillText(mark,128,65,68);
 }finally{c.restore();}
 return true;
}
// starting-lineup.js is a classic script, so expose only a drawing function.
globalThis.NightDrawRosterCard=drawCard;

// Canvas compatibility: keep the exact sphere rig and the projected eye,
// mouth and blink controllers. Paint a clipped fringe/nape on the sphere
// itself; do not send WebGL vertex buffers to Canvas.drawImage().
export function clearLite(a){
 const s=a?._lite04;if(!s)return;
 delete s.head.ink04;
 for(const [mesh,mat,scale] of s.before){mesh.material=mat;mesh.scale.copy(scale);}
 a.head.position.y=s.y;a.pelvis.scale.copy(s.hips);a._lite04=null;
}
export function fitLite(a){
 const s=a?._lite04;if(!s)return;
 a.head.position.y=s.cut[8];a.pelvis.scale.set(s.cut[1],1,s.cut[2]);
}
export function useLite(r,a,p){
 if(!p?.style04||!r.gl.isSoftwareRenderer||!a.head||!a.pelvis)return;
 const head=a.head.children.find(m=>m.isMesh&&m.position.lengthSq()===0&&m.scale.x>.4&&m.scale.x<.45);
 if(!head)return;
 const ids=selectPortrait(p),cut=byId.body.get(ids.body),f=byId.face.get(ids.face),e=byId.eye.get(ids.eye),b=byId.brow.get(ids.brow);
 const members=[...a.head.children,...a.body.children].filter(m=>m.material===head.material);
 const before=[...members,...a.eyes.map(eye=>eye.children[0]),...a.brows].map(m=>[m,m.material,m.scale.clone()]);
 a._lite04={head,cut,before,ids,y:a.head.position.y,hips:a.pelvis.scale.clone()};
 const paint=r.mat('04-ink/'+ids.skin,skin[ids.skin],.73);
 for(const m of members)m.material=paint;
 head.scale.x*=f[1];head.scale.y*=f[3]/.411;
 for(const eye of a.eyes){eye.children[0].scale.x=e[1];eye.children[0].scale.y=e[2];}
 for(const brow of a.brows){brow.scale.x*=b[1]/.064;brow.scale.y*=b[2]/.014;}
 const hair=byId.hair.get(ids.hair),beard=byId.beard.get(ids.beard),color=ink[ids.ink];
 head.ink04=(ctx,angle)=>{
  ctx.clip();ctx.fillStyle=color;
  ctx.beginPath();ctx.moveTo(-1,-1);ctx.lineTo(-1,.25-angle*.08);
  if(angle<-.3)ctx.lineTo(0,.22-hair[3]*.016);
  else for(let i=0;i<=8;i++)ctx.lineTo((i-4)*.227,-.11-hair[1][i]*.028);
  ctx.lineTo(1,.25-angle*.08);ctx.lineTo(1,-1);ctx.fill();
  if(!beard||angle<.4)return;
  ctx.strokeStyle=color;ctx.lineWidth=.12;ctx.lineCap='round';
  if(beard[1]){const spread=beard[3]*.63;ctx.beginPath();ctx.moveTo(-spread,.99-spread*.54);ctx.quadraticCurveTo(0,.99+spread*.26,spread,.99-spread*.54);ctx.stroke();}
  if(beard[5]){ctx.lineWidth=.066;ctx.beginPath();ctx.moveTo(-beard[5]*2,.36);ctx.quadraticCurveTo(0,.30,beard[5]*2,.36);ctx.stroke();}
 };
 fitLite(a);
}
