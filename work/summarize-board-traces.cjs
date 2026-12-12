'use strict';
const fs=require('node:fs'),path=require('node:path');
const out={};
for(const label of ['baseline','current']){
 const file=path.join(__dirname,'board-browser-'+label,'diagnostics.json');if(!fs.existsSync(file)){out[label]={pending:true};continue;}
 const report=JSON.parse(fs.readFileSync(file,'utf8'));
 out[label]={passed:report.passed,dist:report.dist,error:report.error?.split('\n').slice(0,4).join('\n'),pages:report.pages.map((page,i)=>{
  const trace=page.trace||[],taps=trace.filter(t=>t.kind==='boardTap'),pointers=trace.filter(t=>t.kind==='pointerup'),updates=trace.filter(t=>t.kind==='extensionUpdate'),renders=trace.filter(t=>t.kind==='ceremonyRender');
  return {i,version:page.version,final:page.game,pointerCount:pointers.length,tapCalls:taps.length,accepted:taps.filter(t=>t.accepted).length,
   rejectedWithin45ms:taps.filter(t=>!t.accepted&&t.before?.stage==='offer'&&t.before.tapAt!=null&&t.before.pt-t.before.tapAt<45).length,
   tapTimeline:taps.map(t=>({wall:t.wall,side:t.side,round:t.before.round,pt:t.before.pt,accepted:t.accepted,taps:t.after.taps,stage:t.after.stage})),
   pointerTimeline:pointers.map(t=>({wall:t.wall,...t.state})),
   maxEngineDt:Math.max(0,...updates.map(t=>t.dt)),
   expirations:updates.filter(t=>t.before?.stage==='offer'&&t.after?.phase==='ended').map(t=>({wall:t.wall,dt:t.dt,before:t.before,after:t.after})),
   renders:renders.map(t=>({wall:t.wall,round:t.before.round,stage:t.before.stage,duration:t.duration,pt:t.before.pt})),maxRenderMs:Math.max(0,...renders.map(t=>t.duration))};
 })};
}
fs.writeFileSync(path.join(__dirname,'board-browser-comparison.json'),JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));
