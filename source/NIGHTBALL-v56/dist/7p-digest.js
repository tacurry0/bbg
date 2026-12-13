/* NIGHTBALL • 06 / result-only editorial timeline. This file is lazy-loaded.
 * Source of truth: the final PlayReview archive, not a second live event log.
 * No globals, save state, audio bus, network, random draws or live game update. */
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const sides=['away','home'];
const scoreOK=x=>Number.isSafeInteger(x)&&x>=0;
const validTimes=a=>a?.length>1&&a.every((x,i)=>Number.isFinite(x.elapsed)&&(!i||x.elapsed>=a[i-1].elapsed));
const rankTime=x=>[x.inning,x.half==='top'?0:1,x.serial,x.order];
const chronological=(x,y)=>{const a=rankTime(x),b=rankTime(y);for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
const scoresMatch=(a,b)=>sides.every(k=>a[k]===b[k]);
const dictionary={
 hr:['本塁打','全壘打','홈런'],single:['安打','安打','안타'],buntsingle:['バント安打','觸擊安打','번트 안타'],double:['二塁打','二壘安打','2루타'],triple:['三塁打','三壘安打','3루타'],
 doubleplay:['併殺','雙殺','병살'],flyout:['飛球アウト','飛球出局','뜬공 아웃'],groundout:['ゴロアウト','滾地出局','땅볼 아웃'],forceout:['フォースアウト','封殺','포스 아웃'],
 buntout:['バントアウト','觸擊出局','번트 아웃'],strikeout:['三振','三振','삼진'],walk:['四球','保送','볼넷'],sacfly:['犠牲フライ','高飛犧牲打','희생 플라이'],sacrifice:['犠打','犧牲觸擊','희생 번트'],error:['失策','失誤','실책'],
 walkoff:['サヨナラ','再見','끝내기'],reverse:['逆転','逆轉','역전'],tie:['同点','追平','동점'],first:['先制','先馳得點','선취점'],ahead:['勝ち越し','超前','승부를 가른'],score:['追加点','再添分數','추가점'],chase:['追い上げ','追分','추격'],
 grand:['満塁弾','滿貫砲','만루 홈런'],save:['好守','美技','호수비'],plate:['本塁の攻防','本壘攻防','홈 승부'],clutch:['ピンチで奪三振','危機三振','위기 탈출 삼진'],end:['試合終了','比賽結束','경기 종료'],play:['プレー','精彩回放','장면']
};
dictionary.sacrificefly=dictionary.sacfly;
function candidate(item,order,final,g){
 const s=item?.summary,c=item?.context,last=item?.frames?.at(-1),id=s?.id;
 if(!s||!id||!c||item.challenge||item.invalid||item.voided||item.cancelled||last?.foul||
    s.inning<1||!Number.isInteger(s.inning)||s.inning>g.inning||!['top','bottom'].includes(s.half)||
    c.inning!==s.inning||c.half!==s.half||item.inning!==s.inning||item.half!==s.half)return null;
 const field=!!last;
 if(field?(!validTimes(item.frames)||!last.resolved||!last.outcome):(!item.pitch||!validTimes(item.leadIn?.samples)||!['strikeout','walk'].includes(item.pitchOutcome)))return null;
 const kind=field?last.outcome:item.pitchOutcome;
 if(['live','foul','pending','cancelled','void'].includes(kind))return null;
 const side=s.half==='top'?'away':'home',def=side==='away'?'home':'away';
 const before=item.scoreBefore,after={away:s.away,home:s.home};
 if(!before||sides.some(k=>!scoreOK(before[k])||!scoreOK(after[k])||before[k]>after[k]||
    after[k]>final[k]||after[k]!==item[k+'Score']||before[k]!==c[k+'Score'])||after[def]!==before[def])return null;
 const runs=after[side]-before[side],was=before[side]-before[def],now=after[side]-after[def];
 if(s.runs!==runs||runs>4||kind==='hr'&&!runs||kind==='strikeout'&&runs)return null;
 const deciding=!!s.deciding&&scoresMatch(final,after)&&s.inning===g.inning;
 const walkoff=!!g.walkoffWin&&side==='home'&&s.inning===g.inning&&scoresMatch(final,after)&&runs>0&&was<=0&&now>0;
 const great=!!(item.highlight||last?.greatPlay?.confirmed),plate=item.closeMoment?.base===4;
 const danger=kind==='strikeout'&&!!(c.bases?.[1]||c.bases?.[2]);
 const label=walkoff?'walkoff':runs?(was<0&&now>0?'reverse':now===0?'tie':was===0?before[side]?'ahead':'first':now<0?'chase':'score'):plate?'plate':danger?'clutch':great?'save':deciding?'end':'';
 const weight=(walkoff?300:label==='reverse'?225:deciding?200:label==='tie'?172:label==='ahead'?165:label==='first'?125:0)
   +(kind==='hr'?105:0)+(great?75:0)+(plate?88:0)+(kind==='doubleplay'?66:0)+(danger?73:kind==='strikeout'?40:0)+runs*9+Math.min(11,s.inning);
 const serial=Number(String(id).split('/').at(-1));
 return {id,item,order,serial:Number.isFinite(serial)?serial:order,inning:s.inning,half:s.half,kind,field,before,after,runs,side,label,weight,deciding,walkoff};
}
// Re-edits only time. No trajectory synthesis: a single increasing replay clock
// concatenates the recorded pitch, field and (where present) decisive moment.
function timing(p,short,reduced){
 const item=p.item,lead=item.leadIn?.samples?.length&&Number.isFinite(item.leadIn.duration)?item.leadIn.duration:0;
 const first=item.frames?.[0]?.elapsed??0,span=p.field?item.frames.at(-1).elapsed-first:0;
 const focus=item.closeMoment?.time??item.highlight?.time??(p.kind==='hr'?item.frames?.find(x=>x.overFence)?.elapsed:NaN);
 const cutIn=Math.max(0,lead-(short?.82:1.7));
 const center=clamp(Number.isFinite(focus)?focus-first:span,0,span);
 const slow=!reduced&&(Number.isFinite(focus)||p.kind==='hr'||p.walkoff||p.deciding||p.kind==='doubleplay');
 const a=slow?Math.max(0,center-(short?.20:.32)):0,b=slow?Math.min(span,center+.18):0;
 const length=span-(b-a),slowed=(b-a)/(short?.61:.52);
 const normalRate=clamp(length/Math.max(.9,(short?2.72:3.43)-slowed),short?.94:.82,12);
 const pre=lead-cutIn,contact=pre,until=pre+a/normalRate,rest=until+slowed;
 const call=pre+length/normalRate+slowed;
 const tail=short?1.19:1.36;
 const clock=t=>t<pre?cutIn+Math.max(0,t):t<until?lead+(t-pre)*normalRate:t<rest?lead+a+(t-until)*(short?.61:.52):
  Math.min(lead+span+(p.field?.24:.46),lead+b+(t-rest)*normalRate);
 return {call,contact,clock,slowFrom:until,slowTo:rest,duration:call+tail};
}
export function editDigest(g,report,records,format='short'){
 if(g?.phase!=='ended'||!g.qualityMatch||g.onlineGame||g.mirror||g.baseCall?.pending||!report?.ended||!Array.isArray(records))return null;
 const final={away:report.teams?.away?.score,home:report.teams?.home?.score};
 if(sides.some(k=>!scoreOK(final[k])||final[k]!==g[k+'Score']))return null;
 const short=format!=='standard',reduced=!!g.reduceMotion;
 // Latest revision wins even if the revision invalidates the original.
 const unique=new Map();records.forEach((item,i)=>{if(item?.summary?.id)unique.set(item.summary.id,candidate(item,i,final,g));});
 const usable=[...unique.values()].filter(Boolean).sort(chronological);
 // Work backwards from official totals. Gaps are valid; regressions are not.
 let next=final;
 const clips=[];
 for(const p of usable.reverse())if(sides.every(k=>p.after[k]<=next[k])){
  clips.push(p);next=p.before;
 }
 const intro=short?1.64:2.15,outro=short?2.46:3.15;
 const chosen=[];let budget=(short?19.8:44.5)-intro-outro;
 for(const p of clips.sort((x,y)=>y.weight-x.weight||chronological(y,x))){
  const cut=timing(p,short,reduced);
  if(cut.duration>budget&&chosen.length>=2||short&&chosen.length>=4)continue;
  chosen.push({...p,...cut});budget-=cut.duration;
 }
 chosen.sort(chronological);
 let t=intro;
 for(const p of chosen){p.start=t;t+=p.duration;p.end=t;}
 const hero=report.heroes?.[0]||null;
 return {final,hero,short,reduced,chosen,intro,outro,endPlays:t,duration:t+outro};
}

function publicClub(club){
 if(!club||club.custom||club.onlineDraft||club.dream)return;
 const teams=globalThis.NightTeams;
 return [...(teams?.all||[]),...(teams?.npb||[]),...(teams?.kbo||[])].find(x=>x.id===club.id&&!x.custom);
}
function publicPlayer(club,p){
 if(!club||!p)return;
 return [...club.batters,...club.pitchers].find(x=>x.id===p.id&&x.name===p.name);
}
// A custom shirt can carry arbitrary free text. Keep the original colors and
// actors but use the game's text-free flat kits if the 3D art isn't public.
function publicArt(context){
 if(context.park?.custom||!globalThis.NightUniforms)return false;
 return sides.every(side=>{
  const c=context.teams?.[side],canonical=publicClub(c);
  if(!canonical||c.name!==canonical.name||c.short!==canonical.short||c.logo!==canonical.logo)return false;
  const baseline=NightUniforms.defaultKit(canonical,side),kit=NightUniforms.resolvedKit(c,side,context.uniformKits?.[side]);
  return ['capMark','wordmark'].every(k=>kit[k]===baseline[k])&&
   (context.lineups?.[side]||[]).every(p=>publicPlayer(canonical,p))&&
   [context.batter,context.pitcher].every(p=>sides.some(k=>publicPlayer(publicClub(context.teams[k]),p)));
 });
}
function language(){
 const lang=globalThis.NightI18n?.language||'ja',i=lang==='zh-TW'?1:lang==='ko'?2:0;
 return {lang,word:(...a)=>a[i],label:k=>dictionary[k]?.[i]||dictionary.play[i]};
}
function portraitSource({g,review,renderer},saving){
 // Keep PlayReview's stock camera selection and close-play ball interpolation.
 // A fresh owner carries *no* live fields; openHighlight pauses only this shell.
 const owner=Object.create(Object.getPrototypeOf(g));
 Object.defineProperties(owner,{phase:{value:'ended'},paused:{value:true,writable:true},qualityMatch:{value:true}});
 const viewer=new review.constructor();viewer.owner=owner;viewer.library=review.library;
 let p,flat,useFlat=false,slowFrames=0;
 const cam=renderer.camera,old=cam?{pos:cam.position.clone(),rot:cam.quaternion.clone(),focus:renderer.cameraFocus?.clone(),fov:cam.fov,zoom:cam.zoom,view:cam.view&&{...cam.view}}:null;
 function basic(game,time){
  if(!flat){
   const el=document.createElement('canvas');el.width=480;el.height=540;
   flat=new globalThis.NightRenderer(el);flat.width=480;flat.height=540;
  }
  if(saving&&game.field){
   for(const actor of game.field.fielders)if(!/^(?:P|C|[1-3]B|SS|[LCR]F|DH)$/.test(actor.name))actor.name='';
  }
  flat.render(game,time);
  return flat.canvas;
 }
 return {
  frame(cut,age){
   if(cut!==p){
    viewer.close();p=cut;
    if(!viewer.openHighlight(owner,p.id))throw Error('record unavailable');
    const b=viewer.playback;
    // Inspect the full *copied* snapshot. Never export arbitrary names or
    // uniform lettering via the stadium board, a logo, or jersey textures.
    const close=!!b.clip.closeMoment||p.kind==='doubleplay'||!!b.clip.frames?.some(x=>x.closeVisual?.contact);
    useFlat=saving&&(!publicArt(b.clip.context)||!renderer.gl||!close&&(renderer.gl?.isSoftwareRenderer||slowFrames>=3));
    b.projected.displayScore=()=>({away:b.projected.awayScore,home:b.projected.homeScore});
   }
   const b=viewer.playback;
   b.clock=p.clock(age);
   const frame=viewer.frame(0);if(!frame)throw Error('record exhausted');
   const done=age>=p.call,score=done?p.after:p.before,projected=frame.game;
   projected.awayScore=score.away;projected.homeScore=score.home;
   projected.outs=done?b.clip.outs:b.clip.context.outs;
   projected.bases=done?b.clip.bases:b.clip.context.bases;
   if(done&&p.runs&&projected[p.side])projected[p.side][p.inning-1]=(b.clip.context[p.side][p.inning-1]||0)+p.runs;
   if(useFlat)return basic(projected,frame.time);
   try{
    const then=performance.now();
    renderer.render(projected,frame.time);
    if(saving&&performance.now()-then>90)slowFrames++;
    return renderer.canvas;
   }catch(e){
    if(!globalThis.NightRenderer)throw e;
    useFlat=true;return basic(projected,frame.time);
   }
  },
  release(){
   viewer.close();viewer.library=[];flat=null;
   if(old){
    cam.position.copy(old.pos);cam.quaternion.copy(old.rot);cam.fov=old.fov;cam.zoom=old.zoom;cam.view=old.view;
    if(old.focus)renderer.cameraFocus.copy(old.focus);cam.updateProjectionMatrix();
   }
  }
 };
}
function paintDesk(canvas,context,plan,saving){
 const {g,report}=context,{lang,word:w,label}=language();
 const c=canvas.getContext('2d',{alpha:false}),source=portraitSource(context,saving);
 const desk=globalThis.NightBroadcastDesk,palette=desk?.digestPalette?.(g)||{};
 const mint=palette.accent||'#95f8c0',ink=palette.ink||'#0c2136',white='#fcfdf8',ice='#c4ced8',gold='#ffce68';
 const publicOnly=saving,clubs=sides.map(k=>publicOnly?publicClub(g.teams[k]):g.teams[k]);
 const names=clubs.map((club,i)=>club?.name||['AWAY','HOME'][i]);
 const park=publicOnly?(globalThis.NightPlayers?.parks||[]).find(x=>x.id===g.park?.id&&!x.custom)?.name:g.park?.name;
 const venue=park||'NIGHTBALL',final=plan.final,duel=!final.away&&!final.home;
 const color=i=>/^#[0-9a-f]{6}$/i.test(clubs[i]?.color)?clubs[i].color:[gold,mint][i];
 const text=(t,x,y,size,fill=white,align='left',limit=610,weight=800)=>{
  c.font=weight+' '+size+'px "Arial","Noto Sans CJK JP","Yu Gothic",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;
  c.fillText(String(t),x,y,limit);
 };
 const box=(x,y,width,height,fill)=>{c.fillStyle=fill;c.fillRect(x,y,width,height);};
 function diamond(x,y,size,fill=null,stroke='#ffffff33',lw=2){
  c.beginPath();c.moveTo(x-size,y);c.lineTo(x,y-size);c.lineTo(x+size,y);c.lineTo(x,y+size);c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
 }
 const backdrop=c.createLinearGradient(0,0,360,1280);
 backdrop.addColorStop(0,ink);backdrop.addColorStop(.54,'#102d3d');backdrop.addColorStop(1,'#06111e');
 function background(t){
  box(0,0,720,1280,backdrop);
  for(let i=0;i<12;i++)diamond(628,700,150+i*54+(plan.reduced?0:18*Math.cos(t)),null,'#a4dae811');
  diamond(51,62,20,mint,null);diamond(51,62,8,ink,null);
  text('NIGHTBALL',89,63,32,white,'left',265,900);
  text('MATCH  /  RECAP',679,62,22,ice,'right',275,700);
 }
 function ribbon(t,isEnd=false){
  const q=plan.reduced?1:clamp(t/.34,0,1),entry=32*(1-q)**3;
  c.save();c.translate(0,entry);
  const headline=isEnd?(duel?w('投手戦','投手戰','투수전'):w('試合結果','比賽結果','경기 결과')):w('ダイジェスト','比賽精華','하이라이트');
  text(isEnd?'FINAL':'GAME  /  REEL',49,216,30,mint,'left',470,900);
  text(headline,45,300,74,white,'left',630,900);
  text(venue,48,379,32,ice,'left',622,700);
  const r=isEnd?final:null;
  for(let i=0;i<2;i++){
   const top=458+193*i;
   box(39,top,642,176,'#f7fffe0e');box(39,top,9,176,color(i));
   text(i?'HOME':'AWAY',80,top+45,23,ice);
   text(names[i],78,top+109,49,white,'left',r?405:557);
   if(r)text(r[sides[i]],638,top+96,94,r[sides[i]]>r[sides[1-i]]?gold:white,'right',130);
  }
  if(isEnd&&plan.hero?.player){
   const h=plan.hero,side=h.player.side,who=publicOnly?publicPlayer(publicClub(g.teams[side]),h.player):h.player;
   text('MVP',48,930,32,gold);text(who?.name||(side==='home'?'HOME':'AWAY'),49,1005,57,white,'left',614);
   const stats=h.bat?.pa?[[h.bat.ab,'AB'],[h.bat.h,'H'],[h.bat.hr,'HR'],[h.bat.rbi,'RBI']]:
    [[h.pitch?.outs!=null?Math.floor(h.pitch.outs/3)+'.'+h.pitch.outs%3:null,'IP'],[h.pitch?.k,'K'],[h.pitch?.runs,'R']];
   text(stats.filter(([n])=>n!=null).map(([n,k])=>n+' '+k).join('    '),50,1080,33,ice);
  }else if(isEnd){
   text(final.away===final.home?w('引き分け','平手','무승부'):w('試合終了','比賽結束','경기 종료'),50,995,60,mint);
  }else{
   text(plan.chosen.length?String(plan.chosen.length).padStart(2,'0')+'   /   '+(plan.chosen.length===1?'PLAY':'PLAYS'):w('スコアのみ','僅比分','점수만'),50,982,39,mint);
   text(w('試合の記録から','依比賽紀錄剪輯','경기 기록 편집'),50,1053,34,ice);
  }
  c.restore();
 }
 function cutFrame(p,t){
  const n=plan.chosen.indexOf(p)+1,age=t-p.start,done=age>=p.call,score=done?p.after:p.before;
  const sec=p.half==='top'?w('回表','局上','회초'):w('回裏','局下','회말');
  text(p.inning+sec,42,145,43,mint,'left',170);
  text(score.away+'  :  '+score.home,360,145,59,white,'center',260);
  text(n+' / '+plan.chosen.length,677,144,31,ice,'right',126);
  text(names[0],43,209,30,p.side==='away'?mint:white,'left',303);
  text(names[1],677,209,30,p.side==='home'?mint:white,'right',303);
  const src=source.frame(p,age),fit=Math.min(720/src.width,790/src.height),dw=src.width*fit,dh=src.height*fit,dy=633-dh/2;
  c.drawImage(src,(720-dw)/2,dy,dw,dh);
  const club=p.item.context.teams?.[p.side],b=p.item.context.batter;
  const batter=publicOnly?publicPlayer(publicClub(club),b):b;
  const side=p.side==='home'?'HOME':'AWAY';
  const detail=desk?.metrics?.(p.item.hit,p.item.leadIn?.pitch,lang,!!p.item.closeMoment)||[];
  const metrics=detail.slice(0,2).map(x=>[x.label,x.value].join(' ')).join('     ');
  const hit=p.item.hit,kmh=p.item.leadIn?.pitch?.speed;
  const stat=metrics||(Number.isFinite(hit?.exitKmh)?w('打球初速 ','擊球初速 ','타구 속도 ')+Math.round(hit.exitKmh)+' km/h':Number.isFinite(kmh)?w('球速 ','球速 ','구속 ')+Math.round(kmh)+' km/h':'');
  const title=done?[p.label?label(p.label):'',label(p.kind==='hr'&&p.runs===4?'grand':p.kind)].filter(Boolean).join(' ・ '):batter?.name||side;
  const lower=done?[batter?.name||side,stat].filter(Boolean).join('     '):[(p.item.context.outs||0)+' OUT',w('打席','打席','타석'),side].join('   /   ');
  const y=1100-(plan.reduced?0:8*Math.min(1,age/.22));
  box(41,y-26,8,55,done?gold:mint);
  text(title,72,y,48,done?gold:white,'left',604);
  text(lower,45,1179,31,ice,'left',630,700);
  if(!done&&age>=p.slowFrom&&age<p.slowTo)text('SLOW',676,1235,24,mint,'right');
  if(done&&p.runs)text('+'+p.runs,676,1233,34,gold,'right');
 }
 return {draw(t){
  c.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);background(t);
  const active=plan.chosen.find(p=>t>=p.start&&t<p.end);
  if(active)cutFrame(active,t);else ribbon(t>=plan.endPlays?t-plan.endPlays:t,t>=plan.endPlays);
 },release:()=>source.release()};
}

