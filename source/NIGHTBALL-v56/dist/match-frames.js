// Original side-stands ornaments. One team key per ordinary/custom/draft
// club. This rasterizes into the existing 4 phases; zero additional fans.
export function standStyle(club) {
 let h=2166136261;
 for(const c of String(club?.id||club?.name||club?.color||'home'))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return {bars:2+h%4,reverse:!!(h&4),slope:(h&8)?1:-1,mark:(h>>>5)%4,drummer:h%16};
}
export function paintSupport(ctx,club,i,pose,prop,team,trim,frame,disk,trace) {
 const t=standStyle(club),ink='#f1e6c3',navy='#11223d';
 if(i%16===t.drummer) {
  // Drum hoop, shell, ties, mallets. Stable cell through all four poses.
  const x=31,y=(frame<2?88:79);
  ctx.fillStyle=team;ctx.fillRect(14,y-7,34,16);
  disk(x,y+9,17,5,navy);disk(x,y-8,18,6,navy);disk(x,y-8,16,5,ink);
  for(let j=-12;j<15;j+=7)trace([[x+j,y-2],[x+j+3,y+6],[x+j+7,y-2]],1.7,ink);
  for(const sign of [-1,1]) {
   const top=y-10-((frame%2)===(sign===1?0:1)?8:0);
   trace([[x+sign*20,y-17],[x+sign*6,top]],2.2,ink);
   disk(x+sign*6,top,3,3,team);
  }
 } else if(pose>=.16&&pose<.24) {
  const y=frame===2?37:27;
  ctx.save();ctx.translate(54,y);ctx.rotate(-.32*t.slope);
  ctx.fillStyle=team;ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(4,0);ctx.lineTo(9,-21);ctx.lineTo(-9,-21);ctx.fill();
  disk(0,-21,9,3,ink);disk(0,-21,7,2,navy);
  trace([[-5,-10],[5,-10]],2,ink);ctx.restore();
 } else if(pose<.075 && !(globalThis.NightGame?.crowdLeague?.(club?.id)==='cpbl'&&prop<.22)) {
  const tilt=frame===2?4:-4;
  ctx.save();ctx.translate(32,17);ctx.rotate(Math.atan2(-tilt,24));
  ctx.fillStyle=t.reverse?ink:team;ctx.fillRect(-25,-5,50,10);
  for(let j=0;j<t.bars;j++){
   const x=(j+.5)*46/t.bars-23;
   trace([[x-2*t.slope,-4],[x+2*t.slope,4]],2.8,t.reverse?team:ink);
  }
  disk(0,0,5,5,t.mark&1?ink:navy);disk(0,0,t.mark&2?2:3,2,team);ctx.restore();
 }
}
export const ribbonKeys=['player','lineup','matchup','strikeout','defense','single','long','homer','replay','final','mvp'];
export function frameIndex(s) {
 const g=s.g;
 if(g.replayView)return 8;
 if(s.mode==='final')return 9;
 if(g.field?.resolved&&['flyout','groundout','forceout'].includes(g.field.outcome)&&g.field.fielders?.some(f=>['dive','wall','stop'].includes(f.action?.type)))return 4;
 return ({batter:0,lineup:1,intro:2,loaded:2,strikeout:3,doubleplay:4,'steal-out':4,single:5,double:6,triple:6,hr:7})[s.mode]??-1;
}
let sheet=null;
export function warmFrames(){
 if(!sheet&&typeof Image==='function'){
  sheet=new Image();sheet.decoding='async';sheet.src=new URL('./assets/match/life/edge-table.webp?v=391',import.meta.url).href;
 }
 return sheet;
}
export function paintFrame(c,w,h,p,s){
 if(!s.preview&&(!s.g.regularPlay||s.g.derby||s.g.variety||s.g.umpireMode||s.g.realBoard||s.g.spectate))return;
 const img=warmFrames(),i=frameIndex(s);
 if(i<0||!img?.complete||img.naturalWidth!==640||img.naturalHeight!==1760||typeof c.drawImage!=='function')return;
 const quiet=globalThis.nightSettings?.reduceMotion||s.g.paused||s.g.fastForward||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 c.save();
 // Keep captions within their original safe area; no new timers. V390
 // controls the rotation and the screen repaint cadence.
 c.globalAlpha=quiet?.78:.73+.11*Math.sin((s.tick||0)*.82);
 c.drawImage(img,0,i*160,640,160,0,0,w,h);
 if(i===9&&s.mvp)c.drawImage(img,0,10*160+151,640,9,0,h-20,w,20);
 c.restore();
}
