// Component browser test: real Web Audio byte decoding and the game's own routing, not a device listening test.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
import { chromium } from 'playwright';
const root=resolve('dist'),out=process.env.VISUAL_OUT;
const mimes={'.js':'text/javascript','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 const name=new URL(req.url,'http://local').pathname.slice('/bbg/'.length);
 if(!name){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<meta charset="utf-8"><button>start</button><script src="audio.js"></script><script src="play-feel.js"></script>');}
 const file=resolve(root,name);
 if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
 try{res.writeHead(200,{'Content-Type':mimes[extname(file)]||'application/octet-stream'});res.end(await readFile(file));}catch{res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=1']});
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/');
 await page.evaluate(async()=>{await import('./match-sound.js');globalThis.a=new NightAudio();document.querySelector('button').onclick=()=>a.unlock();});
 await page.locator('button').click();
 const report=await page.evaluate(async()=>{
   await a.ready;
   const before=performance.getEntriesByType('resource').filter(x=>x.name.includes('assets/match/sound')).length;
   const s={enabled:true,active:true,fullMatch:true,crowd:60,volume:85,parkId:'tokyo-dome',park:'dome'};
   a.update(s);a.play('hit',{eventId:'fall',contactType:'sweet'});
   const fallback=[...a.voices].filter(v=>!v.clip&&!v.loop).length;
   await Promise.all([...a.loads.values()]);
   const banks=Object.entries(a.buffers).filter(([k])=>k.startsWith('match-')).map(([k,b])=>[k,b.duration,b.sampleRate,b.numberOfChannels]);
   if(banks.length!==2)return {banks,retry:[...a.retryAt.keys()],before,fallback};
   const countBefore=a.voices.size;a.play('perfect',{eventId:'fall'});const late=a.voices.size-countBefore;
   const played=new Set(),raw=a.sample.bind(a);let triggers=0;
   a.sample=(id,o)=>{if(id.startsWith('match-'))triggers++;return raw(id,o);};
   const mark=(event,detail={})=>{
     a.lastCheer=-100;
     if(event==='slide')a.footstep({kind:'slide',gain:.2,...detail});
     else a.play(event,detail);
     for(const v of a.voices)if(v.clip)played.add(v.clip);
     a.stopEffects();
   };
   for(let i=0;i<65&&played.size<81;i++){
     for(const contactType of ['sweet','jammed','tip'])mark('hit',{contactType,contactKmh:168});
     for(const fieldCatch of [false,true])for(const catchKmh of [60,141])mark('catch',{fieldCatch,catchKmh});
     for(const wall of ['padded','concrete','metal'])mark('wall',{wall});
     for(const surface of ['natural','artificial','dirt'])mark('slide',{surface});
     mark('foul');mark('out',{homeBat:true});mark('safe',{result:'double'});mark('homer');
   }
   a.play('wall',{wall:'metal'});a.update({enabled:false});const silent=a.voices.size;
   a.update(s);a.play('wall',{wall:'padded'});a.update({active:false,fullMatch:false});
   const paused=[...a.voices].filter(v=>v.clip).length;a.update(s);
   const requests=performance.getEntriesByType('resource').filter(x=>x.name.includes('assets/match/sound')).length;
   const {clips}=await import('./match-clips.js?v=391');let peak=0,first=0,decodedBytes=0,guard=0;
   for(const [k,,rate] of banks)decodedBytes+=a.buffers[k].length*4;
   for(const [kind,list] of Object.entries(clips)){
     const buf=a.buffers[['cheer','sigh'].includes(kind)?'match-bleachers':'match-impact'],arr=buf.getChannelData(0),rate=buf.sampleRate;
     for(const [ms,len] of list){
       const start=Math.round(ms*rate/1000),end=Math.round((ms+len)*rate/1000);
       let i=start;while(i<end&&Math.abs(arr[i])<.005)i++;
       first=Math.max(first,(i-start)/rate);
       for(let j=start;j<end;j++)peak=Math.max(peak,Math.abs(arr[j]));
       for(let j=end+Math.ceil(.010*rate);j<end+Math.round(.033*rate);j++)guard=Math.max(guard,Math.abs(arr[j]));
     }
   }
   a.update({enabled:false});await a.context.close();
   return {before,fallback,late,banks,requests,played:[...played].sort(),triggers,silent,paused,peak,first,guard,decodedBytes};
 });
 console.log(JSON.stringify(report));
 if(out){await mkdir(out,{recursive:true});await writeFile(resolve(out,'decoded-sound.json'),JSON.stringify(report,null,2));}
 assert.equal(report.before,0);assert.equal(report.banks.length,2);assert.equal(report.requests,2);assert.ok(report.fallback>=1);
 assert.equal(report.played.length,81);assert.equal(report.late+report.silent+report.paused,0);
 assert.ok(report.peak<1&&report.first<.010&&report.guard<.01);
 const art=await page.evaluate(async()=>{
  const {paintAtlas}=await import('./crowd-stands.js');
  const {warmFrames}=await import('./match-frames.js?v=391');
  const {drawPanel,visionState}=await import('./vision-display.js');
  const {decodeService}=await import('./match-stands.js');
  const img=warmFrames();await img.decode();
  const obj=decodeService(await (await fetch('./assets/match/life/service-level.glb')).arrayBuffer());
  const panel=document.createElement('canvas'),gallery=document.createElement('canvas'),c=gallery.getContext('2d');
  const home={id:'npb-t',name:'Home',color:'#d9a623',short:'HOME'},away={id:'npb-db',name:'Away',color:'#1c66d2',short:'AWAY'};
  const batter={id:'p1',name:'HAYES',no:23,pos:'SS',side:'away'},pitcher={id:'p2',name:'YODA',no:15,pos:'P'};
  const g={regularPlay:true,inMatch:true,teams:{home,away},side:'away',batter,pitcher,lineups:{away:[batter],home:[pitcher]},inning:1};
  panel.width=640;panel.height=240;gallery.width=1300;gallery.height=1528;
  c.fillStyle='#091628';c.fillRect(0,0,gallery.width,gallery.height);
  const shot=panel.getContext('2d'),draw=shot.drawImage.bind(shot),keys=[];
  shot.drawImage=(m,...a)=>{if(m===img)keys.push(Math.floor(a[1]/160));return draw(m,...a);};
  for(const [i,mode] of ['batter','lineup','intro','strikeout','doubleplay','single','double','hr','score','final'].entries()){
   const s=visionState({...g,replayView:mode==='score'},{mode,sample:true,tick:12});
   drawPanel(panel,{id:'night',role:'summary',aspect:640/240},s,{});
   c.drawImage(panel,6+648*(i%2),6+246*Math.floor(i/2));
  }
  const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
  paintAtlas(atlas,home,away,true);
  for(let i=0;i<4;i++){
   c.drawImage(atlas,(i%2)*1024,Math.floor(i/2)*1024,320,128,6+i*324,1238,320,128);
   c.drawImage(atlas,(i%2)*1024,Math.floor(i/2)*1024+640,320,128,6+i*324,1370,320,128);
  }
  const tex=gallery.toDataURL('image/png').split(',')[1];
  return {tex,keys,parts:obj.children.length,colors:obj.children.every(m=>m.material.vertexColors&&m.geometry.attributes.color.normalized)};
 });
 const {tex,...events}=art;console.log(events);assert.deepEqual(events.keys,[0,1,2,3,4,5,6,7,8,9,10]);assert.equal(events.parts,15);assert(events.colors);
 if(out){
  await writeFile(resolve(out,'board-props.json'),JSON.stringify(events,null,2));
  await writeFile(resolve(out,'canvas-fixtures.png'),Buffer.from(tex,'base64'));
 }
}finally{await browser?.close();server.close();}
