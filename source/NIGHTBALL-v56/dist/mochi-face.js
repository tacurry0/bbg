/* Reference-matched face art drawn in 512 x 416 space. No runtime assets
   or pixel readback are needed; the same drawing drives the 3D UVs and 2D fallback. */
(()=>{
 const OUTLINE='M27 238Q29 163 106 143L136 64Q139 53 150 61L207 105Q256 88 306 105L363 61Q376 53 380 69L402 142Q480 166 485 243Q492 331 408 357Q358 378 256 375Q145 377 100 355Q19 329 27 238Z';
 function draw(ctx,expression='neutral',outline=true){
  const face=new Path2D(OUTLINE);
  ctx.save();
  if(outline){ctx.fillStyle='#fffdfb';ctx.fill(face);ctx.clip(face);}
  else {ctx.fillStyle='#fffdfb';ctx.fillRect(0,0,512,416);}
  ctx.fillStyle='#d39a81';ctx.fill(new Path2D('M0 0H252Q258 128 253 187Q250 268 161 269Q55 274 0 263Z'));
  if(expression!=='rear'){
  for(const x of [99,405]){
   const blush=ctx.createRadialGradient(x,241,3,x,241,42);blush.addColorStop(0,'#ff5858');blush.addColorStop(.55,'#ff7777ba');blush.addColorStop(1,'#ff777700');
   ctx.fillStyle=blush;ctx.fillRect(x-43,198,86,86);
   ctx.strokeStyle='#f43d39';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-8,233);ctx.lineTo(x-14,251);ctx.moveTo(x+7,233);ctx.lineTo(x+1,251);ctx.stroke();
  }
  for(const x of [183,324]){
   ctx.fillStyle='#080808';ctx.strokeStyle='#080808';ctx.lineWidth=8;ctx.lineCap='round';
   if(expression==='blink'||expression==='happy'||expression==='sad'){
    ctx.beginPath();ctx.moveTo(x-16,227);ctx.quadraticCurveTo(x,expression==='happy'?205:expression==='sad'?237:232,x+16,227);ctx.stroke();
   }else{
    ctx.beginPath();ctx.arc(x,227,19,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x-4,220,6.4,4.2,-.38,0,Math.PI*2);ctx.ellipse(x+5,235,4.7,2.8,-.38,0,Math.PI*2);ctx.fill();
   }
  }
  ctx.strokeStyle='#101010';ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round';
  if(expression==='happy'){
   const mouth=new Path2D('M217 285Q232 297 253 290Q273 298 291 285Q299 332 255 338Q215 332 217 285Z');ctx.fillStyle='#ff7874';ctx.fill(mouth);ctx.stroke(mouth);
  }else{
   ctx.stroke(new Path2D('M211 286Q225 294 220 309Q244 325 253 301Q262 325 287 310Q283 295 296 286M220 308L211 319M287 308L296 319'));
  }
  if(expression==='sad'){ctx.fillStyle='#8cdbff';for(const x of [181,324]){ctx.beginPath();ctx.ellipse(x,250,5,12,.2,0,Math.PI*2);ctx.fill();}}
  }
  ctx.restore();
  if(!outline)return;
  ctx.strokeStyle='#101010';ctx.lineWidth=10;ctx.lineJoin='round';ctx.stroke(face);
 }
 // Full-body fallback art: the same continuous silhouette and asymmetric
 // coat as the 3D sculpt, with a curved jersey and very short paws.
 function drawBody(ctx,expression,kit,no,helmet=false,step=0){
  const ink='#151316',body=new Path2D(OUTLINE.replace('Q492 331 408 357Q358 378 256 375Q145 377 100 355','Q493 322 420 352Q443 402 404 441Q355 492 256 491Q157 492 108 441Q69 402 92 352'));
  const patch=(path,fill)=>{const p=new Path2D(path);ctx.fillStyle=fill;ctx.fill(p);ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.lineJoin='round';ctx.stroke(p);};
  for(const sign of [-1,1]){
   const x=256+sign*73,y=486+sign*step*8;
   ctx.beginPath();ctx.ellipse(x,y,30,25,0,0,Math.PI*2);ctx.fillStyle='#fffdfb';ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.stroke();
  }
  ctx.save();ctx.fillStyle='#fffdfb';ctx.fill(body);ctx.clip(body);draw(ctx,expression,false);
  ctx.fillStyle=kit.shirt;ctx.fillRect(0,347,512,170);
  ctx.fillStyle=kit.trim;ctx.fillRect(0,347,512,10);
  const shade=ctx.createLinearGradient(0,0,512,0);shade.addColorStop(0,'#1a1a3333');shade.addColorStop(.30,'#ffffff00');shade.addColorStop(.62,'#ffffff00');shade.addColorStop(1,'#1a1a3344');ctx.fillStyle=shade;ctx.fillRect(0,0,512,512);
  ctx.textAlign='center';ctx.font='italic 900 46px Georgia, serif';ctx.fillStyle=kit.letters;ctx.fillText(kit.wordmark||'Lions',256,405,220);ctx.font='bold 37px Arial';ctx.fillStyle=kit.number;ctx.fillText(String(no??''),256,450);
  ctx.restore();ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.lineJoin='round';ctx.stroke(body);
  for(const sign of [-1,1]){const x=256+sign*180,y=365+sign*step*13;ctx.beginPath();ctx.ellipse(x,y,29,44,sign*-.22,0,Math.PI*2);ctx.fillStyle='#fffdfb';ctx.fill();ctx.stroke();}
  patch('M194 112Q191 65 256 64Q320 65 318 110L302 126H207Z',helmet?kit.helmet:kit.cap);
  patch('M197 113Q257 99 322 117Q328 131 285 132L214 130Q184 128 197 113Z',kit.visor);
  ctx.fillStyle='#fff';ctx.font='bold italic 30px Arial';ctx.textAlign='center';ctx.fillText(kit.capMark||'SL',256,106);
 }
 globalThis.NightMochiFace={OUTLINE,draw,drawBody};
})();

