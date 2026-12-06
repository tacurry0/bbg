// Build a deterministic, append-only native catalog from the audited Web registry.
// Never replace legacy roster_data.gd or write user saves.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [input,aliasesPath,out]=process.argv.slice(2);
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
fs.writeFileSync(out,JSON.stringify({schema:1,web_commit:registry.web_commit,hashes:registry.hashes,clubs},null,2));
console.log('NIGHTBALL native catalog PASS',clubs.length);
