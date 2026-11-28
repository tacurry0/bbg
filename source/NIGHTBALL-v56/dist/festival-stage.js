/* Procedural festival props are real scene objects in game-world coordinates.
   No assets, meshes or effects are installed in ordinary competition. */
import * as T from './vendor/three.module.min.js';
const palettes={neon:[0x37e4ff,0xae53ff,0xffce54],tropical:[0x3bdbaa,0xffa44c,0xffe25d],festival:[0xe8326d,0x3b8cff,0xffd15c],moon:[0x9eeaff,0xc8c4ff,0xe3e6ff]};
function dispose(root){root.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});}
function shape(root,geo,color,x=0,y=0,z=0){const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);root.add(m);return m;}
function label(root,txt,color='#ffffff',width=4,height=2,y=0){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#08132a';ctx.fillRect(0,0,256,128);ctx.strokeStyle=color;ctx.lineWidth=7;ctx.strokeRect(4,4,248,120);ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(txt,128,64);
 const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(0,y,-.45);m.rotation.y=Math.PI;root.add(m);return m;
}
function prop(target,palette){
 const p=new T.Group(),c=target.points===500?palette[2]:palette[target.id%2];
 const r=target.r;
 if(target.type==='pin'){
  shape(p,new T.CylinderGeometry(.62,1.5,4.2,10),0xf7f7ff,0,-.2,0);
  shape(p,new T.SphereGeometry(1.6,12,8),0xf7f7ff,0,-1.8,0);
  shape(p,new T.CylinderGeometry(.76,.7,.6,12),0xf02a51,0,1.25,0);
  shape(p,new T.SphereGeometry(.95,12,8),0xffffff,0,2,0);
 }else if(target.type==='balloon'){
  const balloon=shape(p,new T.SphereGeometry(r*.8,16,12),c);balloon.scale.y=1.18;
  shape(p,new T.CylinderGeometry(.10,.10,5,5),0xf7f7ff,0,-r-2,0);label(p,String(target.points),'#ffffff',3.7,1.9,0);
 }else if(target.type==='panel'){
  shape(p,new T.BoxGeometry(r*1.7,r*1.7,.55),c);
  const l=label(p,String(target.id+1),'#fff',r*1.4,r*1.4);l.position.z=-.42;
 }else{
  shape(p,new T.TorusGeometry(r*.83,.55,8,24),c);
  shape(p,new T.TorusGeometry(r*.55,.16,8,24),0xfffffa);
  label(p,String(target.points),'#fff',r*1.12,r*.65);
 }
 return p;
}
export function renderFestivalStage(renderer,g){
 const fs=g?.derby?.festival,root=renderer._festivalStage;
 if(!fs){if(root){renderer.scene.remove(root);dispose(root);renderer._festivalStage=null;renderer._festivalKey=null;}return;}
 const f=g.field,activeField=f&&['field','result'].includes(g.phase);
 const targets=activeField&&f.festivalTargets?f.festivalTargets:NightFestival.targets(fs);
 const key=fs.config.theme+'/'+g.park.id+'/'+targets.map(t=>t.id+'-'+t.type).join(',');
 if(!root||renderer._festivalKey!==key){
  if(root){renderer.scene.remove(root);dispose(root);}
  const group=new T.Group();group.userData.dynamic=true;renderer.scene.add(group);renderer._festivalStage=group;renderer._festivalKey=key;
  const p=palettes[fs.config.theme];group.userData.props=targets.map(t=>{const o=prop(t,p);group.add(o);return o;});
  // A lit stage frame and festival signage: distinctive real geometry, not a
  // screen-space glow. Low-poly props stay cheap on touch devices.
  for(const side of [-1,1]){
   const x=side*53;
   if(fs.config.theme==='tropical'){
    for(let i=0;i<3;i++){const tree=new T.Group();tree.position.set(x+side*i*4,0,62+i*9);shape(tree,new T.CylinderGeometry(.55,.8,12,7),0x8f582e,0,6,0);for(let j=0;j<6;j++){const leaf=shape(tree,new T.SphereGeometry(3.3,8,5),p[0],Math.cos(j*Math.PI/3)*2,12,Math.sin(j*Math.PI/3)*2);leaf.scale.set(1.25,.18,.45);leaf.rotation.y=-j*Math.PI/3;}group.add(tree);}
   }else if(fs.config.theme==='moon'){
    const planet=shape(group,new T.SphereGeometry(7,20,12),p[1],side*56,25,83);const ring=shape(group,new T.TorusGeometry(10,.5,8,32),p[0],side*56,25,83);ring.rotation.x=.7;
   }else{
    shape(group,new T.BoxGeometry(.8,17,.8),p[side>0?0:1],x,8.5,72);
    for(let i=0;i<6;i++){const light=shape(group,new T.BoxGeometry(2.2,.8,.8),p[i%3],x,3+i*2.3,72);light.rotation.z=side*.3;}
   }
  }
  const sign=new T.Group();sign.position.set(0,27,89);label(sign,'FESTIVAL','#ffdc70',20,5);group.add(sign);
  group.userData.ghosts=[0,1].map(()=>{const b=shape(group,new T.SphereGeometry(.22,10,8),0x75edff);b.visible=false;return b;});
 }
 const stage=renderer._festivalStage,elapsed=activeField?f.elapsed:0;
 const contacts=activeField?f.festivalContacts||[]:[],result=g.phase==='result'?g.hit?.derbyResult?.festival:null;
 targets.forEach((t,i)=>{
  const o=stage.userData.props[i],p=NightFestival.position(t,elapsed),hit=contacts.includes(t.id)||result?.contacts.includes(t.id),u=hit?(g.phase==='result'?Math.min(1,g.phaseTime/850):.22):0;
  o.visible=!hit||u<1;o.position.set(p.x,p.z-(t.type==='pin'?u*4:0),p.y);o.rotation.z=hit?(t.type==='pin'?u*1.5:u*2):0;
  o.scale.setScalar(hit&&t.type!=='pin'?Math.max(.05,1-u):1);
 });
 stage.userData.ghosts.forEach((o,i)=>{const b=activeField?f.festivalGhosts?.[i]:null;o.visible=!!b&&g.phase==='field'&&b.bounces===0;if(b)o.position.set(b.x,b.z,b.y);});
}
