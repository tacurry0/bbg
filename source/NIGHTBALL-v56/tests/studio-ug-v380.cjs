const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const dist=__dirname+'/../dist/';
const ctx=vm.createContext({console,localStorage:{getItem:()=>null}});
ctx.window=ctx;
for(const file of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','studio-ug-reference','game']){
 vm.runInContext(fs.readFileSync(dist+file+'.js','utf8'),ctx,{filename:file+'.js'});
}
const {NightCustomTeams:teams,NightStudioUG:art,NightTeams:league,NightGame:Game}=ctx;
const club=teams.get(teams.UG_ID);
const game=new Game('match','standard',()=>{},{homeTeamId:club.id,awayTeamId:'npb-g',park:club.park,innings:3});
assert(league.matchTeams.includes(club));
assert.equal(game.park.id,'tokyo-dome');
assert.deepEqual(new Set([...game.lineups.home,game.pitcher].map(p=>p.name)),new Set(teams.UG_NAMES));
assert.equal(game.pitcher.name,'考えすぎぴこちゃん');
const edited=teams.wire(club),starter=game.pitcher;
edited.edits[starter.sourcePlayerId]={ugCharacter:'kappa'};
const received=teams.receive(club.id,edited),updated=received.pitchers.find(p=>p.id===starter.id);
assert.equal(updated.name,'かっぱ');
assert.equal(teams.studioUGTypeFor(received,updated),'kappa');
assert.equal(teams.studioUGTypeFor(received,{no:updated.no}),'kappa');
assert(fs.existsSync(dist+club.logo));

async function verifyMeshes(){
 ctx.Path2D=class {constructor(path){assert(path);}};
 const brush=new Proxy({}, {get:()=>()=>{}});
 globalThis.document={createElement:()=>({getContext:()=>brush})};
 globalThis.NightStudioUG=art;
 globalThis.NightMomongaFace={W:640,H:640};
 const {ugAssets}=await import('../dist/studio-ug-model.js');
 const renderer={gl:{isSoftwareRenderer:false}};
 for(const type of art.types){
  const {head,body,ears}=ugAssets(renderer,'ug-'+type);
  for(const shape of [head,body,...ears]){
   shape.full.computeBoundingBox();
   const {min,max}=shape.full.boundingBox;
   assert([...min,...max].every(Number.isFinite));
   assert(max.z-min.z>.1);
   assert(shape.full.attributes.normal.getZ(0)>0);
   assert.equal(shape.full.index.count,shape.front.index.count+shape.rear.index.count);
  }
  art.drawBody(brush,type);
  art.drawBody(brush,type,true);
 }
 console.log('PASS v380: Tokyo Dome, ten starters, edited character sync, fixed artwork and full-depth meshes');
}
verifyMeshes().catch(error=>{console.error(error);process.exitCode=1;});
