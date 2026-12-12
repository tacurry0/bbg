/* Opt-in local diagnostics. No player inputs, identities, saves or network export. */
(()=>{
 'use strict';
 if(typeof location==='undefined'||new URLSearchParams(location.search).get('nb-metrics')!=='1')return;
 const limit=3600,frames=[],inputs=[],marks=[],longTasks=[];
 let last=0,phase='boot';
 const append=(list,value)=>{list.push(value);if(list.length>limit)list.shift();};
 const percentile=(list,p)=>list.length?list.slice().sort((a,b)=>a-b)[Math.min(list.length-1,Math.floor((list.length-1)*p))]:null;
 const summary=list=>({count:list.length,median:percentile(list,.5),p95:percentile(list,.95),p99:percentile(list,.99),over33:list.length?list.filter(x=>x>33).length/list.length:0,over50:list.length?list.filter(x=>x>50).length/list.length:0});
 performance.setResourceTimingBufferSize?.(4000);
 const mark=(name)=>{if(marks.at(-1)?.name===name)return;append(marks,{name,at:performance.now()});performance.mark?.('nightball:'+name);};
 mark('boot');
 for(const type of ['pointerup','pointerdown','keydown'])document.addEventListener(type,event=>{
  if(document.hidden)return;const received=performance.now(),inputPhase=phase;
  const stamp=globalThis.NightInputTiming?.normalizeEventTime(event,received,performance.timeOrigin);
  requestAnimationFrame(()=>{const painted=performance.now();append(inputs,{phase:inputPhase,latency:painted-received,eventLatency:stamp&&!stamp.fallback&&stamp.time!=null?painted-stamp.time:null,stampReason:stamp?.reason||''});});
 },{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{last=0;mark(document.hidden?'hidden':'visible');});
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())append(longTasks,{at:e.startTime,duration:e.duration});}).observe({type:'longtask',buffered:true});}catch{}
 globalThis.NightPerformance=Object.freeze({mark,
  phase(g){
   if(g.startBlocked)return 'match-preparation';
   if(g.phase==='ended')return 'results';
   if(g.paused)return 'paused';
   if(g.broadcastIntro)return 'intro';
   if(g.phase==='field'){
    if(g.field?.outcome==='hr')return 'home-run';
    if(g.field?.throw?.base===2||g.field?.throw?.toBase===2)return 'throw-second';
    if(g.phaseTime<120)return 'bat-contact';
    if(g.field?.trajectory!=='ground'&&g.field?.ball?.z>2&&g.hit?.distance>45)return 'outfield-flight';
   }
   return g.phase;
  },
  frame(now,next,stats){
   if(document.hidden){last=0;return;}
   if(next!==phase){phase=next;mark(next);}
   if(last&&now>last&&now-last<1000)append(frames,{phase,dt:now-last,at:now,...(stats||{})});
   last=now;
  },
  snapshot(){
   const resources=performance.getEntriesByType('resource'),phases={};
   for(const name of new Set(frames.map(f=>f.phase))){const fs=frames.filter(f=>f.phase===name),is=inputs.filter(x=>x.phase===name);phases[name]={...summary(fs.map(f=>f.dt)),input:summary(is.map(x=>x.latency)),eventToNextFrame:summary(is.map(x=>x.eventLatency).filter(x=>x!=null)),invalidInputClocks:is.filter(x=>x.eventLatency==null).length,render:fs.at(-1)||null};}
   return {version:globalThis.NightballAppVersion,renderer:document.getElementById('game-canvas')?.dataset.graphics,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,marks:marks.slice(),phases,longTasks:longTasks.slice(),resources:{count:resources.length,decoded:resources.reduce((n,r)=>n+r.decodedBodySize,0),transfer:resources.reduce((n,r)=>n+r.transferSize,0)}};
  }
 });
})();
