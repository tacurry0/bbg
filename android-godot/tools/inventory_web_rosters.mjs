import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const [dist,aliasPath,out]=process.argv.slice(2);
const storage=new Map();
const ctx=vm.createContext({console,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)}});
ctx.window=ctx;ctx.globalThis=ctx;
const scripts=['ratings-data.js','pitching-expansion-2026.js','batting-expansion-2026.js','players.js','pro-parks.js','stadium-editor.js','uniform-editor.js','pennant.js','apbc-data.js','npb-data.js','npb-rosters.js','kbo-data.js','kbo-rosters.js','opening-lineups-2026.js','custom-teams.js','matchup-data.js','dream-teams.js'];
const hashes={};
for(const file of scripts){const source=fs.readFileSync(path.join(dist,file),'utf8');hashes[file]=crypto.createHash('sha256').update(source).digest('hex');vm.runInContext(source,ctx,{filename:file,timeout:30000});}
const registry=ctx.NightTeams;
const groups={cpbl:registry.all,npb:registry.npb,kbo:registry.kbo,apbc:registry.international,custom:registry.custom,dream:ctx.NightDream.ids().map(id=>registry.get(id))};
const expected={cpbl:6,npb:14,kbo:10,apbc:4,custom:4,dream:4};
const clubs=[],summary={},issues=[],keys=new Set(),clubIds=new Set();
for(const [league,list] of Object.entries(groups)){
 assert.equal(list.length,expected[league],league);
 const totals={clubs:list.length,batters:0,pitchers:0,reserves:0,missingStats:0,missingSource:0,estimatedFields:0,duplicateSourceIds:0};
 for(const c of list){
  assert.ok(c.id&&!clubIds.has(c.id),'duplicate club '+c.id);clubIds.add(c.id);
  const roleIds={b:new Set(),p:new Set()};
  const players=[];
  for(const [role,field] of [['b','batters'],['p','pitchers'],['rb','reserveBatters'],['rp','reservePitchers']]){
   for(const p of c[field]||[]){
    assert.ok(typeof p.id==='string'&&p.id.length,'missing source ID '+c.id);
    const key=c.id+'/'+role+'/'+p.id;
    if(keys.has(key)){totals.duplicateSourceIds++;issues.push({kind:'duplicate_membership',key});}
    keys.add(key);
    if(role==='b'||role==='p')roleIds[role].add(p.id);
    totals[role==='b'?'batters':role==='p'?'pitchers':'reserves']++;
    if(p.stats==null)totals.missingStats++;
    if(!(p.sourceUrl||p.source||p.identityUrl))totals.missingSource++;
    if(p.estimates?.length||p.speedEstimated||p.handEstimated||p.pitchingEstimated)totals.estimatedFields++;
    players.push({membership_key:key,role,source_id:p.id,raw:p});
   }
  }
  for(const id of c.startingOrder||[])if(!roleIds.b.has(id))issues.push({kind:'unknown_lineup_id',club:c.id,id});
  if(c.startingPitcherId&&!roleIds.p.has(c.startingPitcherId))issues.push({kind:'unknown_starter_id',club:c.id,id:c.startingPitcherId});
  const {batters,pitchers,reserveBatters,reservePitchers,...meta}=c;
  {
   if(['cpbl','npb','kbo','apbc'].includes(league))assert.ok(ctx.NightUniforms.hasPreset(c.id),'missing uniform preset '+c.id);
   meta.uniforms={};
   for(const side of ['home','away']){
    const kit=ctx.NightUniforms.defaultKit(c,side);
    for(const key of ctx.NightUniforms.COLORS)assert.ok(/^#[0-9a-f]{6}$/i.test(kit[key]),c.id+'/'+side+'/'+key);
    assert.ok(ctx.NightUniforms.PATTERNS.includes(kit.pattern),c.id+'/'+side+'/pattern');
    assert.ok(['block','script'].includes(kit.font)&&typeof kit.wordmark==='string'&&typeof kit.capMark==='string'&&typeof kit.frontNumber==='boolean',c.id+'/'+side+'/art');
    meta.uniforms[side]=kit;
   }
  }
  clubs.push({league,meta,players});
 }
 summary[league]=totals;
}
const aliases=JSON.parse(fs.readFileSync(aliasPath,'utf8'));
assert.equal(aliases.rows.length,180);
for(const a of aliases.rows){
 const c=clubs.find(c=>c.meta.id===a.club_id);
 const p=c?.players.find(p=>p.role===a.role&&p.source_id===a.web_id)?.raw;
 assert.ok(p,'missing legacy alias '+a.legacy_id);
 assert.equal(p.name,a.name,a.legacy_id);
 assert.equal(String(p.no),a.number,a.legacy_id);
}
const stadium=ctx.NightStadium;
const parkIds=[stadium.MOCHI_FACE_ID,stadium.MOCHI_LIONS_ID,stadium.MIE_FACE_ID,stadium.MIE_LOGOS_ID,stadium.MOMONGA_FACE_ID,stadium.MOMONGA_LOGOS_ID,stadium.YOSI_FACE_ID,stadium.YOSI_LOGOS_ID];
const specialParks=parkIds.map(id=>{
 const p=ctx.NightPlayers.parks.find(p=>p.id===id);
 assert.ok(p?.preset&&stadium.mochi(p),'missing special park '+id);
 const radii=Array.from({length:97},(_,i)=>ctx.NightPlayers.wallDistance(p,Math.PI/4-i*Math.PI/192));
 const heights=Array.from({length:97},(_,i)=>ctx.NightPlayers.fenceHeight(p,Math.PI/4-i*Math.PI/192));
 const boundary=Array.from({length:361},(_,i)=>stadium.boundary(p,Math.PI-i*Math.PI/180));
 for(const values of [radii,heights,boundary])assert.ok(values.every(v=>Number.isFinite(v)&&v>0),'invalid park samples '+id);
 const art=stadium.artLayout(p);
 assert.ok(art.decals.length>0&&art.decals.every(d=>typeof d.src==='string'&&[d.x,d.z,d.w,d.h].every(Number.isFinite)&&d.w>0&&d.h>0),'invalid park art '+id);
 return {id,source:p,radii,heights,boundary,outline:stadium.outline(p),art,angle_convention:'native: positive x toward source negative angle'};
});
assert.equal(new Set(specialParks.map(p=>p.id)).size,8);
for(const c of clubs.filter(c=>c.league==='custom'))assert.ok(parkIds.includes(c.meta.park),'custom home park '+c.meta.id);
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'registry.json'),JSON.stringify({schema:1,web_commit:aliases.web_commit,hashes,clubs,specialParks},null,2));
fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify({summary,issues,legacyMatched:180,opening:ctx.NightPlayers.openingLineups2026},null,2));
console.log(JSON.stringify({summary,issues,legacyMatched:180},null,2));
assert.equal(issues.length,0,'registry integrity issues; see audit.json');
console.log('NIGHTBALL roster inventory PASS');