// White Miichan: large jewel-like eyes, tiny tongue and pale pink cheeks.
// Coordinates match the dedicated sculpt projection.
(()=>{
 const OUTLINE='M27 225Q24 185 53 150V68Q52 37 82 37Q116 37 193 77Q256 65 319 77Q396 37 430 37Q460 37 459 68V150Q488 185 485 225Q487 309 408 338Q386 349 361 353Q256 373 151 353Q126 349 104 338Q25 309 27 225Z';
 const BODY=OUTLINE.replace('Q256 373 151 353','Q380 371 376 413Q372 467 335 480Q310 492 256 491Q202 492 177 480Q140 467 136 413Q132 371 151 353');
 function draw(ctx,expression='neutral',outline=true){
  ctx.save();const path=new Path2D(OUTLINE);ctx.fillStyle='#fffdfd';
  if(outline){ctx.fill(path);ctx.clip(path);}else ctx.fillRect(0,0,512,416);
  if(expression!=='rear'){
   for(const x of [109,403]){
    const blush=ctx.createRadialGradient(x,291,3,x,291,38);blush.addColorStop(0,'#f4b7d3d9');blush.addColorStop(.7,'#f4b7d390');blush.addColorStop(1,'#f4b7d300');
    ctx.fillStyle=blush;ctx.fillRect(x-40,251,80,80);
   }
   ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#171419';ctx.lineWidth=6;
   if(expression==='blink'||expression==='happy'||expression==='sad'){
    for(const x of [162,350]){ctx.beginPath();ctx.moveTo(x-35,242);ctx.quadraticCurveTo(x,expression==='happy'?218:expression==='sad'?267:247,x+35,242);ctx.lineWidth=expression==='happy'?11:7;ctx.stroke();}
   }else{
    for(const x of [162,350]){
     ctx.fillStyle='#121015';ctx.beginPath();ctx.ellipse(x,247,43,45,0,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#ffffff';ctx.beginPath();ctx.ellipse(x-12,232,20,17,-.47,0,Math.PI*2);ctx.fill();
     ctx.fill(new Path2D('M'+(x-9)+' 265q9 -12 18 -1q16 -12 20 2q-6 17 -23 15q-19 -1 -15 -16Z'));
    }
    ctx.stroke(new Path2D('M112 190Q76 210 75 250M400 190Q436 210 437 250'));
   }
   ctx.lineWidth=7;ctx.stroke(new Path2D('M220 283Q224 303 256 290Q288 303 292 283'));
   const tongue=new Path2D(expression==='happy'?'M241 294Q256 286 271 294Q271 326 256 329Q241 326 241 294Z':'M245 294Q256 287 267 294Q270 326 256 330Q244 326 245 294Z');
   ctx.fillStyle='#f1a5c6';ctx.fill(tongue);ctx.stroke(tongue);
   if(expression==='neutral')ctx.stroke(new Path2D('M252 343H260'));
   if(expression==='sad'){ctx.fillStyle='#8ddafa';for(const x of [132,380]){ctx.beginPath();ctx.ellipse(x,279,5,13,.2,0,Math.PI*2);ctx.fill();}}
   if(expression==='worried'){ctx.fillStyle='#8ddafa';for(const x of [113,399])ctx.fill(new Path2D('M'+x+' 180l-6 15q-5 10 6 11q11 -1 6 -11Z'));}
  }
  ctx.restore();if(outline){ctx.strokeStyle='#1e1a20';ctx.lineWidth=8;ctx.lineJoin='round';ctx.stroke(path);}
 }
 function drawBody(ctx,expression,kit,no,helmet=false,step=0){
  const ink='#1e1a20',body=new Path2D(BODY);
  ctx.lineCap='round';ctx.lineJoin='round';
  const patch=(path,fill)=>{const p=new Path2D(path);ctx.fillStyle=fill;ctx.fill(p);ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.stroke(p);};
  ctx.strokeStyle=ink;ctx.lineWidth=8;ctx.stroke(new Path2D('M361 440Q438 459 441 423'));ctx.strokeStyle='#fffdfd';ctx.lineWidth=3;ctx.stroke(new Path2D('M361 440Q438 459 441 423'));
  for(const sign of [-1,1]){
   const x=256+sign*53,y=480+sign*step*8;ctx.beginPath();ctx.ellipse(x,y,46,30,0,0,Math.PI*2);ctx.fillStyle='#fffdfd';ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.stroke();
  }
  ctx.save();ctx.fillStyle='#fffdfd';ctx.fill(body);ctx.clip(body);draw(ctx,expression,false);
  ctx.fillStyle=kit.shirt;ctx.fillRect(0,347,512,165);ctx.fillStyle=kit.trim;ctx.fillRect(0,347,512,8);
  const shade=ctx.createLinearGradient(0,0,512,0);shade.addColorStop(0,'#4e223d28');shade.addColorStop(.36,'#ffffff00');shade.addColorStop(.64,'#ffffff00');shade.addColorStop(1,'#4e223d35');ctx.fillStyle=shade;ctx.fillRect(0,0,512,512);
  ctx.textAlign='center';ctx.font='italic 900 35px Georgia, serif';ctx.fillStyle=kit.letters;ctx.fillText(kit.wordmark||'Miichan',256,400,180);ctx.font='bold 39px Arial';ctx.fillStyle=kit.number;ctx.fillText(String(no??''),256,445);ctx.restore();
  ctx.strokeStyle=ink;ctx.lineWidth=8;ctx.stroke(body);
  for(const sign of [-1,1]){const x=256+sign*141,y=373+sign*step*13;ctx.beginPath();ctx.ellipse(x,y,45,29,-sign*.16,0,Math.PI*2);ctx.fillStyle='#fffdfd';ctx.fill();ctx.stroke();}
  patch('M206 81Q204 38 256 38Q308 38 306 81L291 97H221Z',helmet?kit.helmet:kit.cap);
  patch('M207 85Q256 72 310 90Q314 104 275 104L224 101Q197 98 207 85Z',kit.visor);ctx.fillStyle='#fff';ctx.font='bold 24px Arial';ctx.textAlign='center';ctx.fillText(kit.capMark||'MC',256,76);
 }
 globalThis.NightMieFace={OUTLINE,draw,drawBody};
})();
