import {plushAssets,mountPile} from './mascot-finish.js?v=405';
import * as T from './vendor/three.module.min.js';

// A closed sculpt, not a billboard: front/back poles, continuous normals
// and a rounded, thick silhouette that matches the supplied front drawing.
// Coordinates are shared with the 2D artwork in mochi-face.js.
const SCALE=.00255, X=296,Y=620,BASE=.12;
const sx=x=>-(x-X)*SCALE,sy=y=>BASE+(Y-y)*SCALE;
// Peace paw: palm, curled fingers and two short separated rounded tips share
// one continuous silhouette. Coordinates point inward when mounted on each side.
const PEACE_CX=296,PEACE_CY=375;
const PEACE_PAW=[
 ['M',263,405],['C',247,391,244,369,253,353],
 ['C',261,337,277,330,289,335],
 ['C',301,321,315,308,327,316],['C',339,323,331,338,316,349],
 ['C',333,340,347,341,351,353],['C',357,366,344,374,328,378],
 ['C',331,391,324,398,315,403],['Q',325,420,305,424],
 ['C',286,426,271,419,263,405]
];
function peacePawArt(c,outline=false){
 c.fillStyle='#fffefd';c.fillRect(0,0,640,640);
 c.strokeStyle='#121212';c.lineWidth=5.5;c.lineCap='round';c.lineJoin='round';
 c.stroke(new Path2D('M279 385 Q272 374 283 370 Q293 366 297 378 M316 349 Q310 353 306 355 M315 403 Q308 408 314 413'));
 if(outline){c.lineWidth=6.5;c.stroke(new Path2D(PEACE_PAW.map(a=>a.join(' ')).join(' ')+' Z'));}
}

