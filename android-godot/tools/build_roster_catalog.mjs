// Build a deterministic, append-only native catalog from the audited Web registry.
// Never replace legacy roster_data.gd or write user saves.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const [input,aliasesPath,out,dist]=process.argv.slice(2);
const registry=JSON.parse(fs.readFileSync(input,'utf8'));
const aliases=JSON.parse(fs.readFileSync(aliasesPath,'utf8'));
assert.equal(registry.web_commit,aliases.web_commit);
const legacyClubs=[...new Map(aliases.rows.map(a=>[a.legacy_club,a.club_id])).entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
assert.equal(legacyClubs.length,6);
const base=registry.clubs.filter(c=>['cpbl','npb','kbo','apbc'].includes(c.league));
const ordered=[...legacyClubs.map(id=>base.find(c=>c.meta.id===id)),...base.filter(c=>!legacyClubs.includes(c.meta.id))];
assert.equal(ordered.length,34);
const clubs=ordered.map((c,slot)=>{
 const roles={b:[],p:[],rb:[],rp:[]};
 for(const row of c.players) roles[row.role].push(row);
 for(const role of ['b','p']){
  const prior=aliases.rows.filter(a=>a.club_id===c.meta.id&&a.role===role).sort((a,b)=>a.index-b.index);
  const ids=new Set(prior.map(a=>a.web_id));
  roles[role]=[...prior.map(a=>{const row=roles[role].find(r=>r.source_id===a.web_id);assert.ok(row,a.legacy_id);return {...row,legacy_id:a.legacy_id,legacy_index:a.index};}),...roles[role].filter(r=>!ids.has(r.source_id))];
 }
 return {slot,league:c.league,id:c.meta.id,meta:c.meta,roles};
});
assert.equal(new Set(clubs.map(c=>c.id)).size,34);
assert.equal(clubs.reduce((n,c)=>n+c.roles.b.length+c.roles.p.length+c.roles.rb.length+c.roles.rp.length,0),1725);
// Stage 6-04 staging manifest: keep the live schema-1 catalog unchanged until
// the native reader, save bounds, kits and presentation support derived teams.
const derivedIds=['custom-team-mochinyami','custom-team-miichan','custom-team-momonga','custom-team-yosistamp','dream-cpbl','dream-npb','dream-kbo','dream-custom'];
const derived=derivedIds.map((id,index)=>{
 const c=registry.clubs.find(c=>c.meta.id===id);
 assert.ok(c,'missing derived club '+id);
 assert.equal(c.league,index<4?'custom':'dream');
 const roles={b:[],p:[],rb:[],rp:[]};
 for(const row of c.players){
  assert.ok(Object.hasOwn(roles,row.role),'invalid role '+row.role);
  assert.equal(row.membership_key,id+'/'+row.role+'/'+row.source_id);
  roles[row.role].push(row);
 }
 const keys=new Set(c.players.map(p=>p.membership_key));
 assert.equal(keys.size,c.players.length,'duplicate membership '+id);
 assert.equal(c.meta.startingOrder.length,9,'lineup length '+id);
 assert.equal(new Set(c.meta.startingOrder).size,9,'duplicate starter '+id);
 for(const p of c.meta.startingOrder)assert.ok(roles.b.some(r=>r.source_id===p),'missing starter '+p);
 assert.ok(roles.p.some(r=>r.source_id===c.meta.startingPitcherId),'missing pitcher '+id);
 return {slot:34+index,engine_id:40+index,id,league:c.league,meta:c.meta,roles};
});
const count=(rows)=>rows.reduce((n,c)=>n+Object.values(c.roles).reduce((m,r)=>m+r.length,0),0);
assert.equal(count(derived.slice(0,4)),226);
assert.equal(count(derived.slice(4)),136);
assert.equal(count(derived)+count(clubs),2087);
assert.equal(new Set([...clubs,...derived].map(c=>c.id)).size,42);
const staging={schema:1,status:'staging-only',web_commit:registry.web_commit,base_clubs:34,base_memberships:1725,clubs:derived};

console.log('NIGHTBALL derived roster staging PASS',derived.length,count(derived));
if(dist){
 const dir=path.join(path.dirname(out),'club_logos');
 fs.mkdirSync(dir,{recursive:true});
 for(const club of [...clubs,...derived]){
  const source=club.meta.logo;
  if(club.league==='dream'&&source==null){
   club.meta.native_logo=null;
   continue;
  }
  assert.ok(typeof source==='string'&&/^\.\/assets\/[a-zA-Z0-9_./-]+\.(png|svg|webp)$/i.test(source), 'invalid logo '+club.id);
  const resolved=path.resolve(dist,source);
  assert.ok(resolved.startsWith(path.resolve(dist,'assets')+path.sep),'logo outside assets');
  const ext=path.extname(resolved).toLowerCase();
  assert.ok(/^[a-z0-9-]+$/.test(club.id),'invalid club id');
  const filename=club.id+ext;
  const bytes=fs.readFileSync(resolved);
  assert.ok(bytes.length>0,'empty logo '+club.id);
  fs.writeFileSync(path.join(dir,filename),bytes);
  club.meta.native_logo='res://assets/generated/club_logos/'+filename;
  club.meta.logo_sha256=crypto.createHash('sha256').update(bytes).digest('hex');
 }
 console.log('NIGHTBALL club logos PASS',clubs.length, 'plus four custom logos');
}
fs.writeFileSync(path.join(path.dirname(out),'derived_roster_staging.json'),JSON.stringify(staging,null,2));
assert.equal(registry.specialParks.length,8);
const parks=registry.specialParks.map(p=>{
 assert.equal(p.radii.length,97);assert.equal(p.heights.length,97);assert.equal(p.boundary.length,361);
 const copy=JSON.parse(JSON.stringify(p));
 if(dist){
  const dir=path.join(path.dirname(out),'park_art');
  fs.mkdirSync(dir,{recursive:true});
  for(const d of copy.art.decals){
   assert.ok(/^\.\/assets\/[a-zA-Z0-9_./-]+\.(svg|png|webp)$/i.test(d.src),'invalid park art');
   const resolved=path.resolve(dist,d.src);
   assert.ok(resolved.startsWith(path.resolve(dist,'assets')+path.sep),'art outside assets');
   const bytes=fs.readFileSync(resolved);
   assert.ok(bytes.length>0);
   const hash=crypto.createHash('sha256').update(bytes).digest('hex');
   const filename=hash+path.extname(resolved).toLowerCase();
   fs.writeFileSync(path.join(dir,filename),bytes);
   d.native_asset='res://assets/generated/park_art/'+filename;
   d.sha256=hash;
  }
 }
 return copy;
});
fs.writeFileSync(path.join(path.dirname(out),'special_park_staging.json'),JSON.stringify({schema:1,status:'staging-only',web_commit:registry.web_commit,parks},null,2));
console.log('NIGHTBALL special park staging PASS',parks.length);
fs.writeFileSync(out,JSON.stringify({schema:1,web_commit:registry.web_commit,hashes:registry.hashes,clubs},null,2));
console.log('NIGHTBALL native catalog PASS',clubs.length);
