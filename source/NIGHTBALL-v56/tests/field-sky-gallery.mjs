// Decoder + production shader integration test, intentionally without HUD or actors.
// Usage: FIELD_OUT=work/sky-assets node tests/field-sky-gallery.mjs
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.env.BBG_DIST||fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(process.env.FIELD_OUT||'work/sky-assets'),mime={'.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary'};
const requests=[],errors=[],rows=[];
const server=createServer(async(req,res)=>{const pn=new URL(req.url,'http://local').pathname;
 if(pn==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<canvas></canvas>');}
 requests.push(pn);const f=resolve(root,'.'+pn);if(!f.startsWith(root+sep))return res.writeHead(403).end();
 try{const b=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={width:420,height:210,browser:browser.version(),type:'WebGL (SwiftShader), actual decoded BBG models and new style shaders in isolation; no game HUD, actors, scores, postprocessing or users.',rows,errors};
try{
 const page=await browser.newPage({viewport:{width:420,height:210},serviceWorkers:'block'});page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text().slice(0,1300));}});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{timeout:120000});
 const keys=await page.evaluate(async()=>{
   const T=await import('/vendor/three.module.min.js'),api=await import('/match-atmosphere.js'),{decodeTokyoDome}=await import('/tokyo-model.js'),{createSkyMaterial}=await import('/stadium-fx.js');
   const canvas=document.querySelector('canvas'),gl=new T.WebGLRenderer({canvas,antialias:false}),scene=new T.Scene(),camera=new T.PerspectiveCamera(57,2,.8,750);gl.setSize(420,210);gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.1;
   const sky=new T.Mesh(new T.SphereGeometry(295,32,20),createSkyMaterial()),keyLight=new T.DirectionalLight(0xffedcb,3.48),skyLight=new T.HemisphereLight(0xd7e9ff,0x4d6b47,2.25);
   sky.position.z=55;sky.renderOrder=-100;scene.scale.z=-1;scene.background=new T.Color(0xa3b9d5);scene.fog=new T.FogExp2(0x94abc0,.0018);scene.add(sky,skyLight,keyLight,keyLight.target);
   const rim=new T.DirectionalLight(0xbadfff,1.18);rim.position.set(32,30,55);scene.add(rim);
   globalThis.NightGame={rainLevel:g=>g.weather==='rain'?2:0};
   globalThis.env={T,api,decodeTokyoDome,r:{sky,canvas,gl,scene,camera,keyLight,skyLight,_prepareWarmSerial:0}};
   return Object.keys(api.venues);
 });
 const schedule=(process.env.FIELD_LIST||keys.join(',')).split(',');
 for(const [index,id] of schedule.entries()){
  const item=await page.evaluate(async({id,index})=>{
   const {T,api,decodeTokyoDome,r}=env,{scene,gl,sky,camera,canvas}=r;
   const p=api.venues[id],indoor=p[1]==='closed',evening=['night','harbor'].includes(id),mode=evening?'auto':['jingu','jamsil','incheon-landers','shimizu-ihara','taipei-dome','tokyo-dome','niigata-eco'].includes(id)?'night':'day';
   const night=mode==='night',weather=['suwon-kt','river'].includes(id)?'rain':['daegu-lions','yokohama'].includes(id)?'cloudy':'clear';
   const g={park:{id},regularPlay:true,conditionSeed:'gallery'+index,weather};
   const serial=++r._prepareWarmSerial;r.parkKey=id;r.lightingMode=mode;
   const job=api.startAtmosphere(r,g);
   const raw=await (await fetch('/assets/3d/'+id+'-real.glb')).arrayBuffer();
   const model=await decodeTokyoDome(raw,1);model.scale.z=-1;model.parkId=id;scene.add(model);canvas.dataset.parkModel=id+'-real';
   sky.visible=!indoor;sky.material.uniforms.uDusk.value=id==='night'?.45:id==='harbor'?.74:0;
   r.weatherLightBase={key:night?3.68:3.48,sky:night?1.17:2.25,keyColor:new T.Color(night?0xf1f4ff:0xffedcb)};
   r.skyLight.color.setHex(night?0xa7c4ec:0xd7e9ff);r.keyLight.color.copy(r.weatherLightBase.keyColor);r.keyLight.intensity=r.weatherLightBase.key;r.skyLight.intensity=r.weatherLightBase.sky;
   await job;await api.attachAtmosphere(r,g,job,serial);api.updateAtmosphere(r,g);
   const signature=canvas.dataset.atmosphere,expected='grain/fx/'+(indoor?'interior':'horizon');
   const field=model.getObjectByName('Field').children;
   const fieldSlots=field.map(m=>m.material.customProgramCacheKey()==='bbg-field-v1'?'applied':'reserve');
   const registered=fieldSlots.every((s,j)=>(s==='reserve')===(p[0][j]==='-'));
   camera.position.set(.01,13,19);camera.lookAt(0,9,-75);camera.updateMatrixWorld();gl.render(scene,camera);
   const image=canvas.toDataURL('image/png').split(',')[1];
   const report={id,mode,weather,signature,expected,indoor,sky:sky.visible,uv:sky.material.uniforms.uSkyPair?.value?.toArray(),registered,fieldSlots,draw:{...gl.info.render},loaded:{...gl.info.memory}};
   scene.remove(model);model.traverse(m=>{if(!m.isMesh)return;for(const t of Object.values(m.material))if(t?.isTexture)t.dispose();m.material.dispose();m.geometry.dispose();});
   return {...report,afterDispose:{...gl.info.memory},image};
  },{id,index});
  const pixels=Buffer.from(item.image,'base64');delete item.image;rows.push(item);
  await writeFile(resolve(out,id+'.png'),pixels);await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
  console.log(id,item.signature,item.afterDispose,pixels.length);
  assert.equal(item.signature,item.expected);assert(item.registered);assert.equal(item.sky,!item.indoor);assert(pixels.length>6000);
  assert.deepEqual(errors,[]);
 }
}finally{
 report.assets=requests.filter(p=>p.includes('/assets/atmosphere/'));await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();server.close();
}