function outlineShape(commands){
 const shape=new T.Shape();
 for(const [cmd,...p] of commands){
  if(cmd==='M')shape.moveTo(...p);
  else if(cmd==='Q')shape.quadraticCurveTo(...p);
  else if(cmd==='C')shape.bezierCurveTo(...p);
  else if(cmd==='L')shape.lineTo(...p);
 }
 shape.closePath();return shape;
}
export function momongaSculpt(commands,cx,cy,depth,segments=96,rings=30){
 // Even ring count keeps the two material hemispheres exactly on the equator.
 rings+=rings%2;
 const curve=outlineShape(commands).getSpacedPoints(segments).slice(0,-1),n=curve.length;
 const pos=[],uv=[],front=[],rear=[];
 const rx=(Math.max(...curve.map(q=>q.x))-Math.min(...curve.map(q=>q.x)))/2;
 const ry=(Math.max(...curve.map(q=>q.y))-Math.min(...curve.map(q=>q.y)))/2;
 const add=(x,y,z)=>{pos.push(sx(x),sy(y),z);uv.push(x/NightMomongaFace.W,1-y/NightMomongaFace.H);};
 add(cx,cy,depth);
 for(let j=1;j<rings;j++){
  const t=j*Math.PI/rings,r=Math.sin(t),z=depth*Math.cos(t);
  // Scale detailed silhouette continuously toward a rounder pole.
  for(const v of curve){
   const dx=v.x-cx,dy=v.y-cy,k=Math.hypot(dx/rx,dy/ry),blend=T.MathUtils.smoothstep(r,.50,1);
   const rr=r*T.MathUtils.lerp(1/k,1,blend);
   add(cx+dx*rr,cy+dy*rr,z);
  }
 }
 const back=pos.length/3;add(cx,cy,-depth);
 for(let i=0;i<n;i++){
  const k=(i+1)%n;
  front.push(0,1+i,1+k);
  for(let j=0;j<rings-2;j++){
   const a=1+j*n+i,b=1+j*n+k,c=a+n,d=b+n;
   (j<rings/2-1?front:rear).push(a,c,b,b,c,d);
  }
  rear.push(back,back-n+k,back-n+i);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([...front,...rear]);g.computeVertexNormals();
 if(g.attributes.normal.getZ(0)<0){
  for(const a of [front,rear])for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]];
  g.setIndex([...front,...rear]);g.computeVertexNormals();
 }
 const half=indices=>{const h=new T.BufferGeometry();for(const k of ['position','normal','uv'])h.setAttribute(k,g.attributes[k]);h.setIndex(indices);return h;};
 const hull=g.clone(),p=hull.attributes.position,norm=hull.attributes.normal;
 for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+norm.getX(i)*.012,p.getY(i)+norm.getY(i)*.012,p.getZ(i)+norm.getZ(i)*.012);
 p.needsUpdate=true;
 return {full:g,front:half(front),rear:half(rear),hull};
}
function artMaterial(r,render){
 const c=document.createElement('canvas');c.width=NightMomongaFace.W;c.height=NightMomongaFace.H;
 render(c.getContext('2d'),!!r.gl.isSoftwareRenderer);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const m=new T.MeshStandardMaterial({map,roughness:.83,metalness:0});
 m.userData.textureSeams=true;m.userData.mochiShade=true;m.userData.mieSmooth=true;return m;
}
export function momongaAssets(r){
 if(r.momongaAssets)return r.momongaAssets;
 const software=r.gl.isSoftwareRenderer,detail=software?(r.isUniformPreview?76:44):(r.isUniformPreview?128:96),rings=software?(r.isUniformPreview?22:14):(r.isUniformPreview?34:28);
 const body=momongaSculpt(NightMomongaFace.TORSO,296,375,.53,detail,rings);
 const ears=NightMomongaFace.EARS.map(e=>momongaSculpt(e.outline,e.cx,e.cy,.18,software?32:56,software?12:22));
 const tail=momongaSculpt(NightMomongaFace.TAIL,450,285,.31,software?Math.max(36,detail-16):(r.isUniformPreview?100:76),software?(r.isUniformPreview?20:14):24);
 const face={};for(const e of ['neutral','blink','happy','sad','worried','peace','victory-smile','cry'])face[e]=artMaterial(r,(c,outline)=>NightMomongaFace.draw(c,e,outline));
 const peace=momongaSculpt(PEACE_PAW,PEACE_CX,PEACE_CY,.093,software?40:84,software?16:28);
 // All three geometry views share the full position attribute, so translate
 // just the full mesh and the separately cloned silhouette.
 peace.full.translate(0,-sy(PEACE_CY),0);peace.hull.translate(0,-sy(PEACE_CY),0);
 const plush=software?null:plushAssets(body,ears,tail);
 return r.momongaAssets={plush,body,ears,tail,face,peace,peaceArt:artMaterial(r,peacePawArt),rear:artMaterial(r,(c,outline)=>NightMomongaFace.draw(c,'rear',outline)),
  plume:plush?.core||artMaterial(r,(c,outline)=>NightMomongaFace.drawTail(c,false)),
  fur:new T.MeshStandardMaterial({color:0xfffefd,roughness:.87}),
  ink:new T.MeshBasicMaterial({color:0x121212,side:T.BackSide})};
}
export function buildMomonga(r,p,m){
 const a=momongaAssets(r),root=new T.Group();root.name='momonga-neckless-body';m.model.add(root);
 const add=(geometry,material,parent,name)=>{
  const obj=r.mesh(geometry,material,parent);obj.name=name;obj.castShadow=obj.receiveShadow=true;return obj;
 };
 const face=add(a.body.front,a.face.neutral,root,'momonga-face');
 const rear=add(a.body.rear,a.rear,root,'momonga-back');
 if(!r.gl.isSoftwareRenderer){const hull=add(a.body.hull,a.ink,root,'momonga-outline');hull.castShadow=hull.receiveShadow=false;}
 // Separate rounded ears blend into the torso rather than creating radial
 // pinches from the cheek and ear silhouette all the way to the nose.
 const earRoots=[],fine=[];
 const fur=(layers,anchor)=>{
  const meshes=mountPile(a.plush,layers,anchor);
  fine.push(...meshes.slice(1).map(mesh=>mesh.parent));
  return meshes;
 };
 if(a.plush)fur(a.plush.cheeks,face);
 for(const [index,ear] of a.ears.entries()){
  // Place a joint at the ear's own center, leaving the neutral silhouette
  // unchanged; the sad expression can lower and tilt the ears naturally.
  const ref=NightMomongaFace.EARS[index],ex=sx(ref.cx),ey=sy(ref.cy),earRoot=new T.Group();
  earRoot.name='momonga-ear-'+index;earRoot.position.set(ex,ey,-.025);root.add(earRoot);
  const f=add(ear.front,a.face.neutral,earRoot,'momonga-ear-front'),b=add(ear.rear,a.rear,earRoot,'momonga-ear-back');
  f.position.set(-ex,-ey,0);b.position.copy(f.position);
  if(!r.gl.isSoftwareRenderer){const hull=add(ear.hull,a.ink,earRoot,'momonga-ear-outline');hull.position.copy(f.position);hull.castShadow=hull.receiveShadow=false;}
  if(a.plush)fur(a.plush.ears[index],f);
  earRoots.push({root:earRoot,ey,sign:Math.sign(ex)});
 }
 // The giant pale blue tail is a separate volumetric object rooted at the
 // lower back. Its asymmetry gives the correct front/right and back/left views.
 const tail=new T.Group();tail.name='momonga-plume-tail';tail.position.set(-.28,.43,-.56);root.add(tail);
 let flex;
 if(a.plush){
  const core=add(a.tail.full,a.plume,tail,'momonga-tail-core');
  core.position.set(.28,-.35,0);
  flex=[core,...fur(a.plush.tail,core)];
 }else{
  add(a.tail.front,a.plume,tail,'momonga-tail-front').position.set(.28,-.35,0);
  add(a.tail.rear,a.plume,tail,'momonga-tail-back').position.set(.28,-.35,0);
 }

 // Tiny rounded toe/finger lobes on the skinned paws, not human shoes.
 const paws=[...p.hands,...p.feet].map((paw,i)=>{
  const details=new T.Group();details.name='momonga-paw-digits';paw.add(details);
  for(const x of [-.52,0,.52]){
   const toe=r.ellipsoid(details,[.32,.35,.48],[x,i<2?-.63:-.45,i<2?.08:.43],a.fur,true);
   if(!r.gl.isSoftwareRenderer){
    const edge=r.mesh(toe.geometry,a.ink,toe);edge.scale.setScalar(1.065);
   }
  }
  return details;
 });
 // Gesture paws are on independent body-space joints, not children of
 // the scaled normal hand mesh. This avoids tiny floating fingers.
 const peace=p.hands.map((paw,i)=>{
  const sign=i?1:-1,group=new T.Group();group.name='momonga-peace-hand-'+i;
  (paw.parent||m.model).add(group);group.scale.set(sign,1,1);
  add(a.peace.front,a.peaceArt,group,'momonga-peace-palm-front');
  add(a.peace.rear,a.fur,group,'momonga-peace-palm-back');
  if(!r.gl.isSoftwareRenderer){const edge=add(a.peace.hull,a.ink,group,'momonga-peace-outline');edge.castShadow=edge.receiveShadow=false;}
  group.visible=false;return group;
 });
 root.visible=false;for(const detail of paws)detail.visible=false;
 return {root,face,rear,tail,paws,peace,earRoots,flex,fine};
}
export function momongaExpression(r,p,expression){
 const a=momongaAssets(r),parts=p.mochiParts.momonga;
 parts.face.material=a.face[expression]||a.face.neutral;
 for(let i=0;i<2;i++){parts.peace[i].visible=expression==='peace';parts.paws[i].visible=expression!=='peace'&&p.role!=='batter';p.hands[i].visible=expression!=='peace';}
 for(const ear of parts.earRoots){ear.root.rotation.z=expression==='cry'?ear.sign*-.36:0;ear.root.position.y=ear.ey-(expression==='cry'?.065:0);}
}

