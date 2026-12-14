// NIGHTBALL • PORTRAIT WORKSHOP / 03
// Authored silhouette keys, not a likeness database. All coordinates are in
// local rig space (+Z face forward); StadiumRenderer mirrors the scene once.
// No frame clocks, random lookups or writes to a player's save / match record.
import * as T from './vendor/three.module.min.js';
import {humanRig,visualSeed} from './visual-foundation.js?v=383';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), PI=Math.PI;
export const portraits={
 // cheek, jaw, chin reach, cheek depth, chin depth, ear size
 face:[
 ['rice',1.03,.99,.411,1.00,.99,1.03],
 ['almond',.958,.94,.429,1.00,1.09,.93],
 ['peach',1.04,1.10,.393,.98,1.04,.91],
 ['squircle',.99,1.13,.413,1.02,1.14,1.06],
 ['heart',1.018,.84,.406,1.0,.90,.98],
 ['biscuit',1.06,1.06,.378,1.015,.96,1.13],
 ['lantern',.946,1.03,.442,.965,1.08,1.04],
 ['drop',.959,1.147,.418,.98,1.00,.96],
 ['pear',1.04,1.18,.395,.99,1.11,.99],
 ['bean',.972,.915,.391,.98,.973,1.105]
 ],
 // half width/height, corner tilt, roundness, upper and lower aperture, offset
 eye:[
 ['pond',.061,.066,.045,.91,1,.95,-.004],
 ['acorn',.054,.059,.18,.85,1.07,1.07,-.011],
 ['bold',.072,.054,.27,.71,.78,1.08,.005],
 ['leaf',.072,.045,.24,1.24,1.08,.90,-.006],
 ['cedar-nut',.047,.074,.02,.83,.94,1,.002],
 ['amber',.073,.067,-.055,1.02,1,1.04,.010],
 ['dawn',.069,.050,-.18,1.15,1.14,.76,.005],
 ['rook',.063,.063,.195,.62,.71,.86,.011],
 ['river',.067,.042,-.04,.72,.58,1.15,-.010],
 ['round',.066,.067,0,1,1,1,0],
 ['wind',.066,.037,.38,1.13,.77,.94,.008],
 ['chestnut',.061,.061,-.22,.82,.84,1.12,-.004],
 ['frost',.059,.067,.13,.68,1,.78,-.005],
 ['elm',.045,.059,.10,1.07,1,.87,-.015],
 ['bear',.056,.054,0,.95,.8,1.22,.014],
 ['tide',.072,.054,.115,1.35,.90,.79,.014],
 ['orchid',.052,.074,-.18,.90,.82,.97,-.009],
 ['hazel',.060,.047,-.32,1.19,1.16,.69,-.001],
 ['rookie',.055,.075,.079,.80,.91,.93,.010],
 ['stone',.063,.047,.0,.58,.48,1.17,.004]
 ],
 // length, thickness, tip slope, rise, arch position, tail taper
 brow:[
 ['cedar',.066,.014,-.009,.007,.18,.46],
 ['pencil',.073,.008,-.003,.003,.1,.68],
 ['bar',.056,.020,.002,.002,0,.08],
 ['cliff',.058,.017,-.006,.014,.47,.19],
 ['lift',.063,.012,.013,.009,.0,.67],
 ['stoic',.059,.013,.018,.002,.0,.1],
 ['ridge',.075,.010,.005,.012,.25,.58],
 ['pine',.049,.016,.011,.007,.12,.77],
 ['gull',.068,.013,-.008,.017,-.08,.57],
 ['plume',.070,.018,-.006,.006,.26,.86],
 ['soft',.052,.011,-.016,.007,.21,.3],
 ['seed',.039,.015,.004,.006,.08,.62],
 ['bridge',.060,.011,.001,.022,.02,.44],
 ['firm',.076,.018,.008,.006,.2,.28],
 ['lilt',.069,.011,-.013,-.005,-.20,.52]
 ],
 // half width, smile, asymmetry, cupid peak, resting aperture, line weight
 mouth:[
 ['plum',.062,.022,.004,.002,.002,.008],
 ['bow',.071,.026,-.002,.008,0,.007],
 ['dot',.027,.000,0,0,.011,.006],
 ['smirk',.065,.012,.017,-.002,.002,.007],
 ['line',.053,.000,0,.000,0,.008],
 ['whistle',.036,.004,.002,.004,.008,.009],
 ['grin',.077,.020,.0,.003,.014,.006],
 ['grit',.071,-.006,.004,.001,.003,.010],
 ['pout',.042,-.014,-.002,-.002,.004,.007],
 ['wave',.058,.009,-.004,.008,0,.009]
 ],
 // Nine hand-set fringe knots in cm from left to right, sideburn, nape,
 // crown rhythm, lock depth, comb direction. No mesh or bitmap imports.
 hair:[
 ['reed',[-6,1,5,7,3,6,5,-1,-4],-15,-23,13,4,.13],
 ['crew',[-2,6,8,8,9,8,8,6,0],-6,-12,7,1,.01],
 ['part',[-9,1,3,5,7,9,3,0,-7],-14,-21,10,5,.31],
 ['pinecone',[-10,-3,6,7,8,7,5,-3,-9],-19,-28,18,6,-.05],
 ['fin',[-2,5,8,7,-1,7,8,3,-6],-10,-17,6,5,.07],
 ['page',[-10,-6,3,4,4,4,3,-6,-8],-18,-29,8,1,.02],
 ['ivy',[-5,3,4,7,2,8,3,-5,-12],-21,-24,20,5,-.21],
 ['wicket',[-9,-2,6,9,9,9,6,-2,-9],-14,-32,12,3,.00],
 ['lob',[-6,1,7,9,6,4,2,-3,-11],-18,-29,6,7,-.27],
 ['choppy',[-11,-2,4,8,2,8,6,-3,-9],-16,-22,23,6,.18],
 ['brush',[-8,2,8,6,9,7,8,5,-4],-10,-12,22,3,.04],
 ['flare',[-7,4,6,4,2,5,7,4,-5],-13,-23,5,9,.30],
 ['flick',[-4,3,8,4,7,5,7,-2,-9],-16,-16,12,7,-.30],
 ['storm',[-12,-1,5,7,0,9,4,1,-11],-20,-26,17,8,.17],
 ['temple',[-2,0,6,8,9,9,7,2,-5],-20,-15,8,2,.00],
 ['mullet',[-3,4,8,8,6,8,7,3,-3],-10,-33,15,3,.12],
 ['pepper',[-7,5,3,6,3,7,4,5,-7],-11,-18,28,5,.025],
 ['tousle',[-11,-5,3,7,1,4,7,2,-6],-17,-25,11,9,.34],
 ['sail',[-4,4,8,8,8,6,3,-6,-11],-16,-20,4,10,-.37],
 ['sweet',[-8,-2,3,4,7,4,3,0,-8],-13,-24,7,3,.08],
 ['nape',[-4,2,7,9,9,9,7,2,-4],-8,-25,3,9,.01],
 ['flat',[-5,1,5,5,5,5,5,1,-5],-8,-17,5,1,.01],
 ['rake',[-9,4,7,3,8,4,8,3,-5],-15,-20,19,7,.37],
 ['slick',[-5,4,8,9,9,9,8,3,-5],-12,-23,9,1,-.29],
 ['arrow',[-9,-3,4,7,-2,7,4,-3,-9],-17,-25,8,6,.085],
 ['skip',[-6,2,3,5,8,6,4,-2,-8],-9,-18,15,4,.25],
 ['across',[-4,3,8,6,1,3,3,-5,-10],-17,-19,10,4,-.14],
 ['petal',[-11,-6,4,6,8,7,3,-6,-11],-22,-29,20,4,.09],
 ['tuft',[-7,2,5,8,0,6,7,-2,-8],-12,-14,16,7,-.13],
 ['curl',[-9,-4,4,3,8,5,3,-4,-9],-18,-24,26,7,.13]
 ],
 // jaw, cheek, side span, chin gap, moustache reach/drop/curl, under-lip lock
 beard:[
 ['anchor',.30,.25,.75,.12,.097,.004,.016,.07],
 ['pencil-stache',0,0,0,0,.094,.001,.003,0],
 ['horseshoe',0,0,0,0,.113,.066,.019,0],
 ['handlebar',0,0,0,0,.150,-.019,-.016,0],
 ['chinstrap',.333,.105,1.315,0,0,0,0,0],
 ['box',.257,.095,1.37,.01,.102,.036,.007,.061],
 ['chin',.284,.313,.45,0,0,0,0,0],
 ['spade',.257,.363,.75,0,.085,.005,.007,.048],
 ['mutton',.360,.064,1.47,-.08,0,0,0,0],
 ['soul',0,0,0,0,0,0,0,.096]
 ],
 // shirt width/depth, shoulder, cuff, thigh, shin, neck, crown y/scale
 body:[
 ['classic',1.00,1.00,1.10,.96,1.03,.99,1.02,1.363,.84],
 ['lean',.89,.94,.94,.89,.91,.89,.88,1.380,.856],
 ['quick',.95,.90,1.03,.9,1.12,.91,.97,1.326,.836],
 ['broad',1.11,1.02,1.29,1.08,1.01,1.01,1.10,1.365,.838],
 ['tall',.94,.98,1.025,.965,.96,.93,.98,1.424,.874],
 ['power',1.14,1.15,1.235,1.115,1.17,1.12,1.2,1.341,.86]
 ],
 // eye height, eye tilt, brow elevation, brow pitch, lip spread, smile,
 // aperture, cheek lift, asymmetric brow, mouth tilt
 expression:[
 ['normal',1,0,0,0,1,0,0,0,0,0],
 ['focus',.81,.135,.000,.025,.88,-.015,-.006,.005,0,0],
 ['effort',.56,.215,-.003,.124,1.14,-.020,.020,.010,.001,.002],
 ['wary',.79,.045,.006,.115,.84,-.016,-.008,.0,.009,-.010],
 ['surprise',1.09,-.05,.012,-.09,.56,-.007,.036,-.006,.002,0],
 ['panic',1.02,-.25,.005,-.11,.87,-.035,.022,-.003,.006,.004],
 ['frustration',.45,.235,-.004,.23,1.07,-.041,.011,.007,0,.008],
 ['disappointment',.52,-.245,.003,-.23,.93,-.043,-.006,-.008,0,-.003],
 ['relief',.25,-.075,.002,-.069,.95,.010,.009,.012,0,0],
 ['smile',.70,-.075,.004,-.06,1.17,.018,.009,.015,0,.003],
 ['joy',.21,-.085,.005,-.065,1.24,.020,.039,.019,0,0],
 ['fatigue',.36,-.116,-.006,-.08,.70,-.024,.014,-.004,.005,-.007]
 ]
};
const byId=Object.fromEntries(Object.entries(portraits).map(([k,rows])=>[k,new Map(rows.map(row=>[row[0],row]))]));
const tone=[0xe6ad86,0xf6c59c,0xd49369,0xedb489,0xf0ba94,0xb67555,0xa76145,0xe5a57c];
const hairTone=[0x33222a,0x362838,0x4a3331,0x2b2932,0x663e33,0x251d25,0x865b42];
export function selectPortrait(profile){
 const id=String(profile?.id??profile?.no??'guest'),given=profile?.portrait||{},choose=k=>visualSeed('nb-ink-391/'+k+'/'+id);
 const ids={};
 for(const k of Object.keys(portraits)){
  if(k==='expression')continue;
  const rows=portraits[k],key=given[k];
  ids[k]=byId[k].has(key)?key:k==='beard'&&(key==='none'||choose('beard-or-not')%11>2)?'none':rows[choose(k)%rows.length][0];
 }
 // Linked batting/pitching and national IDs inherit the original palette.
 ids.skin=Number.isInteger(given.skin)&&given.skin>=0&&given.skin<tone.length?given.skin:choose('tone')%tone.length;
 ids.ink=Number.isInteger(given.ink)&&given.ink>=0&&given.ink<hairTone.length?given.ink:choose('ink')%hairTone.length;
 return ids;
}
// Position, colour and normal are a single closed-cap shell. The undercut,
// beard, scalp and hair sheen are batched with skin: no extra draws.
function surface(name){
 const v=[],col=[],idx=[];
 const grid=(nx,ny,fn,invert=false)=>{
  const base=v.length/3;
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const [X,Y,Z,c,m=1]=fn(x/nx,y/ny,x,y);v.push(X,Y,Z);col.push(c.r*m,c.g*m,c.b*m);
   if(x<nx&&y<ny){const a=base+y*(nx+1)+x,b=a+1,d=a+nx+1,e=d+1;if(invert)idx.push(a,d,b,b,d,e);else idx.push(a,b,d,b,e,d);}
  }
 };
 return {grid,done(){
  const g=new T.BufferGeometry();g.name='Portrait/'+name;
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }};
}
const rgb=v=>new T.Color(v),pow=(v,k)=>Math.sign(v)*Math.abs(v)**k;
function ring(f,y){
 const t=clamp(-y/f[3]),r=y>=0?Math.sqrt(Math.max(.001,1-(y/.38)**2)):Math.sqrt(Math.max(.001,1-t**2.3));
 const cheek=Math.sin(PI*clamp((t+.10)*1.55)),jaw=clamp((t-.24)*2);
 const width=.429*r*(1+(f[1]-1)*cheek+(f[2]-1)*jaw),depth=.405*r*(1+(f[4]-1)*cheek+(f[5]-1)*jaw);
 return [width,depth];
}
function depth(f,x,y){
 const [w,d]=ring(f,y);return d*Math.sqrt(Math.max(0,1-(x/w)**2));
}
const radial=(f,a,y,offset,c,m)=>{
 const [w,d]=ring(f,y);return [(w+offset)*Math.sin(a),y,(d+offset)*Math.cos(a),c,m];
};
function skull(ids){
 const f=byId.face.get(ids.face),h=byId.hair.get(ids.hair),b=byId.beard.get(ids.beard);
 const flesh=rgb(tone[ids.skin]),ink=rgb(hairTone[ids.ink]),warm=flesh.clone().lerp(rgb(0xdb6e5e),.25),beard=ink.clone().lerp(flesh,.045);
 const s=surface('skin/'+[ids.face,ids.hair,ids.beard].join('/')),ys=[-1,-.984,-.946,-.895,-.82,-.74,-.66,-.58,-.5,-.43,-.36,-.28,-.2,-.12,-.04,0,.1,.18,.27,.38,.57,.71,.80,.9];
 s.grid(36,ys.length-1,(u,v,i,j)=>{
  const a=(u*2-1)*PI,y=ys[j]*f[3],blush=clamp(1-Math.hypot((Math.abs(a)-.61)*2.75,(y+.133)*8.5));
  // Soft ambient shadow under the brim and around the jaw. Applied to
  // skin vertices only: the animated eyes and mouth retain their contrast.
  const brow=clamp((y+.075-.038*Math.cos(a*1.45))*8.6);
  const temple=clamp((Math.abs(a)-.68)*1.36);
  const weight=1.06-.36*brow-.10*temple-.32*clamp((-y-.20)*5.7)+.08*blush;
  return radial(f,a,y,0,blush?flesh.clone().lerp(warm,blush):flesh,weight);
 });
 // Polar hairline. The temporal gap is cut for the ear. Tips fold into the
 // skull on the last row; the upper return sits inside the brim.
 const knots=h[1];
 function line(a){
  const A=Math.abs(a);
  if(A<=1.04){const t=clamp((a+1.04)/2.08)*8,i=Math.min(7,Math.floor(t));return (knots[i]+(knots[i+1]-knots[i])*(t-i))*.01;}
  if(A<1.29)return .01*((a<0?knots[0]:knots[8])*(1-(A-1.04)*4)+h[2]*(A-1.04)*4);
  if(A<1.57)return .01*h[2]+(.011-.01*h[2])*(A-1.29)/.28;
  const wave=Math.pow(Math.abs(Math.cos(a*h[4]*.5)),3),back=.01*(h[3]-h[5]*wave);
  return .011+(back-.011)*clamp((A-1.57)/.62);
 }
 const vLine=[0,.036,.14,.34,.61,.82,1],bias=[-.008,.010,.022,.025,.022,.014,-.003],light=[.37,.46,.68,.89,1.36,.96,.68];
 s.grid(72,6,(u,v,i,j)=>{
  const a=(u*2-1)*PI,A=Math.abs(a),y0=line(a),t=vLine[j],y=y0+(.133-y0)*t;
  const turn=a+h[6]*Math.sin(PI*t)*clamp((PI-A)*2),ridge=Math.cos(a*h[4]+.5);
  const spread=clamp((A-.82)*2),off=bias[j]*(.72+.24*spread+.18*ridge)+.003;
  return radial(f,turn,y,off,ink,light[j]*(.94+.21*ridge));
 });
 if(b){
  if(b[3])s.grid(30,4,(u,v,i,j)=>{
   const a=(2*u-1)*b[3],side=Math.abs(2*u-1),top=-b[1]+(b[1]-b[2])*side**1.65-b[4]*.12*Math.cos(PI*u*2);
   const y=(-f[3]+.006)*(1-v)+top*v;
   return radial(f,a,y,.012*(Math.sin(PI*v)**.6)+.006-.014*(i===0||i===30||!j||j===4),beard,.60+.46*v);
  });
  if(b[5])for(const side of [-1,1])s.grid(10,3,(u,v)=>{
   const x=side*(.002+u*b[5]),y=-.154-b[6]*u+b[7]*Math.sin(PI*u)+(.013+.008*Math.sin(PI*u))*(2*v-1)*(1-u*.67);
   return [x,y,depth(f,x,y)+.007+.006*Math.sin(PI*v),beard,.7+.47*v];
  },side<0);
  if(b[8])s.grid(10,2,(u,v)=>{
   const x=(2*u-1)*b[8]*.59,y=-.29+.022*(1-Math.abs(2*u-1))*(2*v-1);
   return [x,y,depth(f,x,y)+.008,beard,.76+.18*v];
  });
 }
 return s.done();
}
function iris(key,sign){
 const e=byId.eye.get(key),s=surface('eye/'+key),ring=[0,.48,.82,.94,1],colors=[0x171726,0x18192a,0x303144,0x171628,0x2a1f2c].map(rgb);
 s.grid(22,4,(u,v,i,j)=>{
  const a=2*PI*u,r=ring[j],x=pow(Math.sin(a),e[4])*r,y=pow(Math.cos(a),e[4])*r;
  return [x*e[1],y*e[2]*(y>0?e[5]:e[6])+sign*x*e[3]*e[1],.023*(1-r*r)-.004,colors[j],1-.42*y+.50*clamp(-y)*Number(j===2)];
 });
 return s.done();
}
// Flush, outward-facing polar patches. Unlike separate spherical glints
// these cannot remain as detached white dots on a reverse profile.
function spark(key,sign,tiny){
 const e=byId.eye.get(key),s=surface('spark/'+key),c=rgb(0xfff4ec);
 s.grid(9,1,(u,v)=>{
  const a=u*2*PI,rx=(tiny?.30:-.28)+Math.sin(a)*v*(tiny?.099:.260),ry=(tiny?-.39:.31)+Math.cos(a)*v*(tiny?.098:.279);
  const x=rx*e[1],y=ry*e[2]*(ry>0?e[5]:e[6])+sign*x*e[3];
  return [x,y,.0198-.023*(Math.abs(rx)**(2/e[4])+Math.abs(ry)**(2/e[4]))**e[4],c];
 });return s.done();
}
function brow(key,sign){
 const b=byId.brow.get(key),s=surface('brow/'+key),ink=rgb(0x3f2a2b);
 s.grid(12,2,(u,v)=>{
  const t=2*u-1,x=t*b[1],y=t*b[3]+b[4]*(2*b[5]*t-t*t)+(2*v-1)*b[2]*(1-b[6]*u**1.5)*(.50+.5*Math.sin(PI*u)**.38);
  return [x*sign,y,.004*Math.sin(PI*v)-.003*t*t,ink,.78+v*.34];
 },sign<0);return s.done();
}
function lips(){
 const s=surface('lips'),dark=rgb(0x572c37);s.grid(16,4,(u,v)=>[u,v,0,dark,1]);return s.done();
}
const inside=rgb(0x572532),tongue=rgb(0xe3827e),teeth=rgb(0xffedd9);
function reshapeLips(a,expr){
 const p=a._portrait,f=p.f,m=p.mouth,g=a.mouth.geometry,xyz=g.attributes.position,c=g.attributes.color;
 const aperture=clamp(m[5]+expr[7],0,.049),curve=m[2]+expr[6],w=m[1]*expr[5];
 const tooth=aperture>.023;
 for(let j=0;j<5;j++)for(let i=0;i<=16;i++){
  const n=j*17+i,u=i/8-1,x=u*w,bulb=Math.max(0,1-u*u),bend=curve*(u*u-.54)+u*(expr[10]+m[3])+m[4]*Math.cos(2*PI*u);
  const amp=m[6]*(.45+.55*bulb)+aperture*bulb**.68,y=-.208+bend+(j/2-1)*amp;
  xyz.setXYZ(n,x,y,depth(f,x,y)+.009+.005*Math.sin(PI*j/4));const color=tooth&&j===3?teeth:aperture>.014&&j===1?tongue:inside;c.setXYZ(n,color.r,color.g,color.b);
 }
 xyz.needsUpdate=c.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
}
// Profile of revolution, distal tip toward +Y in moveLimb space. Vertices
// extend past the pivots; endpoints, two-bone IK and contact are untouched.
function segment(body,type){
 const b=byId.body.get(body),r=b[3],c=b[4],t=b[5],k=b[6];
 const paths={
 arms:[[0,-.77],[.74*r,-.69],[1.12*r,-.47],[r,-.09],[.945*c,.28],[.86*c,.48],[0,.56]],
 cuffs:[[0,-.52],[.98*c,-.52],[1.04*c,-.38],[1.02*c,.40],[.94*c,.53],[0,.56]],
 forearms:[[0,-.73],[.8*c,-.64],[1.05*c,-.48],[1.08*c,-.11],[.89,.34],[.81,.54],[0,.58]],
 legs:[[0,-.76],[.87*t,-.64],[1.07*t,-.41],[1.02*t,.07],[.91*k,.42],[.74*k,.65],[0,.75]],
 shins:[[0,-.73],[.90*k,-.59],[1.09*k,-.4],[k,.04],[.89*k,.42],[0,.65]],
 socks:[[0,-.52],[k,-.52],[1.02*k,-.31],[.84*k,.35],[.88*k,.51],[0,.52]]
 };
 const geometry=new T.LatheGeometry(paths[type].map(([x,y])=>new T.Vector2(x,y)),10);geometry.name='Portrait/'+body+'/'+type;return geometry;
}
const parts=['arms','cuffs','forearms','legs','shins','socks'];
function capture(a){
 const skin=a.head.children.find(c=>c.isMesh&&c.position.lengthSq()===0&&c.scale.x>.4&&c.scale.x<.45);
 if(!skin)return;
 const ears=a.head.children.filter(c=>c.material===skin.material&&Math.abs(c.position.x)>.35);
 const neck=a.body.children.find(c=>c.material===skin.material&&c.position.y>1.06);
 const nose=a.head.children.find(c=>c.material===skin.material&&c.position.z>.39);
 const cheeks=a.head.children.filter(c=>c.material?.name==='softCheeks'||Math.abs(c.position.x)===.227);
 if(!neck||!nose||ears.length!==2||cheeks.length!==2)return;
 const hands=a.hands.filter(c=>c.material===skin.material);
 const originals=[skin,neck,nose,...ears,...cheeks,...hands,a.mouth,...a.brows,...a.eyes.flatMap(e=>e.children),...parts.flatMap(t=>a[t])].map(o=>[o,o.geometry,o.material,o.scale.clone(),o.position.clone(),o.rotation.clone(),o.visible]);
 return {skin,neck,nose,ears,cheeks,hands,originals,lipShape:lips(),baseScale:a.head.scale.clone(),baseHeight:a.head.position.y};
}
export function removePortrait(a){
 const p=a?._portrait;if(!p?.active)return;
 p.active=false;
 for(const [m,g,mat,scale,pos,rot,visible] of p.originals){
  m.geometry=g;
  if(!(a.arms.includes(m)||a.cuffs.includes(m)||a.shins.includes(m)||a.legs.includes(m)||a.socks.includes(m)))m.material=mat;
  if(m.parent===a.head||m===p.neck||a.eyes.includes(m.parent)){m.scale.copy(scale);m.position.copy(pos);m.rotation.copy(rot);m.visible=visible;}
 }
 for(const [i,e] of a.eyes.entries()){e.scale.setScalar(1);e.rotation.set(0,0,0);e.position.set((i?1:-1)*.143,-.007,.377);}
 a.head.position.y=p.baseHeight;a.head.scale.copy(p.baseScale);a.pelvis.scale.setScalar(1);
 if(p.shirt){p.shirt.scale.x=p.shirtX;p.shirt.scale.z=p.shirtZ;p.shirt=null;}
}
export function stylePortrait(r,a,profile){
 if(!profile||r.gl.isSoftwareRenderer||!humanRig(a)||!a.head||!a.pelvis)return;
 const p=a._portrait??=capture(a);if(!p)return;
 const ids=selectPortrait(profile),sig=JSON.stringify(ids),f=byId.face.get(ids.face),body=byId.body.get(ids.body);
 const cache=r._portraitCache??=new Map(),get=(key,factory)=>{if(!cache.has(key))cache.set(key,factory());return cache.get(key);};
 const paint=get('paint',()=>new T.MeshStandardMaterial({name:'Portrait/paint',vertexColors:true,roughness:.80}));
 const satin=get('ink',()=>new T.MeshStandardMaterial({name:'Portrait/iris',vertexColors:true,roughness:.43}));
 const skinMat=get('skin'+ids.skin,()=>new T.MeshStandardMaterial({name:'Portrait/skin',color:tone[ids.skin],roughness:.73}));
 if(p.sig!==sig){p.shell?.dispose();p.shell=skull(ids);p.sig=sig;}
 p.ids=ids;p.view=r.camera;p.far=false;p.f=f;p.body=body;p.eye=byId.eye.get(ids.eye);p.mouth=byId.mouth.get(ids.mouth);p.active=true;p.expression=null;
 p.skin.geometry=p.shell;p.skin.scale.setScalar(1);p.skin.material=paint;
 for(const m of [...p.ears,p.nose,p.neck,...a.forearms,...p.hands])m.material=skinMat;
 p.neck.scale.set(.122*body[7],.132,.118*body[7]);p.neck.position.y=1.058;
 p.nose.scale.set(.024,.019,.022);p.nose.position.set(0,-.123,depth(f,0,-.123)+.005);
 for(const k of parts)for(const mesh of a[k])mesh.geometry=get(k+ids.body,()=>segment(ids.body,k));
 for(let i=0;i<2;i++){
  const side=i?1:-1,e=a.eyes[i],lens=e.children[0],b=a.brows[i],ear=p.ears[i];
  ear.position.set(side*(ring(f,-.073)[0]-.018),-.073,.009);ear.scale.set(.057*f[6],.077*f[6],.063);
  lens.geometry=get(ids.eye+side,()=>iris(ids.eye,side));lens.scale.setScalar(1);lens.material=satin;
  for(let j=1;j<=2;j++){
   const glint=e.children[j];glint.geometry=get('spark/'+ids.eye+'/'+side+'/'+j,()=>spark(ids.eye,side,j===2));
   glint.position.set(0,0,0);glint.scale.setScalar(1);
  }
  b.geometry=get(ids.brow+side,()=>brow(ids.brow,side));b.scale.setScalar(1);b.material=paint;
 }
 a.mouth.geometry=p.lipShape;a.mouth.material=paint;a.polishHeadBase??=p.baseScale.clone();
 express(a,null,0,0,null,1,'normal');if(r.isUniformPreview)fitPortrait(a);
}
export function fitPortrait(a){
 const p=a?._portrait;if(!p?.active||!humanRig(a))return;
 const b=p.body,shirt=a.normalJersey||a.jerseyPlaceholder;
 if(shirt&&p.shirt!==shirt){p.shirt=shirt;p.shirtX=a.polishJersey===shirt?a.polishJerseyBase:shirt.scale.x;p.shirtZ=shirt.scale.z;}
 if(shirt){shirt.scale.x=p.shirtX*b[1];shirt.scale.z=p.shirtZ*b[2];}
 a.pelvis.scale.set(b[1],1,b[2]);a.head.position.y=b[8];a.head.scale.set(.79*b[9]/.84,b[9],.76);
}
// Presentation reads live/review state once. No event queue: seeking a replay
// recomputes the same expression, including on backwards scrubs and skips.
export function expressionFor(a,g,focus,mood,kind){
 if(g?.phase==='intro')return 'normal';
 if(g?.phase==='ended'&&mood!==0)return mood>0?'joy':'disappointment';
 if(mood>.67)return 'joy';
 if(mood>.34)return 'smile';
 if(mood>.03)return 'relief';
 if(mood<-.70)return 'frustration';
 if(kind==='jammed'&&a.swingActive||mood<-.44)return 'panic';
 if(mood<-.06)return 'disappointment';
 if(g?.phase==='field'&&g.field?.elapsed<.22&&a.role==='pitcher'&&!g.field?.pitchLoose)return 'surprise';
 if(a._airborne||focus>=.74||a.role==='pitcher'&&a.releaseProgress!=null&&a.releaseProgress<.48)return 'effort';
 if(focus>=.4||a.bunting||a.swingActive)return 'focus';
 if(a.role==='pitcher'&&g?.phase==='aim'&&g.pitchingStats&&g.pitcher&&typeof g.pitchFatigue==='function'&&g.pitchFatigue()>.74)return 'fatigue';
 if(a.role==='batter'&&g?.phase==='aim'&&g.strikes===2||a.role==='catcher'&&g?.phase==='pitch')return 'wary';
 return 'normal';
}
export function express(a,g,focus,mood,kind,blink=1,force){
 const p=a?._portrait;if(!p?.active||!humanRig(a))return;
 const id=force||expressionFor(a,g,focus,mood,kind),x=byId.expression.get(id)||portraits.expression[0];
 if(p.expression!==x[0]){p.expression=x[0];reshapeLips(a,x);}
 // Match the old controller’s changing mouth pivot to the curved cheek.
 const currentY=-.208*a.mouth.scale.y+a.mouth.position.y;
 a.mouth.position.z=depth(p.f,0,currentY)-depth(p.f,0,-.208);
 // Distant fielders keep the entire shared silhouette, eyelids and brows.
 // Drop only seven subpixel details, with separate outward/return thresholds.
 // A replay seek must not inherit camera history from a previous scrub.
 if(g&&a.role==='fielder'&&p.view?.isPerspectiveCamera){
  const eye=p.view.position,q=a.root.position;
  const apparentDistance=Math.hypot(q.x-eye.x,q.y+2.5-eye.y,-q.z-eye.z)*Math.tan(p.view.fov*PI/360)/Math.max(.25,p.view.zoom);
  p.far=!g.replayView&&g.phase!=='intro'&&g.phase!=='cinematic'&&apparentDistance>(p.far?24:35);
 }
 p.nose.visible=!p.far;
 const gaze=g?.phase==='intro'?0:clamp(a.head.rotation.y,-.5,.5)*.016;
 for(let i=0;i<2;i++){
  const s=i?1:-1,e=a.eyes[i],b=a.brows[i],c=p.cheeks[i],px=s*(.143+p.eye[7])+gaze,y=-.046;
  e.position.set(px,y,depth(p.f,px,y)+.009);e.rotation.y=px*2.15;e.rotation.z=s*x[2];
  e.scale.set(1,Math.max(.095,blink*x[1]),1);
  e.children[1].visible=e.children[2].visible=!p.far&&blink>.48&&x[1]>.30;
  const bx=s*(.144+p.eye[7]),by=.044+x[3]+x[9]*s;
  b.position.set(bx,by,depth(p.f,bx,by)+.012);b.rotation.y=s*.31;b.rotation.z=s*(-.08+focus*.32+Math.max(0,mood)*-.055-Math.max(0,-mood)*.18+x[4]);
  const cy=-.141+x[8],cx=s*.237;
  c.visible=!p.far;c.position.set(cx,cy,depth(p.f,cx,cy)+.003);c.rotation.y=s*.58;c.rotation.x=.265;c.scale.set(.061,.016,.008);
 }
}
