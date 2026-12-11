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

// MOMONGA artwork follows the supplied orthographic reference. The same
// authored path coordinates are used by the silhouette sculpt, projection
// textures, the 2D fallback and mascot branding; no jersey/cap obscures them.
(()=>{
 const W=640,H=640,INK='#121212',WHITE='#fffefd',BLUE='#c3e5ef',PINK='#f6b8c4';
 const BODY=[
  ['M',86,294],['Q',100,242,134,213],['C',69,188,49,116,108,79],
  ['C',136,61,176,57,195,80],['C',218,104,207,141,231,157],
  ['Q',296,140,366,157],['C',386,141,374,103,394,80],
  ['C',419,56,460,62,489,79],['C',550,116,522,184,460,212],
  ['Q',489,243,506,294],['C',543,303,558,323,554,350],
  ['C',556,390,527,423,494,446],['Q',468,551,378,589],
  ['Q',330,604,296,602],['Q',251,603,210,589],
  ['Q',121,548,102,446],['C',68,423,39,391,40,350],
  ['C',36,323,49,303,86,294]
 ];
 const TORSO=[['M',86,294],['Q',100,242,134,213],['Q',166,174,231,157],
  ['Q',296,140,366,157],['Q',427,174,460,212],...BODY.slice(9)];
 const EARS=[
  {cx:155,cy:139,outline:[['M',134,213],['C',69,188,49,116,108,79],['C',136,61,176,57,195,80],['C',218,104,207,141,231,157],['Q',242,190,210,211],['Q',173,232,134,213]]},
  {cx:440,cy:139,outline:[['M',366,157],['C',386,141,374,103,394,80],['C',419,56,460,62,489,79],['C',550,116,522,184,460,212],['Q',419,236,381,207],['Q',353,194,366,157]]}
 ];
 const TAIL=[
  ['M',283,295],['C',246,226,254,119,298,66],
  ['C',331,23,390,4,450,7],['C',505,5,559,27,594,75],
  ['C',625,118,631,188,630,267],['C',634,342,616,429,580,488],
  ['C',547,544,507,565,460,570],['C',405,578,355,552,328,508],
  ['C',291,451,273,369,283,295]
 ];
 const pathOf=commands=>new Path2D(commands.map(a=>a.join(' ')).join(' ')+' Z');
 const stroke=(c,d,width=8)=>{c.strokeStyle=INK;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(d));};
 const fillPath=(c,d,color)=>{c.fillStyle=color;c.fill(new Path2D(d));};
 function ellipse(c,x,y,rx,ry,color,rotation=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);c.fill();}
 function draw(c,expression='neutral',outline=false){
  c.save();c.fillStyle=WHITE;c.fillRect(0,0,W,H);
  // Blue inner-ear pads and the curled fold, visible from the back as well.
  fillPath(c,'M124 115 C140 101 167 105 181 126 Q193 147 181 175 Q154 193 132 180 Q108 160 124 115Z',BLUE);
  fillPath(c,'M425 114 C450 102 470 112 476 140 Q484 172 462 182 Q439 193 415 176 Q408 149 425 114Z',BLUE);
  if(expression!=='rear'){
   stroke(c,'M156 111 Q145 154 185 180 M133 170 Q153 162 179 176 Q159 176 154 185 M435 111 Q446 154 407 180 M462 175 Q445 166 414 178 Q436 177 441 187',6.5);
   for(const x of [207,378]){
    const reaction=expression==='peace'||expression==='cry';
    const closed=expression==='blink'||expression==='sad';
    if(expression==='happy'){
     // The regular smile keeps both eyes open: rounded dark eyes, one
     // generous upper reflection and a separate soft lower crescent.
     // All coordinates remain in the existing Momonga projection UV space.
     ellipse(c,x,317,44,36,INK);
     ellipse(c,x,307,29,19,WHITE,-.06);
     fillPath(c,'M'+(x-27)+' 334 Q'+(x-24)+' 329 '+(x-17)+' 332 Q'+x+' 340 '+(x+22)+' 329 Q'+(x+30)+' 325 '+(x+28)+' 334 Q'+(x+24)+' 346 '+(x+4)+' 347 Q'+(x-20)+' 350 '+(x-27)+' 337Z',WHITE);
    }else if(expression==='victory-smile'){
     // Compact closed, upward-curving eyes, with the nose-side tips raised.
     stroke(c,x<296?'M171 330 Q190 306 234 305':'M354 305 Q398 306 417 330',11.5);
    }else if(reaction){
     if(expression==='peace'){
      // A broad, rounded black eye with a low, nearly level bottom.
      fillPath(c,'M'+(x-43)+' 326 C'+(x-49)+' 305 '+(x-30)+' 288 '+x+' 288 C'+(x+28)+' 288 '+(x+48)+' 304 '+(x+44)+' 325 Q'+(x+42)+' 343 '+x+' 343 Q'+(x-39)+' 343 '+(x-43)+' 326Z',INK);
      // Upper reflection is a single wide oval-like patch; lower is a thin crescent.
      fillPath(c,'M'+(x-34)+' 309 Q'+(x-27)+' 296 '+(x-7)+' 296 Q'+(x+20)+' 294 '+(x+34)+' 310 Q'+(x+25)+' 317 '+x+' 317 Q'+(x-30)+' 317 '+(x-34)+' 309Z',WHITE);
      fillPath(c,'M'+(x-25)+' 333 Q'+x+' 339 '+(x+24)+' 333 Q'+(x+5)+' 345 '+(x-25)+' 333Z',WHITE);
      stroke(c,'M'+(x-43)+' 341 Q'+x+' 346 '+(x+44)+' 341',6.5);
     }else{
      ellipse(c,x,317,44,29,INK,-.025);
      fillPath(c,'M'+(x-27)+' 300 Q'+(x-17)+' 289 '+x+' 298 Q'+(x+21)+' 287 '+(x+30)+' 302 Q'+(x+34)+' 315 '+(x+18)+' 315 Q'+x+' 303 '+(x-13)+' 315 Q'+(x-36)+' 320 '+(x-27)+' 300Z',WHITE);
      fillPath(c,'M'+(x-25)+' 330 Q'+x+' 337 '+(x+25)+' 328 Q'+x+' 348 '+(x-25)+' 330Z',WHITE);
      stroke(c,'M'+(x-39)+' 338 Q'+x+' 345 '+(x+39)+' 338',6);
     }
    }else if(closed){
     stroke(c,'M'+(x-34)+' 321 Q'+x+' '+(expression==='sad'?341:326)+' '+(x+34)+' 318',9);
    }else{
     ellipse(c,x,317,42,28,INK,-.035);
     ellipse(c,x,311,25,12,WHITE,-.02);
     fillPath(c,'M'+(x-27)+' 326 Q'+x+' 342 '+(x+27)+' 326 Q'+x+' 353 '+(x-27)+' 326 Z',WHITE);
    }
   }
   const victory=expression==='peace'||expression==='victory-smile';
   stroke(c,expression==='cry'?'M248 289 Q253 283 259 280 M335 280 Q342 283 347 289':expression==='peace'?'M251 285 L262 295 M330 295 L341 285':expression==='victory-smile'?'M249 286 L257 284 M335 284 L343 286':expression==='worried'?'M246 286 L258 299 M345 299 L356 286':expression==='happy'?'M249 283 Q254 277 258 270 M334 270 Q341 274 346 280':'M249 286 L257 291 M335 291 L344 286',6);
   ellipse(c,296,318,expression==='victory-smile'?30:28,expression==='victory-smile'?22:26,BLUE);
   if(expression==='happy'){
    // Soft pink cheeks and four short, nearly upright blush marks per side.
    ellipse(c,142,369,44,29,'#f6aebc',-.08);
    ellipse(c,438,369,44,29,'#f6aebc',.08);
    for(const x of [142,438])for(let i=0;i<4;i++)stroke(c,'M'+(x-19+i*13)+' '+(359-i*.6)+' q-3 8 -4 17',6.5);
   }else{
    ellipse(c,142,365,43,26,victory?'#f6aebc':PINK,-.08);ellipse(c,438,367,43,26,victory?'#f6aebc':PINK,.08);
    for(const x of [142,438])for(let i=0;i<(victory?3:4);i++)stroke(c,'M'+(x-(victory?16:23)+i*15)+' '+(354+i*.8)+' l-9 15',7);
   }
   if(victory){
    // Small closed omega smile, not the pre-existing open pink mouth.
    stroke(c,'M273 355 Q267 370 282 372 Q296 373 296 356 Q296 373 310 372 Q325 371 319 355 M289 387 Q296 391 303 387',7.5);
   }else if(expression==='cry'){
    stroke(c,'M275 356 Q269 365 278 370 Q290 375 296 364 Q302 374 315 370 Q323 367 319 357 M296 352 L296 365 Q288 375 300 381',8);
    for(const x of [207,378]){
     const d='M'+(x-22)+' 350 Q'+(x-11)+' 349 '+(x-7)+' 359 Q'+(x-6)+' 386 '+x+' 384 Q'+(x+9)+' 382 '+(x+9)+' 360 Q'+(x+12)+' 349 '+(x+22)+' 350';
     fillPath(c,d+' Z',WHITE);stroke(c,d,7);
    }
   }else if(expression==='happy'){
    // Small closed mouth with a raised center and a detached lower lip.
    // No open pink mouth, teeth, or closed smiling eyes in this expression.
    stroke(c,'M277 361 Q285 365 292 359 Q296 356 296 350 Q298 359 304 360 Q311 363 317 358 M291 380 Q297 383 303 379',7);
   }else{
    stroke(c,'M295 348 Q292 359 282 363 Q269 369 270 355 M295 350 Q301 367 313 365 Q324 365 323 354 M285 381 Q295 391 305 381',7);
   }
   if(expression==='sad'||expression==='worried'){
    fillPath(c,'M174 347 Q151 380 174 386 Q191 380 174 347Z',BLUE);
    if(expression==='sad')fillPath(c,'M405 347 Q385 383 405 386 Q425 381 405 347Z',BLUE);
   }
  }
  // Broken strokes are kept inside the flared cheek edges on both surfaces.
  if(expression==='rear'){
   stroke(c,'M78 322 Q87 315 99 321 M77 371 Q85 363 96 362 M93 407 Q98 401 107 399 M513 322 Q503 315 493 321 M515 371 Q506 363 495 362 M499 407 Q494 401 485 399',6.5);
  }else{
   stroke(c,'M62 319 Q74 309 94 319 M59 371 Q72 360 87 358 M77 410 Q86 400 100 396 M91 432 Q98 425 105 422 M532 319 Q520 309 500 319 M535 371 Q522 360 507 358 M517 410 Q508 400 494 396 M503 432 Q496 425 489 422',7);
  }
  if(outline){c.strokeStyle=INK;c.lineWidth=7;c.lineJoin='round';c.stroke(pathOf(BODY));}
  c.restore();
 }
 function drawTail(c,outline=false){
  c.fillStyle=BLUE;c.fillRect(0,0,W,H);
  // These little curved tufts wrap around the oversized blue plume.
  stroke(c,'M326 63 Q322 77 329 88 M373 25 Q367 40 367 49 M447 12 Q439 26 437 37 M505 42 Q518 29 531 29 M552 96 Q580 81 595 88 M574 163 Q602 153 622 160 M583 230 Q608 222 628 234 M587 296 Q611 299 628 311 M588 364 Q610 376 614 394 M565 432 Q583 445 586 462 M532 489 Q552 506 549 522 M482 538 Q491 548 493 560 M328 495 Q340 514 352 517 M304 436 Q316 447 322 456 M287 368 Q301 379 306 391 M284 296 Q297 306 299 315 M272 226 Q283 236 285 247 M282 149 Q289 162 303 167',7);
  if(outline){c.strokeStyle=INK;c.lineWidth=7;c.lineJoin='round';c.stroke(pathOf(TAIL));}
 }
 function drawBody(c,expression,kit,no,helmet=false,step=0,form='normal'){
  c.save();c.lineCap='round';c.lineJoin='round';
  if(form==='mushroom'){c.translate(296,640);c.scale(.76,.76);c.translate(-296,-640);}
  const tail=pathOf(TAIL),body=pathOf(form==='crab'||form==='broccoli'?TORSO:BODY);
  const patch=(d,col)=>{const path=new Path2D(d);c.fillStyle=col;c.fill(path);c.strokeStyle=INK;c.lineWidth=7;c.stroke(path);};
  c.save();c.clip(tail);drawTail(c);c.restore();c.strokeStyle=INK;c.lineWidth=7;
  for(const sign of [-1,1]){
   const x=296+sign*50,y=592+step*sign*6;
   const foot=new Path2D('M'+(x-23)+' '+(y-4)+' q-3 18 -8 29 q-3 13 11 13 q7 10 15 2 q9 10 17 1 q18 5 17 -12 L'+(x+25)+' '+(y-5)+' Z');
   c.fillStyle=WHITE;c.fill(foot);c.strokeStyle=INK;c.lineWidth=7;c.stroke(foot);
   const hx=296+sign*206,hy=477+sign*step*10;
   c.save();c.translate(hx,hy);c.rotate(sign*-.46);const paw=new Path2D('M-23 -31 Q0 -51 23 -31 L25 18 Q29 28 17 31 Q15 43 4 35 Q-3 43 -12 34 Q-27 35 -28 22 Z');c.fillStyle=WHITE;c.fill(paw);c.strokeStyle=INK;c.stroke(paw);c.restore();
  }
  if(form==='crab'){for(const x of [151,441]){c.save();c.translate(x,129);patch('M-55 49 C-113 8 -97 -69 -62 -93 Q-32 -121 0 -84 Q38 -125 67 -94 C110 -54 103 15 62 49 Q0 86 -55 49Z','#ff829a');c.restore();}}
  if(form==='broccoli'){const ear=pathOf(EARS[1].outline);c.save();c.clip(ear);draw(c,expression);c.restore();c.strokeStyle=INK;c.lineWidth=7;c.stroke(ear);}
  c.save();c.clip(body);draw(c,expression);c.restore();c.strokeStyle=INK;c.lineWidth=7;c.stroke(body);
  if(form==='mushroom'){
   patch('M253 161 C241 99 264 37 258 0 Q296 -21 333 0 C322 52 354 108 340 161 Q296 174 253 161Z',WHITE);
   patch('M126 -16 C115 -50 161 -59 199 -89 C240 -124 251 -165 296 -166 C342 -165 359 -126 398 -91 C435 -58 477 -51 468 -16 Q460 16 426 9 Q405 33 374 20 Q333 51 296 28 Q256 51 222 20 Q187 34 169 9 Q133 15 126 -16Z',WHITE);
   fillPath(c,'M139 -9 Q179 8 195 -1 Q225 28 257 14 Q294 43 321 14 Q365 36 388 10 Q426 15 456 -15 Q451 10 426 9 Q405 33 374 20 Q333 51 296 28 Q256 51 222 20 Q187 34 169 9 Q146 14 139 -9Z',BLUE);
  }else if(form==='broccoli'){
   patch('M137 462 Q296 491 454 462 L484 581 Q430 610 373 595 Q296 615 218 595 Q161 610 108 581Z','#bde875');
   const ring=new Path2D();for(let i=0;i<=144;i++){const t=i/144*Math.PI*2,r=1+.049*Math.cos(t*15),x=296+270*r*Math.cos(t),y=325+223*r*Math.sin(t);if(!i)ring.moveTo(x,y);else ring.lineTo(x,y);}ring.closePath();ring.ellipse(296,325,193,153,0,0,Math.PI*2);c.fillStyle='#42b84a';c.fill(ring,'evenodd');c.strokeStyle=INK;c.lineWidth=7;c.stroke(ring);
   patch('M239 115 Q222 65 255 76 L296 96 Q354 58 358 91 L351 124 L310 112 L317 142 L275 142 L282 112Z','#b78df0');
   patch('M122 166 Q94 113 147 84 Q180 105 211 112 Q252 143 221 176 Q169 203 122 166Z','#fff4a4');
   stroke(c,'M218 527 L208 574 M377 527 L389 574',7);
  }else if(form==='doctor'){
   patch('M111 430 Q296 453 481 430 L488 574 Q296 616 104 574Z',WHITE);
   patch('M145 433 L240 446 L296 514 L186 485 L206 469Z',WHITE);
   patch('M447 433 L352 446 L296 514 L406 485 L386 469Z',WHITE);
   patch('M275 449 L318 449 L311 472 L281 472Z','#6953a5');
   patch('M281 472 L311 472 L324 506 L296 526 L269 506Z','#6953a5');
   stroke(c,'M296 526 L296 594',6);ellipse(c,321,550,10,10,INK);ellipse(c,321,550,5,5,WHITE);
   patch('M123 202 Q296 151 469 202 L478 230 Q296 182 114 230Z',INK);
   ellipse(c,296,188,70,70,INK);ellipse(c,296,188,63,63,'#b7b7bc');stroke(c,'M307 163 Q335 181 319 205 Q296 228 272 205 Q256 183 278 165',5);
  }
  c.restore();
 }
 globalThis.NightMomongaFace={W,H,BODY,TORSO,EARS,TAIL,INK,WHITE,BLUE,draw,drawTail,drawBody};
})();