// Original sixteenth-note pulse / chime, never connected to the live music bus.
// Schedule directly on the audio clock. The same timestamps drive the picture.
function soundtrack(settings,saving){
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!Audio||settings.sound===false||settings.soundVolume===0)return null;
 const ctx=new Audio(),out=ctx.createGain();
 try{
  const dest=saving?ctx.createMediaStreamDestination():ctx.destination;
  out.connect(dest);out.gain.value=.74*clamp((settings.soundVolume??75)/100,0,1);
  const resumed=ctx.resume().catch(()=>{});
  const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.30),ctx.sampleRate),raw=noise.getChannelData(0);
  let seed=726141;
  for(let i=0;i<raw.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;raw[i]=seed/2147483648-1;}
  const note=(at,freq,amplitude,duration,type='sine',to=0)=>{
   const source=type==='snap'?ctx.createBufferSource():ctx.createOscillator(),gain=ctx.createGain();
   if(type==='snap'){source.buffer=noise;const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=1200;source.connect(hp);hp.connect(gain);}
   else{source.type=type;source.frequency.setValueAtTime(freq,at);if(to)source.frequency.exponentialRampToValueAtTime(to,at+duration);source.connect(gain);}
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(amplitude,at+.006);
   gain.gain.exponentialRampToValueAtTime(.0001,at+duration);gain.connect(out);source.start(at);source.stop(at+duration+.005);
  };
  return {dest,resumed,ctx,start(plan){
   const zero=ctx.currentTime+.025,beat=.48;
   for(let i=0;i*beat<plan.duration-.3;i++){
    const at=zero+i*beat,root=[110,87.307,130.813,97.999][Math.floor(i/4)%4];
    note(at,118,.11,.16,'sine',51);
    if(i%2)note(at,0,.04,.13,'snap');else note(at,root,.095,.40,'triangle');
    note(at+.24,0,.012,.051,'snap');
    if(i%4===0)for(const [j,n] of [4,6,8].entries())note(at+j*.095,root*n,.043,.46);
   }
   for(const p of plan.chosen){
    const hit=zero+p.start+p.contact,verdict=zero+p.start+p.call;
    note(hit,0,.11,.13,'snap');note(hit,p.field?1280:390,.15,.085,'sine',p.field?340:85);
    if(p.runs||p.deciding||p.label==='save')for(const [i,hz] of [440,659.255,880].entries())note(verdict+i*.092,hz,.111,.46,'triangle');
   }
   for(const [i,hz] of [220,330,440,554.365,659.255,880].entries())note(zero+plan.endPlays+i*.09,hz,.092,1.15);
   out.gain.setValueAtTime(out.gain.value,zero+plan.duration-.37);out.gain.linearRampToValueAtTime(0,zero+plan.duration-.05);
   return zero;
  },close(){out.disconnect();ctx.close().catch(()=>{});}};
 }catch(e){ctx.close().catch(()=>{});throw e;}
}
function formats(){
 if(!globalThis.MediaRecorder?.isTypeSupported||!globalThis.HTMLCanvasElement?.prototype.captureStream)return [];
 return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm','video/mp4'].filter(x=>MediaRecorder.isTypeSupported(x));
}
// Chromium writes a streamed WebM with an unknown Segment length. Add only
// the fixed-size duration field to Info when *that* layout is recognized.
// The media payload and cluster timecodes remain byte-for-byte identical.
async function durationHeader(blob,seconds){
 if(!blob.type.startsWith('video/webm'))return blob;
 const a=new Uint8Array(await blob.slice(0,4096).arrayBuffer());
 const find=arr=>a.findIndex((_,i)=>arr.every((x,j)=>a[i+j]===x));
 const segment=find([0x18,0x53,0x80,0x67]),info=find([0x15,0x49,0xa9,0x66]);
 if(segment<0||info<=segment||a[segment+4]!==1||!a.slice(segment+5,segment+12).every(x=>x===255)||find([0x11,0x4d,0x9b,0x74])>=0)return blob;
 const sizeAt=info+4,len=a[sizeAt]&127,infoEnd=sizeAt+1+len;
 if(!(a[sizeAt]&128)||!len||len+11>=127||infoEnd>=a.length||find([0x44,0x89])>=0)return blob;
 const scale=find([0x2a,0xd7,0xb1,0x83,0x0f,0x42,0x40]);
 if(scale<info||scale+7>infoEnd)return blob;
 const bytes=new Uint8Array(11);bytes.set([0x44,0x89,0x88]);new DataView(bytes.buffer).setFloat64(3,seconds*1000,false);
 return new Blob([a.subarray(0,sizeAt),Uint8Array.of(128+len+11),a.subarray(sizeAt+1,infoEnd),bytes,blob.slice(infoEnd)],{type:blob.type});
}
function capture(canvas,sound,onError,onDone){
 const stream=canvas.captureStream(canvas.width<540?15:30),chunks=[];
 let recorder;
 try{
  if(sound)for(const track of sound.dest.stream.getAudioTracks())stream.addTrack(track);
  if(!stream.getVideoTracks().length||sound&&!stream.getAudioTracks().length)throw Error('missing track');
  for(const mimeType of formats()){
   try{
    const r=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:canvas.width>=720?3350000:canvas.width>=540?1650000:860000,audioBitsPerSecond:96000});
    r.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
    r.onerror=onError;
    r.onstop=()=>{
     const mime=(r.mimeType||chunks[0]?.type||'').split(';')[0].toLowerCase();
     if(!['video/webm','video/mp4'].includes(mime)||!chunks.length){onError();return;}
     onDone(new Blob(chunks,{type:mime}));
    };
    r.start();recorder=r;break;
   }catch{}
  }
  if(!recorder)throw Error('no native encoder');
  return {pulse(){stream.getVideoTracks()[0]?.requestFrame?.();},finish(){if(recorder.state!=='recording')throw Error('encoder ended');recorder.stop();},
   dispose(){recorder.onstop=recorder.onerror=recorder.ondataavailable=null;if(recorder.state!=='inactive')try{recorder.stop();}catch{}for(const t of stream.getTracks())t.stop();chunks.length=0;}};
 }catch(e){for(const t of stream.getTracks())t.stop();throw e;}
}
const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;};
const button=(id,title)=>{
 const b=make('button','',title);b.type='button';b.dataset.digest=id;return b;
};
function installStyle(){
 if(document.getElementById('nb-digest-style'))return;
 const css=make('style','');css.id='nb-digest-style';css.textContent=`
.modal .nb-digest{display:grid;gap:7px;min-width:0;grid-template-columns:minmax(0,1fr) auto;padding:11px 10px;margin:10px 0;color:#e5f3ff;background:linear-gradient(122deg,#123f63,#0d233d 85%);border-radius:12px;border:1px solid #2b5b83}
.nb-digest .nd-h{align-self:center;color:#fff;font-size:15px;margin:0;line-height:1.4}
.nb-digest .nd-h span{font-size:11px;color:#a8d4ea;font-weight:600;margin-inline-start:7px}
.nb-digest .nd-w{display:flex;align-items:center;gap:4px}
.nb-digest select,.modal .nb-digest button,.nb-digest a,dialog.nd-screen button{border:0;box-shadow:none;text-shadow:none;min-height:43px;font:800 13px/1.25 system-ui,sans-serif;max-width:100%;padding:6px 11px;color:#14324a;cursor:pointer;border-radius:8px;text-align:center;white-space:normal;margin:0;text-decoration:none}
.nb-digest select{max-width:110px;font-size:12px;padding:4px 7px;color:#e1eeff;background:#173f60;border:1px solid #5b88a9}
.modal .nb-digest button[data-digest=play]{background:#a1f8ca;color:#0b3440}
.modal .nb-digest button[data-digest=save]{color:#fff;background:#235776;border:1px solid #6296b4}
.modal .nb-digest button:disabled{opacity:.55;cursor:default}
.nb-digest .nd-note,.nb-digest .nd-files{grid-column:1/-1;line-height:1.45;font-size:12px;color:#d4e4f1;overflow-wrap:anywhere}
.nb-digest .nd-note:empty,.nb-digest .nd-files:empty{display:none}
.nb-digest .nd-files{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nb-digest .nd-files a,.nb-digest .nd-files button{display:flex;align-items:center;color:#e2f3ff;background:#235776}
.nd-screen[open]{display:grid;grid-template-rows:minmax(0,1fr) auto;gap:8px;justify-items:center;align-items:center;position:fixed;inset:0;width:100vw;max-width:100vw;height:100vh;height:100dvh;max-height:100dvh;border:0;margin:0;box-sizing:border-box;padding:max(5px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom));background:#050e18;color:#fafcff;overscroll-behavior:contain;overflow:hidden;z-index:2147483646}
.nd-screen::backdrop{background:#07121d}
.nd-screen canvas{display:block;max-width:100%;width:auto;max-height:100%;height:100%;object-fit:contain;aspect-ratio:9/16}
.nd-screen .nd-footer{display:flex;align-items:center;justify-content:space-between;gap:11px;width:min(100%,440px);font:700 13px system-ui,sans-serif}
.nd-screen button{background:#e3f4fb;color:#0e2744;min-width:94px}
`;document.head.append(css);
}
function run(context,plan,saving,onResult){
 const {current,settings}=context,{word:w}=language();
 const stage=make('dialog','nd-screen'),canvas=make('canvas',''),footer=make('div','nd-footer');
 const cancel=button('cancel',saving?w('キャンセル','取消','취소'):w('終了','結束','종료'));
 const state=make('span','',saving?w('動画を作成中','產生影片中','영상 생성 중'):w('ダイジェスト','比賽精華','하이라이트'));
 const low=context.g.graphicsQuality==='low'||navigator.deviceMemory&&navigator.deviceMemory<=2;
 const limited=saving&&(!context.renderer.gl||low&&context.renderer.gl?.isSoftwareRenderer);
 canvas.width=limited?360:low?540:720;canvas.height=limited?640:low?960:1280;
 canvas.setAttribute('aria-label',state.textContent);stage.setAttribute('aria-label',state.textContent);
 footer.append(state,cancel);stage.append(canvas,footer);document.body.append(stage);
 let released=false,frame=0,clock,sound,writer,painter,stopping=false,watchdog,started=0,last=0;
 const close=(result={})=>{
  if(released)return;released=true;cancelAnimationFrame(frame);clearTimeout(watchdog);
  document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',quit);
  writer?.dispose();sound?.close();painter?.release();
  if(stage.open)stage.close?.();stage.remove();canvas.width=canvas.height=1;
  if(current())onResult(result);
 };
 const quit=()=>close({cancelled:true}),fail=()=>close({failed:true});
 const hidden=()=>{if(document.hidden)quit();};
 cancel.onclick=quit;stage.oncancel=e=>{e.preventDefault();quit();};
 stage.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();quit();}};
 document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',quit);
 function tick(){
  if(released)return;
  if(!current()||document.hidden)return quit();
  try{
   const now=performance.now(),elapsed=Math.max(0,(now-started)/1000);
   if(sound&&sound.ctx.state!=='running'){if(saving)return fail();}
   // Capture tracks are stamped in wall time. A throttled AudioContext must
   // not prolong the reel, suppress the final score or leave a long audio tail.
   const t=saving?elapsed:sound&&sound.ctx.state==='running'?Math.max(0,sound.ctx.currentTime-clock):elapsed;
   if(elapsed>plan.duration+Math.max(12,plan.duration*.8))return fail();
   if(t>=plan.duration){
    if(!writer)return close();
    // A busy recorder may otherwise lose the last card entirely. Submit it
    // explicitly, then allow the encoder a paint and drain before stopping.
    if(!stopping){
     stopping=true;painter.draw(plan.duration-.001);writer.pulse();last=now;
    }
    if(now-last<420){frame=requestAnimationFrame(tick);return;}
    writer.finish();watchdog=setTimeout(fail,8000);return;
   }
   if(!last||now-last>=30){painter.draw(t);last=now;}
   state.textContent=(saving?w('動画を作成中','產生影片中','영상 생성 중'):w('再生中','播放中','재생 중'))+'  '+Math.floor(t)+' / '+Math.ceil(plan.duration)+'s';
   frame=requestAnimationFrame(tick);
  }catch{fail();}
 }
 async function init(){
  try{
   if(stage.showModal)stage.showModal();else stage.setAttribute('open','');
   cancel.focus({preventScroll:true});
   painter=paintDesk(canvas,context,plan,saving);painter.draw(0);
   try{
    sound=soundtrack(settings,saving);
    if(sound){
     await Promise.race([sound.resumed,new Promise(r=>setTimeout(r,800))]);
     if(released)return;
     if(sound.ctx.state!=='running'){sound.close();sound=null;}
    }
   }catch{sound=null;}
   if(released)return;
   if(saving&&settings.sound!==false&&settings.soundVolume!==0&&!sound)return fail();
   if(saving)writer=capture(canvas,sound,fail,async blob=>{
    if(released)return;
    if(!stopping||blob.size<1200)return fail();
    try{const video=await durationHeader(blob,Math.max(plan.duration,(performance.now()-started)/1000));close({video});}catch{fail();}
   });
   started=performance.now();clock=sound?.start(plan);frame=requestAnimationFrame(tick);
  }catch{fail();}
 }
 init();return quit;
}
export function mountDigest(context){
 const {anchor,current,g,report,review}=context;
 if(!current()||!anchor?.parentElement||anchor.parentElement.querySelector('.nb-digest'))return;
 const library=review.owner===g?review.library:[];
 const build=()=>editDigest(g,report,library,choice.value);
 const {word:w}=language(),panel=make('section','nb-digest'),heading=make('h3','nd-h',w('ダイジェスト','比賽精華','하이라이트'));
 const choice=make('select',''),play=button('play',w('▶ 再生','▶ 播放','▶ 재생')),save=button('save',w('動画を保存','儲存影片','영상 저장'));
 choice.dataset.digest='length';choice.setAttribute('aria-label',w('長さ','長度','길이'));
 choice.add(new Option(w('短い版','短版','짧게'),'short'));choice.add(new Option(w('標準版','標準版','기본'),'standard'));
 const note=make('div','nd-note'),files=make('div','nd-files'),length=make('span','');
 note.setAttribute('role','status');heading.append(length);panel.append(heading,choice,play,save,note,files);
 let busy=false,dispose,url;
 const clean=()=>{files.replaceChildren();if(url)URL.revokeObjectURL(url);url=null;};
 const unavailable=w('この環境では再生のみ利用できます。','此裝置僅支援播放。','이 환경에서는 재생만 가능합니다.');
 const canSave=formats().length>0;
 function refresh(){
  clean();const plan=build();if(!plan)return false;
  length.textContent=Math.ceil(plan.duration)+'s';
  note.textContent=!canSave?unavailable:plan.chosen.length?'':w('映像の記録がないためスコアのみです。','無回放紀錄，僅顯示比分。','기록 영상이 없어 점수만 표시합니다.');
  save.disabled=!canSave;return true;
 }
 function start(saving){
  if(busy||!current())return;
  const plan=build();if(!plan)return;
  busy=true;
  if(saving){clean();note.textContent='';}
  const pos=anchor.parentElement.scrollTop;
  dispose=run(context,plan,saving,({failed,cancelled,video})=>{
   busy=false;dispose=null;
   anchor.parentElement.scrollTop=pos;(saving?save:play).focus({preventScroll:true});
   if(failed)note.textContent=saving?w('書き出せませんでした。再生は利用できます。','無法產生影片，仍可播放。','저장 실패. 재생은 가능합니다.'):w('映像を再生できませんでした。','無法播放。','재생할 수 없습니다.');
   if(cancelled&&saving)note.textContent=w('作成を中止しました。','已取消。','취소했습니다.');
   if(!video)return;
   const ext=video.type==='video/mp4'?'mp4':'webm',name='NIGHTBALL-'+(plan.short?'short':'standard')+'.'+ext;
   url=URL.createObjectURL(video);
   const link=make('a','',w('ダウンロード','下載','다운로드')+' · '+ext.toUpperCase());
   link.href=url;link.download=name;link.target='_blank';link.rel='noopener';files.append(link);
   note.textContent=w('動画ができました。','影片已產生。','영상을 만들었습니다.');
   try{
    const file=new File([video],name,{type:video.type}),payload={files:[file]};
    if(navigator.share&&navigator.canShare?.(payload)){
     const share=button('share',w('共有','分享','공유'));files.append(share);
     share.onclick=()=>navigator.share(payload).catch(e=>{if(e.name!=='AbortError')note.textContent=w('ダウンロードをご利用ください。','請使用下載。','다운로드를 사용하세요.');});
    }
   }catch{}
   // iOS can require a new user gesture. Always leave a real link, never
   // announce "saved": only the browser knows whether the user kept a file.
   if('download' in link)try{link.click();}catch{}
  });
 }
 if(!refresh())return;
 installStyle();choice.onchange=refresh;play.onclick=()=>start(false);save.onclick=()=>start(true);
 anchor.before(panel);
 const observer=new MutationObserver(()=>{if(!panel.isConnected){observer.disconnect();dispose?.();clean();}});
 observer.observe(panel.parentElement,{childList:true});
}
