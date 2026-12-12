// The guest receives the authoritative completed report, not its render mirror.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
Object.assign(globalThis,{window:globalThis,localStorage:{getItem:()=>null,setItem(){},removeItem(){}}});
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','festival','derby','real-board','variety','game'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const app=read('app.js'),cut=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);assert(i>=0&&j>i);return app.slice(i,j);};
const resultCode=cut(' function onlineRematchButtons(){',' // Online pregame')+
 cut(' function onlineGuestData(m){',' // The guest\'s innings')+
 cut(' let finalResultState=null;',' function finish(g){');
const bat=(ab,h,hr,rbi,r)=>({ab,pa:ab,h,hr,rbi,r,k:1,bb:0}),pitch=(outs,k,runs)=>({outs,k,runs,h:3,bb:1,pitches:29});
function pair(hostHome,hs,as,opts={}){
 const host=new NightGame('match','standard',()=>{},{userHome:hostHome,remoteSide:hostHome?'away':'home',onlineMatch:true,innings:3,...opts});
 const guest=new NightGame('match','standard',()=>{},{userHome:!hostHome,remoteSide:hostHome?'home':'away',onlineMatch:true,clubs:host.teams,innings:3,...opts});
 host.onlineGame=guest.onlineGame=true;guest.mirror=true;
 host.inning=4;host.homeScore=hs;host.awayScore=as;host.home=[0,1,0,hs-1];host.away=[0,1,0,as-1];host.homeHits=7;host.awayHits=4;
 host.walkoffWin=hs>as;host.setPhase('ended');
 // Pinch hitter and reliever appear only in the host's true participants.
 for(const side of ['home','away']){
  const club=host.teams[side],id=host.participants[side][0],sub=club.batters.find(p=>!host.participants[side].includes(p.id)).id;
  host.participants[side].push(sub);host.removedPlayers[side].push(id);
  host.box[id]=bat(2,1,0,0,0);host.box[sub]=bat(2,2,side==='home'?1:0,2,1);
  const used=side===host.userSide?host.usedPitchers:host.usedCpuPitchers,starter=used[0],reliever=club.pitchers.findIndex((p,i)=>i!==starter);
  used.push(reliever);host.pitchingStats[club.pitchers[starter].id]=pitch(6,3,1);host.pitchingStats[club.pitchers[reliever].id]=pitch(6,5,0);
 }
 if(hs!==as){const winner=hs>as?'home':'away',loser=winner==='home'?'away':'home';host.leadDecision={side:winner,winner:host.teams[winner].pitchers[0].id,loser:host.teams[loser].pitchers[0].id};}
 return {host,guest};
}
(async()=>{
 const R=await import('../dist/results.js');
 const {PlayReview}=await import('../dist/play-review.js');
 for(const hostHome of [true,false])for(const [hs,as] of [[4,2],[2,4],[2,2]]){
  const {host,guest}=pair(hostHome,hs,as);
  const orig=R.buildMatchReport(host),packet=JSON.parse(JSON.stringify(R.buildOnlineMatchEnd(host,'round1')));
  assert(JSON.stringify(packet).length<60000,'result fits the reliable channel');
  assert(!('interview' in packet.report),'interview must be local to the player');
  const report=R.readOnlineMatchReport(guest,packet);
  assert(report);assert.equal(report.innings,4);
  assert.equal(R.lineScoreHTML(report),R.lineScoreHTML(orig));
  for(const side of ['home','away']){
   assert.equal(R.playerBoxHTML(report,side),R.playerBoxHTML(orig,side));
   assert.equal(report.teams[side].batters.length,guest.participants[side].length+1,'substitutes are present');
   assert.equal(report.teams[side].pitchers.length,2,'relievers are present');
  }
  assert.equal(R.resultHighlightsHTML({...report,interview:null}),R.resultHighlightsHTML({...orig,interview:null}));
  const guestWon=guest.userSide==='home'?hs>as:as>hs;
  assert.equal(!!report.interview,guestWon);
  if(guestWon)assert(report.teams[guest.userSide].batters.some(p=>p.name===report.interview.name)||report.teams[guest.userSide].pitchers.some(p=>p.name===report.interview.name));
  const outcome=hs===as?'draw':guestWon?'win':'loss';
  assert(R.finalScoreCard(report,guest.userSide).includes('data-outcome="'+outcome+'"'));
  // Run the actual guest receive path and shared final-result controller,
  // without ever applying the final streamed game-state packet.
  let rendered='',recorded=0,history=0,ui=0;
  const online={role:'guest',started:true,ended:false,conditionSeed:'round1',mySide:guest.userSide,homeClub:guest.teams.home.id,awayClub:guest.teams.away.id,sync:{},session:{open:true}};
  const ctx=vm.createContext({...R,online,game:guest,saved:false,modalKind:'',performance:{now:()=>0},review:new PlayReview(),playFeedback:{pendingReplay:true},$:()=>({}),NightTeams,NightRecordRoom:{recordResult(){history++;}},recordOnlineResult(){recorded++;},djFinal(){},updateUI(){ui++;},loadOnlineRecord:()=>({byOpponent:{}}),uiEscape:v=>v,modalTitle:()=>'<h2>試合終了</h2>',modal(html,kind){rendered=html;ctx.modalKind=kind;}});
  vm.runInContext(resultCode,ctx);
  ctx.onlineGuestData({...packet,matchId:'previous'});assert.equal(recorded,0);
  ctx.onlineGuestData(packet);
  assert.equal(recorded,1);assert.equal(history,1);assert.equal(ui,1);assert.equal(guest.phase,'ended');assert(ctx.saved);assert.equal(guest.homeScore,hs);assert.equal(guest.awayScore,as);
  assert.equal(ctx.modalKind,'result');assert(rendered.includes('ui-final-card')&&rendered.includes('イニング別スコア')&&rendered.includes('勝利投手')&&rendered.includes('本塁打'));
  assert(!rendered.includes('replay-gallery'),'a guest without local recorded clips keeps the ordinary authoritative result');
  // The same tabs as ordinary versus mode, with the original guest actions.
  vm.runInContext("finalResultState.tab='away';showFinalResult()",ctx);
  assert(rendered.includes('打撃成績')&&rendered.includes('投手成績')&&rendered.includes('交代')&&rendered.includes('data-action="online-exit"'));
  ctx.onlineGuestData({t:'rematch',swap:true});assert(rendered.includes('再戦する')&&rendered.includes('サイド入替')&&rendered.includes('打撃成績'));
  ctx.onlineGuestData(packet);assert.equal(recorded,1);assert.equal(history,1);
  ctx.onlineGuestData({t:'state',s:{seq:100,phase:'aim'}});assert.equal(guest.phase,'ended');
  assert.equal(R.readOnlineMatchReport(guest,{...packet,report:null}),null);
  const invalid=structuredClone(packet);invalid.report.teams.home.line[0]='<script>';assert.equal(R.readOnlineMatchReport(guest,invalid),null);
  const fake=structuredClone(packet);fake.report.teams.home.batters[0].name='<script>';fake.report.teams.home.batters[0].h='<script>';const cleaned=R.readOnlineMatchReport(guest,fake);assert(cleaned);assert(!R.playerBoxHTML(cleaned,'home').includes('<script>'));
 }
 for(const opts of [{variety:{mode:'select'}},{realBoard:true}]){
  const {host,guest}=pair(true,3,2,opts);const p=R.buildOnlineMatchEnd(host,'special');assert(R.readOnlineMatchReport(guest,JSON.parse(JSON.stringify(p))));assert.equal(!!p.variety,!!host.variety);
 }
 assert(app.includes('online.lastEnd=buildOnlineMatchEnd(data,online.conditionSeed)'));
 assert(app.includes("b.dataset.finalTab&&finalResultState"));
 console.log('PASS v313: authoritative results, host/guest sides and win/loss/draw, extra innings, pinch hitter/reliever, local interview, tabs, rematch, stale/duplicate end, safe wire reports, special modes');
})().catch(e=>{console.error(e);process.exitCode=1});
