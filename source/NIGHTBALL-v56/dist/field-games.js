// All paired outcomes are decided by the host. Times are ms from the start
// of this break, never wall-clock values from the other device.
export const games={
 look:'あっち向いてホイ',bomb:'爆弾パス',toss:'胴上げ',spin:'手つなぎ回転',duet:'ペアダンス',back:'背中合わせ',
 tag:'鬼ごっこ',five:'ハイタッチ',hug:'ハグ',arm:'肩組み',ride:'おんぶ',
 head:'頭に乗せる',rps:'じゃんけん',push:'押し相撲',catch:'キャッチボール',photo:'記念撮影',dance:'一緒に踊る'
};
export const directions=['up','right','down','left'];
export const arrows=['↑','→','↓','←'];
export const dances=i=>i===3||i>=24&&i<32;
export const walking=k=>['tag','catch','arm','ride','head'].includes(k);
export const linked=k=>['arm','ride','head'].includes(k);
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const home=p=>Math.hypot(p.x,p.y)<2.6;
export const activeDance=p=>p.active&&dances(p.emote);
export const throws=['✊','✌️','✋'];
export const needsNear=k=>!['tag','catch','bomb','look','duet'].includes(k);
const kinds=Object.keys(games);
const isSide=n=>n===0||n===1;
export function validRoom(s){
 if(!s||!(s.kind===''||kinds.includes(s.kind))||!isSide(s.lead)||!Number.isSafeInteger(s.rev))return false;
 for(const key of ['at','x','y','a','cool','meter','fly','land','end','boom','hit']){
  if(!Number.isFinite(s[key])||Math.abs(s[key])>Number.MAX_SAFE_INTEGER)return false;
 }
 return Math.abs(s.x)<200&&Math.abs(s.y)<200&&Math.abs(s.meter)<=12&&
  (s.invite===''||kinds.includes(s.invite))&&isSide(s.from)&&isSide(s.it)&&isSide(s.ball)&&
  Number.isInteger(s.track)&&dances(s.track)&&[-2,-1,0,1].includes(s.win)&&
  Number.isSafeInteger(s.round)&&s.round>=0&&Number.isFinite(s.reveal)&&
  Array.isArray(s.points)&&s.points.length===2&&s.points.every(n=>[0,1,2].includes(n))&&
  Array.isArray(s.show)&&s.show.length===2&&s.show.every(n=>Number.isInteger(n)&&n>=-1&&n<=(s.kind==='look'?3:2));
}
function fresh(rev=0){
 return {rev,kind:'',lead:0,at:0,x:0,y:0,a:0,invite:'',from:0,cool:0,it:0,track:3,
  round:0,reveal:0,points:[0,0],meter:0,show:[-1,-1],win:-2,end:0,ball:0,fly:0,land:0,boom:-10000,hit:-10000};
}
export function referee(players){
 let s=fresh(),choices=[-1,-1],lastTap=[-100,-100],lastCrash=-2000;
 const apart=()=>gap(...players);
 function stop(){s=fresh(s.rev+1);}
 function begin(k,lead,now){
  const a=players[lead],b=players[1-lead];
  if(needsNear(k)&&apart()>5.5)return;
  if(k==='dance'&&!activeDance(a))return;
  choices=[-1,-1];
  s={...fresh(s.rev+1),kind:k,lead,at:now,it:lead,ball:lead,cool:now+1500,
   x:(a.x+b.x)/2,y:(a.y+b.y)/2,a:Math.atan2(b.x-a.x,b.y-a.y)};
  if(k==='dance')s.track=a.emote;
  if(k==='duet')s.track=24;
  if(k==='bomb'){
   s.cool=now+9000+Math.floor(Math.random()*4500);
   s.land=now+600;
  }
  if(k==='toss'||k==='spin'){s.end=now+(k==='spin'?4400:3600);s.boom=now+1200;}
  if(k==='five'||k==='hug')s.end=now+(k==='five'?1600:3500);
 }
 function result(win,now){
  s.win=win;s.end=now+2300;
 }
 function input(i,key,now){
  if(key==='stop'){stop();return;}
  if(!s.kind){
   if(key==='join'){begin('dance',1-i,now);return;}
   if(key==='accept'&&s.invite&&s.from!==i&&now<s.cool){begin(s.invite,s.from,now);return;}
   if(!kinds.includes(key)||key==='dance'||needsNear(key)&&apart()>5.5)return;
   if(s.invite===key&&s.from!==i&&now<s.cool){begin(key,s.from,now);return;}
   s.invite=key;s.from=i;s.cool=now+9000;
   return;
  }
  if(s.end)return;
  if(s.kind==='look'&&!s.reveal&&directions.includes(key)&&choices[i]<0){
   choices[i]=directions.indexOf(key);
   if(!choices.includes(-1)){
    s.show=choices.slice();s.reveal=now+1600;
    const winner=choices[0]===choices[1]?s.it:1-s.it;
    if(++s.points[winner]===2)result(winner,now);
   }
  }
  if(s.kind==='duet'&&key==='nextbeat'&&now-s.at>=400){
   s.track=s.track===31?24:s.track+1;s.at=now;s.boom=now;
  }
  if(s.kind==='bomb'&&key==='throw'&&s.ball===i&&now>=s.land&&now<s.cool){
   s.fly=now;s.land=now+Math.min(800,s.cool-now);s.ball=1-i;
  }
  if(s.kind==='rps'&&['rock','scissors','paper'].includes(key)&&choices[i]<0){
   choices[i]=['rock','scissors','paper'].indexOf(key);
   // Keep unrevealed hands out of the published snapshot.
   if(!choices.includes(-1)){
    s.show=choices.slice();
    result(choices[0]===choices[1]?-1:(choices[0]+1)%3===choices[1]?0:1,now);
   }
  }
  if(s.kind==='push'&&key==='tap'&&now>=s.at+1000&&now-lastTap[i]>=60){
   lastTap[i]=now;s.meter+=i?-1:1;
   if(Math.abs(s.meter)>=10)result(i,now);
  }
  if(s.kind==='catch'&&key==='throw'&&s.ball===i&&now>=s.land){
   s.fly=now;s.land=now+Math.max(520,Math.min(2200,apart()*39));s.ball=1-i;
  }
 }
 function tick(now){
  if(s.end&&now>=s.end){stop();return;}
  if(s.end)return;
  if(s.kind==='bomb'&&now>=s.cool){s.boom=now;result(1-s.ball,now);return;}
  if(s.kind==='look'&&s.reveal&&now>=s.reveal){
   s.it=1-s.it;s.round++;s.reveal=0;s.show=[-1,-1];choices=[-1,-1];
  }
  if(s.invite&&(now>=s.cool||needsNear(s.invite)&&apart()>5.5))s.invite='';
  if(s.kind==='tag'&&now>=s.cool&&apart()<1.85){
   s.it=1-s.it;s.cool=now+2000;
  }
  if(s.kind==='push'&&!s.end&&now>=s.at+11000)result(s.meter===0?-1:s.meter>0?0:1,now);
  if((!s.kind||s.kind==='dance')&&players.every(home)&&
    (s.kind==='dance'||players.every(activeDance))&&now-s.boom>3400)s.boom=now;
  if(!s.kind&&!s.invite&&apart()<1.78&&now-lastCrash>1800&&players.some(p=>p.dash&&!p.move)){
   lastCrash=s.hit=now;
  }
 }
 return {get state(){return s;},tick,input};
}

