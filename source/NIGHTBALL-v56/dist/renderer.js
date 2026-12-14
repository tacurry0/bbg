/* Procedural stadium art: no remote images or runtime dependencies. */
window.NightRenderer=class NightRenderer{
  constructor(canvas,hero=false){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.hero=hero;this.width=0;this.height=0;this.art=this.createStadium();this.resize();}
  resize(){const r=this.canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);if(!r.width||!r.height)return;if(this.width===r.width&&this.height===r.height)return;this.width=r.width;this.height=r.height;this.canvas.width=Math.round(r.width*d);this.canvas.height=Math.round(r.height*d);}
  path(c,points,fill,stroke,width=1){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  ellipse(c,x,y,rx,ry,fill,stroke){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
  releaseVenueSigns(){globalThis.BbgRealAds?.release(this);}
  prepareMatch(g){globalThis.BbgRealAds?.select(this,g.park,true);}
  createStadium(){
    const art=document.createElement('canvas');art.width=960;art.height=1080;const c=art.getContext('2d');c.scale(2,2);
    let g=c.createLinearGradient(0,0,0,540);g.addColorStop(0,'#0d1b21');g.addColorStop(.42,'#183632');g.addColorStop(1,'#17382b');c.fillStyle=g;c.fillRect(0,0,480,540);
    for(let i=0;i<45;i++){const x=(i*89.47)%480,y=(i*37.91)%160;c.fillStyle=`rgba(211,232,201,${.12+(i%4)*.08})`;c.fillRect(x,y,1,1);}
    this.ellipse(c,367,61,17,17,'#d7e7bc');this.ellipse(c,361,56,17,17,'#0e1e23');
    for(let i=0;i<28;i++){const x=i*21-20,y=126+Math.sin(i*7)*22,h=24+(i*31)%48;c.fillStyle=i%2?'#122a2c':'#0c2226';c.fillRect(x,y,17,h+40);for(let k=0;k<4;k++){c.fillStyle=(i+k)%3?'#8ca57822':'#c6cf7944';c.fillRect(x+4,y+8+k*10,2,3);}}
    // Grandstands, built as nested ellipses.
    this.ellipse(c,240,229,345,105,'#0d2225','#46665d');
    this.ellipse(c,240,229,333,96,'#203e3a');
    for(let row=0;row<11;row++){
      const ry=91-row*3.8,rx=330-row*2.9;
      c.beginPath();c.ellipse(240,229,rx,ry,0,Math.PI,2*Math.PI);c.strokeStyle=row%3===0?'#76928766':'#48685b66';c.lineWidth=1;c.stroke();
      for(let j=0;j<100;j++){const a=Math.PI+(j/100)*Math.PI,x=240+rx*Math.cos(a),y=229+ry*Math.sin(a);c.fillStyle=['#a6b5a36b','#c6be834f','#5b877367','#d5ddc646','#253f3588'][(j*13+row*7)%5];c.fillRect(x,y,1.7,1.6);}
    }
    this.ellipse(c,240,244,330,76,'#365147');
    c.fillStyle='#152f2c';c.fillRect(0,198,480,38);
    c.fillStyle='#587263';c.fillRect(0,198,480,2);
    c.textAlign='center';
    // Center-field video board.
    c.fillStyle='#14231e';c.fillRect(185,129,110,55);c.strokeStyle='#4d7059';c.strokeRect(185,129,110,55);c.fillStyle='#10201b';c.fillRect(190,134,100,45);c.fillStyle='#c7e98c';c.font='bold italic 14px Arial';c.fillText('NIGHT PARK',240,153);c.fillStyle='#6b9275';c.font='6px Arial';c.fillText('WELCOME TO THE NIGHT',240,168);
    // Light towers and bloom.
    for(const x of [25,455]){
      c.strokeStyle='#6c8274';c.lineWidth=3;c.beginPath();c.moveTo(x,90);c.lineTo(x,204);c.stroke();
      c.strokeStyle='#35584b';c.lineWidth=1;c.beginPath();c.moveTo(x-5,204);c.lineTo(x+4,91);c.moveTo(x+5,204);c.lineTo(x-4,91);c.stroke();
      const glow=c.createRadialGradient(x,91,2,x,91,110);glow.addColorStop(0,'#e6ffd84d');glow.addColorStop(.3,'#daf3c51c');glow.addColorStop(1,'#ddf8cd00');c.fillStyle=glow;c.fillRect(x-110,-20,220,220);
      c.fillStyle='#506b5e';c.fillRect(x-24,74,48,25);for(let a=0;a<6;a++)for(let b=0;b<3;b++){c.fillStyle=b===1?'#efffdc':'#c9e8c4';c.fillRect(x-21+a*7.5,77+b*7,5,4);}
      c.beginPath();c.moveTo(x-20,99);c.lineTo(x+90,360);c.lineTo(x-115,360);c.closePath();const beam=c.createLinearGradient(0,100,0,360);beam.addColorStop(0,'#e4ffd10c');beam.addColorStop(1,'#e4ffd100');c.fillStyle=beam;c.fill();
    }
    // Grass stripes projected across the outfield.
    this.ellipse(c,240,399,390,183,'#28573a');
    c.save();c.beginPath();c.ellipse(240,399,390,183,0,0,Math.PI*2);c.clip();
    for(let i=-5;i<12;i++){this.path(c,[[240+i*95,190],[240+(i+1)*95,190],[240+(i+1)*190,570],[240+i*190,570]],i%2?'#356542':'#2c5b3c');}
    // Warning track and padded wall.
    c.beginPath();c.ellipse(240,399,390,183,0,Math.PI,Math.PI*2);c.strokeStyle='#9b8060';c.lineWidth=11;c.stroke();
    c.beginPath();c.ellipse(240,399,390,190,0,Math.PI,Math.PI*2);c.strokeStyle='#214a37';c.lineWidth=9;c.stroke();c.restore();
    // Infield, grass island and clay paths.
    this.path(c,[[240,462],[106,355],[240,267],[374,355]],'#a38859');
    this.path(c,[[240,429],[151,353],[240,295],[329,353]],'#396343');
    this.ellipse(c,240,348,26,12,'#b29a6a');this.ellipse(c,240,454,43,22,'#ac9365');
    c.strokeStyle='#dce6c0b3';c.lineWidth=1.3;c.beginPath();c.moveTo(-80,210);c.lineTo(240,456);c.lineTo(560,210);c.stroke();
    this.path(c,[[240,456],[365,353],[240,278],[115,353]],null,'#dce6c036');
    for(const [x,y]of [[115,353],[240,278],[365,353]])this.path(c,[[x,y-4],[x+7,y],[x,y+4],[x-7,y]],'#edf0cd');
    this.path(c,[[234,451],[246,451],[246,456],[240,461],[234,456]],'#f3efcf');
    c.fillStyle='#e7dfc0';c.fillRect(232,346,16,2);
    c.strokeStyle='#d8ddbc66';c.lineWidth=.8;c.strokeRect(207,443,18,23);c.strokeRect(255,443,18,23);
    // Fielders.

    const vignette=c.createRadialGradient(240,330,90,240,330,390);vignette.addColorStop(0,'#00171000');vignette.addColorStop(1,'#00100c70');c.fillStyle=vignette;c.fillRect(0,0,480,540);
    return art;
  }
  fielder(c,x,y,s){
    c.save();c.translate(x,y);c.scale(s*2,s*2);this.ellipse(c,0,3,15,5,'#001c1855');
    c.strokeStyle='#b6c0a8';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(-4,-13);c.lineTo(-7,0);c.moveTo(4,-13);c.lineTo(7,0);c.stroke();
    c.fillStyle='#d6d8bd';c.fillRect(-10,-35,20,24);this.ellipse(c,0,-43,9,9,'#c2996e');c.fillStyle='#e78054';c.fillRect(-10,-51,20,7);c.fillRect(-8,-46,23,3);c.restore();
  }
  appearance(g,side,profile){const base=g?.teams?.[side]||window.NightTeams?.get(side==='home'?'owls':'foxes');return base?.onlineDraft?globalThis.NightOnlineDraft.appearance(base,profile):(globalThis.NightDream?.appearance(base,profile)||base);}
  uniformKit(g,side,profile){const base=g?.teams?.[side],club=this.appearance(g,side,profile),wire=base?.onlineDraft?globalThis.NightOnlineDraft.uniform(base,profile,side,g?.uniformKits?.[side]):g?.uniformKits?.[side];return club&&window.NightUniforms?.resolvedKit(club,side,wire)||{shirt:'#f3efdf',pants:'#f3efdf',cap:'#193747',visor:'#193747',helmet:'#193747',trim:'#152e50',letters:'#20324b',number:'#20324b'};}
  mochiFace(c,x,y,s,k,expr='neutral',helmet=false){
    c.save();c.translate(x-256*s,y-227*s);c.scale(s,s);NightMochiFace.draw(c,expr,true);
    // Small cap between the ears.
    c.fillStyle=helmet?k.helmet:k.cap;c.strokeStyle='#151515';c.lineWidth=7;const cap=new Path2D('M194 112Q191 65 256 64Q320 65 318 110L302 126H207Z');c.fill(cap);c.stroke(cap);
    c.fillStyle=k.visor;const visor=new Path2D('M197 113Q257 99 322 117Q328 131 285 132L214 130Q184 128 197 113Z');c.fill(visor);c.stroke(visor);
    c.fillStyle='#fff';c.font='bold italic 30px Arial';c.textAlign='center';c.fillText('SL',256,106);c.restore();
  }
  mochiBody(c,s,k,expr,no,helmet=false,step=0,model='mochi',form='normal',rear=false){
    c.save();if(model?.startsWith('ug-')){const q=s*.84;c.translate(-296*q,-630*q);c.scale(q,q);NightStudioUG.drawBody(c,model.slice(3),rear);}else if(model?.startsWith('yosi-')){const q=s*.84;c.translate(-296*q,-630*q);c.scale(q,q);NightYosiFace.drawBody(c,model.slice(5),expr);}else if(model==='momonga'){const q=s*.8;c.translate(-296*q,-640*q);c.scale(q,q);NightMomongaFace.drawBody(c,expr,k,no,helmet,step,form);}else{c.translate(-256*s,-512*s);c.scale(s,s);(model==='mie'?NightMieFace:NightMochiFace).drawBody(c,expr,k,no,helmet,step,form);}c.restore();
  }
  pitcher(c,g,center=false){
    const side=g?.side==='home'?'away':'home',k=this.uniformKit(g,side,g?.pitcher);
    c.save();c.translate(center?132:240,center?486:345);const s=center?1.8:1.46;c.scale((g?.pitcher.hand==='L'?-1:1)*s,s);this.ellipse(c,0,3,19,7,'#001c1866');
    const preset=window.NightGame?.PITCH_FORMS?.[g?.pitch?.form]||window.NightGame?.PITCH_FORMS?.overhand;
    const pose=g?.phase==='windup'?Math.min(1,g.phaseTime/(g.pitch?.windupMs??700)):0;
    const releasing=['pitch','miss'].includes(g?.phase),follow=releasing?Math.min(1,(g.pitch?.progress??0)/.26):0;
    const wind=Math.sin(pose*Math.PI)*(g?.pitch?.fromSet?.42:1),reach=releasing?1:Math.max(0,(pose-.58)/.42);
    const hx=18+(preset?.x??.76)*8*reach,hy=-38-wind*27-((preset?.h??2.10)-1.3)*25*reach+follow*22;
    const club=this.appearance(g,side,g?.pitcher),model=club?.customModel==='studio-ug'?'ug-'+NightCustomTeams.studioUGTypeFor(club,g?.pitcher):club?.customModel==='yosi'?'yosi-'+(club.yosiModels?.[g.pitcher?.no]||'rabbit'):club?.customModel;if(model?.startsWith('ug-')||model?.startsWith('yosi-')||model==='momonga'||model==='mie'||model?.startsWith('mochi')){
      this.mochiBody(c,.145,k,'neutral',g.pitcher?.no,false,wind,model,globalThis.NightCustomTeams?.characterFormFor(club,g.pitcher,g.conditionSeed,side),center);
      this.ellipse(c,hx*.85,hy*.80,7,8,'#fffdfb','#17151a');c.restore();return;
    }
    c.lineCap='round';c.lineWidth=9;c.strokeStyle=k.pants;c.beginPath();c.moveTo(-5,-23);c.lineTo(-9,0);c.moveTo(5,-23);c.lineTo(10+wind*9,-wind*13);c.stroke();
    this.path(c,[[-12,-56],[11,-56],[13,-23],[-10,-23]],k.shirt);c.fillStyle=k.trim;c.fillRect(-11,-29,24,4);
    c.strokeStyle=k.shirt;c.lineWidth=9;c.beginPath();c.moveTo(-10,-50);c.lineTo(-17,-35-wind*24);c.moveTo(10,-50);c.lineTo(hx,hy);c.stroke();
    this.ellipse(c,hx,hy,7,8,'#826447');if(club?.customModel?.startsWith('mochi'))this.mochiFace(c,0,-62,.075,k);else{this.ellipse(c,0,-66,9,10,'#c9a078');this.ellipse(c,0,-73,10,5,k.cap);if(!center){c.fillStyle=k.visor;c.fillRect(-9,-68,24,3);c.fillStyle='#714c37';c.fillRect(-4,-59,8,2);}else{c.fillStyle=k.number;c.font='bold 11px Arial';c.textAlign='center';c.save();if(g?.pitcher.hand==='L')c.scale(-1,1);c.fillText(String(g?.pitcher.no||18),0,-37);c.restore();}}
    c.restore();
  }
  batter(c,g,t,center=false){
    const k=this.uniformKit(g,g?.side||'home',g?.batter);
    c.save();const left=(g?.battingHand||g?.batter.hand)==='L',r=g?.pitchReaction?.(),clubModel=this.appearance(g,g?.side||'home',g?.batter)?.customModel,momo=clubModel==='momonga',evade=r&&['hbp','avoid'].includes(r.kind)?r.weight:0;
    const outward=center?(left?-1:1):(left?1:-1);c.translate((center?(left?220:380):(left?420:60))+outward*((center&&momo?10:0)+16*evade),center?340:520);c.scale(center?1.12:2,center?1.12:2);if(center?!left:left)c.scale(-1,1);if(r)c.rotate(-outward*r.weight*(evade?.14:.04));
    const sw=g?g.swingAge:9999,active=sw<380,swing=active?Math.min(1,sw/380):0;
    const m=window.NightGame.battingMotion(window.NightGame.battingForm(g?.batter),g?.phase==='pitch'?g.pitch?.progress??0:0,swing,active);
    const frontX=23*m.width+m.stance*15+m.step*m.stride*28,backX=-15*m.width,frontY=-m.lift*55;
    this.ellipse(c,0,4,30,9,'#00170f88');
    const club=this.appearance(g,g?.side||'home',g?.batter),model=club?.customModel==='studio-ug'?'ug-'+NightCustomTeams.studioUGTypeFor(club,g?.batter):club?.customModel==='yosi'?'yosi-'+(club.yosiModels?.[g.batter?.no]||'rabbit'):club?.customModel;if(model?.startsWith('ug-')||model?.startsWith('yosi-')||model==='momonga'||model==='mie'||model?.startsWith('mochi')){
     this.mochiBody(c,.225,k,g.hit?.kind==='hr'?'happy':g.pitch?.strikeCelebration?'sad':'neutral',g.batter?.no,true,m.step,model,globalThis.NightCustomTeams?.characterFormFor(club,g.batter,g.conditionSeed,g.side||'home'),!center);
    }else{
    c.strokeStyle=k.pants;c.lineWidth=13;c.lineCap='round';c.beginPath();c.moveTo(-4,-37);c.lineTo(backX,0);c.moveTo(11,-37);c.lineTo(frontX,frontY);c.stroke();
    c.strokeStyle='#192d24';c.lineWidth=9;c.beginPath();c.moveTo(backX,0);c.lineTo(backX-9,3);c.moveTo(frontX,frontY);c.lineTo(frontX+9,frontY+3);c.stroke();
    this.path(c,[[-16,-83],[9,-84],[21,-40],[-7,-35]],k.shirt);this.path(c,[[-16,-83],[-9,-57],[-7,-35],[-17,-46]],k.trim);
    c.save();c.translate(4,-65);c.rotate(-.1);c.fillStyle=k.number;c.font='bold 13px Arial';c.textAlign='center';if(!center)c.fillText(String(g?.batter.no||9).padStart(2,'0'),0,0);c.restore();
    c.strokeStyle=k.shirt;c.lineWidth=11;c.beginPath();c.moveTo(-10,-73);c.lineTo(7+swing*13,-60);c.lineTo(22+swing*16,-66+swing*8);c.moveTo(9,-75);c.lineTo(21+swing*12,-65+swing*7);c.stroke();
    if(club?.customModel?.startsWith('mochi'))this.mochiFace(c,-4,-95,.107,k,g.hit?.kind==='hr'?'happy':g.pitch?.strikeCelebration?'sad':'neutral',true);else{this.ellipse(c,-4,-98,13,14,'#c59b70');this.ellipse(c,-5,-106,15,10,k.helmet);c.fillStyle=k.visor;c.fillRect(-7,-105,27,6);c.fillStyle=k.helmet;c.fillRect(6,-103,5,16);c.fillStyle='#e2f3c4';c.fillRect(-7,-112,4,2);}
    }
    const hx=momo?18+swing*10:23+swing*15,hy=momo?-46+swing*7:-66-(m.batHeight-.87)*38+swing*8;this.ellipse(c,hx,hy,6,5,'#ecede0');
    const ang=g?.bunt?0:-1.40+m.batTilt+.18+swing*(2.1+m.finish*.35);c.strokeStyle='#d8ba7b';c.lineWidth=7;c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+Math.cos(ang)*75,hy+Math.sin(ang)*75);c.stroke();c.strokeStyle='#eddaad';c.lineWidth=2;c.beginPath();c.moveTo(hx+Math.cos(ang)*30,hy+Math.sin(ang)*30);c.lineTo(hx+Math.cos(ang)*73,hy+Math.sin(ang)*73);c.stroke();
    if(sw<250){c.strokeStyle=`rgba(213,243,106,${.4*(1-sw/250)})`;c.lineWidth=13;c.beginPath();c.arc(hx,hy,76,-1.3,1.1);c.stroke();}
    c.restore();
  }
  drawBall(c,x,y,r,rotation,glow=false){
    c.save();c.translate(x,y);c.rotate(rotation);if(glow){c.shadowColor='#f9e49a';c.shadowBlur=15;}this.ellipse(c,0,0,r,r,'#fffbdf');c.shadowBlur=0;
    if(r>3){c.strokeStyle='#c16f59';c.lineWidth=Math.max(.6,r*.11);c.beginPath();c.arc(-r*.5,0,r*.7,-1,1);c.stroke();c.beginPath();c.arc(r*.5,0,r*.7,2.14,4.14);c.stroke();}c.restore();
  }
  pitchPoint(g,u,center=false){
    const ball=g.pitchAt(u),depth=Math.min(1,u),approach=u**1.65;
    if(g.pitch?.foulTip&&u>=1){const q=Math.max(0,Math.min(1,(u-1)/.14));ball.x*=1-q;ball.y-=.16*q;}
    const correction=g.pitch?.bounceAt?((2.10-.85*u-ball.y*.62)-(g.pitchVisualHeight?.(u)??(2.10-.85*u-ball.y*.62))):0;
    if(center)return{x:132+(300-132)*depth-ball.x*(82-22*depth),y:354+(259-354)*depth+ball.y*(70-14*depth)+correction*85};
    return {x:240+25*approach+ball.x*(22.4+52.6*depth),y:294+106*approach+ball.y*(22+42*depth)+correction*90};
  }
  person(c,x,y,scale,team,running,t,label='',action='',pace=1,style=null,amount=1,g=null,runner=false,actor=null){
    const base=g?.teams?.[team],profile=actor||[...(base?.batters||[]),...(base?.pitchers||[])].find(p=>p.name===label||String(p.no)===String(label));
    const k=this.uniformKit(g,team,profile);
    c.save();c.translate(x,y);c.scale(scale*2,scale*2);this.ellipse(c,0,2,14,5,'#001a1480');
    const m=style||window.NightGame.movementStyle({name:label||'default'}),catching=action==='catch'||action==='jump',celebrate=action==='celebrate'&&m.celebration!=='quiet';
    if(action==='jump')c.translate(0,-11*amount);
    if(action==='dive'||action==='slide'){c.translate(0,3*amount);c.rotate((action==='dive'||m.slide==='head'?1.03:-.79)*amount);}
    if(action==='pickup'||action==='bobble')c.translate(0,6*amount);
    const stride=running?Math.sin(t*.015*pace*m.cadence+m.phase)*9*pace*m.stride:0;
    const club=this.appearance(g,team,profile),model=club?.customModel==='studio-ug'?'ug-'+NightCustomTeams.studioUGTypeFor(club,profile):club?.customModel==='yosi'?'yosi-'+(profile?.mascot||'rabbit'):club?.customModel;if(model?.startsWith('ug-')||model?.startsWith('yosi-')||model==='momonga'||model==='mie'||model?.startsWith('mochi')){
      this.mochiBody(c,.108,k,celebrate?'happy':action==='bobble'?'worried':'neutral','',runner,stride/9,model,globalThis.NightCustomTeams?.characterFormFor(club,profile,g?.conditionSeed,team));
      if(label){c.fillStyle='#273d2b';c.font='bold 7px Arial';c.textAlign='center';c.fillText(label,0,-8);}c.restore();return;
    }
    c.lineWidth=7;c.lineCap='round';c.strokeStyle=k.pants;c.beginPath();c.moveTo(-4,-18);c.lineTo(-7-stride,0);c.moveTo(4,-18);c.lineTo(7+stride,0);c.stroke();
    const jersey=k.shirt;c.fillStyle=jersey;c.fillRect(-9,-40,18,24);
    c.strokeStyle=jersey;c.lineWidth=6;c.beginPath();c.moveTo(-8,-36);c.lineTo(-14,-25-stride);c.moveTo(8,-36);c.lineTo(14,catching?-25-26*amount:celebrate?-25-25*amount:-25+stride*m.arm);c.stroke();
    this.ellipse(c,14,catching?-25-26*amount:celebrate?-25-25*amount:-25+stride*m.arm,5,6,'#aa8151');if(club?.customModel?.startsWith('mochi'))this.mochiFace(c,0,-45,.059,k,celebrate?'happy':'neutral',runner);else{this.ellipse(c,0,-48,8,9,'#ceab81');this.ellipse(c,0,-55,9,5,runner?k.helmet:k.cap);c.fillStyle=k.visor;c.fillRect(-7,-50,20,3);if(runner){c.fillStyle=k.helmet;c.fillRect(5,-53,4,10);}}
    if(label){c.fillStyle='#273d2b';c.font='bold 7px Arial';c.textAlign='center';c.fillText(label,0,-26);}c.restore();
  }
  fieldPoint(x,y,z=0){return{x:240+x*2.5,y:500-y*2.8-z*3.4};}
  boardField(c,g,project){
    const B=NightRealBoard,active=g.phase==='result'?g.field?.boardResult?.id:null;
    const colour=r=>active===r.id?'#fff5c0':'#'+B.kinds[r.kind][1].toString(16).padStart(6,'0');
    const caption=(name,x,y,size=9,col='#fff')=>{c.font='900 '+size+'px Arial';c.textAlign='center';c.fillStyle=col;c.fillText(name,x,y);};
    const drawRect=(r,z=0)=>[[r.x-r.w/2,r.y-r.d/2],[r.x+r.w/2,r.y-r.d/2],[r.x+r.w/2,r.y+r.d/2],[r.x-r.w/2,r.y+r.d/2]].map(([x,y])=>{const p=project(x,y,z);return [p.x,p.y];});
    for(const p of B.panels){const pts=[];for(let i=0;i<=8;i++){const a=p.lo+(p.hi-p.lo)*i/8,r=NightPlayers.wallDistance(g.park,a),v=project(Math.sin(a)*r,Math.cos(a)*r);pts.push([v.x,v.y]);}
      c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=colour(p);c.lineWidth=13;c.stroke();const v=pts[4];caption(B.kinds[p.kind][0],v[0],v[1]+3,8,p.kind==='single'?'#202020':'#fff');}
    for(const r of B.zones){this.path(c,drawRect(r),'#397b47',colour(r),2.8);const v=project(r.x,r.y);caption(B.kinds[r.kind][0],v.x,v.y+3);}
    for(const r of B.targets){const f=drawRect(r),top=drawRect(r,r.h);
      if(r.kind==='single'){this.path(c,[f[0],f[1],top[1],top[0]],colour(r));this.path(c,top,colour(r),'#172a25',1);const v=project(r.x,r.y,r.h);caption('1BH',v.x,v.y+2,8,'#171717');}
      else{const a=project(r.x-r.w/2,r.y),b=project(r.x+r.w/2,r.y),h=project(r.x,r.y,r.h);this.path(c,[[a.x,a.y],[b.x,b.y],[b.x,h.y],[a.x,h.y]],'#d82e3840',colour(r),1.5);for(let j=1;j<8;j++){const x=a.x+(b.x-a.x)*j/8;c.beginPath();c.moveTo(x,a.y);c.lineTo(x,h.y);c.strokeStyle=colour(r);c.lineWidth=.6;c.stroke();}}}
    for(const x of [-48,0,48]){const v=project(x,x===0?84:61);caption('OUT',v.x,v.y,10);}
  }
  boardPitchMachine(c,g){
    c.fillStyle='#101923';c.fillRect(211,268,58,79);c.fillStyle='#3b4850';c.fillRect(211,268,58,4);c.fillRect(211,343,58,4);
    c.fillStyle='#193f48';c.fillRect(224,273,32,65);c.save();c.beginPath();c.rect(224,273,32,65);c.clip();
    c.fillStyle='#4c8058';c.fillRect(224,313,32,25);
    const p=g.phase==='windup'?Math.min(1,g.phaseTime/(g.pitch?.windupMs||650)):g.phase==='pitch'?1+Math.min(1,g.pitch?.progress||0):0;
    this.person(c,240,334,.25,g.side==='home'?'away':'home',false,g.time,'','',1,null,1,g,false,g.pitcher);c.strokeStyle='#eff2e1';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(240,298);c.lineTo(240+Math.sin(p*2.4)*11,299-Math.sin(p*2.3)*10);c.stroke();
    c.restore();this.ellipse(c,240,294,3,3,'#090e15');c.fillStyle='#76d895';c.fillRect(260,273,5,3);c.fillStyle='#bbd1d8';c.textAlign='center';c.font='bold 5px Arial';c.fillText('LIVE PITCH',240,343);
  }
  boardCeremony(c,g){
    c.drawImage(this.art,0,0,480,540);const e=g.boardExtension,final=['offer','final'].includes(e.stage),side=final?e.winner:e.loser,ask=e.stage==='request'||e.stage==='declined'&&e.reason!=='no-request',stand=e.stage==='accepted'?Math.min(1,g.phaseTime/650):ask?1-Math.min(1,g.phaseTime/750):1;
    for(let i=0;i<5;i++){const x=90+i*75,y=365-(final&&!e.draw?Math.max(0,Math.sin(g.phaseTime*.009+i))*10:0),profile=g.lineups[side][i];
      c.save();c.translate(x,y);c.scale(1,Math.max(.48,stand));this.person(c,0,0,.95,side,false,g.time,profile?.name,profile?.no,1,null,1,g);c.restore();}
  }
  fieldView(c,g,t){
    const f=g.field,b=f.ball,s=g.park.customSpec,mochi=globalThis.NightStadium?.mochi(g.park),layout=mochi?NightStadium.artLayout(g.park):null,scale=mochi?Math.min(1,405/(layout.width*2.5),355/(layout.maxZ*2.8),100/(-layout.minZ*2.8)):s?Math.min(1,130/Math.max(g.park.center,g.park.left,g.park.right,...(g.park.fenceAnchors||[]))):1,project=(x,y,z=0)=>mochi?{x:240+x*2.5*scale,y:423-y*2.8*scale-z*3.4}:this.fieldPoint(x*scale,y*scale,z);
    c.fillStyle='#10221e';c.fillRect(0,0,480,540);
    const grad=c.createLinearGradient(0,0,0,540);grad.addColorStop(0,'#0c1b20');grad.addColorStop(1,'#244a32');c.fillStyle=grad;c.fillRect(0,0,480,540);
    // Outfield wall follows the same dimensions as the physics model.
    const arc=[];for(let i=0;i<=96;i++){const a=-Math.PI/4+i/96*Math.PI/2,r=NightPlayers.wallDistance(g.park,a),p=project(Math.sin(a)*r,Math.cos(a)*r);arc.push([p.x,p.y]);}
    const home=project(0,0),sector=mochi?NightStadium.outline(g.park).map(([x,z])=>{const p=project(x,z);return [p.x,p.y];}):[[240,500],...arc,[240,500]];
    if(mochi){for(const [w,color] of [[24,s.wallColor],[17,s.railColor],[12,s.seatColor]])this.path(c,sector,null,color,w);}

    this.path(c,sector,s?(s.surface==='dirt'?s.clayColor:s.turfColor):'#2b593b');c.save();this.path(c,sector);c.clip();
    if(!s||s.surface!=='dirt'&&s.mow!=='plain')for(let i=0;i<17;i++){c.fillStyle=s?'#ffffff19':i%2?'#376744':'#2f5c3d';c.fillRect(0,500-i*32,480,16);}
    if(mochi)NightStadium.paintArt(c,g.park,project);
    c.restore();
    if(!mochi){for(let j=6;j>=0;j--){c.beginPath();arc.forEach(([x,y],i)=>i?c.lineTo(x,y-j*5-5):c.moveTo(x,y-j*5-5));c.strokeStyle=j%2?'#536951':'#284536';c.lineWidth=4;c.stroke();}
    c.beginPath();arc.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=s?.trackColor||'#ae9168';c.lineWidth=s?Math.max(1,s.trackWidth*2.5*scale):10;c.stroke();c.strokeStyle=s?.wallColor||'#78915d';c.lineWidth=3;c.stroke();
    const strip=globalThis.BbgRealAds?.fieldArt(this,g.park,project);if(strip)c.drawImage(strip,0,132,480,192);
    c.font='bold 7px Arial';c.textAlign='center';c.fillStyle='#d8dfb1';c.fillText(g.park.center+' m',240,500-g.park.center*2.8-10);c.fillText((g.park.left??g.park.corner)+' m',45,277);c.fillText((g.park.right??g.park.corner)+' m',435,277);
    }else{this.path(c,sector,null,s.trackColor,Math.max(2,s.trackWidth*2.5*scale));this.path(c,sector,null,s.wallColor,3);}

    const dp=(g.baseCoords||NightGame.BASES).slice(0,4).map(v=>{const p=project(v.x,v.y);return[p.x,p.y];});if(mochi&&s.infield==='cutouts'){for(const [x,y] of dp)this.ellipse(c,x,y,7,8,s.clayColor);}
    else{this.path(c,dp,s?.clayColor||'#a58a5b');const inner=mochi?[[0,3.6],[15.5,19.4],[0,34.6],[-15.5,19.4]].map(([x,z])=>{const p=project(x,z);return [p.x,p.y];}):[[240,484],[274,445],[240,407],[206,445]];this.path(c,inner,mochi?s.turfColor:'#376442');}
    const mound=project(0,18.4);this.ellipse(c,mound.x,mound.y,12,6,'#b79c6b');
    c.strokeStyle='#edf2c8b8';c.lineWidth=1;c.beginPath();c.moveTo(...arc[0]);c.lineTo(home.x,home.y);c.lineTo(...arc.at(-1));if(NightStadium.faceArt(g.park)){c.strokeStyle='#404b61';c.lineWidth=2.5;c.stroke();c.strokeStyle='#fff';c.lineWidth=1;}c.stroke();if(mochi){for(const [x,y] of [arc[0],arc.at(-1)]){c.strokeStyle='#ffd34f';c.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-17);c.stroke();}}
    (g.baseCoords||NightGame.BASES).slice(0,4).forEach((v,i)=>{const p=project(v.x,v.y);this.path(c,[[p.x,p.y-3],[p.x+4,p.y],[p.x,p.y+3],[p.x-4,p.y]],!g.replayView&&g.bases[i-1]?'#d5f36a':'#eeedce');});
    if(g.realBoard){this.boardField(c,g,project);const r=NightRealBoard.machineTarget,v=project(r.x,r.y,r.h),b=project(r.x,r.y);c.fillStyle=f.boardResult?.id===r.id?"#e7b947":"#18242c";c.fillRect(v.x-7,v.y,14,Math.max(8,b.y-v.y));}
    const visual=globalThis.NightFieldVisuals,indicator=g.replayView||g.realBoard?null:g.landingIndicator();
    if(visual?.landingStyle(indicator)){
     const p=project(indicator.x,indicator.y);
     visual.drawLanding(c,p,22,10,indicator);
    }
    const team=g.defending?'home':'away';
    if(!g.replayView&&!g.derby&&!g.realBoard&&!f.resolved){
     const ring=(x,y,color,r=9)=>{const loc=project(x,y);this.ellipse(c,loc.x,loc.y,r,r*.45,null,color);};
     if(!f.manual?.secured&&!f.throw){const p=f.fielders[f.chaser];if(p)ring(p.x,p.y,'#b4f4ff');}
     if(!f.foul)for(const r of f.runners||[]){const selected=(Array.isArray(f.manual?.selection)?f.manual.selection:[f.manual?.selection]).includes(r.id);if(!r.out&&!r.scored&&r.progress<3.999&&(r.needsTag||selected||r.readingFly&&r.running))ring(r.x,r.y,r.needsTag?'#ff7777':r.readingFly?'#b4f4ff':'#ffc676',selected?8:6);}
     if(f.throw?.receiver!=null)ring(f.throw.to.x,f.throw.to.y,'#9ae9ee');
    }
    const shadow=project(b.x,b.y),bp=project(b.x,b.y,b.z);
    if(!(g.phase==='result'&&f.outcome==='hr'&&!g.derby)&&(!f.manual?.secured||f.throw)){
     if(visual)visual.drawShadow(c,shadow,b.z);
     else this.ellipse(c,shadow.x,shadow.y,5+Math.min(4,b.z*.12),2.5,'#00150fcc');
    }
    const entities=f.fielders.map((p,i)=>({...p,i,runner:false}));
    if(!f.foul)entities.push(...f.runners.filter(p=>!p.out&&p.progress<3.999).map(p=>({...p,runner:true})));
    const elapsed=f.elapsed+(g.phase==='result'?g.phaseTime/1000:0);
    entities.sort((a,b)=>b.y-a.y).forEach(p=>{
     const q=project(p.x,p.y),action=p.runner?(p.slide&&elapsed-p.slide.time<.46?'slide':''):
      p.action&&elapsed-p.action.time<.43?p.action.type:'';
     const brake=p.runner?Math.max(.5,Math.min(1,.42+Math.abs((p.target??p.progress)-p.progress)*7)):1;
     const pace=Math.max(.58,Math.min(1.22,(p.speed||7)/(p.runner?7.45:6.65)))*brake;
     const profile=p.runner?g.lineups[g.side].find(b=>b.id===p.id):g.fielder(p.name||NightGame.POS[p.i]?.[0]||'P',g.side==='home'?'away':'home');
     const style=window.NightGame.movementStyle(profile||p);
     const hr=p.runner&&p.batter&&g.phase==='result'&&f.outcome==='hr'&&!g.derby&&p.progress>=1;
     const amount=hr?window.NightGame.actionEnvelope(p.progress%1,1):action?window.NightGame.actionEnvelope(elapsed-(p.runner?p.slide?.time:p.action?.time),p.runner?.48:.43):0;
     this.person(c,q.x,q.y,.45,p.runner?g.side:(g.side==='home'?'away':'home'),p.running,t,p.runner?'':p.name,hr?'celebrate':action,pace,style,amount,g,p.runner,profile);
    });
    // All ground paint precedes actors; the ball itself is above the field.
    if(!(g.phase==='result'&&f.outcome==='hr'&&!g.derby)&&!f.resolved&&(!f.manual?.secured||f.throw)){
     const radius=visual?.flatBallRadius(b.z,Math.hypot(b.x,b.y))??4*NightGame.ballVisualScale(b.z,Math.hypot(b.x,b.y));this.drawBall(c,bp.x,bp.y,radius,t*.006,false);
    }
    if(!g.replayView){
     const chaser=f.fielders[f.chaser];c.fillStyle='#d5e5c0';c.textAlign='left';c.font='bold 8px Arial';const label=f.throw?'THROW TO BASE':f.resolved?'PLAY COMPLETE':'LIVE BALL';c.fillText(window.NightI18n?.text(label)??label,20,70);c.font='8px Arial';c.fillStyle='#a9bd9f';c.fillText(f.throw?'捕球 → 送球':`${chaser?.player||''}${chaser?' / '+chaser.name:''}`,20,84);
     c.textAlign='right';c.fillText(`${Math.round(f.maxTravel)} m`,460,70);
    }
    c.globalAlpha=1;
  }
  centerPitchView(g){return !!g?.centerFieldView&&['aim','windup','pitch','miss','result','abs-call'].includes(g.phase)&&!(g.field&&g.phase==='result');}
  centerFrame(){
    const w=this.width,h=this.height,d=globalThis.NightPitchPicker?.fixedDefenseDeck(w,h);
    if(!d)return {s:1,x:0,y:0};
    if(d.portrait){
      const s=Math.max(.30,Math.min(1,(1-(d.bottom+14)/h)/(1-(259-56*1.55)/540)));
      return {s,x:300*(1-s),y:540*(1-s)};
    }
    const s=Math.max(.25,Math.min(1,(1-(d.left+d.width+14)/w)/(1-(300-60*1.55)/480)));
    return {s,x:480*(1-s),y:270*(1-s)};
  }
  pitchLayoutBounds(g){if(!this.centerPitchView(g))return null;const key=this.width+'/'+this.height;if(this._pitchBounds?.key!==key){const {s,x,y}=this.centerFrame();this._pitchBounds={key,left:(x+s*(300-60*1.55))*this.width/480,right:(x+s*(300+60*1.55))*this.width/480,top:(y+s*(259-56*1.55))*this.height/540,bottom:(y+s*(259+56*1.55))*this.height/540};}return this._pitchBounds;}
  screenToAim(x,y,g){const center=this.centerPitchView(g),f=center?this.centerFrame():{s:1,x:0,y:0};return{x:((x/this.width*480-f.x)/f.s-(center?300:265))/(center?-60:75),y:((y/this.height*540-f.y)/f.s-(center?259:400))/(center?56:64)};}
  drawCenterPark(c,g,frame={s:1,x:0,y:0}){
    const l=-frame.x/frame.s,r=(480-frame.x)/frame.s,t=-frame.y/frame.s,b=(540-frame.y)/frame.s;
    c.fillStyle='#203549';c.fillRect(l,t,r-l,b-t);
    for(let j=0;j<6;j++){const y=32+j*22;c.fillStyle=j%2?'#384b56':'#293c4b';c.fillRect(0,y,480,21);for(let i=0;i<48;i++){c.fillStyle=['#72878d','#c1ab88','#60786d','#4a5c70'][(i*7+j*3)%4];c.fillRect(i*10+(j%2)*4,y+5,5,5);}}
    c.fillStyle='#244c42';c.fillRect(l,164,r-l,35);
    const current=globalThis.BbgBackstopLayout?.canvasView(g,this),dataset=this.canvas.dataset;
    if(current){c.drawImage(current.canvas,l,t,r-l,199-t);c.fillStyle=current.track;c.fillRect(l,197,r-l,2);if(dataset.plateBackdrop!=='canvas')dataset.plateBackdrop='canvas';}
    else if(dataset.plateBackdrop)delete dataset.plateBackdrop;
    c.fillStyle='#426e3a';c.fillRect(l,199,r-l,Math.max(341,b-199));
    for(let i=0;i<8;i++){c.fillStyle=i%2?'#4a773f':'#426e3a';c.fillRect(0,199+i*43,480,43);}
    this.path(c,[[0,540],[480,540],[398,335],[334,291],[268,291],[158,335]],'#ae8d62');
    this.path(c,[[0,540],[273,317],[280,319],[12,540]],'#e6dfc8');
    this.path(c,[[480,540],[318,317],[325,319],[480,530]],'#e6dfc8');
    this.ellipse(c,300,320,93,27,'#b99a74');this.ellipse(c,132,479,84,25,'#bb9972');
    this.path(c,[[290,316],[310,316],[310,323],[300,330],[290,323]],'#f4eee3');
  }
  drawCenterCatcher(c,g){
    const k=this.uniformKit(g,g.side==='home'?'away':'home',g.fielder('C',g.side==='home'?'away':'home')),p=g.pitch?.progress??0,live=g.phase!=='aim'&&!!g.pitch,ease=live?Math.max(0,Math.min(1,(p-.48)/.52)):.32,final=live?g.pitchAt(Math.max(0,Math.min(1.24,p))):g.cursor,aim={x:(final?.x||0)*ease,y:(final?.y||0)*ease};
    const physical=globalThis.BbgPlateLife?.regular(g)?globalThis.BbgPlateLife.stance(g):null;
    if(physical){aim.x=physical.x;aim.y=physical.y;}
    const low=physical?physical.low*.24:Math.max(0,Math.min(.24,(aim.y-.35)*.15)),block=physical?physical.block*.12:live&&g.pitch?.bounceAt?ease*.12:0;
    if(globalThis.BbgPlateLife?.plateVisible(g,'center-field')){
     const x=300+(g.battingHand==='L'?-18:18),y=303;
     c.save();c.translate(x,y);c.fillStyle='#31353b';c.fillRect(-13,0,26,18);
     this.ellipse(c,0,-18,17,24,'#212e3e');this.ellipse(c,0,-41,12,14,'#26343d');
     c.fillStyle='#66737a';for(let j=-48;j<=-35;j+=5)c.fillRect(-7,j,14,1);c.restore();
    }
    c.save();c.translate(300,326+(low+block)*16);c.scale(1.22,1.22*(1-low-block));this.ellipse(c,0,6,24,7,'#18271b55');
    c.strokeStyle=k.pants;c.lineWidth=12;c.lineCap='round';c.beginPath();c.moveTo(-9,-16);c.lineTo(-21,4);c.moveTo(9,-16);c.lineTo(21,4);c.stroke();
    this.ellipse(c,0,-25,17,22,'#263b4a');this.ellipse(c,0,-51,13,14,k.cap);this.ellipse(c,0,-47,11,10,'#ab805d');
    c.strokeStyle='#283640';c.lineWidth=2;for(const y of [-53,-48,-43]){c.beginPath();c.moveTo(-10,y);c.lineTo(10,y);c.stroke();}
    const x=-Math.max(-31,Math.min(31,(aim?.x||0)*19)),y=-23+Math.max(-20,Math.min(23,(aim?.y||0)*15+block*50));this.ellipse(c,x,y,10,11,'#a7794f','#543b2d');c.restore();
  }
  render(g,t){
    this.resize();if(!this.width)return;const c=this.ctx;c.setTransform(this.canvas.width/480,0,0,this.canvas.height/540,0,0);c.clearRect(0,0,480,540);c.save();
    globalThis.BbgRealAds?.select(this,g?.park);
    if(g?.phase==='board-extension'){this.boardCeremony(c,g);c.restore();return;}
    if(g?.field&&['field','result'].includes(g.phase)){this.canvas.dataset.cameraView='field';this.fieldView(c,g,t);c.restore();return;}
    const center=this.centerPitchView(g);this.canvas.dataset.cameraView=center?'center-field':'play';if(!center&&this.canvas.dataset.plateBackdrop)delete this.canvas.dataset.plateBackdrop;
    if(center){const f=this.centerFrame();c.translate(f.x,f.y);c.scale(f.s,f.s);this.drawCenterPark(c,g,f);this.drawCenterCatcher(c,g);this.batter(c,g,t,true);this.pitcher(c,g,true);}else{
    c.drawImage(this.art,0,0,480,540);
    const strip=g?.park&&globalThis.BbgRealAds?.fieldArt(this,g.park);if(strip)c.drawImage(strip,0,199,480,18);
    if(!g?.realBoard)for(const [x,y,pos]of [[104,288,'LF'],[375,288,'RF'],[240,245,'CF'],[148,326,'3B'],[329,326,'1B'],[186,290,'SS'],[292,290,'2B']]){const side=g?.side==='away'?'home':'away';this.person(c,x,y,.30,side,false,t,'','',1,null,1,g,false,g?.teams?.[side]?.onlineDraft?g.fielder(pos,side):null);}
    if(g?.realBoard){this.boardField(c,g,(x,y,z=0)=>({x:240+x*(2.8-y*.014),y:345-(y-18.4)*1.24-z*1.8}));this.boardPitchMachine(c,g);}else this.pitcher(c,g);this.batter(c,g,t);}
    if(this.hero){const u=(t%5500)/5500;if(u>.6){const p=(u-.6)/.4;this.drawBall(c,244+110*p,405-330*p+120*p*p,5*(1-p)+1,t*.006,true);}c.restore();return;}
    if(g){
      // Umpire mode: same rule as the 3D HUD — no zone frame while a pitch
      // is live; the zone appears only in the post-call reveal window.
      const umpireReveal=g.umpireMode?g.umpireCallReveal?.():null;
      const aiming=!g.replayView&&((['aim','windup','pitch','miss'].includes(g.phase)&&!g.umpireMode)||!!umpireReveal);
      if(aiming){
        const x=center?300:265,y=center?259:400,sx=center?-60:75,sy=center?56:64,w=2*Math.abs(sx),h=2*sy;
        c.fillStyle='#10271924';c.fillRect(x-w/2,y-h/2,w,h);c.lineWidth=.9;c.strokeStyle='#d9efba32';
        c.beginPath();for(let i=1;i<3;i++){c.moveTo(x-w/2+i*w/3,y-h/2);c.lineTo(x-w/2+i*w/3,y+h/2);c.moveTo(x-w/2,y-h/2+i*h/3);c.lineTo(x+w/2,y-h/2+i*h/3);}c.stroke();
        c.strokeStyle='#e8f6d888';c.lineWidth=1.5;c.beginPath();
        for(const [sx,sy]of [[-1,-1],[1,-1],[1,1],[-1,1]]){const px=x+sx*w/2,py=y+sy*h/2;c.moveTo(px-sx*13,py);c.lineTo(px,py);c.lineTo(px,py-sy*13);}c.stroke();
        if(umpireReveal){this.ellipse(c,x+umpireReveal.x*sx,y+umpireReveal.y*sy,6,6,umpireReveal.strike?'#7dff8a':'#ff9a7d','#14252d');}
        const last=g.pitchTrace.filter(p=>p.half===g.half&&p.inning===g.inning).at(-1);
        if(window.nightSettings?.showTrace&&!g.hardcore&&last&&['aim','windup'].includes(g.phase)){const px=x+last.x*sx,py=y+last.y*sy;this.ellipse(c,px,py,5,5,'#ffffff0b','#d0e0b65c');c.fillStyle='#b4c79a';c.font='5px Arial';c.textAlign='center';c.fillText('前球',px,py-9);}
        if(!umpireReveal){
        const cx=x+g.cursor.x*sx,cy=y+g.cursor.y*sy;
        if(g.touch){c.strokeStyle='#eaf4d454';c.lineWidth=1;c.setLineDash([2,4]);c.beginPath();c.moveTo(g.touch.x,g.touch.y-3);c.lineTo(cx,cy+10);c.stroke();c.setLineDash([]);this.ellipse(c,g.touch.x,g.touch.y,3,3,'#e6f3cb40');}
        if(!g.defending){
          const size=g.batSize,rx=size.rx*75,ry=size.ry*64,color=g.power?'#ffcf91':'#e1ff9d';
          c.shadowColor=color;c.shadowBlur=8;c.lineWidth=2;this.ellipse(c,cx,cy,rx,ry,g.power?'#ecc0761c':'#d7f39b1c',color);c.shadowBlur=0;
          c.lineWidth=.7;this.ellipse(c,cx,cy,Math.max(2,rx-4),Math.max(2,ry-4),null,g.power?'#ffdcaa55':'#e3ffc255');
          this.ellipse(c,cx,cy,2,2,'#f4ffe2');c.strokeStyle='#f4ffe2';c.lineWidth=1;c.beginPath();c.moveTo(cx-5,cy);c.lineTo(cx+5,cy);c.moveTo(cx,cy-5);c.lineTo(cx,cy+5);c.stroke();
        }else{c.shadowColor='#ffce8b';c.shadowBlur=5;c.lineWidth=1.5;this.ellipse(c,cx,cy,10,10,'#ffce8b1c','#ffce8b');c.shadowBlur=0;c.strokeStyle='#ffe5bb';c.lineWidth=1;c.beginPath();c.moveTo(cx-16,cy);c.lineTo(cx-6,cy);c.moveTo(cx+6,cy);c.lineTo(cx+16,cy);c.moveTo(cx,cy-16);c.lineTo(cx,cy-6);c.moveTo(cx,cy+6);c.lineTo(cx,cy+16);c.stroke();}
        const preview=g.pitchAimPreview?.();
        if(preview){
          const a={x:x+preview.start.x*sx,y:y+preview.start.y*sy},b={x:x+preview.end.x*sx,y:y+preview.end.y*sy};
          c.save();c.strokeStyle='#96e9ff';c.fillStyle='#96e9ff';c.lineWidth=1.5;
          if(Math.hypot(b.x-a.x,b.y-a.y)>5){c.setLineDash([4,3]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);this.ellipse(c,a.x,a.y,5,5,null,'#96e9ff');}
          c.setLineDash([2,3]);c.beginPath();c.arc(b.x,b.y,15,0,Math.PI*2);c.stroke();c.setLineDash([]);c.font='bold 9px sans-serif';c.textAlign='center';c.fillText(window.NightI18n?.text('到達予想')||'到達予想',b.x,b.y+26);c.restore();
        }
        if(g.pitch&&g.phase==='pitch'&&!g.defending&&!g.hardcore&&(window.nightSettings?.timingGuide!==false||window.nightSettings?.assist)){
          const guide=g.pitchGuidePoint();
          const u=g.pitch.progress;
          c.globalAlpha=.66*Math.max(0,Math.min(1,u/.075,(1-u)/.08));
          this.drawBall(c,x+guide.x*75,y+guide.y*64,7,-.38);
          c.globalAlpha=1;
        }
        }
      }
      if(g.pitch&&(g.phase==='pitch'||g.phase==='miss')){
        const p=g.pitch,u=Math.min(1.24,p.progress+(g.phase==='miss'?g.phaseTime/p.duration:0));
        const pos=this.pitchPoint(g,u,center),radius=center?9/(1+1.3*Math.min(1,u)):6.4/(1+3.4*(1-Math.min(1,u)));
        const turns=(p.spinRpm??2000)*u*p.duration/60000;
        this.drawBall(c,pos.x,pos.y,radius,turns*Math.PI*.56);
      }
      if(g.phase==='aim'){
        c.fillStyle='#e6f0cf';c.textAlign='center';c.font='bold 9px Arial';c.fillText(window.NightI18n?.text('球種とコースを選んで投球')??'球種とコースを選んで投球',center?300:265,center?185:333);
      }
    }
    const bottom=c.createLinearGradient(0,490,0,540);bottom.addColorStop(0,'#0b1b1000');bottom.addColorStop(1,'#0b1b10c0');c.fillStyle=bottom;c.fillRect(0,490,480,50);c.restore();
  }
};
