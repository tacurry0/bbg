// Apply the signed-off game-slot deltas once, after the original roster builders.
// Historical data stays outside the objects copied into saves and network messages.
(()=>{
 'use strict';
 const bios=globalThis.NightBios26, values=globalThis.NightValues26, records=globalThis.NightRecords26;
 if(!bios||!values||!records)return;
 const info=p=>bios[p?.id];
 const korean=p=>/^(kbo-|apbc-korea-)/.test(p?.id);
 const japanese=p=>/^(npb-|apbc-japan-)/.test(p?.id);
 function lettering(p){
  const b=info(p);
  if(korean(p)&&b?.native)return b.native;
  if(japanese(p)&&b?.latin){
   const name=b.latin.trim();
   // The NPB farm feed without commas uses GIVEN FAMILY in uppercase.
   // APBC reserve lists are FAMILY GIVEN, including uppercase entries.
   const family=name.includes(',')?name.split(',')[0]:
    p.id.startsWith('npb-')&&name===name.toUpperCase()?name.split(/\s+/).at(-1):name.split(/\s+/)[0];
   return family.toUpperCase();
  }
  return b?.back??p?.name;
 }
 function history(p,kind){
  const key=info(p)?.key;
  return key&&records[key]?.[kind]||[];
 }
 function league(p){
  const level=p.statsLevel||'';
  const name=level.match(/^(NPB|KBO|CPBL|MLB)/)?.[1]||(!level&&!p.competition?'CPBL':'');
  return name+(/ファーム|二軍/.test(level)?' 二軍':'');
 }
 function stats(kind,row){
  const s={};
  records.columns[kind].forEach((key,i)=>{if(Number.isFinite(row[i+2]))s[key]=row[i+2];});
  const divide=(k,n,d)=>{if(Number.isFinite(n)&&d>0)s[k]=n/d;};
  if(kind==='pitching'){
   if(s.outs!=null){
    s.ip=s.outs/3;s.ipText=String(Math.floor(s.ip))+(s.outs%3?'.'+s.outs%3:'');
    divide('era',s.er*27,s.outs);divide('whip',s.bb+s.h,s.ip);
    for(const k of ['so','bb','hr'])divide(k==='so'?'k9':k+'9',s[k]*9,s.ip);
   }
  }else if(kind==='batting'){
   divide('avg',s.h,s.ab);divide('slg',s.tb,s.ab);
   divide('obp',s.h+s.bb+s.hbp,s.ab+s.bb+s.hbp+s.sf);
   if(s.slg!=null&&s.obp!=null)s.ops=s.slg+s.obp;
  }else divide('fpct',s.po+s.a,s.po+s.a+s.e);
  return s;
 }
 function season(p){
  const kind=p.pos==='P'?'pitching':'batting', l=league(p);
  const row=history(p,kind).find(r=>r[0]===l&&r[1]===2026);
  if(row)return stats(kind,row);
 }
 function apply(p){
  const bio=info(p);if(!bio)return;
  const {pitchDetails,portrait,equipment,motionIds,...delta}=values[p.id]||{};
  Object.assign(p,delta);
  // Only change a held shirt number via the reviewed metadata patch.
  if(p.no!=null&&typeof p.no==='number')p.no=String(p.no);
  for(const [key,part] of Object.entries({portrait,equipment,motionIds})){
   if(part)p[key]={...p[key],...part};
  }
  if(pitchDetails){
   const details={...p.pitchDetails};
   for(const [id,d] of Object.entries(pitchDetails)){
    if(!p.pitches.includes(id))throw Error('Unknown pitch '+p.id+'/'+id);
    const old=details[id]||{};
    details[id]={...old,...d};
    // Never attach an unrelated radar reading to a new estimated pitch.
    if(!Number.isFinite(d.measuredAverage)&&d.speedBasis==='ゲーム用推定'){
     for(const k of ['measuredAverage','measuredMax','sourceUrl','samples'])delete details[id][k];
    }
   }
   p.pitchDetails=details;
   const fast=pitchDetails.fast;
   if(fast){
    const measured=Number.isFinite(fast.measuredAverage);
    p.speedEstimated=!measured;
    p.velocityEvidence={...p.velocityEvidence,fastAvg:fast.measuredAverage??fast.speed,
     fastAvgEstimated:!measured,fastMax:fast.measuredMax??null,speedBasis:fast.speedBasis};
   }
  }
  const verified=[];
  if(bio.throws&&p.throwHand===bio.throws)verified.push('throwHand');
  if(p.hand===(p.pos==='P'?bio.throws:bio.bats)&&p.hand)verified.push('hand');
  if(delta.role)verified.push('role');
  for(const k of verified)if(k+'Estimated' in p)p[k+'Estimated']=false;
  if(Array.isArray(p.estimates))p.estimates=p.estimates.filter(k=>!verified.includes(k));
  const s=season(p);
  if(s){
   const changed={...p.stats,...s};
   for(const [k,dest] of Object.entries({g:'games',so:'k','2b':'doubles','3b':'triples',sv:'saves',hld:'holds'})){
    if(s[k]!=null)changed[dest]=s[k];
   }
   p.stats=changed;
  }
 }
 const teams=[...NightTeams.all,...NightTeams.npb,...NightTeams.kbo,...NightTeams.international];
 const players=new Set(teams.flatMap(t=>[...t.batters,...t.pitchers,...(t.reserveBatters||[]),...(t.reservePitchers||[])]));
 for(const p of Object.values(globalThis.NightAPBCCandidates||{}).flat())players.add(p);
 for(const p of players){apply(p);globalThis.NightPositions26?.apply(p);}
 // The APBC picker merges its original number after reading the roster.
 for(const t of NightTeams.international){
  for(const p of [...t.batters,...t.pitchers]){
   const old=globalThis.NightAPBCOfficialOverrides?.[t.id]?.[p.name];
   if(old&&values[p.id]?.no!=null)old.no=p.no;
  }
 }
 // Reuse a club reading for a national reserve only when the person ID matches.
 const readings=new Map(Object.entries(bios).filter(([id,b])=>id.startsWith('kbo-')&&b.key&&b.reading).map(([,b])=>[b.key,b.reading]));
 for(const p of players){
  if(!korean(p))continue;
  const b=info(p),reading=b?.reading||readings.get(b?.key);
  if(!reading)continue;
  const old=p.name;
  p.name=reading.normalize('NFKC').trim().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s·・]+/g,'・');
  const aliases=globalThis.NightAPBCOfficialOverrides?.['apbc-korea'];
  if(p.id.startsWith('apbc-korea-')&&aliases?.[old])aliases[p.name]=aliases[old];
 }
 globalThis.NightRoster26=Object.freeze({info,history,league,stats,season,korean,japanese,lettering});
 globalThis.NightHistorySkills?.build(players,globalThis.NightRoster26);
})();
