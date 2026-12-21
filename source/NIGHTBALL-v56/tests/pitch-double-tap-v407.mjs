// Exercise the actual picker with touch events, including a grid rebuild between taps.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>button{touch-action:none;width:95px;height:52px}svg{display:none}</style><section id="stage"><div id="deck"><div id="types"></div></div></section>');
 await page.addScriptTag({path:fileURLToPath(new URL('../dist/pitch-picker.js',import.meta.url))});
 await page.evaluate(()=>{
  const g=window.game={pitcher:{id:'P',pitches:['fast','slider']},pitchType:'fast',phase:'aim',
   regularPlay:true,plateAppearanceKey:'one',pitchingStats:{P:{pitches:0}}};
  const picker=NightPitchPicker.create({
   deck:document.querySelector('#deck'),types:document.querySelector('#types'),stage:document.querySelector('#stage'),
   spec:(_,id)=>({name:id,speed:140,bx:id==='fast'?0:1}),isLive:()=>true,
   onSelect(owner,id,toggle){
    if(owner.pitchType!==id)owner.maxEffort=false;
    owner.pitchType=id;
    if(toggle)owner.maxEffort=!owner.maxEffort;
    refresh();
   }
  });
  window.refresh=(ro=false)=>picker.update(g,{show:true,readOnly:ro,enabled:!ro});
  refresh();
 });
 const tap=id=>page.locator('[data-pitch="'+id+'"]').tap();
 const active=()=>page.locator('.pitch-effort').count();
 await tap('slider');assert.equal(await active(),0);
 await tap('slider');assert.equal(await active(),1);
 assert.equal(await page.locator('.effort-mark').textContent(),'全力');
 await tap('slider');await tap('slider');assert.equal(await active(),0);
 await tap('fast');await page.waitForTimeout(400);await tap('fast');assert.equal(await active(),0);
 await page.evaluate(()=>game.pitchingStats.P.pitches++);
 await tap('fast');assert.equal(await active(),0);
 await page.evaluate(()=>game.plateAppearanceKey='two');
 await tap('fast');assert.equal(await active(),0);
 await tap('fast');assert.equal(await active(),1);
 await tap('slider');assert.equal(await active(),0);
 await page.evaluate(()=>refresh(true));
 const opponent=page.locator('[data-pitch=fast]');
 assert.equal(await opponent.isDisabled(),true);
 await opponent.tap({force:true});await opponent.tap({force:true});
 assert.deepEqual(await page.evaluate(()=>[game.pitchType,game.maxEffort]),['slider',false]);
 console.log('PASS v407 touch toggle, time limit, pitch and batter boundaries, opponent repertoire');
} finally {await browser.close();}
