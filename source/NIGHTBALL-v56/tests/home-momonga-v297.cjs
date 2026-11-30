// In-game model cutout is decorative and cached; no extra live 3D context.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const markup=read('index.html'),css=read('home-motion.css'),sw=read('sw.js');
const hero=markup.match(/<section class="menu-hero"[\s\S]*?<\/section>/)[0];
assert(hero.includes('class="nb-home-momonga" src="./assets/menu/momonga-v297.webp" alt="" aria-hidden="true"'));
assert(hero.includes('class="nightball-logo"')&&hero.includes('data-home-clip="hero"'));
for(const value of ['position:absolute','max-width:34%','pointer-events:none','object-fit:contain','z-index:2'])
 assert(css.match(/#home \.menu-hero \.nb-home-momonga \{[^}]+\}/)[0].includes(value),value);
assert(css.includes('@media (prefers-reduced-motion:no-preference) {\n #home .nb-home-momonga'));
assert(css.includes('#home.nb-home-motion-paused .nb-home-momonga {animation-play-state:paused;}'));
const img=fs.readFileSync(path.join(root,'assets/menu/momonga-v297.webp'));
assert.equal(img.toString('ascii',0,4),'RIFF');assert.equal(img.toString('ascii',8,12),'WEBP');
assert(img.length>1000&&img.length<160000);
assert(sw.includes("'./assets/menu/momonga-v297.webp'")&&sw.includes("'./home-motion.css?v=297'"));
assert(markup.includes('home-motion.css?v=297')&&markup.includes('app.js?v='+fs.readFileSync(path.resolve(root,'../VERSION'),'utf8').trim())&&read('app.js').includes('music.js?v=297'));
console.log('PASS v297: home hero retains original clip/logo, model image shown, non-interactive responsive decoration, animation pause/reduced motion, offline asset and versioned imports');
