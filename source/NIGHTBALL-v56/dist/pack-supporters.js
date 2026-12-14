// Silent supporter movement. Audio for these generated motifs is retired;
// the existing BPMs only pace optional flags and crowd animation.
const book=Object.freeze({"owls":[124, 148, 0], "foxes":[118, 144, 1], "falcons":[112, 154, 2], "mariners":[126, 142, 3], "wolves":[122, 150, 4], "comets":[128, 152, 5], "npb-g":[124, 146, 6], "npb-db":[120, 140, 2], "npb-t":[116, 152, 3], "npb-c":[132, 158, 1], "npb-d":[114, 138, 0], "npb-s":[128, 149, 4], "npb-h":[126, 154, 5], "npb-f":[109, 139, 6], "npb-e":[115, 145, 1], "npb-m":[122, 148, 3], "npb-b":[130, 151, 5], "npb-l":[127, 153, 0], "npb-a":[112, 141, 2], "npb-v":[136, 162, 4], "kbo-ht":[124, 154, 1], "kbo-ss":[118, 143, 6], "kbo-lg":[114, 142, 0], "kbo-ob":[106, 136, 3], "kbo-kt":[132, 158, 4], "kbo-sk":[134, 160, 5], "kbo-lt":[116, 144, 2], "kbo-hh":[121, 147, 6], "kbo-nc":[120, 145, 4], "kbo-wo":[127, 155, 1], "apbc-taipei":[124, 152, 2], "apbc-korea":[112, 148, 3], "apbc-japan":[120, 148, 0], "apbc-australia":[126, 152, 5]});
const clocks=new WeakMap();
const noMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const isRetiredSupporterTrack=id=>typeof id==='string'&&id.startsWith('7p-supporters:');
export function supportersScope(g){
 return !!g?.qualityMatch&&!g.onlineGame&&!g.mirror&&!g.replayView&&!g.spectate&&!g.fastForward&&!g.worldMusic;
}
// Update visual excitement from confirmed score changes, never from an audio
// device or a random number. No samples are downloaded or played by this module.
export function syncSupporterVisuals(g,settings,active){
 if(!g)return;
 const use=settings?.supporters===true&&supportersScope(g);
 let c=clocks.get(g);
 if(!c&&use){c={home:g.homeScore,away:g.awayScore,stamp:-1,scoringSide:0,side:0,beat:0,style:0,energy:0};clocks.set(g,c);}
 if(!c)return;
 c.enabled=use;
 const side=g.side,phase=g.phase;
 if(!use||!active||g.paused||['change','intro','ended'].includes(phase)){
  c.home=g.homeScore;c.away=g.awayScore;c.stamp=-1;return;
 }
 if(c[side]<g[side+'Score']&&(phase==='result'||phase==='field'&&g.batFinished&&g.field?.resolved)&&!g.baseCall?.pending&&g.field?.resolved!==false){
  c.stamp=g.time||0;c.scoringSide=side==='home'?1:-1;
 }
 c.home=g.homeScore;c.away=g.awayScore;
}
export function supporterPulse(g){
 const c=clocks.get(g);
 if(!c?.enabled||!supportersScope(g))return null;
 const side=g.side,risp=!!(g.field?.characterChanceBefore??(g.bases?.[1]||g.bases?.[2]));
 const style=book[g.teams?.[side]?.id];
 if(!style)return null;
 const frame=g.time||0;
 c.beat=(frame*.001*style[risp?1:0]/60)%32;
 c.style=style[2];c.side=side==='home'?1:-1;
 c.energy=risp?.72:.47;
 if(c.stamp>=0&&frame>=c.stamp&&frame-c.stamp<2400&&c.scoringSide===c.side)
  c.energy+=Math.min(1,(2400-(frame-c.stamp))/500)*.77;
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
