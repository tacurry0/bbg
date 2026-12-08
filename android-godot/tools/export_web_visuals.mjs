// Build-only migration: export the ACTUAL pinned Web v323 geometry to offline
// native assets. Three r170 is used only as the exporter, never in the APK.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const dist=resolve(process.argv[2]),out=resolve(process.argv[3]);
const dependencies=resolve(dirname(fileURLToPath(import.meta.url)),'node_modules/three');
const parkIds=["night","tokyo-dome","brick","sky","harbor","dome","river","taipei-dome","toyama","school-yard-river","school-yard-campus","school-district-east","school-district-west","yokohama","koshien","mazda","nagoya-dome","jingu","paypay-dome","es-con","miyagi","zozo-marine","kyocera-dome","belluna-dome","niigata-eco","shimizu-ihara","gwangju-kia","daegu-lions","jamsil","suwon-kt","incheon-landers","sajik","daejeon-hanwha","changwon-nc","gocheok","custom-mochinyami-face","custom-mochinyami-lions","custom-miichan-face","custom-miichan-logos","custom-momonga-face","custom-momonga-logos","custom-yosistamp-face","custom-yosistamp-logos"];
const kinds=['momonga','mochi','mochi-lion','mie','yosi-rabbit','yosi-bear','yosi-cat','yosi-pig','yosi-dog','yosi-chick'];
const part=process.argv[4]||"all";
const selectedKinds=["all","mascots","parity","parity-quick","parity-extended"].includes(part)?kinds:[];
const selectedParks=part==="all"?parkIds:part==="parity"?["night","tokyo-dome"]:["parity-quick","ui-compare"].includes(part)?["night"]:part==="parity-extended"?parkIds.filter(id=>id==="night"||id.startsWith("custom-")):part.startsWith("parks-")?parkIds.filter((_,i)=>i%4===Number(part.slice(6))):[];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg'};
await mkdir(resolve(out,'parks'),{recursive:true});
await mkdir(resolve(out,'mascots'),{recursive:true});
const server=createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  const pathname=decodeURIComponent(u.pathname);
  const vendor=pathname.startsWith('/__three/');
  const dir=vendor?dependencies:dist;
  const name=vendor?'/'+pathname.slice(9):pathname==='/'?'/index.html':pathname;
  const path=resolve(dir,'.'+name);
  if(!path.startsWith(dir+sep)){res.writeHead(403).end();return;}
  try {
    let data=await readFile(path);
    if(path===resolve(dist,'index.html')){
      // The Web game remains untouched. This separate build page loads the
      // real classic data modules, but has no running game/app/service worker.
      data=Buffer.from(data.toString().replace(/<head[^>]*>/i,m=>m+'<script type="importmap">{"imports":{"three":"/vendor/three.module.min.js","three/webgpu":"/__three/build/three.webgpu.js","three/tsl":"/__three/build/three.webgpu.js"}}</script>'));
    }
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(data);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
let browser;
const report={web:'496de56e013247e0a0bbe33febdc9d37eab91d0f',parks:[],mascots:[]};
try {
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
  const page=await browser.newPage({viewport:{width:480,height:540},deviceScaleFactor:1,serviceWorkers:'block'});
  page.setDefaultTimeout(180000);
  page.on('pageerror',e=>console.error('Web source page:',e.message));
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==url)return route.abort();
    if(u.pathname==='/app.js'||u.pathname==='/pwa-update.js')return route.fulfill({contentType:'text/javascript',body:''});
    return route.continue();
  });
  await page.goto(url+'/',{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>!!window.NightGame&&!!window.NightTeams&&!!window.NightStadium);
  await page.evaluate(async()=>{
    const T=await import('/vendor/three.module.min.js');
    const {StadiumRenderer,UniformPreview}=await import('/stadium3d.js?v=323');
    const {styleMochi,mochiExpression}=await import('/mochi-model.js?v=308');
    const {GLTFExporter}=await import('/__three/examples/jsm/exporters/GLTFExporter.js');
    const {mergeGeometries}=await import('/__three/examples/jsm/utils/BufferGeometryUtils.js');
    const state={T,StadiumRenderer,UniformPreview,styleMochi,mochiExpression,GLTFExporter,mergeGeometries};
    let seed=323;
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const makeCanvas=()=>{
      const host=document.createElement('div');host.style.cssText='position:fixed;top:0;left:0;width:480px;height:540px;z-index:2147483647';
      const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:480px;height:540px';
      host.append(canvas);document.body.append(host);return canvas;
    };
    state.base64=bytes=>{
      let s='';for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
      return btoa(s);
    };
    // Preserve normals, winding and texture mappings from the original source.
    state.exportGLB=async(group,size)=>{
      const buffer=await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:true,maxTextureSize:size,trs:false});
      if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<1000)throw Error('Empty GLB export');
      return state.base64(new Uint8Array(buffer));
    };
    state.materials=new Map();
    state.cleanMaterial=(m,name='',instanceColors=false)=>{
      const key=m.uuid+':'+name+':'+instanceColors;
      if(state.materials.has(key))return state.materials.get(key);
      let mat=m.clone();
      if(instanceColors)mat.vertexColors=true;
      // GLTF does not represent back-side-only materials. Reverse winding
      // in the geometry below, and keep the existing ink color.
      if(mat.side===T.BackSide)mat.side=T.FrontSide;
      mat.name=name||m.name||'WebMaterial';
      if(mat.map&&!mat.map.image)mat.map=null;
      mat.onBeforeCompile=()=>{};
      mat.userData={};
      state.materials.set(key,mat);
      return mat;
    };
    state.geometry=(g,reverse=false,flipNormals=reverse)=>{
      const c=g.clone();
      if(reverse){
        if(!c.index)c.setIndex(Array.from({length:c.attributes.position.count},(_,i)=>i));
        const a=c.index.array;
        for(let i=0;i+2<a.length;i+=3){const v=a[i+1];a[i+1]=a[i+2];a[i+2]=v;}
        c.index.needsUpdate=true;
        }
      if(flipNormals&&c.attributes.normal){const n=c.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));}
      // GLTFExporter supports standard attribute names only; special shader
      // attributes are evaluated by native lighting instead of shipped.
      for(const key of Object.keys(c.attributes))if(!['position','normal','uv','uv1','color','tangent'].includes(key))c.deleteAttribute(key);
      return c;
    };
    state.canvas=makeCanvas();
    state.preview=new UniformPreview(state.canvas);
    state.preview.r.isUniformPreview=false;
    if(state.preview.r.gl.isSoftwareRenderer)throw Error('WebGL unavailable for source export');
    state.mascot=async(kind,role)=>{
      state.materials.clear();
      const r=state.preview.r,p=state.preview.players[role];
      r.stylePlayer(p,'home',18,NightTeams.get('owls'));
      styleMochi(r,p,kind);
      p.root.visible=true;
      p.body.updateWorldMatrix(true,true);
      const m=p.mochiParts;
      const face=kind==='momonga'?m.momonga.face:kind.startsWith('yosi-')?m.yosiParts[kind.slice(5)].face:m.face;
      const textures={};
      for(const exp of ['neutral','blink','happy','sad','worried']){
        mochiExpression(r,p,exp);
        const map=face.material?.map?.image;
        if(map?.toDataURL)textures[exp]=map.toDataURL('image/png').split(',')[1];
      }
      mochiExpression(r,p,'neutral');
      const group=new T.Group(),inverse=p.body.matrixWorld.clone().invert();
      m.model.traverseVisible(o=>{
        if(!o.isMesh||!o.geometry||Array.isArray(o.material)||!o.material) return;
        const jersey=o===m.torso;
        const cap=o.material===p.capMat;
        const visor=o.material===p.visorMat;
        const logo=!!p.logoTex&&o.material.map===p.logoTex;
        const facePart=o===face||o.name==='momonga-ear-front';
        const name=jersey?'NativeJersey':logo?'NativeCapLogo':visor?'NativeVisor':cap?'NativeCap':facePart?'NativeFace':o.name||'MascotPart';
        const mesh=new T.Mesh(state.geometry(o.geometry,o.material.side===T.BackSide),state.cleanMaterial(o.material,name));
        mesh.name=name;mesh.matrixAutoUpdate=false;
        mesh.matrix.copy(inverse).multiply(o.matrixWorld);
        group.add(mesh);
      });
      if(group.children.length<2||!textures.neutral)throw Error('Missing mascot sculpt '+kind);
      return {glb:await state.exportGLB(group,1024),textures,meshes:group.children.length};
    };
    // Collect the real ground roots during construction, rather than copying
    // the whole application/actors/sky/VFX into a static park.
    const original=StadiumRenderer.prototype.makeGround;
    StadiumRenderer.prototype.makeGround=function(){
      const i=this.scene.children.length;original.call(this);
      this.nativeGround=this.scene.children.slice(i);
    };
    // Keep the original stadium crowd samples for native MultiMesh, instead of
    // generating the Web shader-driven supporter geometry.
    StadiumRenderer.prototype.prepareSupporters=function(){};
    state.parkRenderer=new StadiumRenderer(makeCanvas());
    StadiumRenderer.prototype.makeGround=original;
    if(state.parkRenderer.gl.isSoftwareRenderer)throw Error('WebGL park renderer unavailable');
    await state.parkRenderer.uniformReady;
    NightStadium.register();
    state.park=async id=>{
      const r=state.parkRenderer,p=NightPlayers.parks.find(x=>x.id===id);
      if(!p)throw Error('Missing Web park '+id);
      state.materials.clear();
      r.setPark(p,'day');
      const ready=await r.parkReady;
      if(ready?.ok===false)throw Error('Web park load failed '+id);
      // Wait for mascot atlas and scoreboard/logo images to be painted.
      if(p.custom){
        const layout=NightStadium.artLayout(p);
        await Promise.all(layout.decals.map(d=>new Promise((resolve,reject)=>{
          const img=new Image();img.onload=resolve;img.onerror=()=>reject(Error('Atlas art '+d.src));img.src=d.src;
        })));
        await new Promise(resolve=>setTimeout(resolve,120));
      }
      r.drawBoard(null);
      r.scene.updateMatrixWorld(true);
      const inv=r.scene.matrixWorld.clone().invert(),group=new T.Group();
      const seats=[],seatCandidates=[],batches=new Map(),skip=new Set(r.lightBeams||[]);
      let sourceMeshes=0,sourceInstances=0,coloredInstances=0,tintedInstances=0;
      const matrix=new T.Matrix4(),position=new T.Vector3(),instanceColor=new T.Color();
      // Match the original screen handedness: scene local +Z faces field;
      // Godot views from -Z, so mirror X in the exported park once.
      const reflect=new T.Matrix4().makeScale(-1,1,1);
      const add=(o,world,tint=null)=>{
        const mat=o.material;
        if(!mat||Array.isArray(mat)||mat.isShaderMaterial||skip.has(o)||!o.geometry?.attributes?.position)return;
        const transform=reflect.clone().multiply(inv).multiply(world);
        const geo=state.geometry(o.geometry,((mat.side===T.BackSide)!==(transform.determinant()<0)),mat.side===T.BackSide);
        geo.applyMatrix4(transform);
        if(!geo.attributes.normal)geo.computeVertexNormals();
        if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
        if(!geo.attributes.uv)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
        // Most architecture uses uniform materials; keep the original vertex
        // colors where present, and never batch unlike attribute layouts.
        geo.deleteAttribute('tangent');geo.deleteAttribute('uv1');
        // Three multiplies instanceColor with the material and any enabled
        // geometry vertex colors. Once instances are flattened that tint must
        // be baked into COLOR_0; otherwise white buildings/stands replace the
        // original colored architecture. Keep linear RGB and existing alpha.
        if(tint){
          const original=mat.vertexColors?geo.getAttribute('color'):null;
          const size=original?.itemSize===4?4:3;
          const count=geo.attributes.position.count;
          const colors=new Float32Array(count*size);
          for(let j=0;j<count;j++){
            colors[j*size]=(original?original.getX(j):1)*tint.r;
            colors[j*size+1]=(original?original.getY(j):1)*tint.g;
            colors[j*size+2]=(original?original.getZ(j):1)*tint.b;
            if(size===4)colors[j*size+3]=original.getW(j);
          }
          geo.setAttribute('color',new T.BufferAttribute(colors,size));
          coloredInstances++;
          if(Math.min(tint.r,tint.g,tint.b)<.95)tintedInstances++;
        }else if(!mat.vertexColors){
          geo.deleteAttribute('color');
        }
        const label=mat===r.grassMaterial||/turf|grass/i.test(o.name||"")?"Turf":mat===r.dirt||/clay|soil|dirt|warning.track/i.test(o.name||"")?"Clay":/vision|scoreboard|led wing/i.test(o.name||"")?"Vision":"Architecture";
        const nativeMat=state.cleanMaterial(mat,label,tint!==null);
        const pos=position.setFromMatrixPosition(transform);
        const key=nativeMat.uuid+':'+label+':'+Math.floor(pos.x/40)+':'+Math.floor(pos.z/40)+':'+Object.keys(geo.attributes).sort().map(k=>k+':'+geo.attributes[k].itemSize).join(',');
        if(!batches.has(key))batches.set(key,{mat:nativeMat,label,items:[]});
        batches.get(key).items.push(geo);
        sourceMeshes++;
      };
      const visit=o=>{
        if(!o.isMesh)return;
        if(o.isInstancedMesh){
          sourceInstances+=o.count;
          const name=o.name||'';
          if(/crowd|spectator|fan|supporter/i.test(name)){
            // Mixed crowd batches contain shirts and heads; one head does not
            // represent an additional person. Keep the source shirt tint.
            if(/head/i.test(name))return;
            for(let i=0;i<o.count;i++){
              o.getMatrixAt(i,matrix);
              const tr=reflect.clone().multiply(inv).multiply(o.matrixWorld).multiply(matrix);
              const v=new T.Vector3().setFromMatrixPosition(tr);
              const size=new T.Vector3().setFromMatrixScale(tr);
              if(size.y<.35||![v.x,v.y,v.z,size.x,size.y,size.z].every(Number.isFinite))continue;
              if(o.instanceColor){
                o.getColorAt(i,instanceColor);
                if(o.material?.color)instanceColor.multiply(o.material.color);
              }else instanceColor.copy(o.material?.color||new T.Color(0xdddddd));
              seats.push([+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3),'#'+instanceColor.getHexString(),+size.x.toFixed(3),+size.y.toFixed(3),+size.z.toFixed(3)]);
            }
          }else {
            // Seats and architecture are not spectators, irrespective of count.
            // Bound flattened batch geometry to avoid excessive mobile memory.
            const stride=Math.max(1,Math.ceil(o.count/4096));
            for(let i=0;i<o.count;i+=stride){
              o.getMatrixAt(i,matrix);
              const world=o.matrixWorld.clone().multiply(matrix);
              if(o.instanceColor)o.getColorAt(i,instanceColor);
              add(o,world,o.instanceColor?instanceColor:null);
              if(/seat rows|seat pans/i.test(name)){
                const p=new T.Vector3().setFromMatrixPosition(reflect.clone().multiply(inv).multiply(world));
                if([p.x,p.y,p.z].every(Number.isFinite))seatCandidates.push([+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)]);
              }
            }
          }
        }else add(o,o.matrixWorld);
      };
      const tokyo=r.scene.getObjectByName('Tokyo Dome');
      const roots=id==='tokyo-dome'&&tokyo?.visible?[tokyo]:[...r.nativeGround,r.parkDecor,r.wallGroup,...r.lights,r.board];
      for(const obj of roots)if(obj?.visible)obj.traverseVisible(visit);
      // Tokyo real GLB seat-pan geometry has no static instanced crowd.
      if(id==='tokyo-dome'&&seats.length===0&&tokyo){
        tokyo.getObjectByName('Stands')?.traverse(o=>{
          if(!o.isMesh||!/seat pans/i.test(o.name))return;
          const p=o.geometry.attributes.position,ix=o.geometry.index;
          if(!p||!ix)return;
          const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3();
          const tr=reflect.clone().multiply(inv).multiply(o.matrixWorld);
          for(let i=0;i+5<ix.count;i+=6){
            a.fromBufferAttribute(p,ix.getX(i));b.fromBufferAttribute(p,ix.getX(i+1));
            c.fromBufferAttribute(p,ix.getX(i+2));d.fromBufferAttribute(p,ix.getX(i+5));
            a.add(d).multiplyScalar(.5);b.add(c).multiplyScalar(.5);
            const n=Math.max(1,Math.round(a.distanceTo(b)/.85));
            for(let j=0;j<n;j++){v.copy(a).lerp(b,(j+.5)/n).applyMatrix4(tr);seats.push([+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)]);}
          }
        });
      }
      if(seats.length===0&&seatCandidates.length){
        // Source venues with seating but no baked crowd get a sparse fallback.
        for(let i=0;i<seatCandidates.length;i+=3)seats.push(seatCandidates[i]);
      }
      for(const batch of batches.values()){
        const merged=batch.items.length===1?batch.items[0]:mergeGeometries(batch.items,false);
        if(merged){const mesh=new T.Mesh(merged,batch.mat);mesh.name=batch.label;group.add(mesh);}
        else for(const geo of batch.items){const mesh=new T.Mesh(geo,batch.mat);mesh.name=batch.label;group.add(mesh);}
      }
      if(group.children.length<8)throw Error('Incomplete static architecture '+id);
      const radii=[],heights=[];
      for(let i=0;i<=96;i++){const a=-Math.PI/4+i*Math.PI/192;radii.push(NightPlayers.wallDistance(p,a));heights.push(NightPlayers.fenceHeight(p,a));}
      const board=p.board||[0,16,p.center+8,36,12];
      const boundary=NightStadium.mochi(p)?Array.from({length:361},(_,i)=>NightStadium.boundary(p,(i-180)*Math.PI/180)):[];
      const metadata={id,name:p.name,custom:!!p.custom,foul_width:p.foulWidth??18,roof_height:p.roofHeight??0,roof_profile:p.roofProfile??{},boundary,indoor:p.customSpec?.venue==='retractable'?p.customSpec.roofOpen==='closed':p.customSpec?.venue==='outdoor'||p.customSpec?.venue==='school'?false:p.customSpec?.venue==='dome'||p.theme==='dome'||['tokyo-dome','taipei-dome'].includes(p.id),theme:p.theme,surface:p.customSpec?.surface??'',roll:p.customSpec?.roll??1,bounce:p.customSpec?.bounce??1,wall_rebound:p.customSpec?.wallRebound??.25,wind_x:p.customSpec?.windMode==='fixed'?-Math.sin((p.customSpec.windDirection??0)*Math.PI/180)*p.customSpec.windSpeed:0,wind_z:p.customSpec?.windMode==='fixed'?Math.cos((p.customSpec.windDirection??0)*Math.PI/180)*p.customSpec.windSpeed:p.wind??0,radii,heights,board:[-board[0],board[1],board[2],board[3],board[4]],turf:p.turf,clay:p.clay,sourceMeshes,sourceInstances,coloredInstances,tintedInstances,meshCount:group.children.length,crowdFormat:2,sourceCrowd:seats.filter(v=>v.length>=7).length,seats:seats.filter((_,i)=>i%Math.max(1,Math.ceil(seats.length/10000))===0)};
      const glb=await state.exportGLB(group,p.custom||id==='tokyo-dome'?1024:512);
      for(const b of batches.values())for(const g of b.items)g.dispose();
      return {glb,metadata};
    };
    window.nativeVisualExport=state;
  });
  for(const kind of selectedKinds){
    const roles=['mochi','mochi-lion','mie'].includes(kind)?['pitcher','batter']:['pitcher'];
    for(const role of roles){
      const result=await page.evaluate(({kind,role})=>window.nativeVisualExport.mascot(kind,role),{kind,role});
      const id=kind+(role==='batter'?'-helmet':'');
      await writeFile(resolve(out,'mascots',id+'.glb'),Buffer.from(result.glb,'base64'));
      if(role==='pitcher')for(const [e,png] of Object.entries(result.textures))await writeFile(resolve(out,'mascots',kind+'-'+e+'.png'),Buffer.from(png,'base64'));
      report.mascots.push({id,meshes:result.meshes,expressions:Object.keys(result.textures)});
      console.log('MASCOT',id,result.meshes);
    }
  }
  for(const id of selectedParks){
    const result=await page.evaluate(id=>window.nativeVisualExport.park(id),id);
    const binary=Buffer.from(result.glb,'base64');
    // Regression: inspect the actual serialized GLB, not merely input geometry.
    // Taichung has explicitly colored box batches and trees in Web v323.
    if(id==='night')assert.ok(result.metadata.tintedInstances>0,'Taichung instance colors missing');
    if(result.metadata.coloredInstances>0){
      const gltf=JSON.parse(binary.subarray(20,20+binary.readUInt32LE(12)).toString('utf8'));
      const colorAccessors=gltf.meshes.flatMap(m=>m.primitives).map(p=>p.attributes.COLOR_0).filter(Number.isInteger).map(i=>gltf.accessors[i]);
      assert.ok(colorAccessors.length>0,'No exported COLOR_0 in '+id);
      if(result.metadata.tintedInstances>0)assert.ok(colorAccessors.some(a=>a.min?.slice(0,3).some(v=>v<.95)),'Only white vertex colors in '+id);
    }
    await writeFile(resolve(out,'parks',id+'.glb'),binary);
    await writeFile(resolve(out,'parks',id+'.json'),JSON.stringify(result.metadata));
    report.parks.push({...result.metadata,seats:result.metadata.seats.length});
    console.log('PARK',id,result.metadata.meshCount,result.metadata.sourceMeshes,'seats',result.metadata.seats.length,'colored instances',result.metadata.coloredInstances);
  }
  assert.equal(report.mascots.length,selectedKinds.length?13:0);
  assert.equal(report.parks.length,selectedParks.length);
  await writeFile(resolve(out,'source-report-'+part+'.json'),JSON.stringify(report,null,2));
  console.log('Web visual asset export PASS',report.parks.length,'parks',report.mascots.length,'mascot models');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
