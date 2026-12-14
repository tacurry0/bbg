// BBG match surfaces and venue atmosphere. Only presentation reads the game;
// never write to the park, contact stream, camera, physics or replay snapshots.
import * as T from './vendor/three.module.min.js';
import {usesDayLight} from './game-lighting.js?v=398';

// [Field slots, enclosure, key x,y,z, white balance (K), sky gain, air, horizon row, base half diagonal].
// n=natural, p=pile, k=loam, c=red, b=brown, t=track, h=plate, s=bag,
// w=chalk, r=plate rubber, m=mixed grass/skin; dash=retain ink unmodified.
export const venues={
 "belluna-dome":["shrptbwb-","forest",-13,57,-8,4950,1.04,1,0,0.28991],
 "brick":["ptbwshr","open",28,51,-13,5800,1.04,1,1,0.32],
 "changwon-nc":["ntbwhsr","open",-22,51,-24,5480,1.04,0,2,0.303],
 "daegu-lions":["shrnctw","open",-28,47,-21,5750,1.01,1,3,0.28991],
 "daejeon-hanwha":["shrnbw","open",25,54,-19,5410,0.97,0,4,0.28991],
 "dome":["shrntcw","open",-17,58,-25,5710,1.03,0,5,0.28991],
 "es-con":["hsrnbbw","glass",21,52,-4,5370,1.08,1,6,0.30971],
 "gocheok":["pcwshr","closed",18,56,-20,4770,1.03,0,-1,0.285],
 "gwangju-kia":["shrnbw","open",-27,49,-17,5820,0.99,1,7,0.28991],
 "harbor":["nbcwhsr","open",-22,52,-24,5460,1.02,0,8,0.287],
 "incheon-landers":["nntcwhsr","open",28,47,-24,5810,1.01,0,9,0.303],
 "jamsil":["ntbwhsr","open",-30,49,-24,5380,1.02,0,10,0.303],
 "jingu":["pctwshr","open",24,54,-20,5290,1.0,0,11,0.27],
 "koshien":["nkkwshr","open",-32,47,-17,5610,1.01,1,12,0.27],
 "kyocera-dome":["pbwshr","closed",16,61,-11,4710,0.97,0,-1,0.285],
 "mazda":["nbtwhsrb","open",24,52,-23,5680,1.03,1,13,0.288],
 "miyagi":["ntkwhsr","open",-19,54,-27,5860,0.98,1,14,0.303],
 "nagoya-dome":["pcwshr","closed",-21,56,-17,4930,1.03,0,-1,0.285],
 "night":["shrntcw","open",-27,55,-20,5430,1.04,0,15,0.28991],
 "niigata-eco":["shrpcw","open",22,53,-24,6080,1.01,1,16,0.28991],
 "paypay-dome":["pccrshw-","closed",-16,55,-16,4850,1.02,0,-1,0.30123],
 "river":["shrnbw","open",-21,56,-23,5750,1.04,1,17,0.28991],
 "sajik":["mwhrs","open",21,48,-19,5460,1.03,1,18,0.292],
 "shimizu-ihara":["nktwhrs","open",-25,53,-18,5930,1.02,1,19,0.292],
 "sky":["hsrnbbw","open",28,48,-18,5720,1.05,1,20,0.30971],
 "suwon-kt":["ntcwhsr","open",22,47,-24,5860,0.99,0,21,0.303],
 "taipei-dome":["shrptcw","closed",17,58,-14,5010,1.01,0,-1,0.28991],
 "tokyo-dome":["hsrpccw-","closed",-19,60,-12,4790,0.99,0,-1,0.30971],
 "toyama":["ptbw-hsr","open",28,51,-23,5940,1.03,1,22,0.303],
 "yokohama":["shrpctw","open",-29,49,-21,5520,0.99,0,23,0.28991],
 "zozo-marine":["pcwshr-","open",-31,51,-14,6080,1.03,0,24,0.30264],

};
const channels='npkcbthsrwm';
const cache=new WeakMap(), signed=new WeakMap();
const END=160;
let textureSeed=92176;
const artId=()=>{textureSeed=(Math.imul(textureSeed,1664525)+1013904223)>>>0;return textureSeed/4294967296};
function materialAsset(create){
 // Generating Three UUIDs must not advance a seeded match's RNG.
 const old=Math.random;Math.random=artId;try{return create();}finally{Math.random=old;}
}
function load(state,kind,file,width,height){
 if(state[kind])return state[kind].promise;
 const entry=state[kind]={},image=new Image();
 image.decoding='async';image.src=new URL('./assets/atmosphere/'+file,import.meta.url).href;
 entry.promise=image.decode().then(()=>{
  if(state[kind]!==entry||image.naturalWidth!==width||image.naturalHeight!==height)return null;
  return materialAsset(()=>{
   const texture=new T.Texture(image);texture.name='BBG '+kind;texture.flipY=false;
   if(kind==='sky'||kind==='range'){texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.colorSpace=T.SRGBColorSpace;}
   if(kind==='fx'){
    texture.colorSpace=T.SRGBColorSpace;
    entry.slide=texture.clone();entry.slide.repeat.set(1/3,1/2);entry.slide.offset.set(2/3,1/2);entry.slide.needsUpdate=true;
   }
   texture.needsUpdate=true;return entry.texture=texture;
  });
 }).catch(()=>{if(state[kind]===entry)state[kind]=null;return null;});
 return entry.promise;
}
function eligible(g){return !!(g?.regularPlay||g?.mode==='pennant')&&!g.realBoard&&!g.derby&&!g.variety;}
function activeShell(r){return r.scene.children.find(o=>o.parkId===r.parkKey&&o.visible);}
export function startAtmosphere(r,g){
 const id=g?.park?.id,p=venues[id];
 if(!eligible(g)||!p||g.park.custom||r.gl.isSoftwareRenderer||typeof Image==='undefined')return null;
 let st=cache.get(r);if(!st){st={};cache.set(r,st);}
 const open=p[1]!=='closed';
 const jobs=[load(st,'grain','granules.png',1024,512),load(st,'fx','contact.png',384,256)];
 if(open)jobs.push(load(st,'sky','daylight.webp',768,1920),load(st,'range','horizons.png',640,1200));
 return Promise.all(jobs);
}
// Query the actual visible triangles at a sole, not a park-wide constant.
// The GLB's -Z becomes +Z in game coordinates. No collision/marker data are
// changed. Index just the relief (mound, base, chalk, etc.) once per park.
export function reliefFloor(meshes){
 const cells=new Map(),cell=(x,z)=>Math.floor(x*.5)+Math.floor(z*.5)*512;
 for(const mesh of meshes){
  const g=mesh.geometry,p=g?.attributes?.position,i=g?.index;
  if(!p||!i)continue;
  for(let n=0;n<i.count;n+=3){
   const a=i.getX(n),b=i.getX(n+1),c=i.getX(n+2);
   const y=p.getY(a),j=p.getY(b),k=p.getY(c),high=Math.max(y,j,k);
   if(!(high>0&&high<.52))continue;
   const x=p.getX(a),z=-p.getZ(a),bx=p.getX(b),bz=-p.getZ(b),cx=p.getX(c),cz=-p.getZ(c);
   const dx=bx-x,dz=bz-z,ex=cx-x,ez=cz-z,det=dx*ez-dz*ex;
   if(Math.abs(det)<1e-10)continue;
   const loX=Math.min(x,bx,cx),hiX=Math.max(x,bx,cx),loZ=Math.min(z,bz,cz),hiZ=Math.max(z,bz,cz);
   if(!(loX>=-190&&loZ>=-80&&hiX<=190&&hiZ<=180))continue;
   const tri={x,z,y,u:ez/det,v:-ex/det,w:-dz/det,t:dx/det,j:j-y,k:k-y,high};
   for(let row=Math.floor(loZ*.5);row<=Math.floor(hiZ*.5);row++)
    for(let col=Math.floor(loX*.5);col<=Math.floor(hiX*.5);col++){
     const key=col+row*512;
     if(!cells.has(key))cells.set(key,[]);
     cells.get(key).push(tri);
    }
  }
 }
 return function floor(x,z){
  const here=cells.get(cell(x,z));let h=0;
  if(here)for(const tri of here){
   if(tri.high<=h)continue;
   const dx=x-tri.x,dz=z-tri.z,u=tri.u*dx+tri.v*dz,v=tri.w*dx+tri.t*dz;
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)h=Math.max(h,tri.y+u*tri.j+v*tri.k);
  }
  return h;
 };
}
export async function attachAtmosphere(r,g,job,serial){
 if(!job||r._prepareWarmSerial!==serial)return;
 // Prefer a clean fallback to decoding or compiling for the first time mid-pitch.
 let timer;const ready=await Promise.race([job,new Promise(done=>{timer=setTimeout(()=>done(null),END);})]);clearTimeout(timer);
 if(r._prepareWarmSerial!==serial||r.parkKey!==g.park.id)return;
 const model=activeShell(r),p=venues[r.parkKey],st=cache.get(r);
 if(!model||!p||!st)return;
 const [grain,fx,sky,range]=ready||[st.grain?.texture,st.fx?.texture,p[1]!=='closed'&&st.sky?.texture,st.range?.texture];
 const field=model.getObjectByName('Field')?.children;
 if(!field||p[0].length!==field.length){r.canvas.dataset.atmosphere='layout-fallback';return;}
 let a=signed.get(model);
 if(!a){a={live:{value:1},id:r.parkKey,p,wet:{value:0},night:{value:0},cover:{value:0},lamps:[],rooms:[],haze:{value:0},hasSky:false,hasGrain:false};signed.set(model,a);}
 a.floor??=reliefFloor(field);
 if(grain&&!a.hasGrain){
  for(const [i,mesh] of field.entries()){
   const channel=channels.indexOf(p[0][i]);
   if(channel>=0)surfaceShader(mesh.material,a,grain,channel,p[9]);
  }
  a.hasGrain=true;
 }
 if(fx&&!st.dust)installFX(r,st,fx);
 a.fx=fx&&st.fx;
 if(sky){skyShader(r,st,sky,range);a.hasSky=true;a.range=!!range;}
 if(!a.dressed)dress(model,a);
 st.active=a;a.live.value=1;
 r.canvas.dataset.atmosphere=[a.hasGrain?'grain':'fallback',a.fx?'fx':'fallback',a.hasSky?(a.range?'horizon':'sky'):p[1]==='closed'?'interior':'fallback'].join('/');
}
function installFX(r,st,fx){
 const mesh=r.vfx?.dustMesh,m=mesh?.material;if(!m)return;
 if(!mesh.instanceColor)mesh.instanceColor=materialAsset(()=>new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3));
 st.dust={original:m.map,wet:{value:0},use:{value:0}};const d=st.dust;
 m.onBeforeCompile=s=>{
  s.uniforms.uContact={value:fx};s.uniforms.uWeather=d.wet;s.uniforms.uUseFX=d.use;
  s.vertexShader='varying vec2 vContact;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vContact=vec2(0.);
    #if defined(USE_INSTANCING) && defined(USE_INSTANCING_COLOR)
    vContact=vec2(instanceColor.g>instanceColor.r?2.:step(.48,length(instanceMatrix[0].xyz)),0.);
    #endif`);
  s.fragmentShader='varying vec2 vContact; uniform sampler2D uContact; uniform float uWeather,uUseFX;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    if (uUseFX>.5){
     vec2 cell=uWeather>.12?vec2(1.,1.):vContact;
     diffuseColor*=texture2D(uContact,(vMapUv*vec2(.976,-.976)+vec2(.012,.988)+cell)/vec2(3.,2.));
    }else{
     #include <map_fragment>
    }`);
 };
 m.customProgramCacheKey=()=>'bbg-contact';m.needsUpdate=true;
}
function inject(m,key,extra,head,code,rough=''){
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,extra);
  s.vertexShader='varying vec3 vGround;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vGround=(modelMatrix*vec4(transformed,1.)).xyz*vec3(1.,1.,-1.);`);
  s.fragmentShader='varying vec3 vGround; uniform float uLook;\n'+head+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat soilGloss=.0; if (uLook>.5){\n'+code+'\n}').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough);
 };
 m.customProgramCacheKey=()=>key;m.needsUpdate=true;
}
function surfaceShader(m,a,texture,kind,bag){
 // Alternating mower passes are anchored in stadium metres, not UV space.
 const cut=season(a.id),angle=(cut%7-3)*.175,period=5.8+cut%5;
 const mow=new T.Vector3(Math.cos(angle),Math.sin(angle),Math.PI/period);
 inject(m,'bbg-field-v2',{uMow:{value:mow},uLook:a.live,uGrain:{value:texture},uKind:{value:kind},uFieldWet:a.wet,uBag:{value:bag},uShade:a.cover},`
 uniform sampler2D uGrain;
 uniform vec3 uMow;
 uniform float uKind,uFieldWet,uBag,uShade;
 vec2 groundCell(float i){return vec2(mod(i,4.),floor(i*.25))*vec2(.25,.5);}
 // Tile gutters prevent adjacent tiles bleeding into the footprint at seams.
 vec3 grain(float i,vec2 st){
  vec2 k=vec2(.234375,.46875);
  return textureGrad(uGrain,groundCell(i)+(fract(st)+.03333333)*k,dFdx(st)*k,dFdy(st)*k).rgb;
 }
 float bagDist(vec2 p){
  vec2 q=p.y>29.1?p-vec2(0.,38.8):vec2(abs(p.x),p.y)-vec2(19.4);
  return abs(q.x)+abs(q.y);
 }`,`
 vec2 p=vGround.xz;
 float F=uKind;
 if(F>9.5)F=diffuseColor.g>diffuseColor.r*.86?0.:4.;
 if(F>=2.&&F<5.&&length(p)>67.)F=5.;
 if(F<5.5){
  float earth=step(1.5,F)*step(F,4.5);
  vec2 st=p*(F<1.5?.56:.81);
  vec3 tiny=grain(F,st)-.5;
  vec3 broad=grain(F,p*(F<1.5?.024:.061))-.5;
  float subpixel=max(length(dFdx(st)),length(dFdy(st)));
  float fade=1.-smoothstep(.01,.075,subpixel);
  float dirt=earth*step(vGround.y,.42);
  if(F==2.)diffuseColor.rgb*=vec3(.86,.89,.92);
  float sheen=clamp(.53+broad.b*1.44+tiny.b*fade*.48,0.,1.);
  float light=1.+tiny.r*.70*fade+broad.g*.50;
  float shade=1.-uShade*smoothstep(47.,92.,length(p-vec2(0.,48.)));
  if(F<1.5){
   vec2 run=vec2(dot(p,uMow.xy),dot(p,vec2(-uMow.y,uMow.x)))*uMow.z;
   vec2 aa=1.-smoothstep(vec2(.18),vec2(1.6),fwidth(run));
   vec2 nap=smoothstep(vec2(-.36),vec2(.36),sin(run))*2.-1.;
   // Deep pile is groomed in one direction, grass in crossing passes.
   float stripe=dot(nap*aa,F<.5?vec2(.105,.061):vec2(.061,.012));
   float stripeLight=1.+stripe*(1.-uFieldWet*.42);
   diffuseColor.rgb*=vec3(.79,.89,.84)*stripeLight;
   light+=fade*tiny.g*.34;
   soilGloss=.08*sheen;
  }else if(dirt>.5){
   vec2 local=p-vec2(0.,p.y>9.?17.72:0.);
   float crest=smoothstep(.026,.205,vGround.y);
   float toe=length((p-vec2(.0,17.1))*vec2(1.58,.74));
   light+=.12*crest-.145*(1.-smoothstep(.16,.70,toe))+.25*broad.r;
   diffuseColor.rgb*=vec3(.91,.87,.84);
   if(max(abs(local.x),abs(local.y))<2.4){
    vec3 wear=grain(p.y>9.?7.:6.,local/4.8+.5);
    light+=wear.g*.74-wear.r*.54;
    diffuseColor.rgb+=vec3(.30,.28,.24)*wear.b;
   }
  }
  light*=.66+.34*smoothstep(.0,.16,bagDist(p)-uBag);
  diffuseColor.rgb*=max(.3,light)*shade*(1.-uFieldWet*(.09+earth*.13+sheen*(.09+dirt*.22)));
  soilGloss+=uFieldWet*(.155+.20*sheen+.15*earth);
 }else{
  float wear=grain(4.,p*1.86).r-.5;
  float detail=1.-smoothstep(.004,.021,max(length(dFdx(p)),length(dFdy(p))));
  if(F<6.5){
   // Home has its point at the origin, not its centre.
   float rim=min(min(.216-abs(p.x),.432-p.y),(p.y-abs(p.x))*.7071);
   float scratch=pow(abs(sin(p.y*242.+p.x*316.+wear*2.)),22.)*detail;
   diffuseColor.rgb*=vec3(.093+.91*smoothstep(.009,.016,rim))*(.97-.23*scratch+wear*.31);
  }else if(F<7.5){
   float d=uBag-bagDist(p);
   float seam=1.-smoothstep(.003,.010,abs(d-.052));
   float thread=step(.48,fract((p.x*45.+p.y*2.)))*detail;
   float heft=.86+.14*smoothstep(.0,.094,d)-seam*(.38-.33*thread)-.24*(1.-smoothstep(.02,.09,vGround.y));
   diffuseColor.rgb*=vec3(heft+wear*.28,heft+wear*.31,heft*.98+wear*.32);
  }else if(F<8.5){
   diffuseColor.rgb*=.94+wear*.34;
  }else{
   float chip=smoothstep(.045,.23,-wear)*detail;
   float chalkEdge=smoothstep(.028,.052,abs(abs(p.x)-p.y)*.7071);
   chip=max(chip,step(4.,p.y)*.46*chalkEdge*detail);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.082,.05),.82*chip);
  }
 }`,`
 roughnessFactor=max(.44,roughnessFactor-soilGloss);`);
}
function skyShader(r,st,texture,range){
 if(st.panorama&&range)r.sky.material.uniforms.uDistrict.value=range;
 if(st.panorama||!r.sky)return;
 const m=r.sky.material,control=st.panorama={value:new T.Vector4(-1,0,0,0)};
 m.uniforms.uDistrict={value:range||null};m.uniforms.uStreet={value:new T.Vector2(-1,0)};m.uniforms.uRibbon={value:texture};m.uniforms.uSkyPair=control;
 m.fragmentShader=m.fragmentShader.replace(/void main\(\)\s*\{/, `
 uniform sampler2D uRibbon, uDistrict;
 uniform vec2 uStreet;
 uniform vec4 uSkyPair;
 vec3 skyBand(vec2 uv,float row){
   return texture2D(uRibbon,vec2((.5+uv.x*767.)/768.,(.5+uv.y*191.+row*192.)/1920.)).rgb;
 }
 void main(){
  if(uSkyPair.x>=0.){
   vec3 d=normalize(vDir);
   vec2 panel=vec2(.5+atan(d.x,d.z)/6.28318530718,asin(clamp(d.y,0.,1.))*.63661977236);
   vec3 sky=skyBand(panel,uSkyPair.x);
   if(uSkyPair.z>.0)sky=mix(sky,skyBand(panel,uSkyPair.y),uSkyPair.z);
   // Project a transparent far silhouette from the same home reference as
   // the profiles. The near field remains the original parallax geometry.
   vec3 farPoint=vDir+vec3(.0,-3.6,63.8);
   float elevation=atan(farPoint.y,length(farPoint.xz))*2.86478897565;
   if(uStreet.x>=0.&&elevation<1.){
    float along=.5+atan(farPoint.x,farPoint.z)/6.28318530718;
    vec2 coord=vec2((.5+along*639.)/640.,(uStreet.x*48.+.5+max(.0,elevation)*47.)/1200.);
    vec4 fac=texture2D(uDistrict,coord);
    vec3 wall=fac.rgb*mix(vec3(1.),vec3(.12,.18,.31),uStreet.y);
    wall+=vec3(.31,.19,.085)*uStreet.y*smoothstep(.80,.98,fac.a);
    sky=mix(sky,wall,min(fac.a,.73));
   }
   gl_FragColor=vec4(sky*(1.-uSkyPair.w),1.);
   #include <colorspace_fragment>
   return;
  }
 `);
 m.needsUpdate=true;
}
function dress(model,a){
 // Re-light the actual surfaces; never add a second horizon over a closed dome.
 const lit=(group)=>model.getObjectByName(group)?.children||[];
 for(const mesh of lit('Lights'))if(/bank|flood|led |fixture|reflector|lamp|luminaire|optics|optical|spots|sports light|aiming array/i.test(mesh.name)&&!/steel|frame|support|mast|housing/i.test(mesh.name)){
   const m=mesh.material;
   a.lamps.push({m,emission:m.emissive.clone(),power:m.emissiveIntensity});
 }
 for(const mesh of lit('Roof')){
  if(/sign|letter|ink|press|truss|glazing/i.test(mesh.name))continue;
  const m=mesh.material;
  a.rooms.push({m,color:m.color.clone()});
 }
 if(a.p[1]!=='open'){
  for(const mesh of lit('Stands')){
   if(!/aisle|concrete|foyer|reveal|loggia|gallery|glazing|terrace|structure/i.test(mesh.name))continue;
   inject(mesh.material,'bbg-gallery',{uLook:a.live,uLamps:a.night},'uniform float uLamps;',`
     float coverFace=1.-abs(normalize(vNormal).y);
     float penumbra=smoothstep(5.,26.,vGround.y);
     diffuseColor.rgb*=1.-coverFace*penumbra*(.12+.07*uLamps);
     diffuseColor.rgb+=uLamps*penumbra*(1.-coverFace)*vec3(.021,.016,.01);
    `);
  }
 }
 for(const mesh of lit('Backdrop')){
  // Only verified facade materials receive individual lit windows.
  const facade= /window|balcon|estate|town facade|glass skyline|mall cladding|residential|glass lift/i.test(mesh.name);
  inject(mesh.material,'bbg-depth-1',{uLook:a.live,uAir:a.haze,uAfterDark:a.night,uGlass:{value:Number(facade)}},`
   uniform float uAir,uAfterDark,uGlass;`,`
   float farSky=smoothstep(95.,235.,length(vGround.xz-vec2(.0,48.)));
   vec3 veil=mix(vec3(.38,.51,.63),vec3(.022,.046,.094),uAfterDark);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.48*uAfterDark),veil,uAir*farSky);
   if(uGlass>.5&&uAfterDark>.0&&vGround.y>2.){
    vec2 grid=vec2((vGround.x+vGround.z*.81)*.31,vGround.y*.28);
    vec2 q=abs(fract(grid)-.5);
    float row=fract(dot(floor(grid),vec2(.179,.367)));
    float pane=(1.-smoothstep(.25,.42,q.x))*(1.-smoothstep(.12,.27,q.y));
    diffuseColor.rgb+=uAfterDark*step(.65,row)*pane*vec3(.42,.29,.105);
   }`);
 }
 a.dressed=true;
}
function season(seed){let n=121;for(const s of String(seed))n=(n*31+s.charCodeAt(0))>>>0;return n;}
export function skySelection(id,day,weather,dusk,seed,evening){
 const night=venues[id]?.[7]===1?8:7;
 if(evening){
  const t=Math.max(0,Math.min(1,dusk))*3;
  return [4+Math.min(2,Math.floor(t)),t>=2?night:5+Math.floor(t),t>=3?1:t-Math.floor(t),0];
 }
 if(!day)return [night,night,0,weather==='rain'?.40:weather==='cloudy'?.18:0];
 const n=season(seed);
 return [weather==='rain'?3:weather==='cloudy'?2:n%7===1?9:n%3===1?1:0,0,0,0];
}
function applyShading(r,a,g){
 const p=a.p,mode=r.lightingMode,base=r.weatherLightBase,inside=p[1]==='closed',covered=p[1]!=='open';
 const evening=mode==='auto'&&(a.id==='night'||a.id==='harbor')&&g.weather!=='rain';
 const day=mode==='day'||(mode==='auto'&&(usesDayLight(g.park)||covered||evening));
 const wet=covered?0:Math.min(1,globalThis.NightGame.rainLevel(g)/3),dusk=evening?r.sky?.material.uniforms.uDusk?.value||0:0;
 const night=day?dusk:1;
 a.wet.value=wet;a.night.value=night;
 a.cover.value=(inside?.115:covered?.16:.07)*(1.-.46*wet);
 a.haze.value=(g.weather==='rain'?.4:g.weather==='cloudy'?.28:.16)*(1.-.34*night);
 if(a.hasSky){
  r.sky.visible=true;
  const pair=cache.get(r).panorama.value;
  r.sky.material.uniforms.uStreet.value.set(a.range?p[8]:-1,night);
  if(a.seed!==g.conditionSeed||a.mode!==mode||a.weather!==g.weather||a.dusk!==dusk){
    pair.set(...skySelection(a.id,day,g.weather,dusk,g.conditionSeed,evening));
    a.seed=g.conditionSeed;a.mode=mode;a.weather=g.weather;a.dusk=dusk;
  }
 }
 r.matchContactStrength=(inside?.9:covered?.94:1.02)-wet*.14-night*.065;
 const balance=Math.min(1,Math.max(-1,(p[5]-5550)/1700));
 if(base&&!evening){
  r.keyLight.intensity=base.key*(1.-a.cover.value*.28);
  r.skyLight.intensity=base.sky*p[6];
  r.keyLight.color.copy(base.keyColor);
  r.keyLight.color.r*=1.-balance*.049;
  r.keyLight.color.b*=1.+balance*.057;
 }
 // Use one direction in world space even when followPlay moves the shadow
 // frustum. Re-derive from immutable weather values, never last frame's tint.
 const cloud=covered?0:g.weather==='rain'?1:g.weather==='cloudy'?.76:0;
 const sun=covered?0:(1.-cloud)*(1.-night),lamp=covered?0:night;
 const sunset=evening?sun*(.81+.19*Math.sin(dusk*Math.PI)):0;
 r.spectatorShade=inside?.32:covered?.30:.12+.37*lamp+.14*cloud;
 if(base&&r.fillLight&&r.rimLight){
  const fill=r.fillLight,rim=r.rimLight;
  r.skyLight.intensity*=inside?1.09:covered?1.05:.88+.22*cloud-.06*lamp;
  r.keyLight.intensity*=covered?.81:1.04-.37*cloud+.08*sun;
  r.keyLight.color.g*=1.-.18*sunset;r.keyLight.color.b*=1.-.38*sunset;
  fill.color.setHex(inside?0xdceaff:covered?0xcfe9ff:0xb3d5ff);
  fill.position.set(-p[2],covered?34:21,42);
  fill.intensity=covered?1.26:.86+.25*cloud-.22*lamp;
  rim.position.set(-p[2]*1.55,covered?47:22,68);
  rim.intensity=covered?1.06:.68+1.21*lamp+.33*sunset;
  rim.color.setHex(covered?0xe3efff:lamp>.0?0xbadaff:0xd0edff);
 }
 const key=r.keyLight;
 key.position.set(p[2]*(1.+sun*.25+sunset*.38),p[3]+night*5+cloud*9-sunset*14,p[4]*(1.+sun*.15));
 if(key.target?.position)key.position.add(key.target.position);
 for(const {m,emission,power} of a.lamps){
  m.emissive.copy(emission);
  const amount=(covered?.105:.014)+night*.13+wet*.043;
  m.emissive.r+=amount*(1.-balance*.22);m.emissive.g+=amount;m.emissive.b+=amount*(1.+balance*.3);
  m.emissiveIntensity=power*(.88+night*.16);
 }
 for(const {m,color} of a.rooms)m.color.copy(color).multiplyScalar((inside?.95:.93)-night*.06+wet*.03);
}
export function updateAtmosphere(r,g){
 const st=cache.get(r);if(!st)return;
 const a=st.active,enabled=a&&eligible(g)&&!g?.park?.custom&&a.id===r.parkKey&&r.canvas.dataset.parkModel===a.id+'-real';
 if(st.dust){st.dust.use.value=enabled&&a.fx?1:0;}
 if(!enabled){
  if(st.panorama)st.panorama.value.x=-1;
  if(a?.live.value)clearLook(r,st,a);
  if(a&&a.id!==r.parkKey){st.active=null;delete r.canvas.dataset.atmosphere;r.keyLight.position.set(-27,55,-20);}
  return;
 }
 if(!a.hasSky&&st.panorama)st.panorama.value.x=-1;
 a.live.value=1;r.matchFloor=a.floor;applyShading(r,a,g);
 if(st.dust)st.dust.wet.value=a.wet.value;
 r.matchRainSprite=a.fx&&a.wet.value>0?a.fx.texture.image:null;
 if(a.fx&&r.life?.markMats&&st.slides!==r.life.markMats){
  st.originals={};
  for(const key of ['slide/dirt','slide/grass','slide/artificial'])if(r.life.markMats[key]){
    st.originals[key]=r.life.markMats[key].map;r.life.markMats[key].map=a.fx.slide;
  }
  st.slides=r.life.markMats;
 }
}

function clearLook(r,st,a){
 r.matchFloor=null;r.spectatorShade=0;
 a.live.value=0;a.wet.value=0;a.mode=null;r.matchContactStrength=1;r.matchRainSprite=null;
 if(st.panorama)st.panorama.value.x=-1;
 if(st.dust)st.dust.use.value=0;
 if(st.slides)for(const key in st.originals)st.slides[key].map=st.originals[key];
 st.slides=null;
 for(const {m,emission,power} of a.lamps){m.emissive.copy(emission);m.emissiveIntensity=power;}
 for(const {m,color} of a.rooms)m.color.copy(color);
 const base=r.weatherLightBase;
 r.keyLight.position.set(-27,55,-20);
 if(r.fillLight){r.fillLight.position.set(32,30,55);r.fillLight.color.setHex(0xbadfff);r.fillLight.intensity=1.18;}
 if(base&&r.rimLight){r.rimLight.position.set(0,32,96);r.rimLight.intensity=base.rim;if(base.rimColor)r.rimLight.color.copy(base.rimColor);}
 if(base){r.keyLight.intensity=base.key;r.skyLight.intensity=base.sky;r.keyLight.color.copy(base.keyColor);}
}
export function retireAtmosphere(r){
 const st=cache.get(r);if(!st?.active)return;
 clearLook(r,st,st.active);st.active=null;
 // The four bounded texture sheets belong to this renderer, not each park.
 // A pending request may populate only the shared cache, never an old model.
 delete r.canvas.dataset.atmosphere;
}
