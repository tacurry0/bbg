// Export the final registered rosters (including expansion, nations and characters).
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist');
Object.assign(globalThis,{window:globalThis,localStorage:{getItem:()=>null,setItem(){},removeItem(){}}});
for(const file of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams'])
 vm.runInThisContext(fs.readFileSync(path.join(dist,file+'.js'),'utf8'),{filename:file+'.js'});
const clubs=NightTeams.playable.map(t=>({id:t.id,league:t.league||t.country||'cpbl',players:[...t.batters,...t.pitchers,...(t.reserveBatters||[]),...(t.reservePitchers||[])].map(p=>({
 id:p.id,name:p.name,no:p.no,englishName:p.englishName||p.nameEn||p.nameEN||p.romanizedName||p.romanName||p.latinName||null,nativeName:p.nativeName||null
}))}));
process.stdout.write(JSON.stringify(clubs));
