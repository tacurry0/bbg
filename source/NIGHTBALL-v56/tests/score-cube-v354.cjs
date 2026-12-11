const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
const ctx={};vm.createContext(ctx);vm.runInContext(read('game-hud.js').replace(/^export /gm,'')+'\nglobalThis.update=updateScoreCube;',ctx);
const update=ctx.update;
function node(dataset={},classes=[]){
 const set=new Set(classes);let value='';
 return {dataset,get textContent(){return value;},set textContent(v){value=String(v);},classList:{contains:n=>set.has(n),add:n=>set.add(n),remove:n=>set.delete(n),toggle(n,v){if(v)set.add(n);else set.delete(n);}}};
}
function board(){
 return {dataset:{},firstElementChild:null,rebuilds:0,
  set innerHTML(markup){
   this.markup=markup;this.rebuilds++;
   const c=node({},['score-cube']),attrs=new Map(),selectors=new Map(),bags=[],lamps=[];
   for(const side of ['away','home'])selectors.set('[data-score="'+side+'"]',node());
   for(const name of ['inning','half'])selectors.set('[data-'+name+']',node());
   for(const m of markup.matchAll(/data-bag="(\d+)"/g))bags.push(node({bag:m[1]},['cube-bag']));
   for(const m of markup.matchAll(/data-count="([BSO])" data-count-index="(\d+)"/g))lamps.push(node({count:m[1],countIndex:m[2]},['cube-lamp']));
   Object.assign(c,{bags,lamps,layouts:0,getBoundingClientRect(){this.layouts++;},getAttribute:n=>attrs.get(n),setAttribute:(n,v)=>attrs.set(n,v),querySelector:n=>selectors.get(n),querySelectorAll:n=>n==='[data-bag]'?bags:lamps});
   this.firstElementChild=c;
  }};
}
const team=(id)=>({id,name:id,logo:id+'.svg',color:'#123456'});
let score={away:0,home:0};
const g={teams:{away:team('a'),home:team('h')},outsNeeded:3,inning:1,half:'top',bases:[true,false,false],balls:1,strikes:0,outs:0,displayScore:()=>score};
const b=board();update(b,g);
const c=b.firstElementChild,bag=n=>c.bags.find(x=>+x.dataset.bag===n),lamp=(l,i)=>c.lamps.find(x=>x.dataset.count===l&&+x.dataset.countIndex===i);
const has=(n,cls)=>n.classList.contains(cls);
assert.equal(c.dataset.attack,'away');assert(has(bag(1),'lit'));assert(has(lamp('B',0),'lit'));assert(!has(bag(1),'cube-bag-flash'));assert(!has(lamp('B',0),'cube-lamp-flash'));assert.equal(c.layouts,0);
assert.equal(c.lamps.length,8);assert.equal(c.bags.length,3);assert.match(b.markup,/viewBox="0 0 156 120"/);assert.match(b.markup,/cube-rim-top/);assert.equal((b.markup.match(/class="cube-base"/g)||[]).length,3);
g.bases=[false,true,false];g.balls=2;score={away:2,home:0};update(b,g);
assert(!has(bag(1),'lit'));assert(has(bag(2),'lit'));assert(has(bag(2),'cube-bag-flash'));assert(has(lamp('B',1),'cube-lamp-flash'));assert(!has(lamp('B',0),'cube-lamp-flash'));assert(has(c.querySelector('[data-score="away"]'),'score-changed'));assert.equal(c.querySelector('[data-score="away"]').textContent,'2');assert.equal(c.layouts,1);
update(b,g);assert.equal(c.layouts,1);assert.equal(b.rebuilds,1);
g.balls=0;g.bases=[false,false,false];update(b,g);assert(!has(lamp('B',1),'lit'));assert(!has(lamp('B',1),'cube-lamp-flash'));assert(!has(bag(2),'cube-bag-flash'));assert.equal(c.layouts,1);
g.balls=2;g.bases=[false,true,false];update(b,g);assert(has(lamp('B',1),'cube-lamp-flash'));assert.equal(c.layouts,2);
g.half='bottom';score={away:0,home:0};update(b,g);assert.equal(c.dataset.attack,'home');assert(!has(c.querySelector('[data-score="away"]'),'score-changed'));
g.outsNeeded=4;g.outs=3;g.variety={effects:{reverse:true}};g.bases=[true,false,false];update(b,g);const d=b.firstElementChild;
assert.equal(d.lamps.length,9);assert(d.bags.find(x=>x.dataset.bag==='3').classList.contains('lit'));assert(!d.bags.find(x=>x.dataset.bag==='1').classList.contains('lit'));assert.equal(d.lamps.filter(x=>x.dataset.count==='O'&&has(x,'lit')).length,3);assert.equal(d.layouts,0);
const css=read('game-hud.css');
assert(css.includes('left:var(--hud-edge);top:7px;max-width:var(--hud-score-room)'));assert(css.includes('width:min(43%,calc(149 * var(--hud-u)))'));assert(!/\.center-pitch-stage[^{}]*>\.scoreboard[^{}]*\{[^{}]*(?:^|[;{])\s*(?:max-)?width\s*:/m.test(css),'no role-specific cube width');assert(css.includes('max-width:var(--hud-cube-room)'));assert(css.includes('--hud-cube-room:calc(100cqw - var(--hud-default-card-width) - 2 * var(--hud-edge) - 6px)'));assert(css.includes('aspect-ratio:156/120'));assert(css.includes('@media(prefers-reduced-motion:reduce)'));
for(const [file,asset] of [['index.html','game-hud.css'],['app.js','game-hud.js']]){
 const pin=read(file).match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert(pin&&read('sw.js').includes(pin),'live HUD and offline cache versions agree');
}
console.log('PASS v354 cube: original layout, raised bases, changed-only animation, repeated render, clearing counts, reverse bases and four-out rule');

// v355: actual independent panel geometry, recessed wells, multi-digit score fitting.
assert.match(b.markup,/class="cube-center-spine"/);
assert.equal((b.markup.match(/class="cube-score-panel"/g)||[]).length,2);
assert.equal((b.markup.match(/class="cube-count-panel"/g)||[]).length,3);
assert.equal((b.markup.match(/class="cube-lamp-well"/g)||[]).length,9);
assert.equal((b.markup.match(/class="cube-bag-shadow"/g)||[]).length,3);
const awayNode=d.querySelector('[data-score="away"]');
score={away:123,home:45};update(b,g);assert(has(awayNode,'cube-score-wide'));assert(!has(awayNode,'cube-score-extra-wide'));
score={away:1234,home:45};update(b,g);assert(!has(awayNode,'cube-score-wide'));assert(has(awayNode,'cube-score-extra-wide'));
score={away:9,home:45};update(b,g);assert(!has(awayNode,'cube-score-wide'));assert(!has(awayNode,'cube-score-extra-wide'));
console.log('PASS v355: structural bevel, distinct panels, raised-base shadows, four-out lamp wells and multi-digit scores');

// v356: all three bases share the exact path and depth. Translation only,
// not nonuniform scaling or arbitrary vertex changes. First and third
// occupy mirrored centers on the top face.
const blocks=[...b.markup.matchAll(/<g class="cube-base" transform="translate\(([\d.]+) ([\d.]+)\)">([\s\S]*?)<\/g>/g)];
assert.equal(blocks.length,3);
const shape=m=>m[3].replace(/data-bag="\d+"/g,'data-bag="base"');
assert.equal(shape(blocks[0]),shape(blocks[1]));assert.equal(shape(blocks[1]),shape(blocks[2]));
assert.equal(+blocks[0][1]+ +blocks[2][1],156);assert.equal(blocks[0][2],blocks[2][2]);assert.equal(+blocks[1][1],78);
assert.match(b.markup,/M4 26 78 3 152 26 78 49Z/);
assert.match(b.markup,/matrix\(1 \.3108108108 0 1 4 26\)/);
assert.match(b.markup,/matrix\(1 -\.3108108108 0 1 78 49\)/);
assert.equal((b.markup.match(/width="74" height="67"/g)||[]).length,2);
const wells=[...b.markup.matchAll(/<ellipse cx="([\d.]+)" cy="9.5" rx="([\d.]+)" ry="7.35"/g)];
assert.equal(wells.length,9);
for(const m of wells){assert(+m[1]- +m[2]>=16);assert(+m[1]+ +m[2]<66.6);}
console.log('PASS v356: identical base paths and thickness, mirrored first/third centers, common face projection and lamp bounds');

// The common width and shared clearance must not depend on compact pitching cards.
assert(css.includes('--hud-card-width:var(--hud-default-card-width)'));
assert(css.includes('#stage.center-pitch-stage{--hud-card-width:min(43cqw,calc(172 * var(--hud-u)))}'));
assert(!css.includes('width:min(32%,calc(130 * var(--hud-u)))'));
console.log('PASS v357: shared score width and max-width; defensive player-card size preserved');
