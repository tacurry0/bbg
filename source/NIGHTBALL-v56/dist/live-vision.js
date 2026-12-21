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

// Clip and scale the entire path, including deep home runs, into its own lane.
export function paintReplay(c,x,y,w,h,frames,index){
 if(!frames?.length||index<0)return;
 const path=frames.slice(0,index+1);
 const radius=Math.max(126,...frames.map(p=>Math.hypot(p.x,p.y)));
 const scale=Math.min(w*.44/(radius*.82),h*.83/radius);
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 c.fillStyle='#071c30';c.fillRect(x,y,w,h);
 c.translate(x+w/2,y+h*.92);c.scale(scale,scale);
 const disk=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();};
 c.lineWidth=1.3;
 for(let j=0;j<8;j++){
  c.beginPath();c.moveTo(0,0);c.arc(0,0,120-j*14,-Math.PI*.75,-Math.PI*.25);c.closePath();
  c.fillStyle=j%2?'#11665e':'#0d5955';c.fill();
  if(!j){c.strokeStyle='#a4f2df';c.stroke();}
 }
 c.beginPath();c.moveTo(0,0);c.lineTo(19,-19);c.lineTo(0,-38);c.lineTo(-19,-19);c.closePath();
 c.fillStyle='#986347';c.fill();c.strokeStyle='#fff2d1';c.stroke();
 for(const dx of [-19,0,19]){c.fillStyle='#fff';c.fillRect(dx-1.6,Math.abs(dx)-39.6,3.2,3.2);}
 c.lineJoin='round';c.beginPath();c.moveTo(0,0);
 for(const p of path)c.lineTo(p.x,-p.y);
 c.strokeStyle='#ffba28';c.lineWidth=2.4;c.stroke();
 const last=path.at(-1);
 disk(last.x,-last.y,10,'#ffdc5850');disk(last.x,-last.y,4.5,'#fff');
 c.restore();
}

export function paintFeed(canvas,feed){
 if(!feed)return;
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.save();c.setTransform(1,0,0,1,0,0);
 const replay=feed.index>=0;
 if(replay)paintReplay(c,w*.55,0,w*.45,h*.84,feed.frames,feed.index);
 const line=h*.16,y=h-line;
 c.fillStyle='#051629';c.fillRect(0,y,w,line);
 c.fillStyle='#4fe6da';c.fillRect(0,y,w,Math.max(1,h*.007));
 c.textBaseline='middle';c.textAlign='center';
 const lane=(v,x,width,col)=>{
  c.font='900 '+Math.min(line*.53,w*.045)+'px system-ui,sans-serif';c.fillStyle=col;
  c.fillText(String(v),x*w,y+line*.53,width*w);
 };
 lane(replay?'REPLAY':'打  '+feed.batter,.125,.23,replay?'#ffc656':'#fff');
 lane(replay?feed.batter:'投  '+feed.pitcher,.375,.23,'#d3f1ff');
 lane(feed.count+'球',.56,.11,'#fff');
 if(feed.speed)lane(Math.round(feed.speed)+' km/h',.72,.17,'#ffda77');
 if(feed.result)lane(feed.result,.905,.17,'#70f8c3');
 c.restore();
}
