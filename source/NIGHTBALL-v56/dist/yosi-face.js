/* Hand-traced front/back character reference contours. Coordinates share the mascot sculpt's 640px UV space. */
(()=>{
const types=['rabbit','bear','cat','pig','dog','chick'];
const white='#fffefd',pink='#f8eaf0',ink='#151515';
const colors={rabbit:white,bear:white,cat:white,pig:white,dog:'#eeeeee',chick:'#faf8e7'};
const M=(...p)=>['M',...p],C=(...p)=>['C',...p],Q=(...p)=>['Q',...p];
// The head, cheeks, neckless belly are one closed silhouette; separately rigged limbs below.
const lower=[C(527,347,496,405,409,413),C(430,448,431,496,411,530),C(400,566,349,580,296,580),C(243,580,192,566,181,530),C(161,496,162,448,183,413),C(96,405,65,347,65,277)];
const heads={
 rabbit:[M(65,277),C(65,215,94,163,147,131),C(128,87,152,18,193,18),C(233,18,249,69,247,106),Q(296,94,345,106),C(343,69,359,18,399,18),C(440,18,464,87,445,131),C(498,163,527,215,527,277),...lower],
 bear:[M(65,277),C(65,218,84,173,116,137),C(77,110,108,49,150,52),Q(175,54,189,76),Q(296,11,403,76),Q(417,54,442,52),C(484,49,515,110,476,137),C(508,173,527,218,527,277),...lower],
 cat:[M(65,277),C(65,210,101,155,147,121),Q(142,64,161,64),Q(190,62,219,81),Q(296,51,373,81),Q(402,62,431,64),Q(450,64,445,121),C(491,155,527,210,527,277),...lower],
 pig:[M(65,277),C(65,218,93,165,145,126),C(125,91,151,48,185,57),Q(207,59,225,80),Q(296,57,367,80),Q(385,59,407,57),C(441,48,467,91,447,126),C(499,165,527,218,527,277),...lower],
 dog:[M(70,280),C(70,215,99,162,150,119),Q(146,48,169,49),Q(205,50,231,80),Q(296,52,361,80),Q(393,50,425,49),Q(448,48,442,119),C(493,162,522,215,522,280),C(522,352,493,395,411,410),C(449,468,432,553,396,570),Q(296,606,196,570),C(160,553,143,468,181,410),C(99,395,70,352,70,280)],
 chick:[M(296,70),C(416,70,488,182,494,295),C(519,437,474,556,296,576),C(118,556,73,437,98,295),C(104,182,176,70,296,70)]
};
function path(c,commands){c.beginPath();for(const [k,...p] of commands)c[k==='M'?'moveTo':k==='C'?'bezierCurveTo':'quadraticCurveTo'](...p);c.closePath();}
function oval(c,x,y,rx,ry,fill,stroke=false,w=5){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=ink;c.lineWidth=w;c.stroke();}}
function line(c,commands,w=5){c.beginPath();for(const [k,...p] of commands)c[k==='M'?'moveTo':k==='C'?'bezierCurveTo':'quadraticCurveTo'](...p);c.lineWidth=w;c.strokeStyle=ink;c.lineCap='round';c.lineJoin='round';c.stroke();}
function draw(c,type='rabbit',expr='neutral',rear=false,outline=false){
 const col=colors[type]||white;c.fillStyle=col;c.fillRect(0,0,640,640);
 if(type==='dog'&&!rear){c.save();path(c,heads.dog);c.clip();c.fillStyle=white;c.beginPath();c.moveTo(296,228);c.bezierCurveTo(185,205,113,235,118,259);c.bezierCurveTo(133,288,247,270,228,344);c.bezierCurveTo(207,400,150,442,175,553);c.quadraticCurveTo(296,605,417,553);c.bezierCurveTo(442,442,385,400,364,344);c.bezierCurveTo(345,270,459,288,474,259);c.bezierCurveTo(479,235,407,205,296,228);c.fill();oval(c,245,184,18,12,white);oval(c,347,184,18,12,white);c.restore();}
 if(!rear){
  if(type==='chick'){oval(c,232,225,18,19,ink);oval(c,360,219,18,19,ink);oval(c,296,251,40,26,'#f2cda8',true);line(c,[M(258,251),Q(296,244,334,250)]);}
  else{
   if(type==='rabbit'){line(c,[M(215,74),C(231,149,190,175,157,134)]);line(c,[M(377,74),C(361,149,402,175,435,134)]);}
   if(type==='bear'){oval(c,145,98,11,14,ink);oval(c,447,98,11,14,ink);}
   if(type==='pig'){line(c,[M(207,101),C(188,153,153,143,145,126)]);line(c,[M(385,101),C(404,153,439,143,447,126)]);}
   if(type==='dog'){line(c,[M(180,78),Q(203,91,185,96)],3);line(c,[M(412,78),Q(389,91,407,96)],3);}
   const round=type==='bear'||type==='dog',ey=type==='rabbit'?218:208,eyeR=round?35:36,eyeH=round?34:17;
   for(const x of [215,377]){if(expr==='blink'||expr==='happy'){line(c,[M(x-eyeR,ey),Q(x,ey+(expr==='happy'?-21:4),x+eyeR,ey)],6);}else{oval(c,x,ey,eyeR,eyeH,white,true);oval(c,x,ey,round?22:22,round?23:16,ink);}}
   if(type!=='dog'){oval(c,142,ey+44,47,26,pink);oval(c,450,ey+44,47,26,pink);}
   if(type==='pig'){oval(c,296,ey+34,72,43,pink,true);oval(c,266,ey+34,11,19,ink);oval(c,326,ey+34,11,19,ink);}
   else{c.beginPath();c.moveTo(296,ey+13);c.bezierCurveTo(244,ey-2,221,ey+27,229,ey+53);c.bezierCurveTo(240,ey+82,278,ey+76,296,ey+64);c.bezierCurveTo(314,ey+76,352,ey+82,363,ey+53);c.bezierCurveTo(371,ey+27,348,ey-2,296,ey+13);c.closePath();c.fillStyle=white;c.fill();c.lineWidth=5;c.strokeStyle=ink;c.stroke();oval(c,296,ey+12,19,12,ink);line(c,[M(296,ey+21),Q(296,ey+47,296,ey+64)],4);if(type==='cat'){for(const x of [-1,1]){line(c,[M(296+x*66,ey+39),Q(296+x*78,ey+36,296+x*83,ey+36)],3);line(c,[M(296+x*66,ey+50),Q(296+x*77,ey+53,296+x*83,ey+54)],3);}}}
  }
 }
 if(outline){path(c,heads[type]);c.strokeStyle=ink;c.lineWidth=6;c.stroke();}
}
function drawBody(c,type,expr='neutral'){
 c.save();const col=colors[type]||white;
 for(const x of [236,356])oval(c,x,580,45,type==='chick'?27:48,col,true);
 for(const x of [type==='chick'?111:168,type==='chick'?481:424])oval(c,x,type==='chick'?320:467,type==='chick'?45:33,type==='chick'?19:59,col,true);
 c.save();path(c,heads[type]);c.clip();draw(c,type,expr,false,false);c.restore();path(c,heads[type]);c.strokeStyle=ink;c.lineWidth=6;c.stroke();c.restore();
}
globalThis.NightYosiFace={types,colors,heads,draw,drawBody};
})();