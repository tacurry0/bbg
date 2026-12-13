// Local substitutions only. No promise can invoke play(); a miss is final for this event.
import { clips } from './match-clips.js?v=391';
// IR length/decay (s), wet, terrace gain, stereo spread, bed rolloff (Hz), acoustic type.
// These are mix decisions for BBG's modelled roof states, not on-site recordings.
const rooms={
 'tokyo-dome':[1.39,.267,.147,.88,1.03,10100,'indoor'],
 koshien:[.83,.171,.094,1.03,1.09,12700,'open'],
 'es-con':[1.14,.215,.128,.91,1.01,10600,'indoor'],
 yokohama:[.79,.163,.092,.97,1.12,12900,'open'],
 mazda:[.71,.139,.081,.89,1.15,12300,'open'],
 'nagoya-dome':[1.46,.274,.155,.88,1.04,9900,'indoor'],
 jingu:[.68,.132,.077,.98,1.15,13200,'open'],
 'paypay-dome':[1.44,.271,.148,.91,1.05,10300,'indoor'],
 miyagi:[.62,.128,.071,.87,1.13,12000,'open'],
 'zozo-marine':[.73,.146,.087,.92,1.18,12200,'open'],
 'kyocera-dome':[1.31,.253,.145,.90,1.06,10000,'indoor'],
 'belluna-dome':[1.02,.20,.107,.96,1.10,11200,'canopy'],
 'niigata-eco':[.57,.117,.062,.80,1.13,11600,'open'],
 toyama:[.52,.104,.059,.79,1.11,12100,'open'],
 'shimizu-ihara':[.47,.095,.054,.77,1.13,11800,'open'],
 night:[.67,.142,.084,.94,1.15,12300,'open'],
 brick:[.58,.115,.066,.86,1.13,11500,'open'],
 sky:[.77,.152,.088,.87,1.09,11400,'open'],
 harbor:[.63,.133,.077,.95,1.14,12700,'open'],
 dome:[.72,.152,.083,.93,1.12,12400,'open'],
 river:[.65,.14,.079,.88,1.11,12600,'open'],
 'taipei-dome':[1.50,.29,.16,.86,1.02,9800,'indoor'],
 'gwangju-kia':[.70,.142,.082,.95,1.10,12200,'open'],
 'daegu-lions':[.78,.149,.087,.97,1.13,12500,'open'],
 jamsil:[.82,.169,.095,1.02,1.11,13000,'open'],
 'suwon-kt':[.69,.132,.076,.92,1.12,13100,'open'],
 'incheon-landers':[.74,.153,.086,.93,1.14,12400,'open'],
 sajik:[.85,.172,.098,1.04,1.09,11900,'open'],
 'daejeon-hanwha':[.75,.15,.089,.96,1.13,12200,'open'],
 'changwon-nc':[.76,.159,.091,.94,1.10,12100,'open'],
 gocheok:[1.28,.247,.137,.89,1.01,9600,'indoor']
};
function prepare(a) {
  if(!a.scene.fullMatch||!a.context||a.scene.volume<=0)return;
  for(const bank of ['impact','bleachers']) {
    if(bank==='bleachers'&&(!clips.cheer||!a.scene.crowd||!a.atmosphere.attendance))continue;
    const id='match-'+bank,c=a.context;
    if(a.buffers[id]||a.loads.has(id)||a.disposed||(a.retryAt.get(id)||0)>c.currentTime)continue;
    const length=Object.entries(clips).filter(([k])=>(bank==='bleachers')===(k==='cheer'||k==='sigh')).reduce((n,[,v])=>n+v.reduce((m,p)=>m+p[1]+48,0),0)/1000;
    const task=Promise.resolve().then(async()=>{
      const r=await fetch(new URL('./assets/match/sound/'+bank+'.mp3?v=391',import.meta.url),{priority:'low'});
      if(!r.ok)throw Error('sound bank');
      const bytes=await r.arrayBuffer();
      if(a.disposed||a.context!==c||bytes.byteLength>1500000)return;
      const b=await c.decodeAudioData(bytes);
      // A decoder retaining priming frames would play the wrong transient. Use old one-shots in that case.
      if(b.numberOfChannels!==1||Math.abs(b.duration-length)>.002)throw Error('sprite alignment');
      if(!a.disposed&&a.context===c){a.buffers[id]=b;a.retryAt.delete(id);}
    }).catch(()=>{a.retryAt.set(id,c.currentTime+8);}).finally(()=>{a.loads.delete(id);});
    a.loads.set(id,task);
  }
}
function play(a,kind,options={},pool) {
  const list=clips[kind],id='match-'+(options.crowd?'bleachers':'impact');
  if(!a.scene.fullMatch||!a.scene.active||!a.scene.enabled||a.scene.volume<=0||!list||!a.buffers[id])return null;
  const lo=pool?.[0]||0,count=(pool?.[1]||list.length)-lo;
  const prev=a.lastVariant[kind];
  let i=lo+Math.floor(a.rand()*(count-Number(prev>=lo&&prev<lo+count&&count>1)));
  if(count>1&&prev>=lo&&prev<lo+count&&i>=prev)i++;
  const [offset,length]=list[i],rate=options.rate||1;
  const duration=Math.min(options.duration||Infinity,length/1000/rate);
  const voice=a.sample(id,{...options,rate,duration,offset:offset/1000});
  if(voice){a.lastVariant[kind]=i;voice.clip=kind+'-'+String(i+1).padStart(2,'0');}
  return voice;
}
globalThis.NightMatchSound=Object.freeze({play,prepare,rooms});