// Both screens use the same leader and layout, including while carrying
// a moving passenger. Underlying baseball positions are never changed.
export function formation(s,ps,now){
 const k=s.kind;
 if(!k||k==='tag'||k==='catch')return;
 const a=ps[s.lead],b=ps[1-s.lead],age=now-s.at;
 if(linked(k)){
  const side=k==='arm'?1.35:0,back=k==='ride'?.9:0;
  b.x=a.x+Math.cos(a.a)*side-Math.sin(a.a)*back;
  b.y=a.y-Math.sin(a.a)*side-Math.cos(a.a)*back;
  b.a=a.a;b.running=k==='arm'&&a.running;
  return;
 }
 const front=['photo','dance','duet','toss','back'].includes(k);
 const sway=k==='hug'?.13*Math.sin(age*.006):0;
 const axis=front?Math.PI/2:s.a+sway+(k==='spin'?Math.PI*6*(.5-.5*Math.cos(Math.PI*Math.min(1,age/4400))):0);
 const space=({look:1.72,bomb:2.35,toss:.72,spin:1.04,duet:1.52,back:.73,five:1.08,hug:.64,rps:1.8,push:.99,photo:.92,dance:1.32})[k];
 const shift=k==='push'?s.meter*.16*(s.lead?-1:1):0;
 for(const [j,p] of [a,b].entries()){
  const side=j?1:-1;
  const d=side*space+shift;
  p.x=s.x+d*Math.sin(axis);p.y=s.y+d*Math.cos(axis);
  p.a=k==='back'?Math.PI-side*.88:k==='toss'&&!j?Math.PI-.7:front?Math.PI:axis+j*Math.PI;
  p.running=false;
 }
}
