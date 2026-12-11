// Independent crowd layout: every usable seat row is represented at every quality.
export function addCrowdRow(group,start,end,point,facing,spacing=.76){
 if(!(end>start))return;
 let length=0,last=point(start);
 for(let i=1;i<=8;i++){const p=point(start+(end-start)*i/8);length+=Math.hypot(p[0]-last[0],p[2]-last[2]);last=p;}
 const count=Math.max(1,Math.round(length/spacing)),width=length/count;
 const row=Array.from({length:count},(_,i)=>{
  const angle=start+(end-start)*(i+.5)/count,p=point(angle);
  return {x:p[0],y:p[1],z:p[2],yaw:facing(p,angle),seatWidth:width};
 });
 (group.userData.crowdRows??=[]).push(row);
}
export function crowdSeed(index){return ((Math.imul(index+193,2654435761)>>>0)%100003)/100003;}
export function sampleCrowdRows(rows,budget=Infinity){
 const capacity=rows.reduce((n,row)=>n+row.length,0),stride=Math.max(1,Math.ceil(capacity/budget)),fans=[];
 let index=0;
 for(const row of rows){
  for(let i=0;i<row.length;i+=stride){
   const count=Math.min(stride,row.length-i),middle=i+Math.floor(count/2),fan=row[middle];
   const width=row.slice(i,i+count).reduce((n,f)=>n+f.seatWidth,0);
   const x=(row[i].x+row[i+count-1].x)/2,z=(row[i].z+row[i+count-1].z)/2;
   fans.push({...fan,x,z,seatWidth:width,represented:count,seed:crowdSeed(index+i),detail:Math.hypot(x,z)+Math.max(0,fan.y)*2});
  }
  index+=row.length;
 }
 return {fans,capacity};
}
