import * as T from './vendor/three.module.min.js';

// Cylindrical UVs align front at u=.5, back at seam. Split seam triangles
// before mapping a first-party GLB that originally had no UVs.
export function jerseyUV(source){
 const g=source.index?source.toNonIndexed():source.clone(),p=g.attributes.position,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i+=3){
  const us=[0,1,2].map(j=>.5+Math.atan2(p.getX(i+j),p.getZ(i+j))/(Math.PI*2));
  if(Math.max(...us)-Math.min(...us)>.5)for(let j=0;j<3;j++)if(us[j]<.5)us[j]+=1;
  for(let j=0;j<3;j++){uv[(i+j)*2]=us[j];uv[(i+j)*2+1]=T.MathUtils.clamp((p.getY(i+j)-.43)/.58,0,1);}
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export function torsoGeometry(){
 const g=new T.LatheGeometry([[.215,.43],[.24,.48],[.255,.58],[.286,.72],[.307,.82],[.30,.88],[.24,.96],[.125,1.01],[0,1.01]].map(p=>new T.Vector2(...p)),24,-Math.PI,2*Math.PI);
 g.scale(1,1,.87);return jerseyUV(g);
}
export function capGeometry(){
 const g=new T.LatheGeometry([[.409,.095],[.432,.105],[.435,.145],[.423,.225],[.392,.305],[.310,.382],[.16,.425],[0,.434]].map(p=>new T.Vector2(...p)),24);
 g.scale(1,1,.95);return g;
}
export function visorGeometry(helmet=false){
 const vertices=[],indices=[],steps=18;
 for(let i=0;i<=steps;i++){
  const a=-1.04+2.08*i/steps,ca=Math.cos(a),sa=Math.sin(a),outer=.43+(helmet?.15:.23)*Math.pow(ca,.7);
  for(const r of [.350,outer])for(const dy of [0,-.014]){
   vertices.push(r*sa,.116-.030*(r-.350)/.31-.035*sa*sa+dy,r*ca);
  }
  if(i<steps){const n=i*4;indices.push(n,n+4,n+2,n+2,n+4,n+6,n+1,n+3,n+5,n+3,n+7,n+5,n+2,n+6,n+3,n+3,n+6,n+7);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function drawText(ctx,word,x,y,maxWidth,size,fill,outline,font='block'){
 // Scene handedness is flipped by NIGHTBALL; mirror only lettering.
 ctx.save();ctx.translate(x,y);ctx.scale(-1,1);
 ctx.font=font==='script'?'italic 900 '+size+'px Georgia, serif':'900 '+size+'px Arial, sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 const width=ctx.measureText(word)?.width||maxWidth;ctx.scale(Math.min(1,maxWidth/Math.max(1,width)),1);
 ctx.lineWidth=4;ctx.strokeStyle=outline;ctx.strokeText(word,0,0);ctx.fillStyle=fill;ctx.fillText(word,0,0);ctx.restore();
}
export function uniformTexture(kit,no,name=''){
 const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
 ctx.fillStyle=kit.shirt;ctx.fillRect(0,0,512,256);
 // Fabric shading and low-key seams; no pasted photograph or game artwork.
 if(kit.pattern==='pinstripe'){
  ctx.globalAlpha=.83;ctx.fillStyle=kit.stripe;for(let x=0;x<512;x+=16)ctx.fillRect(x,0,2,256);ctx.globalAlpha=1;
 }
 if(kit.pattern==='chevron'){
  ctx.globalAlpha=.38;ctx.strokeStyle='#59bdf5';ctx.lineWidth=9;
  for(const x of [105,407])for(let y=30;y<260;y+=34){ctx.beginPath();ctx.moveTo(x-38,y+18);ctx.lineTo(x,y);ctx.lineTo(x+38,y+18);ctx.stroke();}
  ctx.globalAlpha=1;
 }
 if(kit.pattern==='contrast'||kit.pattern==='panel'){
  ctx.fillStyle=kit.trim;for(const x of [128,384]){
   ctx.beginPath();ctx.moveTo(x-35,0);ctx.lineTo(x+35,0);ctx.lineTo(x+19,256);ctx.lineTo(x-19,256);ctx.closePath();ctx.fill();
  }
 }
 ctx.fillStyle='rgba(0,0,0,.07)';for(const x of [124,380])ctx.fillRect(x,0,5,256);
 ctx.fillStyle='rgba(255,255,255,.05)';for(let x=3;x<512;x+=7)ctx.fillRect(x,0,1,256);
 // Fine woven cloth and folds are baked into the existing cached uniform map.
 ctx.fillStyle='rgba(12,19,24,.032)';for(let y=1;y<256;y+=4)ctx.fillRect(0,y,512,1);
 ctx.fillStyle='rgba(255,255,255,.032)';for(let y=2;y<256;y+=4)ctx.fillRect(0,y,512,1);
 for(const x of [72,178,334,440]){const fold=ctx.createLinearGradient(x-9,0,x+9,0);fold.addColorStop(0,'rgba(0,0,0,0)');fold.addColorStop(.47,'rgba(0,0,0,.055)');fold.addColorStop(.65,'rgba(255,255,255,.05)');fold.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=fold;ctx.fillRect(x-9,24,18,224);}
 // Subtle curved drape at waist and shoulders; cached once per uniform.
 for(const y of [42,196,216]){const fold=ctx.createLinearGradient(0,y-6,0,y+8);fold.addColorStop(0,'rgba(0,0,0,0)');fold.addColorStop(.48,'rgba(0,0,0,.035)');fold.addColorStop(.70,'rgba(255,255,255,.035)');fold.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=fold;ctx.fillRect(38,y-6,436,14);}
 const shade=ctx.createLinearGradient(0,0,0,256);shade.addColorStop(0,'rgba(0,0,0,.10)');shade.addColorStop(.22,'rgba(255,255,255,.07)');shade.addColorStop(1,'rgba(0,0,0,.08)');ctx.fillStyle=shade;ctx.fillRect(0,0,512,256);
 // Button placket and stitching under the chest wordmark.
 ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(252,0,8,256);
 ctx.fillStyle=kit.shirt;ctx.fillRect(254,0,4,256);
 for(let y=35;y<248;y+=38){ctx.beginPath();ctx.arc(256,y,2.6,0,2*Math.PI);ctx.fillStyle=kit.outline;ctx.fill();}
 ctx.fillStyle=kit.trim;ctx.fillRect(0,0,512,12);
 drawText(ctx,kit.wordmark,256,93,148,43,kit.letters,kit.outline,kit.font);
 if(kit.frontNumber)drawText(ctx,String(no),291,158,36,44,kit.number,kit.outline);
 // Text on both edges of the wrap, joined seamlessly on the back.
 const label=backName(name);
 for(const x of [0,512]){
  if(label)drawText(ctx,label,x,49,129,23,kit.number,kit.outline);
  drawText(ctx,String(no),x,label?132:121,115,124,kit.number,kit.outline);
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.anisotropy=2;return texture;
}
export function helmetOrCap(role){return ['batter','runner','catcher'].includes(role)?'helmet':'cap';}
export function contrast(color){const n=parseInt(color.slice(1),16);return ((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)>150?'#172033':'#ffffff';}

export function pantsTexture(kit){
 const c=document.createElement('canvas');c.width=128;c.height=32;const ctx=c.getContext('2d');ctx.fillStyle=kit.pants;ctx.fillRect(0,0,128,32);
 ctx.fillStyle=kit.stripe;for(const x of [32,96])ctx.fillRect(x,0,3,32);
 ctx.fillStyle='rgba(0,0,0,.045)';for(let y=1;y<32;y+=3)ctx.fillRect(0,y,128,1);
 ctx.fillStyle='rgba(255,255,255,.07)';for(const x of [30,94])ctx.fillRect(x,0,1,32);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

// The lettering is authored upright. This sampler works on the shipped art in
// both gameplay and the review sheet. Mirror the entire torso exactly once;
// the cap uses its own plane (already reflected by the mesh).
export function backName(v){
 const s=String(v??'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim();
 const chars=Array.from(s);return chars.length>17?chars.slice(0,8).join('')+'…'+chars.slice(-7).join(''):s;
}
function sewName(ctx,k,name,x){
 if(!name)return;
 // Keep weight in CJK at 512px; condensed Latin for long family names.
 ctx.save();ctx.translate(x,54);ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='900 23px "Arial Narrow", "Noto Sans CJK JP", "Noto Sans CJK TC", "Malgun Gothic", sans-serif';
 ctx.lineJoin='round';const w=ctx.measureText(name)?.width||128;
 ctx.scale(Math.min(1,129/Math.max(1,w)),1);ctx.lineWidth=3;ctx.strokeStyle=k.outline;
 ctx.strokeText(name,0,0);ctx.fillStyle=k.number;ctx.fillText(name,0,0);ctx.restore();
}
export function stitchTorso(ctx,image,k,no,name){
 ctx.save();ctx.translate(512,0);ctx.scale(-1,1);
 ctx.drawImage(image,0,0,512,256,0,0,512,256);
 const n=String(no??''),valid=/^[0-9]{1,3}$/.test(n);
 const number=(cx,y,max,height)=>{
  if(!valid)return;
  const w=Math.min(height*.57,max/n.length);
  for(let i=0;i<n.length;i++)ctx.drawImage(image,6+50*Number(n[i]),324,50,88,cx+(i-n.length/2)*w,y,w,height);
 };
 if(k.frontNumber)number(220,133,48,51);
 for(const x of [0,512]){sewName(ctx,k,backName(name),x);number(x,70,121,117);}
 ctx.restore();
}
function trimCache(r,reset=false){
 const cache=r.kitAtlases;if(!cache)return;
 for(const [id,e]of cache){
  // A failed read owns no GPU maps. Let the next setup retry even if a
  // player still uses the untextured fallback from the previous game.
  if(!reset&&e.refs&&e.state!=='failed')continue;
  if(!reset&&cache.size<=5&&e.state!=='failed')continue;
  e.sleeve?.map?.dispose();e.sleeve?.dispose();e.socks?.dispose();
  cache.delete(id);
 }
}
export function closeKitArt(r){
 r.kitClosed=true;r.kitEpoch=(r.kitEpoch||0)+1;trimCache(r,true);
}
function atlas(r,id){
 const map=r.kitAtlases??=new Map();let e=map.get(id);
 if(e){map.delete(id);map.set(id,e);return e;}
 const image=new Image();e={image,refs:0,state:'pending'};map.set(id,e);
 e.ready=new Promise(resolve=>{
  image.onload=()=>{e.state=image.naturalWidth===512&&image.naturalHeight===416?'ready':'failed';resolve(e.state==='ready');};
  image.onerror=()=>{e.state='failed';resolve(false);};
  image.decoding='async';image.src=new URL('./assets/match/uniforms/'+id+'.webp',import.meta.url).href;
 });
 return e;
}
export function uniformArtId(r,club,side,kit){
 const u=globalThis.NightUniforms;
 if(r.hero||r.gl?.isSoftwareRenderer||r.kitClosed||typeof Image==='undefined'||!club||club.custom||club.customModel||
    !/^(home|away)$/.test(side)||!u?.hasPreset?.(club.id)||!/^[a-z0-9-]+$/.test(club.id))return '';
 const factory=u.defaultKit(club,side);
 // Wire and local user kits are authoritative, including historical overrides.
 return Object.keys(factory).every(key=>factory[key]===kit[key])?club.id+'/'+side:'';
}
export function prepareKitArt(r,g){
 r.kitEpoch=(r.kitEpoch||0)+1;trimCache(r);
 for(const [side,club] of Object.entries(g.teams||{})){
  if(!club||club.onlineDraft||club.custom||club.customModel)continue;
  const kit=globalThis.NightUniforms?.resolvedKit?.(club,side,g.uniformKits?.[side]);
  const id=kit&&uniformArtId(r,club,side,kit);
  if(id)atlas(r,id);
 }
}
function crop(image,x,y,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
export function bindKitArt(r,p,id,k,no,name){
 if(p.kitTicket){p.kitTicket.entry.refs--;p.kitTicket=null;}
 p.kitArtApplied=null;p.kitEpoch=r.kitEpoch;
 if(p.socksMat.map){p.socksMat.map=null;p.socksMat.needsUpdate=true;}
 if(!id){trimCache(r);return;}
 const entry=atlas(r,id);entry.refs++;trimCache(r);
 const ticket=p.kitTicket={entry,epoch:r.kitEpoch};
 const apply=()=>{
  if(r.kitClosed||p.kitTicket!==ticket||r.kitEpoch!==ticket.epoch||entry.state!=='ready'||p.isMochi)return;
  const image=entry.image,t=p.torsoMat.map;
  if(!t||!p.legMat.map)return;
  if(!entry.sleeve){
   entry.sleeve=new T.MeshStandardMaterial({roughness:.92,map:crop(image,64,256,256,64)});
   entry.socks=crop(image,320,288,128,32);
  }
  if(t.userData.kitImage!==id){
   stitchTorso(t.image.getContext('2d'),image,k,no,name);t.needsUpdate=true;t.userData.kitImage=id;
  }
  const logo=p.logoCanvas.getContext('2d');logo.clearRect(0,0,64,64);logo.drawImage(image,0,256,64,64,0,0,64,64);
  p.logoTex.needsUpdate=true;
  p.legMat.map.image.getContext('2d').drawImage(image,320,256,128,32,0,0,128,32);
  p.legMat.map.needsUpdate=true;p.socksMat.map=entry.socks;
  p.socksMat.color.set(0xffffff);p.socksMat.needsUpdate=true;
  for(const arm of p.arms)arm.material=entry.sleeve;
  p.jerseyMat=entry.sleeve;p.kitArtApplied=id;
 };
 if(entry.state==='ready')apply();
 else if(entry.state==='pending')entry.ready.then(ok=>{if(ok&&p.kitTicket===ticket){apply();if(p.kitArtApplied)r.refreshKit?.();}});
}
