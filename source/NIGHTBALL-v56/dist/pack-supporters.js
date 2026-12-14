// Original BBG supporter book. Values = [normal BPM, runners-in-scoring-position BPM, section style].
// The compressed tracks are never fetched by the home screen or by this module.
const book=Object.freeze({"owls":[124, 148, 0], "foxes":[118, 144, 1], "falcons":[112, 154, 2], "mariners":[126, 142, 3], "wolves":[122, 150, 4], "comets":[128, 152, 5], "npb-g":[124, 146, 6], "npb-db":[120, 140, 2], "npb-t":[116, 152, 3], "npb-c":[132, 158, 1], "npb-d":[114, 138, 0], "npb-s":[128, 149, 4], "npb-h":[126, 154, 5], "npb-f":[109, 139, 6], "npb-e":[115, 145, 1], "npb-m":[122, 148, 3], "npb-b":[130, 151, 5], "npb-l":[127, 153, 0], "npb-a":[112, 141, 2], "npb-v":[136, 162, 4], "kbo-ht":[124, 154, 1], "kbo-ss":[118, 143, 6], "kbo-lg":[114, 142, 0], "kbo-ob":[106, 136, 3], "kbo-kt":[132, 158, 4], "kbo-sk":[134, 160, 5], "kbo-lt":[116, 144, 2], "kbo-hh":[121, 147, 6], "kbo-nc":[120, 145, 4], "kbo-wo":[127, 155, 1], "apbc-taipei":[124, 152, 2], "apbc-korea":[112, 148, 3], "apbc-japan":[120, 148, 0], "apbc-australia":[126, 152, 5]});
const prefix='7p-supporters:';
const kinds=['cheer','chance','hit','score','homer','victory'];
const clocks=new WeakMap();
const noMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export function stitchTrack(buffer,info){
 // MP3 bit reservoirs and browser resamplers may smear a few samples into
 // the silent splice. Apply a 3 ms curve only to the two edges of the loop.
 if(!['cheer','chance'].includes(info.kind)||!buffer.sampleRate)return buffer;
 const n=Math.ceil(.003*buffer.sampleRate),a=Math.round(info.loopStart*buffer.sampleRate),b=Math.round(info.loopEnd*buffer.sampleRate);
 if(a<n||b+n>buffer.length)throw Error('Truncated team loop');
 for(let channel=0;channel<buffer.numberOfChannels;channel++){
  const data=buffer.getChannelData(channel);
  for(let i=0;i<n;i++){
   const weight=Math.sin(Math.PI*.5*i/n)**2;
   data[a+i]*=weight;data[a-i-1]*=weight;data[b-i-1]*=weight;data[b+i]*=weight;
  }
 }
 return buffer;
}
export function supportersScope(g){
 return !!g?.qualityMatch&&!g.onlineGame&&!g.mirror&&!g.replayView&&!g.spectate&&!g.fastForward&&!g.worldMusic;
}
export function supportersId(club,kind){
 return Object.hasOwn(book,club)&&kinds.includes(kind)?prefix+club+':'+kind:null;
}
export function supporterInfo(id){
 if(!id?.startsWith?.(prefix))return null;
 const [,club,kind]=id.split(':');
 if(supportersId(club,kind)!==id)return null;
 const [base,up,style]=book[club],bpm=['chance','score','homer'].includes(kind)?up:base;
 return {club,kind,bpm,style,loopStart:.5*60/bpm,loopEnd:32.5*60/bpm,url:new URL('./assets/pack-supporters/'+club+'-'+kind+'.mp3',import.meta.url)};
}
export const isSupport=id=>typeof id==='string'&&id.startsWith(prefix);
export function supportersPlate(g){
 const player=g.batter?.id,pa=g.box?.[player]?.pa||0;
 return [g.inning,g.half,player,Math.max(0,pa-(g.batFinished?1:0))].join('/');
}
// Each game owns its short-lived visual conductor. No property is written into a
// game, field or recording, and no animation ever calls the match random stream.
function clock(g){
 let c=clocks.get(g);
 if(!c){c={home:g.homeScore,away:g.awayScore,stamp:-1,side:0,beat:0,style:0,energy:0,startedAt:0,enabled:false,win:false};clocks.set(g,c);}
 return c;
}
export function bindBeat(g,request,ctx){
 if(!g||!request.loop||!request.info)return;
 const c=clock(g);c.ctx=ctx;c.req=request;
}
export function syncSupporters(m,g,s,keys,defaultHit,actor){
 if(!g)return;
 const use=s.supporters===true&&supportersScope(g);
 const c=clocks.get(g)||(use?clock(g):null);
 if(!c)return;
 c.enabled=use;
 const active=use&&m.enabled&&m.pageActive&&(!m.replayActive||m.awaitingReplay)&&!g.paused;
 const side=g.side,other=side==='home'?'away':'home',end=g.phase==='ended',change=g.phase==='change';
 if(!active||change||end||!s.cheer){
  for(const slot in m.slots){
   const q=m.slots[slot];
   if(slot!=='preview'&&isSupport(q.id)&&(!active||change||end&&q.resultKind!=='victory'||q.loop&&!s.cheer))m.stop(slot);
  }
 }
 // Snapshot while muted, paused or replaying. Never queue old outcomes for return.
 if(!active||change||end||g.phase==='intro'){
  c.home=g.homeScore;c.away=g.awayScore;
  if(!active||change){c.stamp=-1;c.hit=null;}
 }
 if(end){
  if(c.win||!active||!s.results||!m.audio.context)return;
  c.win=true;
  if(g.homeScore===g.awayScore)return;
  const win=g.homeScore>g.awayScore?'home':'away',club=g.teams[win]?.id;
  if(s.assignments['team:'+club]?.hit==='off')return;
  const song=supportersId(club,'victory');
  if(song)void m.start('result:'+win+':supporters',song,false,null,'victory');
  return;
 }
 if(!active||change||g.phase==='intro')return;
 const current=g[side+'Score'];
 if(c[side]<current&&(g.phase==='result'||g.phase==='field'&&g.batFinished&&g.field?.resolved)&&!g.baseCall?.pending&&g.field?.resolved!==false){
  c[side]=current;c.stamp=g.time||0;c.side=side==='home'?1:-1;
  const player=g.batter?.id,team=actor(g,side,player)?.id;
  const key=supportersPlate(g);
  // An explicit hit selection (including OFF) or a built-in record always wins.
  if(!s.results||!m.audio.context||keys(g,side,player).some(k=>s.assignments[k]?.hit)||
     (defaultHit(team,'hit')&&g.field?.hitMusicPlayed)||c.score===key)return;
  const kind=g.field?.outcome==='hr'?'homer':'score',id=supportersId(team,kind);
  if(id){
   c.score=key;
   // A scoring single resolved after an early, undisputed hit may get the
   // short scoring reply; never stack a just-triggered generic hit on top.
   const hit='result:'+side+':hit',prev=m.slots[hit];
   if(prev&&isSupport(prev.id))m.stop(hit);
   void m.start('result:'+side+':supporters',id,false,m.atBat,kind);
  }
 }
 if(c[other]!==g[other+'Score'])c[other]=g[other+'Score'];
}
export function supporterHit(m,g,team,side){
 if(!m.settings?.supporters||!supportersScope(g)||!m.settings.results||m.replayActive||side!==g.side)return null;
 const c=clock(g),key=supportersPlate(g);
 if(c.hit===key||c.score===key||g.baseCall?.pending||g.field?.foul||g.field?.outcome==='hr'||c[side]<g[side+'Score'])return null;
 c.hit=key;
 return supportersId(team,'hit');
}
export function supporterPulse(g){
 const c=clocks.get(g);
 if(!c?.enabled||!supportersScope(g))return null;
 const q=c.req,side=g.side,risp=!!(g.field?.characterChanceBefore??(g.bases?.[1]||g.bases?.[2]));
 const live=q?.source&&!q.cut&&q.side===side&&q.volume>0&&c.ctx?.state==='running';
 const style=book[g.teams?.[side]?.id];
 if(!style&&!live)return null;
 const frame=g.time||0;
 const silentBpm=style?.[risp?1:0]||118;
 c.beat=live?((c.ctx.currentTime-q.started)*q.info.bpm/60-.5)%32:(frame*.001*silentBpm/60)%32;
 c.style=live?q.info.style:style[2];
 c.energy=risp?.72:.47;
 if(c.stamp>=0&&frame>=c.stamp&&frame-c.stamp<2400&&c.side===(side==='home'?1:-1))
  c.energy+=Math.min(1,(2400-(frame-c.stamp))/500)*.77;
 c.side=side==='home'?1:-1;
 if(g.paused||g.presentationMode==='fast'||globalThis.nightSettings?.reduceMotion||noMotion?.matches)c.energy=0;
 return c;
}
// Four authored poses per special tile, over the existing jersey and face.
// Camera-facing sprites retain their original bounds and draw call count.
export function supporterProp(c,i,f,team,trim,skin,trace,disk){
 const type=i%16;
 if(type>3)return false;
 const ink='#ffecba',navy='#142440';
 const color=team,tilt=[-.26,.035,.29,.11][f];
 if(type===0){
  c.save();c.translate(27,57);c.rotate(tilt);
  trace([[0,3],[0,-49]],2.2,ink);
  c.beginPath();c.moveTo(0,-48);c.quadraticCurveTo(12,-52,22,-47);c.lineTo(29,-47+f);
  c.lineTo(27,-33+f);c.quadraticCurveTo(13,-38,0,-33);c.closePath();
  c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
  trace([[4,-39],[11,-45],[19,-39]],2.5,ink);c.restore();
  trace([[13,63],[9,52],[26,49]],6,skin);
 }else if(type===1){
  const x=[19,32,45,31][f],y=[17,10,17,23][f];
  trace([[48,62],[56,39],[x,y]],6.4,skin);
  c.save();c.translate(x,y);c.rotate([-.76,.05,.77,-.09][f]);
  trace([[-18,-2],[-8,1],[6,-1],[18,2]],8,ink);
  trace([[-18,-2],[-8,1],[6,-1],[18,2]],4,color);
  for(const s of [-1,1])trace([[17*s,2*s],[20*s,3*s]],3,trim);c.restore();
 }else if(type===2){
  const y=88;disk(32,y+9,20,6,navy);c.fillStyle=color;c.fillRect(12,y-7,40,16);
  for(let j=14;j<46;j+=8)trace([[j,y-4],[j+4,y+7],[j+8,y-4]],1.5,ink);
  disk(32,y-7,20,7,navy);disk(32,y-7,18,5,ink);
  for(const sign of [-1,1]){
   const end=sign===(f%2?1:-1)?62:80;
   trace([[32+sign*23,69],[32+sign*7,end]],2.6,ink);
   disk(32+sign*7,end,3,3,color);
  }
 }else{
  const y=(f===1||f===2)?29:44;
  trace([[49,63],[57,54],[56,y+12]],6,skin);
  c.save();c.translate(56,y+5);c.rotate(tilt);
  c.fillStyle=color;c.beginPath();c.moveTo(-3,8);c.lineTo(-7,-10);c.lineTo(7,-10);c.lineTo(3,8);c.fill();
  disk(0,-10,7,3,ink);disk(0,-10,6,2,navy);c.restore();
 }
 return true;
}
// CanvasSceneRenderer: a bounded subset of occupied seats instead of another
// crowd mesh. The front-most characters, ball and HUD are drawn afterwards.
const terraces=new WeakMap();
export function bindTerrace(renderer,crowd,g,attendance){
 const gl=renderer?.gl;
 if(!gl?.isSoftwareRenderer)return;
 if(!supportersScope(g)||!globalThis.nightSettings?.music?.supporters){terraces.delete(gl);return;}
 let t=terraces.get(gl);
 if(!t||t.mesh!==crowd.mesh||t.g!==g||t.attendance!==attendance){
  const rows=[];
  for(const s of [-1,1]){
   const candidates=crowd.rows.filter(f=>f.seed<attendance&&f.x*s>37&&f.z< -42&&f.z> -110&&f.y>4&&f.y<19);
   for(let i=0;i<Math.min(17,candidates.length);i++)rows.push(candidates[Math.floor(i*candidates.length/Math.min(17,candidates.length))]);
  }
  t={mesh:crowd.mesh,g,attendance,rows};terraces.set(gl,t);
 }
}
export function paintTerrace(gl,scene,c,w,h,v){
 const t=terraces.get(gl);
 if(!t||!t.mesh.visible||!t.mesh.parent?.visible||!t.mesh.count)return;
 const g=t.g;
 if(!['result','aim','intro','change'].includes(g.phase)||g.baseCall?.pending||g.startBlocked)return;
 const p=supporterPulse(g);
 if(!p?.energy)return;
 const matrix=t.mesh.matrixWorld,beat=p.beat;
 c.save();c.globalAlpha=.92;
 let i=0;
 for(const f of t.rows){
  const home=f.seed<.48;
  if(!home&&f.seed<=.70||home!==(p.side===1))continue;
  v.set(f.x,f.y+1.1,f.z).applyMatrix4(matrix).applyMatrix4(gl.view);
  const d=-v.z;if(d<12||d>182)continue;
  const r=Math.min(11,h*gl.proj.elements[5]/(2*d));
  v.applyMatrix4(gl.proj);
  if(Math.abs(v.x)>.99||Math.abs(v.y)>.96||Math.abs(v.x)<.22||v.z>1)continue;
  const x=(v.x+1)*w*.5,y=(1-v.y)*h*.5;
  const shift=Math.sin(beat*Math.PI*(1+p.style%2)+f.seed*3+Math.floor(f.x/9)*.68);
  c.fillStyle=g.teams[g.side].color;
  const rise=p.energy>.9?r*.31:0;
  c.fillRect(x-r*.23,y-r*.6-rise,r*.46,r*.77);
  c.fillStyle='#eed7a2';
  c.fillRect(x-r*.47+shift*r*.14,y-r*(.72+.14*shift)-rise,r*.94,Math.max(1,r*.14));
  if(++i%4===0){
   c.fillRect(x-r*.26,y-r*1.14-rise,1,r);
   c.fillStyle=g.teams[g.side].color;c.fillRect(x-r*.26,y-r*1.14-rise,r*(.44+.3*shift),r*.31);
  }
 }
 c.restore();
}
