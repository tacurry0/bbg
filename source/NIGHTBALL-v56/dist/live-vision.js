// Sample only the current play, independently of the review recorder. Positions
// are field metres, so the replay never copies a texture containing the board.
const results={single:'安打',double:'二塁打',triple:'三塁打',hr:'本塁打',strikeout:'三振',walk:'四球',hbp:'死球',sacrifice:'犠打',sacrificefly:'犠飛',error:'失策',groundout:'ゴロアウト',forceout:'封殺',flyout:'フライアウト',doubleplay:'併殺',out:'アウト',foul:'ファウル'};
export function stadiumFeed(renderer,g,reduced){
 if(!g?.regularPlay||renderer.visionPreview||!['aim','pitch','windup','field','miss','result','cinematic'].includes(g.phase)){
  renderer.visionClip=null;
  return null;
 }
 const field=g.field,ball=field?.ball;
 let clip=renderer.visionClip;
 if(!ball||clip?.field!==field)clip=renderer.visionClip=ball?{field,frames:[]}:null;
 const frames=clip?.frames;
 if(ball&&g.phase==='field'&&!reduced){
  if(field.elapsed<frames.at(-1)?.t)frames.length=0;
  if(!frames.length||field.elapsed-frames.at(-1).t>=.08){
   frames.push({x:ball.x,y:ball.y,z:ball.z,t:field.elapsed});
   if(frames.length>180)frames.shift();
  }
 }
 const done=g.phase==='result'||g.phase==='cinematic'&&g.broadcastCut?.resume==='result';
 const result=done?(results[field?.outcome]||results[g.hit?.kind]||results[g.pitch?.paResult]||g.log?.at(-1)?.ja||''):'';
 const speed=(done||g.phase==='field')?g.pitch?.speed||g.lastPitch?.speed:0;
 const count=g.pitchingLine?.(g.pitcher)?.pitches??0;
 const replay=!reduced&&frames?.length>2&&(done||g.replayView);
 // Limit scoreboard uploads to 12 updates per second, even on long rallies.
 const tick=Math.floor((g.phaseTime||0)*.012);
 const index=replay?(g.replayView?frames.length-1:Math.floor(Math.min(1,tick/12)*(frames.length-1))):-1;
 const key=[g.batter.id,g.pitcher.id,count,speed,result,index,g.replayView&&frames?.at(-1)?.t].join(':');
 if(renderer.liveFeed?.key===key)return renderer.liveFeed;
 return {key,batter:g.batter.name,pitcher:g.pitcher.name,count,speed,result,frames,index};
}

export function paintFeed(canvas,feed){
 if(!feed)return;
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.save();
 c.setTransform(1,0,0,1,0,0);
 const line=Math.min(w*.118,h*(w/h>4?.28:.19)),y=h-line;
 c.fillStyle='#031426';c.fillRect(0,y,w,line);
 c.fillStyle='#52d5cc';c.fillRect(0,y,w,Math.max(1,h*.006));
 c.textBaseline='middle';c.textAlign='left';
 const text=(value,x,width,color,size=.46)=>{
  c.fillStyle=color;c.font='900 '+Math.min(line*size,w*.048)+'px system-ui,sans-serif';
  c.fillText(String(value),x*w,y+line*.53,width*w);
 };
 text('打 '+feed.batter,.018,.235,'#fff');
 text('投 '+feed.pitcher,.27,.222,'#aae5ff');
 text(feed.count+'球',.51,.106,'#fff');
 if(feed.speed)text(Math.round(feed.speed)+' km/h',.63,.16,'#ffda77');
 if(feed.result)text(feed.result,.805,.18,'#70f8c3');
 if(feed.index>=0){
  const size=Math.min(y,w*.56),cx=w*.5,cy=y*.91;
  c.fillStyle='#061c2d';c.fillRect(cx-size*.6,0,size*1.2,y);
  c.textAlign='center';c.font='italic 900 '+size*.082+'px system-ui';
  c.fillStyle='#ffe384';c.fillText('REPLAY',cx,y*.09);
  c.translate(cx,cy);c.scale(size/190,size/190);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,120,-Math.PI*.75,-Math.PI*.25);c.closePath();
  c.fillStyle='#13736a';c.fill();c.strokeStyle='#89ded5';c.lineWidth=2;c.stroke();
  c.beginPath();c.moveTo(0,0);c.lineTo(19,-19);c.lineTo(0,-38);c.lineTo(-19,-19);c.closePath();c.stroke();
  c.beginPath();
  for(let i=0;i<=feed.index;i++){const p=feed.frames[i];c.lineTo(p.x,-p.y-p.z*.28);}
  c.strokeStyle='#ffca46';c.lineWidth=3;c.stroke();
  const p=feed.frames[feed.index];c.fillStyle='#fff';c.beginPath();c.arc(p.x,-p.y-p.z*.28,5,0,Math.PI*2);c.fill();
 }
 c.restore();
}