// Forms are real closed 3D geometry, shared by all actors. The original
// neckless body, face UVs, paws, tail and gameplay rig remain untouched.
export const MOMONGA_FORMS=['normal','mushroom','crab','broccoli','doctor'];
export function resolveMomongaForm(form,seed='',id=''){
 if(form!=='random')return MOMONGA_FORMS.includes(form)?form:'normal';
 let h=2166136261;for(const c of String(seed)+'/'+String(id)){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}
 return MOMONGA_FORMS[h%MOMONGA_FORMS.length];
}
function formAssets(r){
 if(r.momongaFormAssets)return r.momongaFormAssets;
 const low=r.gl.isSoftwareRenderer,ink=momongaAssets(r).ink;
 const material=(color,roughness=.84)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness:0});m.userData.mochiShade=true;m.userData.mieSmooth=true;return m;};
 const mats={white:material(0xfffefd),blue:material(0xb7e3ed),pink:material(0xff829a),green:material(0x42b84a),greenDark:material(0x278c38),lime:material(0xbde875),limeDark:material(0x87bf62),yellow:material(0xfff4a4),purple:material(0xb78df0),tie:material(0x6953a5),gray:material(0xb7b7bc,.6),grayDark:material(0x6d6d75),black:material(0x191719),coat:material(0xfffefd)};
 // Geometry recipes use body-local coordinates. Adapt the existing rounded
 // sculpt to the new silhouettes rather than using planes or giant spheres.
 const sculpt=(cmd,cx,cy,depth)=>momongaSculpt(cmd.map(([op,...p])=>[op,...p.map((v,i)=>i%2?Y-(v-BASE)/SCALE:X-v/SCALE)]),X-cx/SCALE,Y-(cy-BASE)/SCALE,depth,low?36:72,low?12:22);
 const hull=g=>{const q=g.clone(),p=q.attributes.position,n=q.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*.011,p.getY(i)+n.getY(i)*.011,p.getZ(i)+n.getZ(i)*.011);p.needsUpdate=true;return q;};
 const solid=g=>({full:g,hull:hull(g)});
 const plate=(cmd,depth=.028)=>{const shape=outlineShape(cmd);const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:low?6:12});g.computeVertexNormals();return solid(g);};
 const mushroomStem=sculpt([['M',-.11,0],['C',-.14,.10,-.08,.22,-.09,.35],['Q',0,.40,.09,.35],['C',.075,.22,.15,.10,.13,0],['Q',0,-.045,-.11,0]],0,.18,.12);
 const mushroomCap=sculpt([['M',-.44,.04],['C',-.48,.15,-.37,.16,-.28,.22],['C',-.17,.30,-.12,.39,0,.40],['C',.13,.39,.18,.30,.29,.22],['C',.38,.16,.48,.15,.44,.04],['Q',.42,-.035,.32,-.018],['Q',.26,-.09,.14,-.045],['Q',.055,-.12,-.035,-.055],['Q',-.15,-.10,-.23,-.04],['Q',-.33,-.065,-.36,-.015],['Q',-.43,-.025,-.44,.04]],0,.13,.21);
 const mushroomShade=sculpt([['M',-.37,.015],['Q',-.25,-.025,-.21,.015],['Q',-.11,-.045,-.035,.02],['Q',.055,-.05,.145,.015],['Q',.25,-.04,.32,.045],['Q',.405,.07,.40,.02],['Q',.34,-.035,.30,-.015],['Q',.24,-.08,.14,-.042],['Q',.055,-.11,-.035,-.053],['Q',-.15,-.09,-.23,-.038],['Q',-.32,-.06,-.37,.015]],0,-.025,.06);
 const claw=sculpt([['M',-.17,-.14],['C',-.29,-.05,-.29,.14,-.20,.24],['Q',-.11,.34,-.015,.225],['Q',.10,.34,.18,.26],['C',.29,.17,.29,-.03,.17,-.14],['Q',0,-.22,-.17,-.14]],0,.035,.145);
 // A continuous, scalloped elliptical ring with a genuine open face hole.
 // The deep cross-section gives the broccoli crown a full side/back silhouette.
 const pos=[],ix=[],nu=low?56:112,nv=low?12:24;
 for(let i=0;i<=nu;i++){const u=i/nu*Math.PI*2,cu=Math.cos(u),su=Math.sin(u),lobe=.032*Math.cos(15*u)+.012*Math.cos(9*u+.5);
  for(let j=0;j<=nv;j++){const v=j/nv*Math.PI*2,cv=Math.cos(v),sv=Math.sin(v),edge=lobe*(.48+.52*cv);
   pos.push((.60+(.115+edge)*cv)*cu,.82+(.49+(.11+edge)*cv)*su,.035+.48*sv);
   if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1);}
  }}
 const crown=new T.BufferGeometry();crown.setAttribute('position',new T.Float32BufferAttribute(pos,3));crown.setIndex(ix);crown.computeVertexNormals();
 // Close the two seam-normal pairs for smooth lighting all around.
 const normals=crown.attributes.normal;for(let i=0;i<=nu;i++){const a=i*(nv+1),b=a+nv,n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);}
 for(let j=0;j<=nv;j++){const a=j,b=nu*(nv+1)+j,n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);}normals.needsUpdate=true;
 const wrap=(points,depth)=>{const g=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),low?24:48);g.scale(1,1,depth);g.computeVertexNormals();return solid(g);};
 const skirt=wrap([[0,.16],[.38,.16],[.52,.18],[.57,.23],[.54,.32],[.49,.46],[.45,.55],[0,.55]],.86);
 const coat=wrap([[0,.17],[.37,.17],[.52,.19],[.55,.23],[.52,.39],[.47,.55],[.41,.64],[0,.64]],.98);
 const bow=sculpt([['M',-.045,-.01],['C',-.10,-.07,-.22,-.12,-.24,.06],['C',-.25,.19,-.16,.22,-.045,.11],['Q',0,.075,.045,.11],['C',.16,.22,.25,.19,.24,.06],['C',.22,-.12,.10,-.07,.045,-.01],['Q',0,-.05,-.045,-.01]],0,.06,.065);
 const bud=sculpt([['M',-.15,-.10],['C',-.22,-.05,-.17,.10,-.08,.17],['Q',-.015,.24,.055,.17],['C',.12,.13,.22,.09,.20,-.02],['Q',.17,-.16,.04,-.16],['Q',-.10,-.16,-.15,-.10]],0,.01,.13);
 const lapel=plate([['M',-.35,.60],['Q',-.25,.64,-.18,.58],['L',-.025,.37],['L',-.22,.43],['L',-.18,.48],['L',-.34,.54]]);
 const tie=plate([['M',-.055,.48],['L',.055,.48],['L',.075,.34],['L',0,.29],['L',-.075,.34]]);
 const knot=plate([['M',-.08,.56],['L',.08,.56],['L',.055,.48],['L',-.055,.48]]);
 const band=solid(new T.CylinderGeometry(.47,.50,.085,low?32:64,1,true));
 const mirror=solid(new T.CylinderGeometry(.164,.164,.045,low?24:48));
 const mirrorMark=new T.TorusGeometry(.069,.008,6,low?24:48,Math.PI*1.65);
 const button=solid(new T.SphereGeometry(.029,low?12:20,10));
 const seam=new T.TorusGeometry(.90,.045,6,16);
 return r.momongaFormAssets={mats,ink,mushroomStem,mushroomCap,mushroomShade,claw,crown:solid(crown),skirt,coat,bow,bud,lapel,tie,knot,band,mirror,mirrorMark,button,seam};
}
function buildForm(r,p,parts,form){
 const a=formAssets(r),m=a.mats,root=new T.Group();root.name='momonga-form-'+form;parts.root.add(root);
 const mesh=(parent,geometry,mat,position=[0,0,0],outline=true)=>{const o=r.mesh(geometry.full||geometry,mat,parent);o.position.set(...position);o.castShadow=true;o.receiveShadow=true;
  if(outline&&geometry.hull&&!r.gl.isSoftwareRenderer){const e=r.mesh(geometry.hull,a.ink,o);e.castShadow=e.receiveShadow=false;}return o;};
 const joints=[];
 if(form==='mushroom'){
  const stalk=new T.Group();stalk.position.set(0,1.265,-.025);root.add(stalk);joints.push(stalk);
  mesh(stalk,a.mushroomStem,m.white);const cap=new T.Group();cap.position.y=.315;stalk.add(cap);
  mesh(cap,a.mushroomCap,m.white);mesh(cap,a.mushroomShade,m.blue,[0,0,.145],false);
 }else if(form==='crab'){
  for(const sign of [-1,1]){const joint=new T.Group();joint.position.set(sign*.365,1.345,-.025);joint.rotation.z=sign*-.035;root.add(joint);joints.push(joint);mesh(joint,a.claw,m.pink);}
 }else if(form==='broccoli'){
  mesh(root,a.crown,m.green);mesh(root,a.skirt,m.lime);
  const ribbon=mesh(root,a.bow,m.purple,[0,1.46,.18]);ribbon.rotation.z=-.04;
  const bud=mesh(root,a.bud,m.yellow,[-.39,1.31,.24]);bud.rotation.z=.28;
  // Central stem and subtle raised fold marks on the front hem.
  for(const x of [-.23,.23]){const mark=r.ellipsoid(root,[.014,.105,.018],[x,.30,.475],m.limeDark);mark.rotation.z=x>0?.16:-.16;}
 }else if(form==='doctor'){
  mesh(root,a.coat,m.coat);const left=mesh(root,a.lapel,m.coat,[0,0,.49]);const right=mesh(root,a.lapel,m.coat,[0,0,.49]);right.scale.x=-1;
  mesh(root,a.tie,m.tie,[0,0,.503]);mesh(root,a.knot,m.tie,[0,0,.53]);
  for(const y of [.25,.355])mesh(root,a.button,m.black,[0,y,.53]);
  const band=mesh(root,a.band,m.black,[0,1.185,0],false);band.scale.z=.88;
  const mirror=mesh(root,a.mirror,m.gray,[0,1.235,.437]);mirror.rotation.x=Math.PI/2;
  const mark=mesh(root,a.mirrorMark,m.grayDark,[0,1.235,.467],false);mark.rotation.z=.35;
 }
 root.visible=false;return {root,joints};
}
export function applyMomongaForm(r,p,requested='normal'){
 const parts=p.mochiParts?.momonga;if(!parts)return;
 const form=MOMONGA_FORMS.includes(requested)?requested:'normal';
 parts.forms??={};
 if(form!=='normal'&&!parts.forms[form])parts.forms[form]=buildForm(r,p,parts,form);
 for(const [name,part] of Object.entries(parts.forms))part.root.visible=name===form;
 // Broccoli reference has only the ear on the viewer's right exposed.
 for(const ear of parts.earRoots)ear.root.visible=form!=='crab'&&(form!=='broccoli'||ear.sign>0);
 p.momongaForm=form;
 if(form==='doctor'){
  const a=formAssets(r);
  for(const arm of p.arms){arm.material=a.mats.coat;if(!arm.userData.momongaCuff){const cuff=r.mesh(a.seam,a.mats.grayDark,arm);cuff.rotation.x=Math.PI/2;cuff.position.y=.60;arm.userData.momongaCuff=cuff;}arm.userData.momongaCuff.visible=true;}
 }else{
  for(const arm of p.arms){if(arm.userData.momongaCuff)arm.userData.momongaCuff.visible=false;if(p.isMomonga||parts.root.visible)arm.material=momongaAssets(r).fur;}
 }
 animateMomongaForm(p,0,0,false);
}
export function animateMomongaForm(p,sprint,idle,running,reaction=0){
 const parts=p.mochiParts?.momonga?.forms?.[p.momongaForm];if(!parts)return;
 const v=running?sprint:idle*.26;
 if(p.momongaForm==='mushroom'){parts.joints[0].rotation.set(.045*v,0,.095*v+.10*reaction);}
 if(p.momongaForm==='crab')for(const [i,j] of parts.joints.entries()){const sign=i?1:-1;j.rotation.z=sign*(-.035+.07*v+.12*reaction);j.rotation.x=.045*v;}
 if(p.momongaForm==='broccoli')parts.root.rotation.z=.018*v+.04*reaction;
 if(p.momongaForm==='doctor')parts.root.rotation.z=0;
}
