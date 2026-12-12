const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
require('../dist/match-quality.js');

// Feed text emitted by the actual report renderer through the shipped DOM
// localization traversal; names and numbers remain data, not message keys.
function fixture(texts){
 const root={nodeType:1,childNodes:[],matches:()=>false,getAttribute:()=>null};
 const context=vm.createContext({document:{documentElement:root,querySelectorAll:()=>[]},Node:{ELEMENT_NODE:1,TEXT_NODE:3},MutationObserver:class{observe(){}disconnect(){}},localStorage:{getItem:()=>null}});
 for(const file of ['i18n-catalog','i18n'])vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),context);
 const nodes=texts.map(data=>({nodeType:3,data,parentElement:root}));root.childNodes.push(...nodes);
 return {nodes,i18n:context.NightI18n};
}
const decode=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');

(async()=>{
 const {lineScoreHTML,resultHighlightsHTML}=await import('../dist/results.js');
 for(const side of ['away','home']){
  const team=(name,runs)=>({name,logo:'',score:runs,hits:1,line:[runs],batters:[],pitchers:[]});
  const report={innings:1,ended:true,heroes:[],decision:null,teams:{away:team('Custom <A> & Club',2),home:team('Home Club',side==='home'?3:0)}},before=JSON.stringify(report);
  const html=resultHighlightsHTML(report),header=lineScoreHTML(report).match(/<th scope="col">([^<]+)<\/th><\/tr><\/thead>/)[1];
  assert.equal(header,'安打','the hit column has baseball context instead of the ambiguous one-character word');
  assert(!lineScoreHTML({...report,hideHits:true}).includes('>安打<'),'hideHits contract remains intact');
  assert(html.includes('Custom &lt;A&gt; &amp; Club'));assert(!html.includes('<A>'),'a report team name cannot inject markup');
  const turn=html.match(/class="match-turning-point"><small>([^<]+)<\/small><strong>(.*?)<\/strong>/),f=fixture([turn[1],decode(turn[2]),header]);
  const club=side==='away'?'Custom <A> & Club':'Home Club',runs=side==='away'?2:3;
  for(const [lang,heading,inning,hits] of [['zh-TW','比賽走勢',side==='away'?'1局上':'1局下','安打'],['ko','경기 흐름',side==='away'?'1회 초':'1회 말','안타'],['ja','試合の流れ',side==='away'?'1回表':'1回裏','安打']]){
   f.i18n.setLanguage(lang);
   const sentence=lang==='zh-TW'?`${inning} ${club}攻下${runs}分`:lang==='ko'?`${inning} ${club} ${runs}득점`:`${inning} ${club}が${runs}得点`;
   assert.equal(f.nodes[0].data,heading);assert.equal(f.nodes[1].data,sentence);assert.equal(f.nodes[2].data,hits);
   if(lang!=='ja')assert(!/[\u3040-\u30ff]/.test(f.nodes.map(n=>n.data).join(' ')),'new report copy has no leftover Japanese grammar');
  }
  assert.equal(JSON.stringify(report),before,'rendering and translation leave official report data unchanged');
 }
 console.log('PASS v383: actual report hit column, top/bottom scoring story, 3-language switching, escaped custom names and immutable report data.');
})().catch(error=>{console.error(error);process.exitCode=1;});
