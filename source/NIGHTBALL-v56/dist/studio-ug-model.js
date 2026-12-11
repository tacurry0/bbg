import * as T from './vendor/three.module.min.js';
import {momongaSculpt} from './momonga-model.js?v=378';
// Studio UG uses the existing independently animated mascot limb rig, with
// distinct, closed front/rear volumes and immutable reference-face textures.
const X=x=>-(x-296)*.00255,Y=y=>.12+(620-y)*.00255;
const key=t=>t.replace(/^ug-/,'');
const spec=t=>NightStudioUG.specs[key(t)]||NightStudioUG.specs.rabbit;
export const ugRig=t=>spec(t).rig;
function commands(s){const a=s.match(/[MCQLZ]|-?\d+(?:\.\d+)?/g)||[],out=[];for(let i=0;i<a.length;){const op=a[i++],n={M:2,C:6,Q:4,L:2,Z:0}[op];if(n===undefined)throw Error('UG path');if(n)out.push([op,...a.slice(i,i+n).map(Number)]);i+=n;}return out;}
function mat(color){const m=new T.MeshStandardMaterial({color,roughness:.86,metalness:0});m.userData.mochiShade=true;m.userData.mieSmooth=true;return m;}
function texture(t,part,rear){const c=document.createElement('canvas');c.width=c.height=640;NightStudioUG.drawPart(c.getContext('2d'),key(t),part,rear);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const m=mat(0xffffff);m.map=map;m.userData.textureSeams=true;return m;}
export function ugAssets(r,t){
 r.studioUGAssets??=new Map();if(r.studioUGAssets.has(t))return r.studioUGAssets.get(t);
 const d=spec(t),soft=r.gl.isSoftwareRenderer,sculpt=p=>momongaSculpt(commands(p.d),p.x,p.y,p.z,soft?40:88,soft?14:28);
 const a={head:sculpt(d.head),body:sculpt(d.body),ears:d.ears.map(sculpt),headFront:texture(t,'head',false),headRear:texture(t,'head',true),bodyFront:texture(t,'body',false),bodyRear:texture(t,'body',true),earMats:d.ears.map(e=>mat(e.color)),fur:mat(d.skin),armMat:mat(d.arm),handMat:mat(d.hand),footMat:mat(d.foot),ink:new T.MeshBasicMaterial({color:0x140d0d,side:T.BackSide}),mats:new Map(),ball:new T.SphereGeometry(1,soft?14:32,soft?10:20)};
 if(key(t)==='piko'){a.miniHead=sculpt(NightStudioUG.miniHead);a.miniBody=sculpt(NightStudioUG.miniBody);a.miniFront=texture(t,'miniHead',false);a.miniRear=texture(t,'miniHead',true);a.miniFur=mat(NightStudioUG.miniBody.color);}
 r.studioUGAssets.set(t,a);return a;
}
export function buildUG(r,p,m,t){
 const type=key(t),a=ugAssets(r,t),d=spec(t),soft=r.gl.isSoftwareRenderer,root=new T.Group();root.name='studio-ug-'+type;m.model.add(root);
 const add=(geo,material,name,parent=root,shadow=true)=>{const q=r.mesh(geo,material,parent);q.name=name;q.castShadow=q.receiveShadow=shadow;return q;};
 const volume=(shape,front,rear,name,parent=root)=>{const q=add(shape.front,front,name+'-front',parent);add(shape.rear,rear,name+'-rear',parent);if(!soft)add(shape.hull,a.ink,name+'-outline',parent,false);return q;};
 const face=volume(a.head,a.headFront,a.headRear,'ug-head'),body=volume(a.body,a.bodyFront,a.bodyRear,'ug-body');
 const ears=d.ears.map((e,i)=>{const group=new T.Group();group.name='ug-ear-'+i;group.position.set(X(e.x),Y(e.y+60),-.022);group.userData.baseTilt=0;root.add(group);const pivot=new T.Group();pivot.position.set(-X(e.x),-Y(e.y+60),0);group.add(pivot);volume(a.ears[i],a.earMats[i],a.earMats[i],'ug-ear-'+i,pivot);return group;});
 const tail=new T.Group();tail.name='ug-tail';root.add(tail);
 function colored(col){if(!a.mats.has(col))a.mats.set(col,mat(col));return a.mats.get(col);}
 function ball(parent,name,scale,pos,col,outline=true){const q=add(a.ball,colored(col),name,parent);q.scale.set(...scale);q.position.set(...pos);if(outline&&!soft){const h=add(a.ball,a.ink,name+'-outline',q,false);h.scale.setScalar(1.045);}return q;}
 function tube(parent,name,pts,radius,col){const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),soft?12:28,radius,soft?6:10,false);return add(geo,colored(col),name,parent);}
 function ribbon(z){const parent=new T.Group();parent.name=z>0?'ug-bow-front':'ug-bow-rear';parent.position.set(0,Y(382),z);root.add(parent);
 for(const s of [-1,1]){const b=ball(parent,'ug-bow-loop',[.115,.087,.054],[s*.106,0,0],'#d91e28');b.rotation.z=s*.19;for(const [x,y] of [[-.035,.034],[.033,-.035]])ball(parent,'ug-bow-dot',[.024,.024,.009],[s*.106+x,y,Math.sign(z)*.047],'#fffefd',false);}ball(parent,'ug-bow-knot',[.054,.058,.059],[0,0,Math.sign(z)*.014],'#d91e28');}
 if(type==='panda'){ribbon(.198);ribbon(-.198);tail.position.set(0,Y(545),-.19);ball(tail,'ug-panda-tail',[.09,.09,.063],[0,0,-.025],'#100a0a');for(let i=0;i<8;i++){const k=i*Math.PI/4;ball(tail,'ug-tail-lobe',[.034,.034,.043],[.068*Math.cos(k),.068*Math.sin(k),-.025],'#100a0a',false);}}
 if(type==='grumpy'){tail.position.set(0,Y(542),-.20);const pts=[[0,0,0],[.018,-.06,-.04],[.03,-.12,-.07],[.015,-.18,-.085]];tube(tail,'ug-cat-tail',pts,.036,d.skin);ball(tail,'ug-cat-tail-end',[.036,.042,.038],pts.at(-1),d.skin);}
 if(type==='kappa'){ball(root,'ug-shell',[.309,.302,.168],[0,Y(485),-.232],'#354928');const plate=new T.Group();plate.name='ug-dish';plate.position.set(0,Y(27),0);root.add(plate);const ring=add(new T.TorusGeometry(.158,.027,soft?8:14,soft?24:48),colored('#354928'),'ug-dish-ring',plate);ring.rotation.x=Math.PI/2;ring.scale.set(1,.76,1);ball(plate,'ug-dish-center',[.13,.018,.10],[0,-.007,0],'#fffefd',false);}
 if(type==='fox'||type==='tanuki'){tail.position.set(.08,Y(508),-.177);const q=ball(tail,'ug-'+type+'-tail',type==='fox'?[.185,.145,.125]:[.174,.19,.132],[.19,-.029,-.045],d.skin);q.rotation.z=type==='fox'?-.53:.32;
 if(!a.tailMat){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=d.skin;g.fillRect(0,0,128,128);g.fillStyle=type==='fox'?'#57401e':'#54392a';if(type==='fox')g.fillRect(0,0,128,31);else{g.fillRect(0,34,128,17);g.fillRect(0,75,128,17);}const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;a.tailMat=mat(0xffffff);a.tailMat.map=map;}q.material=a.tailMat;}
 if(type==='fox'){const pts=[[-.26,Y(372),.17],[-.16,Y(407),.25],[.04,Y(454),.26],[.21,Y(493),.20]];for(const sign of [-1,1]){tube(root,'ug-strap-edge',pts.map(v=>[v[0],v[1],v[2]*sign]),.018,'#140d0d');tube(root,'ug-strap',pts.map(v=>[v[0],v[1],(v[2]+.012)*sign]),.012,'#0076a0');}const bag=new T.Group();bag.name='ug-bag';bag.position.set(.251,Y(520),.018);root.add(bag);ball(bag,'ug-pouch',[.112,.105,.093],[0,0,0],'#0076a0');ball(bag,'ug-clasp',[.047,.029,.045],[0,.101,0],'#dc8724');}
 if(type==='piko'){const mini=new T.Group();mini.name='ug-piko-companion';root.add(mini);volume(a.miniBody,a.miniFur,a.miniFur,'ug-companion-body',mini);volume(a.miniHead,a.miniFront,a.miniRear,'ug-companion-head',mini);ball(mini,'ug-companion-muzzle',[.129,.055,.046],[0,Y(83),.081],'#f8e8a3');ball(mini,'ug-companion-nose',[.012,.007,.008],[0,Y(72),.127],'#140d0d',false);tube(mini,'ug-companion-mouth',[[.04,Y(91),.124],[0,Y(87),.131],[-.04,Y(91),.124]],.006,'#140d0d');}
 root.visible=false;return {root,face,body,tail,ears,rig:d.rig};
}
