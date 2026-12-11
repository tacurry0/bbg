/* Hand-traced Studio UG front/back reference art, 640px coordinate space. */
(()=>{'use strict';
const ink='#140d0d',white='#fffefd';
const cat='M112 150 C100 92 108 34 128 24 Q164 15 220 62 Q296 48 362 60 Q424 8 449 22 C473 34 484 91 480 135 C521 176 543 239 532 290 C525 350 465 376 300 381 C146 381 86 350 71 291 C55 240 77 183 112 150 Z';
const round='M296 27 C411 27 500 91 530 190 C569 306 514 365 296 373 C78 365 24 306 62 190 C92 91 181 27 296 27 Z';
const body='M190 355 Q296 335 402 355 C427 393 440 465 417 528 Q403 566 365 583 Q296 595 227 583 C169 551 150 484 167 420 Q176 380 190 355 Z';
const P=(d,x,y,z,color)=>({d,x,y,z,color});
const make=(name,skin,head,cy,depth,options={})=>({name,skin,head:P(head,296,cy,depth,skin),body:P(options.body||body,296,options.by||478,.25,options.shirt||skin),ears:options.ears||[],arm:options.arm||skin,hand:options.hand||skin,foot:options.foot||skin,rig:options.rig||{arm:[.265,.71,.075,.35,.42],foot:[.135,.115,.08,.104,.10],hand:[.072,.08,.071]}});
const specs={
rabbit:make('ラブラビット','#f3b5ca','M296 148 C406 142 484 207 493 294 C511 365 449 413 296 417 C143 413 82 365 99 294 C111 207 189 142 296 148 Z',282,.365,{body:'M213 399 Q296 388 379 399 C406 449 409 498 383 547 Q366 578 345 591 L247 591 C226 578 209 548 200 522 Q181 466 213 399 Z',by:492,ears:[P('M191 181 C145 149 109 83 119 51 C129 12 170 21 197 62 Q223 97 232 166 Z',175,103,.092,'#f3b5ca'),P('M344 162 C333 119 345 36 375 12 C402 -6 430 14 429 53 C428 101 410 148 387 182 Z',385,93,.092,'#f3b5ca')],rig:{arm:[.23,.63,.064,.32,.40],foot:[.112,.115,.067,.104,.087],hand:[.064,.072,.064]}}),
panda:make('ごきげんぱんだ',white,round,203,.421,{arm:'#100a0a',hand:'#100a0a',foot:'#100a0a',ears:[P('M144 28 C185 20 200 62 184 81 C166 103 125 95 114 73 C101 47 121 29 144 28 Z',151,60,.095,'#100a0a'),P('M448 26 C491 22 508 57 493 78 C478 101 437 97 423 75 C407 49 424 29 448 26 Z',457,60,.095,'#100a0a')]}),
kitten:make('さえないこねこ',white,cat,224,.398,{shirt:'#f4ce35',arm:'#f4ce35'}),
mouse:make('こねずみ','#ff691b','M100 155 C68 152 48 130 63 111 Q83 94 125 119 Q171 66 205 62 Q195 33 214 31 Q227 16 244 43 Q255 12 276 36 Q293 5 308 39 Q349 28 377 42 C378 7 404 -9 424 10 Q449 29 418 52 C502 81 550 158 554 238 C559 318 492 359 306 386 C147 407 64 365 61 274 Q59 212 100 155 Z',224,.417,{shirt:'#e51c17',arm:'#e51c17'}),
grumpy:make('わるめのねこ','#789bad','M99 151 Q91 83 132 24 Q146 8 221 62 Q286 51 366 61 Q447 15 470 37 Q484 46 475 140 C521 195 544 246 530 297 Q506 380 300 385 C99 385 60 347 57 278 Q48 215 99 151 Z',224,.401),
frog:make('ぽけぽけかえる','#aace35','M75 211 C63 119 112 43 179 25 Q244 7 296 52 Q349 9 414 25 C483 40 525 116 517 211 C565 274 539 344 472 365 Q296 398 120 365 C54 344 27 274 75 211 Z',219,.373),
kappa:make('かっぱ','#c1db8e','M296 17 C440 11 535 102 542 231 C558 333 516 376 296 381 C76 376 34 333 50 231 C57 102 152 11 296 17 Z',205,.435),
fox:make('金田こん','#f1cb2b','M87 173 C65 125 52 66 66 37 Q90 12 158 42 Q203 57 238 91 Q296 83 354 91 Q413 45 463 38 Q527 18 528 58 C536 103 514 150 494 175 C530 238 532 304 495 343 Q447 381 296 387 Q143 382 96 342 C62 304 61 237 87 173 Z',236,.396),
piko:make('考えすぎぴこちゃん','#f6d2e2','M113 197 C70 207 65 155 104 134 Q143 109 172 151 Q296 90 420 151 Q449 109 488 134 C527 155 522 207 479 197 C539 266 535 337 495 376 Q450 418 296 420 Q142 418 97 376 C57 337 53 266 113 197 Z',278,.39,{body:'M200 402 Q296 388 392 402 C423 446 424 498 397 548 Q377 580 347 591 L245 591 Q215 580 195 548 C168 498 169 446 200 402 Z',by:490,rig:{arm:[.245,.63,.068,.32,.39],foot:[.125,.115,.075,.104,.094],hand:[.066,.077,.067]}}),
tanuki:make('たぬき','#958363','M103 109 C56 82 60 34 87 26 Q119 9 151 77 C245 21 347 21 441 77 Q473 9 505 26 C532 34 536 82 489 109 C527 162 540 221 535 265 C561 324 524 368 487 381 Q420 409 296 409 Q172 409 105 381 C68 368 31 324 57 265 C52 221 65 162 103 109 Z',225,.414,{rig:{arm:[.29,.66,.082,.37,.41],foot:[.147,.118,.084,.107,.102],hand:[.077,.088,.075]}})
};
const miniHead=P('M245 94 Q235 54 254 20 Q268 0 284 29 L307 29 Q325 -1 343 20 Q359 54 347 94 Q296 124 245 94 Z',296,60,.103,'#d7b2d1');
const miniBody=P('M271 94 Q296 83 321 94 Q355 121 333 141 Q323 153 315 145 L305 160 Q296 167 288 153 Q278 168 271 151 Q247 150 251 125 Z',296,125,.075,'#d7b2d1');
function path(d){return new Path2D(d);}
function fill(c,d,col,edge=false,w=7){const p=path(d);c.fillStyle=col;c.fill(p);if(edge){c.strokeStyle=ink;c.lineWidth=w;c.lineJoin='round';c.stroke(p);}}
function line(c,d,w=7,col=ink){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(path(d));}
function oval(c,x,y,rx,ry,col,edge=false,w=7){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();if(edge){c.strokeStyle=ink;c.lineWidth=w;c.stroke();}}
function eyes(c,x1,x2,y1,y2,rx=44,ry=43,pupil=16,high=false,up=0){for(const [x,y] of [[x1,y1],[x2,y2]]){oval(c,x,y,rx,ry,white,true,8);oval(c,x,y-up,pupil,pupil,ink);if(high)oval(c,x+8,y-up-8,4,4,white);}}
function nose(c,x,y,rx=7,ry=4){oval(c,x,y,rx,ry,ink);}
function smile(c,x,y,w=39,h=23){line(c,'M'+(x-w)+' '+y+' Q'+x+' '+(y+h)+' '+(x+w)+' '+y);}
function face(c,t,rear){
if(t==='mouse')fill(c,'M30 240 C135 152 205 186 303 231 C395 159 473 140 580 169 L600 440 L20 440 Z','#fff1c7');
if(t==='fox'){fill(c,'M50 75 Q80 15 118 37 L59 104 Z','#5b431f');fill(c,'M472 39 Q534 15 535 86 L518 110 Z','#5b431f');}
if(t==='kappa'){fill(c,'M149 2 Q296 -23 443 2 C456 89 386 125 296 126 C206 125 136 89 149 2 Z','#354928',true,8);fill(c,'M222 0 Q296 -10 370 0 C381 47 340 62 296 62 C252 62 211 47 222 0 Z',white,true);}
if(rear)return;
switch(t){
case 'rabbit':eyes(c,240,360,250,250,43,43,15);nose(c,299,297);smile(c,299,325,30,31);break;
case 'panda':eyes(c,223,375,186,186,50,48,18,true);oval(c,297,240,17,8,'#795039',true,3);smile(c,297,275,43,31);break;
case 'kitten':oval(c,222,170,10,12,ink);oval(c,373,164,10,12,ink);nose(c,302,201,10,5);smile(c,302,251,45,43);break;
case 'mouse':eyes(c,223,383,183,163,46,46,17);nose(c,305,229,8,6);smile(c,312,274,27,18);break;
case 'grumpy':for(const x of [278,409]){fill(c,'M'+(x-35)+' 240 L'+(x+35)+' 240 Q'+(x+30)+' 291 '+x+' 277 Q'+(x-35)+' 278 '+(x-35)+' 240 Z',white,true,8);oval(c,x+9,247,13,12,ink);}nose(c,347,278,10,6);smile(c,314,302,50,24);break;
case 'frog':oval(c,228,204,8,11,ink);oval(c,367,202,8,11,ink);oval(c,300,298,23,39,ink);break;
case 'kappa':eyes(c,204,365,217,207,59,55,21);nose(c,282,275,4,4);nose(c,302,273,4,4);smile(c,296,309,50,30);break;
case 'fox':eyes(c,248,406,196,196,49,46,16,false,17);nose(c,323,246);fill(c,'M253 273 L369 271 Q339 369 310 363 Q277 361 253 273 Z',ink);break;
case 'piko':eyes(c,231,370,242,242,46,44,17);nose(c,300,282,9,5);line(c,'M282 330 Q300 322 319 330 M146 305 Q151 332 167 307 M155 351 Q159 373 176 352 M109 181 Q134 188 159 161 M483 181 Q458 188 433 161');break;
case 'tanuki':fill(c,'M114 188 C147 134 219 151 296 159 C373 151 445 134 478 188 C520 261 451 309 388 286 Q296 270 204 286 C141 309 72 261 114 188 Z','#54392a');eyes(c,210,386,236,236,60,55,20);line(c,'M217 131 Q243 130 264 155 M327 150 Q348 127 374 124');nose(c,296,299,17,7);line(c,'M260 348 L295 333 L330 346');break;
}}
function torso(c,t,rear){
if(t==='kitten'||t==='mouse'){fill(c,'M145 525 Q296 560 447 525 L447 630 L145 630 Z',specs[t].skin);line(c,'M145 525 Q296 560 447 525');}
if(t==='grumpy')fill(c,'M172 369 Q296 386 420 369 Q405 421 296 417 Q187 421 172 369 Z','#b40c27',true);
if(rear)return;
if(t==='rabbit')fill(c,'M296 456 C272 425 246 451 256 474 Q269 494 296 508 Q323 494 336 474 C346 451 320 425 296 456 Z','#ea4291');
if(t==='kitten'){oval(c,296,478,33,26,'#f27aeb');for(const [x,y] of [[263,443],[287,430],[315,430],[338,443]])oval(c,x,y,8,10,'#f27aeb');}
if(t==='mouse'){oval(c,307,464,44,28,'#f7e632');oval(c,293,455,5,5,'#e51c17');oval(c,327,455,5,5,'#e51c17');line(c,'M265 468 L349 468',7,'#e51c17');}
if(t==='frog')oval(c,296,477,48,43,'#f8d34b');
if(t==='kappa')oval(c,296,482,60,54,'#f4bd4b');
if(t==='piko')oval(c,300,490,45,40,'#f5bd30');
}
function part(t,k){return k==='miniHead'?miniHead:k==='miniBody'?miniBody:specs[t][k];}
function drawPart(c,t,k,rear=false){const p=part(t,k);c.fillStyle=p.color;c.fillRect(0,0,640,640);if(k==='head')face(c,t,rear);else if(k==='body')torso(c,t,rear);else if(k==='miniHead'&&!rear){oval(c,276,50,4,5,ink);oval(c,317,50,4,5,ink);oval(c,296,83,53,24,'#f8e8a3',true,6);nose(c,296,72,5,3);line(c,'M278 91 Q296 85 314 91',5);}}
function clipped(c,t,k,rear){const p=part(t,k);c.save();c.clip(path(p.d));drawPart(c,t,k,rear);c.restore();line(c,p.d,8);}
function drawBody(c,t='rabbit',rear=false){t=specs[t]?t:'rabbit';const d=specs[t];c.save();
if(['fox','tanuki','grumpy'].includes(t))oval(c,t==='grumpy'?309:rear?296:139,544,t==='grumpy'?16:62,60,d.skin,true);
for(const s of [-1,1]){oval(c,296+s*53,598,34,27,d.foot,true);const x=296+s*d.rig.arm[3]/.00255,y=620-(d.rig.arm[4]-.12)/.00255;oval(c,x,y-25,30,59,d.arm,true);oval(c,x,y+20,27,25,d.hand,true);}
clipped(c,t,'body',rear);if(t==='kappa'&&rear)oval(c,296,485,119,114,'#354928',true);
if(t==='panda'){for(const x of [252,340]){oval(c,x,382,40,28,'#dc2027',true);oval(c,x-15,373,9,9,white);oval(c,x+14,395,9,9,white);}oval(c,296,382,20,20,'#dc2027',true);}
if(t==='fox'){line(c,'M394 373 Q347 445 202 499',14);line(c,'M394 373 Q347 445 202 499',7,'#007ca6');oval(c,202,524,40,35,'#007ca6',true);oval(c,201,488,16,11,'#dc8724',true,5);}
for(const e of d.ears)fill(c,e.d,e.color,true,8);clipped(c,t,'head',rear);if(t==='piko'){clipped(c,t,'miniBody',rear);clipped(c,t,'miniHead',rear);}c.restore();}
globalThis.NightStudioUG={specs,types:Object.keys(specs),miniHead,miniBody,drawPart,drawBody};})();
