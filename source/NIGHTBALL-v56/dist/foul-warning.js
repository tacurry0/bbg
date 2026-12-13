// The warning uses the displayed ballpark's seat geometry, not the generic foul flag.
// Spatial bins keep the per-ball forecast cheap, even for a full professional bowl.
const cache=new WeakMap(),CELL=3;
export function buildAudienceProbe(rows){
 const cells=new Map(),key=(x,z)=>Math.floor(x/CELL)+'/'+Math.floor(z/CELL);
 for(const row of rows||[])for(const p of row){
  if(!Number.isFinite(p.x+p.y+p.z))continue;
  const k=key(p.x,p.z),bin=cells.get(k)||[];bin.push(p);cells.set(k,bin);
 }
 if(!cells.size)return null;
 return (x,z,height)=>{
  if(!(height>.12)||z>=Math.abs(x))return false;
  const ix=Math.floor(x/CELL),iz=Math.floor(z/CELL);
  for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
   for(const p of cells.get(i+'/'+j)||[]){
    // A point in the seating tier at shoulder/head height; never on the ground.
    if(height>=p.y-.18&&height<=p.y+2.05&&Math.hypot(x-p.x,z-p.z)<=Math.max(1.05,Math.min(1.65,(p.seatWidth||.8)*.65+.60)))return true;
   }
  }
  return false;
 };
}
export function audienceProbe(renderer,park){
 if(!renderer||renderer.parkKey!==park?.id)return null;
 let rows=renderer.parkDecor?.userData?.crowdRows,source=rows;
 // The real Tokyo Dome is mirrored along Z relative to the procedural scene.
 // Its instance matrices remain complete even when attendance is zero.
 const tokyo=park.id==='tokyo-dome'&&renderer.canvas?.dataset?.parkModel==='tokyo-dome-real'?renderer.scene?.getObjectByName('Tokyo Dome live audience'):null;
 if(renderer.realAudience?.rows&&renderer.canvas?.dataset?.parkModel===park.id+'-real'){
  source=renderer.realAudience.rows;
  const prior=cache.get(renderer);if(prior?.source===source)return prior.probe;
  rows=[source.map(p=>({x:p.x,y:p.y,z:-p.z,seatWidth:p.width}))];
 }else if(tokyo?.parent?.visible&&tokyo.instanceMatrix?.array){
  source=tokyo.instanceMatrix;
  const prior=cache.get(renderer);if(prior?.source===source)return prior.probe;
  const a=source.array,seats=[];
  for(let i=0;i+15<a.length;i+=16)seats.push({x:a[i+12],y:a[i+13],z:-a[i+14],seatWidth:.8});
  rows=[seats];
 }
 const prior=cache.get(renderer);if(prior?.source===source)return prior.probe;
 const probe=buildAudienceProbe(rows);cache.set(renderer,{source,probe});return probe;
}
