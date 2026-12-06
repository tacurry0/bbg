// Real Web followPlay and Three.js camera on identical moving subjects.
// Numeric comparison only; the input sequences are scripted, not live matches.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const dist=path.join(__dirname,'../dist'),read=name=>fs.readFileSync(path.join(dist,name),'utf8');
global.window=global;
for(const name of ['ratings-data','players'])vm.runInThisContext(read(name+'.js'),{filename:name+'.js'});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
async function main(){
 const T=await import('data:text/javascript;base64,'+fs.readFileSync(path.join(dist,'vendor/three.module.min.js')).toString('base64'));
 const source=read('stadium3d.js');
 const start=source.search(/^[ \t]+followPlay\(g,time\)\{/m);
 assert(start>=0,'Web stadium3d.js: followPlay method not found');
 const next=source.slice(start).search(/^[ \t]+adaptResolution\(/m);
 assert(next>0,'Web stadium3d.js: adaptResolution boundary not found after followPlay');
 const end=start+next;
 assert(source.slice(start,end).trimEnd().endsWith('}'),'Incomplete Web followPlay method');
 const dome=read('tokyo-nightball.js'),ds=dome.indexOf('export function domeCameraLimit('),de=dome.indexOf('\n}',ds)+2;
 assert(ds>=0&&de>ds);
 const instances=new WeakMap();
 const domeCameraLimit=new Function('instances',dome.slice(ds,de).replace('export ','')+';return domeCameraLimit;')(instances);
 const follow=new Function('T','clamp','domeCameraLimit','return ({'+source.slice(start,end)+'}).followPlay;')(T,clamp,domeCameraLimit);
 const vec=(x,y,z=0)=>[-x,z,y],results=[];
 for(const scenario of ['ground-first','fly-cutoff','liner-second','foul-loose','roof-wall']){
  for(const aspect of [720/1472,16/9]){
   const tokyo=scenario==='roof-wall'||scenario==='fly-cutoff',park=NightPlayers.parks.find(p=>p.id===(tokyo?'tokyo-dome':'night'));
   assert(park&&park.center>0);
   const meta={id:park.id,center:park.center,roof_height:park.roofHeight||0,roof_profile:park.roofProfile||{},foul_width:park.foulWidth||18};
   const renderer={camera:new T.PerspectiveCamera(47,aspect,.8,750),cameraFocus:new T.Vector3(),fieldFocus:new T.Vector3(),fieldPosition:new T.Vector3(),lastTime:0};
   if(tokyo)instances.set(renderer,{model:{visible:true}});
   const field={ball:{},runners:[],manual:{selection:[],secured:false},trajectory:'ground',maxTravel:0};
   const game={phase:'field',park,field},frames=[];
   for(let i=0;i<150;i++){
    const time=(i+1)/60,u=i/149,thrown=u>.66&&scenario!=='foul-loose',v=clamp((u-.66)/.34,0,1);
    const fly=scenario==='fly-cutoff'||scenario==='roof-wall',liner=scenario==='liner-second',loose=scenario==='foul-loose';
    const trajectory=fly?'fly':liner?'liner':'ground',launch=fly?42:liner?15:3;
    const landing=fly?{x:28,y:95}:{x:10,y:35};
    let x=loose?7*u:fly?28*u:10*u,y=loose?-30*u:fly?95*u:35*u,z=fly?Math.sin(Math.PI*u)*37:liner?Math.sin(Math.PI*u)*5:Math.max(0,1-u*7);
    const bag=scenario==='ground-first'?1:scenario==='liner-second'?2:null,to=bag===1?{x:19.4,y:19.4}:bag===2?{x:0,y:38.8}:{x:8,y:44};
    if(thrown){x=x*(1-v)+to.x*v;y=y*(1-v)+to.y*v;z=1.65+Math.sin(v*Math.PI)*3;}
    const vy=thrown?0:loose?-12:fly?29:18,wall=scenario==='roof-wall'&&u>.60;
    field.trajectory=trajectory;field.landing=landing;field.foul=loose;field.wallHit=wall;field.looseBall=loose;
    field.maxTravel=Math.max(field.maxTravel,Math.hypot(x,y));field.ball={x,y,z,vy,bounces:thrown||!fly&&u>.15?1:0};
    field.manual.secured=thrown;field.throw=thrown?{base:bag,to}:null;
    field.runners=loose?[]:[{id:'r',batter:true,progress:u*1.6,x:19.4*Math.min(1,u*1.6),y:19.4*Math.min(1,u*1.6),running:true}];
    field.manual.selection=liner?['r']:[];
    const ctx={trajectory,launch,landing:vec(landing.x,landing.y),returning:thrown||field.ball.bounces>0||wall,wall,loose,foul:loose,max_travel:field.maxTravel,forward_speed:vy,bag:thrown&&bag!==null?bag-1:-1,tokyo_mesh:tokyo,selected:liner};
    if(thrown)ctx.destination=vec(to.x,to.y);
    if(field.runners.length)ctx.runner=vec(field.runners[0].x,field.runners[0].y);
    follow.call(renderer,game,time*1000);renderer.lastTime=time*1000;
    const camera=renderer.camera.position,focus=renderer.cameraFocus;
    frames.push({point:vec(x,y,z),context:ctx,dt:1/60,expected:{position:[-camera.x,camera.y,-camera.z],target:[-focus.x,focus.y,-focus.z],fov:renderer.camera.fov}});
   }
   results.push({id:scenario+'-'+aspect,aspect,park:meta,frames});
  }
 }
 fs.writeFileSync(process.argv[2],JSON.stringify(results));
 console.log('WEB_DYNAMIC_CAMERA',results.length,results.reduce((n,c)=>n+c.frames.length,0),'frames from source followPlay + Three.js');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
