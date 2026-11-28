/* Reference-matched face art drawn in 512 x 416 space. No runtime assets
   or pixel readback are needed; the same drawing drives the 3D UVs and 2D fallback. */
(()=>{
 const OUTLINE='M27 238Q29 163 106 143L136 64Q139 53 150 61L207 105Q256 88 306 105L363 61Q376 53 380 69L402 142Q480 166 485 243Q492 331 408 357Q358 378 256 375Q145 377 100 355Q19 329 27 238Z';
 function draw(ctx,expression='neutral',outline=true){
  const face=new Path2D(OUTLINE);
  ctx.save();
  if(outline){ctx.fillStyle='#fffdfb';ctx.fill(face);ctx.clip(face);}
  else {ctx.fillStyle='#fffdfb';ctx.fillRect(0,0,512,416);}
  ctx.fillStyle='#d59b80';ctx.fill(new Path2D('M0 0H252Q258 128 253 187Q250 268 161 269Q55 274 0 263Z'));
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
  ctx.restore();
  ctx.strokeStyle='#101010';ctx.lineWidth=10;ctx.lineJoin='round';ctx.stroke(face);
 }
 globalThis.NightMochiFace={OUTLINE,draw};
})();
