import * as T from './vendor/three.module.min.js';

// Session-local props, movement and powers. Match field and roster stay immutable.
export function parkPlay({onGlide,g,ps,panel,host,local,target,opponent,send,enabled=()=>true,out=()=>false,walk=false}){
 const {sin,cos,hypot,atan2,PI}=Math,cap=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
 const wall=p=>NightPlayers.wallDistance(g.park,cap(atan2(p.x,p.y),-PI/4,PI/4));
 const rim=p=>NightPlayers.fenceHeight(g.park,cap(atan2(p.x,p.y),-PI/4,PI/4));
 // The renderer builds each seating tier from [start angle, end angle, height].
 function tier(angle){
  const arcs=(g.park.stands||[]).filter(([a,b])=>a<.82&&b>-.82);
  const [a,b,h]=arcs.find(([a,b])=>a<=angle&&angle<=b)||arcs.sort((u,v)=>Math.abs((u[0]+u[1])/2-angle)-Math.abs((v[0]+v[1])/2-angle))[0]||[-.78,.78,.65];
  const start=g.park.school?NightPlayers.wallDistance(g.park,cap((a+b)/2,-PI/4,PI/4))+5:129;
  return {a:Math.max(-.85,a+.008),b:Math.min(.85,b-.008),h,start,end:start+29*h};
 }
 const seatY=(row,r)=>.71+(15*row.h-.5)*cap((r-row.start)/(29*row.h),0,1);
 const bases=(g.baseCoords||NightGame.BASES).slice(1,4);
 const spots={home:[0,3],mound:[0,18.4],left:[-21.8,10.6],right:[21.8,10.6],penL:[-46,40],penR:[46,40]};
 const choices={power:'特殊能力',rush:'滑空突進',big:'巨大化',tiny:'小型化',slide:'ロングスライド',pick:'拾う／投げる',pose:'マウンド占拠',climb:'フェンス登り',kick:'壁ジャンプ',fence:'外野フェンスへ',home:'本塁へ戻る',mound:'マウンドへ',left:'三塁側ベンチ',right:'一塁側ベンチ',penL:'左ブルペン',penR:'右ブルペン',practice:'投球練習に参加'};
 const names={fly:'滑空',reach:'もち伸ばし',slip:'すり抜け',quake:'地響き'};
 let now=0,notice='',expires=0,seq=0,world={fx:{},things:[...bases.map((b,i)=>[b.x,b.y,i+1+'塁ベース']),[2,3,'帽子'],[-2,3,'グローブ'],[1.4,18.4,'帽子'],[-1.4,18.4,'グローブ']].map(([x,y,name])=>({x,y,name,owner:-1}))};
 const fx=i=>world.fx[i]||{},state=i=>world.fx[i]??={};
 const busy=i=>fx(i).end>now,phase=i=>busy(i)?fx(i).kind:'';
 const progress=f=>cap((now-f.start)/(f.end-f.start),0,1);
 const skill=p=>p.parkModel==='momonga'?'fly':p.parkModel==='mochi'?'reach':p.parkModel==='small'?'slip':
  (p.profile?.heightCm?Number(p.profile.heightCm)<178:(p.profile?.run||55)>(p.profile?.power||55))?'slip':'quake';
 function info(msg){notice=msg;expires=now+1800;}
 const dock=document.createElement('nav');
 dock.className='park-tools';
 dock.innerHTML=`<style>
 #field-break .park-tools,#field-incident .park-tools{position:absolute;left:max(9px,env(safe-area-inset-left));bottom:calc(max(22px,env(safe-area-inset-bottom)) + clamp(82px,30vw,124px) + 14px);z-index:5;display:grid;gap:5px}
 #field-break .park-tools button,#field-incident .park-tools button{min-height:38px;padding:6px 9px;border:1px solid #6edcdb88;border-radius:13px;background:#082743f5;color:#e3fffb;font:bold 13px system-ui;touch-action:manipulation}
 .park-tools .park-list{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:absolute;bottom:0;left:100%;margin-left:6px;width:min(62vw,295px);max-height:min(55dvh,360px);overflow:auto;touch-action:pan-y;background:#041832f7;padding:8px;border-radius:14px}
 .park-tools[hidden],.park-tools .park-list[hidden],.park-tools small:empty{display:none!important}
 .park-tools small{position:fixed;top:34%;left:50%;transform:translateX(-50%);max-width:86%;background:#041832db;color:white;border-radius:12px;padding:6px 12px;pointer-events:none}
 @media(max-height:480px){#field-break .park-tools,#field-incident .park-tools{bottom:119px}.park-tools .park-list{position:fixed;left:26%;bottom:12%;max-height:72dvh}}
 </style><small></small><button data-park="power">特殊能力</button><button data-park="menu">球場 ▴</button><div class="park-list" hidden>${Object.entries(choices).filter(([k])=>k!=='power').map(([k,v])=>'<button data-park="'+k+'">'+v+'</button>').join('')}</div>`;
 panel.append(dock);
 const grid=dock.querySelector('.park-list'),title=dock.querySelector('[data-park=power]'),hint=dock.querySelector('small');
 for(const event of ['pointerdown','pointermove','pointerup','pointercancel'])dock.addEventListener(event,e=>e.stopPropagation());
 dock.addEventListener('click',e=>{
  e.stopPropagation();const k=e.target.dataset.park;
  if(k==='menu'){grid.hidden=!grid.hidden;return;}
  if(!k)return;
  grid.hidden=true;
  if(!enabled())return info('ペア動作を終了してください');
  if(host)action(local(),k);else send(k);
 });
 function run(i,kind,ms,a=ps[i].a){
  Object.assign(state(i),{kind,start:now,end:now+ms,angle:a,x:ps[i].x,y:ps[i].y,seq:++seq});
 }
 function moveTo(i,x,y){
  Object.assign(ps[i],{x,y});run(i,'arrive',250);
 }
 function action(i,k){
  if(!host||!enabled()||typeof k!=='string'||!Object.hasOwn(choices,k)||out(i))return;
  const p=ps[i],f=state(i),q=target(i),b=ps[q],radius=hypot(p.x,p.y),angle=atan2(p.x,p.y);
  const tell=msg=>{f.note=msg;f.noteEnd=now+1800;};
  if(phase(i)==='soar'){
   if(k==='power')land(i);
   else tell('着地してから使えます');
   return;
  }
  if(busy(i)&&!['arrive','pose'].includes(f.kind))return;
  if(k==='rush'&&skill(p)!=='fly')return;
  if(k==='power'&&skill(p)==='fly'){
   if(f.rest>now)return tell('もうすぐ離陸できます');
   if(f.stand)return tell('壁ジャンプでグラウンドに戻ってください');
   run(i,'soar',18000);f.rest=f.end+1000;
   onGlide?.();
   p.bank=0;p.turnUntil=0;p.airSpeed=8;p.running=false;
   tell('スティックで旋回 ・ ダッシュで加速');
   return;
  }
  if(Object.hasOwn(spots,k)||k==='fence'){
   f.stand=false;
   if(k==='fence'){
    const a=p.x<0?-.44:.44,r=NightPlayers.wallDistance(g.park,a)-2.1;
    p.a=a;moveTo(i,r*sin(a),r*cos(a));
   }else moveTo(i,...spots[k]);
   return tell(k==='fence'?'球場 → フェンス登り':choices[k]);
  }
  if(k==='climb'||k==='kick'){
   if(!f.stand&&wall(p)-radius>5)return tell('外野フェンスの近くで使えます');
   if(k==='kick'){
    f.stand=false;run(i,'kick',900,angle+PI);
    f.x=(wall(p)-2)*sin(angle);f.y=(wall(p)-2)*cos(angle);p.a=angle+PI;
   }
   else{
    run(i,'climb',1550,angle);f.from=!!f.stand;f.stand=!f.stand;
    const row=tier(angle),a=cap(angle,row.a,row.b);
    f.destination=f.from?wall(p)-2:row.start+Math.min(4,row.h*18);
    f.direction=f.from?angle:a;
    f.seat=seatY(row,f.from?radius:f.destination);
   }
   return;
  }
  if(k==='pose'){
   if(hypot(p.x,p.y-18.4)>3)return tell('マウンドに移動してください');
   run(i,k,2300);return;
  }
  if(k==='practice'){
   if(hypot(Math.abs(p.x)-46,p.y-40)>6)return tell('ブルペンで使えます');
   run(i,k,2100);return;
  }
  if(k==='slide'){run(i,k,1300);return;}
  if(k==='pick'){
   const held=world.things.find(t=>t.owner===i);
   if(held){
    const a=b&&dist(p,b)<17?atan2(b.x-p.x,b.y-p.y):p.a;
    const d=b&&dist(p,b)<17?dist(p,b):12;
    Object.assign(held,{owner:-1,at:now,sx:p.x,sy:p.y,x:p.x+d*sin(a),y:p.y+d*cos(a),height:height(i)});
    run(i,'throw',550);return;
   }
   const item=world.things.filter(t=>t.owner<0&&!(t.at+850>now)&&dist(p,t)<3.5).sort((x,y)=>dist(p,x)-dist(p,y))[0];
   if(!item)return tell('塁・帽子・グローブに近づいてください');
   item.owner=i;return tell(item.name+'を持っています');
  }
  if(k==='big'||k==='tiny'){
   if(f.resize>now)return tell('サイズ変更まで '+Math.ceil((f.resize-now)/1000)+'秒');
   f.size=k==='big'?1.75:.48;f.resize=now+16000;f.normal=now+7500;return;
  }
  if(f.cool>now)return tell('再使用まで '+Math.ceil((f.cool-now)/1000)+'秒');
  const kind=skill(p);
  if(kind==='reach'&&(!b||flying(q)||dist(p,b)>11||out(q)))return tell('相手の11m以内で使えます');
  f.cool=now+9000;
  const a=b&&dist(p,b)<18?atan2(b.x-p.x,b.y-p.y):p.a;
  run(i,kind,kind==='fly'?1450:kind==='quake'?1300:950,a);p.a=a;f.victim=q;f.struck=false;
 }
 const smooth=x=>{x=cap(x,0,1);return x*x*(3-2*x);};
 const flying=i=>phase(i)==='soar';
 function land(i){
  const f=fx(i);
  if(!flying(i)||f.end-now<=950)return;
  f.end=now+950;f.rest=f.end+1000;
 }
 function lift(i){
  const f=fx(i);
  return smooth((now-f.start)/1050)*smooth((f.end-now)/950);
 }
 // Walking clients own their position. In a crowd only the host integrates motion.
 function steer(i,x,y,boost,dt){
  if(!flying(i))return false;
  const p=ps[i],f=fx(i);
  const inward=atan2(-p.x,Math.min(48,g.park.center*.45||48)-p.y);
  const desired=p.turnUntil>now?inward:hypot(x,y)>.12?atan2(x,y):p.a;
  const turn=cap(atan2(sin(desired-p.a),cos(desired-p.a)),-3.8*dt,3.8*dt);
  p.a+=turn;
  p.bank=(p.bank||0)+(turn/Math.max(.001,dt)*.135-(p.bank||0))*(1-Math.exp(-7*dt));
  const speed=(boost?21:14)*(.42+.58*smooth((f.end-now)/950));
  p.airSpeed=(p.airSpeed||8)+(speed-(p.airSpeed||8))*(1-Math.exp(-4*dt));
  const step=dt*p.airSpeed;
  p.x+=sin(p.a)*step;p.y+=cos(p.a)*step;p.running=false;
  const x1=p.x,y1=p.y;bound(p,false);
  // Redirect at the fence and foul rails instead of sticking to the boundary.
  if(hypot(p.x-x1,p.y-y1)>.0001){
   p.turnUntil=now+560;
  }
  return true;
 }
 function height(i){
  const p=ps[i],f=fx(i),d=hypot(p.x,p.y)-wall(p);
  if(flying(i))return lift(i)*(8.5-5.7*cap((now-f.start)/18000,0,1));
  if(phase(i)==='climb'){
   const u=f.from?1-progress(f):progress(f);
   return u<.46?(rim(p)+1.4)*u/.46:(rim(p)+1.4)*(1-u)/.54+f.seat*(u-.46)/.54;
  }
  if(f.stand)return seatY(tier(atan2(p.x,p.y)),hypot(p.x,p.y));
  return 0;
 }
 function bound(p,stand){
  if(stand){
   const angle=atan2(p.x,p.y),row=tier(angle),a=cap(angle,row.a,row.b),r=cap(hypot(p.x,p.y),row.start+.5,row.end-.3);
   p.x=sin(a)*r;p.y=cos(a)*r;return;
  }
  p.y=cap(p.y,-3,200);p.x=cap(p.x,-p.y-14,p.y+14);
  const edge=wall(p),r=hypot(p.x,p.y),limit=Math.min(r,edge-2);
  if(r>0&&limit!==r){p.x*=limit/r;p.y*=limit/r;}
 }
 function tick(t){
  now=t;
  const mine=local(),m=fx(mine),cd=Math.ceil((m.cool-now)/1000);
  const canFly=skill(ps[mine])==='fly';
  const rush=dock.querySelector('[data-park=rush]');
  rush.hidden=!canFly;
  const rushLabel='滑空突進'+(cd>0?' '+cd+'秒':'');
  if(canFly&&rush.textContent!==rushLabel)rush.textContent=rushLabel;
  const label=flying(mine)?(m.end-now<=950?'着地中':'着地 '+Math.ceil((m.end-now)/1000)+'秒'):
   canFly?(m.rest>now?'滑空 1秒':'滑空'):names[skill(ps[mine])]+(cd>0?' '+cd+'秒':'');
  if(title.textContent!==label)title.textContent=label;
  dock.hidden=!enabled();
  hint.textContent=expires>now?notice:m.noteEnd>now?m.note:'';
  if(!enabled())return;
  for(const [id,f] of Object.entries(world.fx)){
   const i=+id,p=ps[i];if(!p||out(i))continue;
   p.stands=!!f.stand;
   if(flying(i))continue;
   if(!busy(i)){if(f.stand)bound(p,true);continue;}
   const u=progress(f),k=f.kind;
   if(k==='climb'){
    const v=cap((u-(f.from?0:.46))/.54,0,1);
    p.x=f.x+(f.destination*sin(f.direction)-f.x)*v;
    p.y=f.y+(f.destination*cos(f.direction)-f.y)*v;continue;
   }
   const range={fly:18,slide:14,slip:8,kick:11,fall:3}[k]||0;
   const d=range*(1-(1-u)**2);
   p.x=f.x+sin(f.angle)*d;p.y=f.y+cos(f.angle)*d;bound(p,f.stand);
   if(!host||f.struck)continue;
   if(k==='reach'&&u>.3){
    const q=ps[f.victim];if(!q||out(f.victim))continue;
    const a=atan2(p.x-q.x,p.y-q.y),len=Math.max(0,dist(p,q)-1.6);
    moveTo(f.victim,q.x+sin(a)*len,q.y+cos(a)*len);f.struck=true;
   }
   if((k==='quake'&&u>.32)||k==='fly'){
    for(let j=0;j<ps.length;j++){
     const q=ps[j];if(!opponent(i,j)||out(j)||flying(j)||!!fx(j).stand!==!!f.stand||phase(j)==='slip')continue;
     if(dist(p,q)<(k==='quake'?6.5:2.4)){run(j,'fall',1050,atan2(q.x-p.x,q.y-p.y));f.struck=true;}
    }
    if(k==='quake')f.struck=true;
   }
  }
  if(host)for(const item of world.things){
   if(item.owner>=0&&out(item.owner)){item.x=ps[item.owner].x;item.y=ps[item.owner].y;item.owner=-1;}
   if(item.at!=null&&now-item.at>=850){delete item.at;bound(item,false);}
  }
 }
 function actor(r,a,i,undo){
  const p=ps[i],f=fx(i),k=phase(i),u=k?progress(f):0,w=sin(PI*u);
  p.parkModel=a.isMomonga?'momonga':a.isMochi&&!a.mascotRig?'mochi':a.isMie?'small':'';
  const root=a.root,scale=root.scale.clone(),rot=a.body.rotation.clone(),y=root.position.y;
  undo.push(()=>{root.scale.copy(scale);a.body.rotation.copy(rot);root.position.y=y;});
  root.position.y+=height(i);
  if(f.normal>now)root.scale.multiplyScalar(f.size);
  if(k==='soar'){
   const spread=lift(i),bank=p.bank||0;
   a.body.rotation.x+=spread*1.05;
   a.body.rotation.z-=spread*bank;
   if(a.head){
    const angle=a.head.rotation.x;a.head.rotation.x-=spread*.76;
    undo.push(()=>a.head.rotation.x=angle);
   }
   const tail=a.mochiParts?.momonga?.tail;
   if(tail){
    const before=tail.rotation.clone();
    tail.rotation.x-=spread*.64;tail.rotation.y+=spread*(bank+.12*sin(now*.006));
    undo.push(()=>tail.rotation.copy(before));
   }
   if(a.shadow){const visible=a.shadow.visible;a.shadow.visible=true;undo.push(()=>a.shadow.visible=visible);}
  }
  if(k==='fly'||k==='kick'){root.position.y+=w*(k==='fly'?4:3);a.body.rotation.x+=w*.85;}
  if(k==='slip'){root.scale.multiplyScalar(1-.74*w);a.body.rotation.x+=w*.8;}
  if(k==='fall'||k==='slide')a.body.rotation.x-=w*1.32;
  if(k==='quake')root.position.y+=u<.32?sin(PI*u/.32)*1.8:0;
  if(k==='reach'){const z=a.body.scale.z;a.body.scale.z*=1+w*.45;undo.push(()=>a.body.scale.z=z);}
  if(k==='pose'||k==='climb'||k==='practice'||k==='throw'||k==='fly'||k==='soar'){
   for(let j=0;j<2;j++){
    const x=j?1:-1;
    const h=a.hands[j],save=h.position.clone();
    undo.push(()=>h.position.copy(save));
    if(k==='soar'){
     const spread=lift(i);
     h.position.lerp({x:x*1.02,y:1.02+sin(now*.006)*.045,z:.14},spread);
    }else h.position.set(x*(k==='fly'?.92:.46),k==='climb'?1.3+.27*sin(u*PI*6+j*PI):1+w*.54,k==='practice'||k==='throw'?w*.77:.3);
    r.poseArm(a,j,[x*.245,.94,0],h.position.toArray());
   }
  }
 }
 function build(){
  const group=new T.Group(),items=[],mats=new Map();
  function mesh(geometry,color,parent=group){
   if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
   const obj=new T.Mesh(geometry,mats.get(color));parent.add(obj);return obj;
  }
  for(const t of world.things){
   const obj=new T.Group();group.add(obj);items.push(obj);
   if(t.name==='帽子'){
    mesh(new T.SphereGeometry(.34,12,6,0,PI*2,0,PI/2),0x155aa1,obj);
    mesh(new T.BoxGeometry(.55,.055,.36),0xef5546,obj).position.z=.31;
   }else if(t.name==='グローブ'){
    mesh(new T.SphereGeometry(.28,9,6),0x864323,obj).scale.z=.55;
    for(let j=-2;j<=2;j++)mesh(new T.BoxGeometry(.12,.36,.19),0xbb692e,obj).position.set(j*.13,.23-.04*Math.abs(j),0);
   }else mesh(new T.BoxGeometry(.69,.14,.69),0xfffef2,obj);
  }
  const beam=mesh(new T.CylinderGeometry(.14,.18,1,10),0xffc7d9),ring=mesh(new T.RingGeometry(.89,1,48),0xffce47);
  ring.rotation.x=-PI/2;
  const benches=[-1,1].map(sign=>{
   const bench=new T.Group();group.add(bench);
   bench.position.set(sign*21.8,0,-10.6);bench.rotation.y=sign*PI/4;
   mesh(new T.BoxGeometry(3.2,.08,11.6),0x364960,bench).position.y=.08;
   mesh(new T.BoxGeometry(.62,.52,10),0x24767c,bench).position.set(sign*1.12,.29,0);
   return bench;
  });
  const balls=[-1,1].map(sign=>{
   mesh(new T.CylinderGeometry(1.7,1.9,.16,20),0xb77547).position.set(sign*46,.1,-40);
   return mesh(new T.SphereGeometry(.16,10,8),0xffffff);
  });
  return {group,items,beam,ring,balls,benches};
 }
 function props(r,undo){
  if(!r.scene)return;
  const kit=r.parkPlayProps??=build(),{group,items,beam,ring,balls}=kit;
  r.scene.add(group);undo.push(()=>r.scene.remove(group));
  for(const bench of kit.benches){
   const x=bench.position.x;
   bench.visible=ps.some(p=>hypot(p.x-x,p.y-10.6)<6.4);
   if(!bench.visible)continue;
   // Temporarily cut away the procedural dugout shell while its floor is occupied.
   if(!kit.shells||kit.shellScene!==r.scene){
    kit.shells=[];kit.shellScene=r.scene;
    r.scene.traverse(node=>{
     if(node.isGroup&&node.parent!==group&&Math.abs(Math.abs(node.position.x)-21.8)<.01&&Math.abs(Math.abs(node.position.z)-10.6)<.01)kit.shells.push(node);
    });
   }
   for(const shell of kit.shells)if(shell.position.x===x&&shell.visible){shell.visible=false;undo.push(()=>shell.visible=true);}
  }
  beam.visible=ring.visible=false;
  world.things.forEach((item,i)=>{
   const obj=items[i],p=ps[item.owner],fly=item.at!=null&&now-item.at<850;
   if(i<3){
    for(const pad of r.basePads?.[i]||[]){const v=pad.visible;pad.visible=false;undo.push(()=>pad.visible=v);}
   }
   if(p)obj.position.set(p.x+.48*cos(p.a),1.42+height(item.owner),-p.y+.48*sin(p.a));
   else if(fly){
    const u=cap((now-item.at)/850,0,1);
    obj.position.set(item.sx+(item.x-item.sx)*u,(item.height+1.4)*(1-u)+sin(PI*u)*3.7+.18,-item.sy+(item.sy-item.y)*u);
   }else obj.position.set(item.x,i<3?.108:.29,-item.y);
   obj.rotation.set(fly?now*.014:0,PI/4,0);
  });
  for(let i=0;i<ps.length;i++){
   const p=ps[i],f=fx(i),k=phase(i);
   if(k==='reach'&&ps[f.victim]){
    const q=ps[f.victim],end=new T.Vector3(q.x,1.15+height(f.victim),-q.y),origin=new T.Vector3(p.x,1.2+height(i),-p.y);
    beam.visible=true;beam.position.lerpVectors(origin,end,.5);beam.scale.y=origin.distanceTo(end);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(origin).normalize());
   }
   if(k==='quake'||k==='pose'){
    ring.visible=true;ring.position.set(p.x,.31+height(i),-p.y);ring.scale.setScalar(k==='pose'?2.6:6.5*progress(f));
   }
  }
  for(let j=0;j<2;j++){
   const x=j?46:-46;
   const near=ps.findIndex(p=>hypot(p.x-x,p.y-40)<14);
   if(near<0||!r.makeVarietyFielder){balls[j].visible=false;continue;}
   const actors=r.parkPitchers??=[],a=actors[j]??=r.makeVarietyFielder(18+j);
   r.resetActorPresentation(a);r.styleGamePlayer(a,g,g.side==='home'?'away':'home',g.pitcher);
   r.animatePlayer(a,x,51,PI,now,false,0,1);
   const buddy=ps.findIndex((p,i)=>phase(i)==='practice'&&Math.abs(p.x-x)<6);
   const u=buddy>=0?progress(fx(buddy)):now%2600/2600;
   const d=Math.abs(u*2-1);
   balls[j].visible=true;balls[j].position.set(x+(buddy>=0?ps[buddy].x-x:0)*d,1.6+sin(PI*d)*1.2,-51+(51-(buddy>=0?ps[buddy].y:40))*d);
   a.hands[1].position.set(.38,1.18+.4*sin(2*PI*u),.52*cos(2*PI*u));r.poseArm(a,1,[.245,.94,0],a.hands[1].position.toArray());
   undo.push(()=>a.root.visible=a.shadow.visible=false);
  }
 }
 return {tick,actor,props,height,bound,action,phase,flying,steer,land,glide(){if(host)action(local(),'power');else send('power');},world:()=>world,receive(data){
  if(!host&&data?.fx&&data.things?.length===7){
   const prev=world;world=data;
   for(const [id,f] of Object.entries(world.fx)){
    const p=ps[id];if(!p||!f.seq||prev.fx[id]?.seq===f.seq)continue;
    if(f.kind==='soar'&&f.end>now)onGlide?.();
    if(walk&&f.kind==='arrive')Object.assign(p,{x:f.x,y:f.y,stands:!!f.stand});
   }
  }
 },free:i=>['slip','fly','soar','climb'].includes(phase(i)),close(){dock.remove();}};
}
