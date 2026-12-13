/* BBG / 07. One read-only, bounded glTF profile; no parser for URL references,
   scripts, node transforms, animations or other extensions. No THREE scene or
   UUID allocations: the cosmetic shot never samples Math.random. */
const dataRoot=new URL('./assets/pack-exterior-07/',import.meta.url);
const vertex=`#version 300 es
precision highp float;
layout(location=0)in vec3 p;
layout(location=1)in vec4 day;
layout(location=2)in vec4 night;
layout(location=3)in vec2 uv;
uniform vec3 eye, forward, side, up;
uniform vec2 lens;
uniform float dusk;
out vec2 tex;
out vec3 rgb;
out float mist;
void main(){
 vec3 d=p-eye;float z=dot(d,forward);
 gl_Position=vec4(dot(d,side)*lens.x,dot(d,up)*lens.y,1.00067*z-1.00033,z);
 tex=uv;rgb=mix(sqrt(day.rgb),night.rgb,dusk);
 mist=smoothstep(145.,610.,z-eye.z*.5);
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 tex;
in vec3 rgb;
in float mist;
uniform float dusk;
uniform sampler2D plaque;
out vec4 outColor;
void main(){
 vec4 atlas=texture(plaque,tex);float a=atlas.a;
 if(tex.x>0.0 && a<.45) discard;
 vec3 fog=mix(vec3(.78,.87,.92),vec3(.12,.23,.36),dusk);
 outColor=vec4(mix(rgb*mix(atlas.rgb,vec3(1.),dusk*.48),fog,mist*.89),1.);
}`;
const quad=`#version 300 es
precision highp float;
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;gl_Position=vec4(2.*p-1.,.999999,1.);
}`;
const atmosphere=`#version 300 es
precision highp float;
uniform float dusk;
uniform float horizon;
in vec2 uv;
out vec4 outColor;
void main(){
 float h=clamp((uv.y-horizon)*1.36+.12,0.,1.);
 vec3 d=mix(vec3(.96,.88,.71),vec3(.24,.58,.86),sqrt(h));
 vec3 n=mix(vec3(.39,.42,.61),vec3(.026,.076,.19),pow(h,.53));
 float glow=exp(-9.*length(uv-vec2(.23,horizon+.18)));
 outColor=vec4(mix(d,n,dusk)+glow*vec3(.42,.31,.17),1.);
}`;
const still=`#version 300 es
precision highp float;
uniform sampler2D plaque;
uniform float ratio;
in vec2 uv;
out vec4 outColor;
void main(){
 vec2 s=vec2(max(1.,ratio),max(1.,1./ratio));
 vec2 p=(vec2(uv.x,1.-uv.y)-.5)*s+.5;
 vec3 c=texture(plaque,clamp(p,0.,1.)).rgb;
 if(p.y<0.)c=mix(c,vec3(.06,.12,.18),min(1.,-p.y));
 if(p.y>1.)c*=max(.15,1.-(p.y-1.)*1.8);
 outColor=vec4(c,1.);
}`;
function read(data,id) {
 const d=new DataView(data),u=i=>d.getUint32(i,true),at=28+u(12);
 if(data.byteLength>2500000||u(0)!==0x46546c67||u(4)!==2||u(8)!==data.byteLength||u(16)!==0x4e4f534a||u(at-4)!==0x004e4942||u(at-8)!==data.byteLength-at)throw Error('Exterior: invalid glTF');
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,u(12))));
 const meta=doc.asset.extras;
 if(meta.park!==id||meta.version!==1||doc.meshes.length!==2||!meta.camera.gate||!meta.camera.wide)throw Error('Exterior: stale asset');
 function view(k){
  const v=doc.bufferViews[k];
  if(v.buffer!==0||!Number.isSafeInteger(v.byteOffset)||v.byteOffset<0||v.byteLength<=0||at+v.byteOffset+v.byteLength>data.byteLength)throw Error('Exterior: bounds');
  return new Uint8Array(data,at+v.byteOffset,v.byteLength);
 }
 function attr(a,size,ct){
  const t=doc.accessors[a],v=view(t.bufferView);
  if(t.componentType!==ct||t.count*size!==v.length||t.count<1)throw Error('Exterior: wrong profile');
  return v;
 }
 const meshes=doc.meshes.map(m=>{
  const p=m.primitives[0],a=p.attributes;
  return [attr(a.POSITION,12,5126),attr(a.COLOR_0,4,5121),attr(a._NIGHT,4,5121),attr(a.TEXCOORD_0,4,5123),attr(p.indices,2,5123)];
 });
 return {meta,meshes,image:new Blob([view(doc.images[0].bufferView)],{type:'image/png'})};
}
export async function requestExterior(id,night,lite,signal,data){
 if(!/^[a-z0-9-]{1,39}$/.test(id))throw Error('Exterior: invalid identifier');
 const key=lite?id+(night?'-night.webp':'-day.webp'):id+'.glb';
 if(data===undefined){
  const r=await fetch(new URL(key,dataRoot),{signal});
  if(!r.ok)throw Error('Exterior: unavailable');
  data=lite?await r.blob():await r.arrayBuffer();
 }
 const d=lite?{meta:{park:id},image:data}:read(data,id);
 const bitmap=await createImageBitmap(d.image,{premultiplyAlpha:'none'});
 if(signal?.aborted){bitmap.close();throw Error('Exterior: expired');}
 let gpu=null;
 return {
  meta:d.meta,
  draw(gl,view,progress){
   gpu??=upload(gl,d,bitmap,lite);
   gpu.draw(view,progress,night);
  },
  close(){bitmap.close();gpu?.release();gpu=null;}
 };
}
function upload(gl,d,bitmap,lite) {
 const cleanup=[];
 function release(){while(cleanup.length)cleanup.pop()();}
 function keep(v,op){if(!v)throw Error('Exterior: GL allocation');cleanup.push(()=>gl[op](v));return v;}
 function program(v,f){
  const p=keep(gl.createProgram(),'deleteProgram');
  for(const [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=keep(gl.createShader(type),'deleteShader');gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Exterior: shader unavailable');
  return p;
 }
 try{
  const sky=program(quad,lite?still:atmosphere),model=lite?null:program(vertex,fragment);
  const tex=keep(gl.createTexture(),'deleteTexture');
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);gl.generateMipmap(gl.TEXTURE_2D);
  const groups=(d.meshes||[]).map(v=>{
   const vao=keep(gl.createVertexArray(),'deleteVertexArray');gl.bindVertexArray(vao);
   v.forEach((b,i)=>{
    const slot=i===4?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
    const buf=keep(gl.createBuffer(),'deleteBuffer');gl.bindBuffer(slot,buf);gl.bufferData(slot,b,gl.STATIC_DRAW);
    if(i===4)return;
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,[3,4,4,2][i],[gl.FLOAT,gl.UNSIGNED_BYTE,gl.UNSIGNED_BYTE,gl.UNSIGNED_SHORT][i],i!==0,0,0);
   });
   return {vao,count:v[4].byteLength/2};
  });
  const sLoc=k=>gl.getUniformLocation(sky,k),mLoc=k=>model&&gl.getUniformLocation(model,k);
  const air={dusk:sLoc('dusk'),horizon:sLoc('horizon'),ratio:sLoc('ratio')};
  const cam={eye:mLoc('eye'),forward:mLoc('forward'),side:mLoc('side'),up:mLoc('up'),lens:mLoc('lens'),dusk:mLoc('dusk')};
  function draw(view,progress,night){
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,aspect=w/h;
   if(!w||!h||gl.isContextLost())throw Error('Exterior: context lost');
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
   gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
   gl.colorMask(true,true,true,true);gl.depthMask(true);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.bindVertexArray(null);gl.useProgram(sky);
   if(lite){
    gl.uniform1f(air.ratio,aspect/(bitmap.width/bitmap.height));gl.drawArrays(gl.TRIANGLES,0,3);return;
   }
   const v=d.meta.camera[view],q=progress-.5;
   const [tx,ty,tz]=v.target;
   const x=v.position[0]+q*(view==='wide'?28:4.3),y=v.position[1]-q*(view==='wide'?6:1);
   const z=v.position[2]-q*(view==='wide'?16:7);
   const dx=tx-x,dy=ty-y,dz=tz-z;
   const L=Math.hypot(dx,dy,dz),D=Math.hypot(dx,dz),cx=-dz/D,cz=dx/D;
   const lens=2*Math.hypot(v.position[0]-tx,v.position[1]-ty,v.position[2]-tz)/v.width;
   const sx=lens*Math.min(1,1.98/aspect)*(aspect<.95?(view==='gate'?1.32:1.13):1);
   const sy=sx*aspect;
   gl.uniform1f(air.dusk,+night);gl.uniform1f(air.horizon,.5-.5*dy/D*sy);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(model);
   gl.uniform3f(cam.eye,x,y,z);gl.uniform3f(cam.forward,dx/L,dy/L,dz/L);
   gl.uniform3f(cam.side,cx,0,cz);gl.uniform3f(cam.up,-cz*dy/L,D/L,cx*dy/L);
   gl.uniform2f(cam.lens,sx,sy);gl.uniform1f(cam.dusk,+night);
   for(const group of groups){gl.bindVertexArray(group.vao);gl.drawElements(gl.TRIANGLES,group.count,gl.UNSIGNED_SHORT,0);}
  }
  return {draw,release};
 }catch(e){release();throw e;}
}
// Shared-context cleanup. A failed upload cannot leave the game's VAO or
// sampler bound to a temporary. No drawImage path for CanvasSceneRenderer.
export function drawExterior(renderer,asset,view,progress){
 const r=renderer.gl,gl=r.getContext();
 renderer.resize();r.resetState();
 try{asset.draw(gl,view,progress);}
 finally{
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(null);
  r.resetState();
 }
}
