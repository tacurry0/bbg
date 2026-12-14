import * as T from './vendor/three.module.min.js';
import './broadcast-visuals.js?v=383';
const V=globalThis.NightBroadcastVisuals;
const reduced=()=>!!globalThis.nightSettings?.reduceMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Shared procedural bump textures. No extra model downloads and no
// player-specific draw calls. UVs and official actor scale stay untouched.
function makeBump(kind,gl){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');if(!ctx)return null;
 const image=ctx.createImageData(128,128),d=image.data;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const hash=V.hash(kind+'/'+x+'/'+y),n=(hash%257)/256-.5;
  const weave=kind==='cap'?Math.max(0,Math.cos(x*Math.PI/16))**22*.21:kind==='cloth'?Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)*.24:kind==='wood'?Math.sin(x*.53+Math.sin(y*.069)*1.9)*.19:Math.sin(x*.85+Math.sin(y*.72))*.08;
  const fold=kind==='cloth'?Math.sin(x*.13+Math.cos(y*.083)*1.5)*.10:0;
  const v=Math.round(V.clamp(.5+n*(kind==='leather'?.48:.20)+weave+fold)*255),i=(y*128+x)*4;
  d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;
 }
 ctx.putImageData(image,0,0);const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,gl.capabilities?.getMaxAnisotropy?.()||1);return tex;
}
// Sewn-in relief in the authored torso frame. Do not distort the kit UVs:
// custom art, lettering, pinstripes and team emblems use the same mapping.
// Vertex attenuation defines the cut. Limit fine stitches to foreground pixels.
function shapeJersey(m){
 if(!m?.isMeshStandardMaterial||m.userData.raisedKnit)return;
 m.userData.raisedKnit=true;
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vPanel=position;`);
  shader.fragmentShader='varying vec3 vPanel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 panel=vPanel;
   float chest=panel.y-.43,ax=abs(panel.x);
   float side=smoothstep(.10,.28,ax);
   float waist=1.-smoothstep(.10,.31,chest);
   float gather=chest+.96*panel.x*panel.x+.14*panel.z;
   float fold=sin(gather*61.)*.14+sin(gather*119.+panel.x*11.)*.055;
   float cloth=(1.+waist*(fold-.09))*(1.-.28*side);
   cloth*=1.-.28*smoothstep(.415,.555,chest);
   cloth*=.76+.24*smoothstep(.056,.127,chest);
   float edge=ax-.025;
   float seam=(1.-smoothstep(.0,.007,abs(edge)))*step(.0,panel.z);
   float nearThread=1.-smoothstep(.002,.010,max(fwidth(panel.x),fwidth(panel.y)));
   cloth+=seam*(.055-.14*step(.0,edge)+nearThread*.08*step(.64,fract(panel.y*103.)));
   // A small cool glancing reflection keeps folds legible on navy kits.
   diffuseColor.rgb=diffuseColor.rgb*cloth+vec3(.007,.009,.013)*side*(1.+fold*3.);
  `);
 };
 m.customProgramCacheKey=()=>'bbg-knit';
 m.needsUpdate=true;
}
export function applyPlayerFinish(renderer,actor){
 if(renderer.gl.isSoftwareRenderer||actor.isMochi||actor.simpleVariety)return;
 const key=actor.polishKey+'/'+actor.styleKey;
 if(actor.finishKey===key&&actor.finishJersey===actor.normalJersey)return;
 actor.finishKey=key;actor.finishJersey=actor.normalJersey;
 const maps=renderer.finishMaps??=(Object.fromEntries(['cloth','wood','leather','cap'].map(k=>[k,makeBump(k,renderer.gl)])));
 const apply=(material,kind,scale)=>{
  if(!material?.isMeshStandardMaterial||material.bumpMap||!maps[kind])return;
  material.bumpMap=maps[kind];material.bumpScale=scale;material.needsUpdate=true;
 };
 for(const m of [actor.torsoMat,actor.pantsMat,actor.legMat,actor.socksMat])apply(m,'cloth',.006);
 shapeJersey(actor.torsoMat);
 const jersey=actor.normalJersey||actor.jerseyPlaceholder;
 jersey?.traverse?.(o=>{if(o.isMesh)for(const m of [].concat(o.material||[]))apply(m,'cloth',.006);});
 for(const o of actor.glove?.children||[])apply(o.material,'leather',.009);
 for(const i of [0,1,3])apply(actor.bat?.children?.[i]?.material,'wood',.004);
 apply(actor.bat?.children?.[4]?.material,'leather',.005);
 if(actor.capMat?.clearcoat===0)apply(actor.capMat,'cap',.004);
}
// Prepare only this match's visible park and selected actors. THREE's normal
// scene compiler also traverses hidden children, including parked stadiums
// and old mascot rigs; a traversal view keeps that cache out of the work.
// Selected actors use their ordinary styleGamePlayer preparation. The compile
// traversal itself does not clone, reparent, draw or rebuild the live scene.
export async function warmMatchMaterials(r,g,serial){
 const gl=r.gl,now=()=>globalThis.performance?.now?.()??Date.now(),started=now();
 if(!(g?.regularPlay||g?.mode==='pennant')||typeof gl.compile!=='function'||gl.getContext?.()?.isContextLost?.())return {status:'unavailable',objects:0};
 const current=()=>r._prepareWarmSerial===serial&&!gl.getContext?.()?.isContextLost?.();
 const selected=[],objects=new Set(),excluded=new Set([...(r.players||[]),...(r.life?.extra||[])].filter(Boolean).map(a=>a.root));
 const visit=(o,root=false)=>{
  if(!o||!root&&(o.visible===false||excluded.has(o)))return;
  if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&[].concat(o.material||[]).some(m=>m.visible!==false))objects.add(o);
  for(const child of o.children||[])visit(child);
 };
 const stage=(actor,side,profile)=>{if(!actor||!profile)return;r.styleGamePlayer(actor,g,side,profile);selected.push(actor);};
 const attack=g.side,defense=attack==='home'?'away':'home';
 stage(r.batter,attack,g.batter);stage(r.pitcher,defense,g.pitcher);stage(r.catcher,defense,g.fielder('C',defense));
 (g.defensiveFieldPositions||globalThis.NightGame?.positions(g.park)||[]).forEach(([pos],i)=>stage(r.fielders?.[i],defense,g.fielder(pos,defense)));
 // The batter's equipment is also used by the first batter-runner. This
 // prepares that model without inventing a base runner or simulating a pitch.
 stage(r.runners?.[0],attack,g.batter);
 visit(r.scene,true);for(const a of selected){visit(a.root,true);visit(a.shadow,true);}for(const o of [r.ball,r.ballShadow,r.trail])visit(o,true);
 const view={traverse:fn=>objects.forEach(fn),traverseVisible(){}};
 let status='ready',materials;
 try{
  materials=gl.compile(view,r.camera,r.scene);
  if(gl.extensions?.has?.('KHR_parallel_shader_compile')&&gl.properties?.get&&materials?.size){
   // Match the vendored compiler's readiness test, but stop polling after
   // cancellation, context loss or eight seconds. Its compileAsync helper
   // has an unbounded timer, which cannot be used during scene replacement.
   await new Promise(resolve=>{
    const check=()=>{
     if(!current()){status='cancelled';resolve();return;}
     if(now()-started>8000){status='fallback';resolve();return;}
     try{for(const m of materials){const program=gl.properties.get(m)?.currentProgram;if(program?.isReady&&!program.isReady()){setTimeout(check,16);return;}}}
     catch{status='fallback';}
     resolve();
    };check();
   });
  }
 }catch{status='fallback';}
 if(!current())status='cancelled';
 const stats={status,objects:objects.size,materials:materials?.size||0,duration:Math.round(now()-started)};
 if(r._prepareWarmSerial===serial){r.materialWarmStats=stats;if(r.canvas?.dataset)r.canvas.dataset.materialWarm=status;}
 return stats;
}
// True scene-depth background defocus, restricted to noninteractive cuts.
// Render at reduced size, then present once with a five-tap depth-aware blur.
// If a device cannot allocate the target, the normal renderer remains active.
export class CinematicRender{
 constructor(renderer){this.r=renderer;this.failed=false;}
 dispose(){this.target?.dispose();this.material?.dispose();this.quad?.geometry.dispose();this.target=null;this.material=null;this.quad=null;this.scene=null;this.camera=null;}
 init(w,h){
  const depth=new T.DepthTexture(w,h,T.UnsignedIntType);depth.format=T.DepthFormat;
  this.target=new T.WebGLRenderTarget(w,h,{depthBuffer:true,depthTexture:depth,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:false});
  this.target.texture.colorSpace=T.LinearSRGBColorSpace;
  const uniforms={colorTex:{value:this.target.texture},depthTex:{value:depth},pixel:{value:new T.Vector2(1/w,1/h)},near:{value:.8},far:{value:750},focus:{value:7},amount:{value:1}};
  const mat=this.material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:true,vertexShader:`
 varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}
 `,fragmentShader:`
 uniform sampler2D colorTex,depthTex;uniform vec2 pixel;uniform float near,far,focus,amount;varying vec2 vUv;
 float depthAt(vec2 uv){float z=texture2D(depthTex,uv).r*2.0-1.0;return (2.0*near*far)/(far+near-z*(far-near));}
 void main(){
  float depth=depthAt(vUv),blur=smoothstep(focus+1.4,focus+14.0,depth)*2.6*amount;
  vec4 c=texture2D(colorTex,vUv);float weight=1.0;
  for(int i=0;i<6;i++){
   float a=float(i)*1.04719755;vec2 q=clamp(vUv+vec2(cos(a),sin(a))*pixel*blur,vec2(.001),vec2(.999));
   float w=smoothstep(focus+.7,focus+3.0,depthAt(q))*.58;
   c+=texture2D(colorTex,q)*w;weight+=w;
  }
  gl_FragColor=c/weight;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
  this.scene=new T.Scene();this.camera=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);this.quad.frustumCulled=false;this.scene.add(this.quad);
 }
 render(g){
  const r=this.r,gl=r.gl,cut=g?.broadcastCut,budget=V.detail(r);
  // Exclude the original special mascot/board/variety views and active play.
  const lineup=!!(r._lineupReadyCandidate&&Number.isFinite(r._lineupFocusDepth)&&g?.broadcastIntro);
  const cutEnabled=(g?.regularPlay||g?.mode==='pennant')&&!g.replayView&&g.phase==='cinematic'&&!!cut&&!!r._cutFocus&&!r.players.some(a=>a.root.visible&&a.isMochi)&&!['last','walkoff','walkoff-party','doubleplay','inning-end'].includes(cut.kind);
  const enabled=!this.failed&&!reduced()&&r.qualityBudget?.dof!==false&&budget.dof&&(lineup||cutEnabled)&&gl.capabilities?.isWebGL2!==false&&gl.extensions?.has?.('EXT_color_buffer_float')&&typeof gl.setRenderTarget==='function';
  if(!enabled){r.canvas.dataset.cinematicDof='off';return false;}
  const w=Math.max(1,Math.round(r.width*r.graphicsRatio*.8)),h=Math.max(1,Math.round(r.height*r.graphicsRatio*.8));
  try{
   if(!this.target)this.init(w,h);
   else if(this.target.width!==w||this.target.height!==h){this.target.setSize(w,h);this.material.uniforms.pixel.value.set(1/w,1/h);}
   const u=this.material.uniforms;u.near.value=r.camera.near;u.far.value=r.camera.far;
   u.focus.value=lineup?r._lineupFocusDepth:r.camera.position.distanceTo(r._cutFocus);u.amount.value=lineup?.65:1;
   const prior=gl.getRenderTarget();
   try{gl.setRenderTarget(this.target);gl.render(r.scene,r.camera);gl.setRenderTarget(prior);gl.render(this.scene,this.camera);}
   finally{gl.setRenderTarget(prior);}
   r.canvas.dataset.cinematicDof='on';return true;
  }catch(e){this.dispose();this.failed=true;r.canvas.dataset.cinematicDof='fallback';return false;}
 }
}
