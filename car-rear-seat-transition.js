/* Validate the only intentional seat-type transition in the rear-body repair.
 * A freely rotating axle with nominal face stops is not a friction pin;
 * this record does not certify axial retention, torque or physical fit. */
'use strict';
const C=require('./connections'),eps=1e-7,same=(a,b)=>Math.abs(a-b)<eps,axisY=a=>Array.isArray(a)&&Math.abs(a[1])===1&&a[0]===0&&a[2]===0;
function verify(original,trial,before,after,rear,frontHostIds=[]){
 const oldMap=new Map(original.map(p=>[p.id,C.place(p)])),newMap=new Map(trial.map(p=>[p.id,C.place(p)])),front=new Set(frontHostIds),changedShafts=new Set(rear.retention.map(x=>x.shaft)),problems=[],transitions=[];
 const otherKey=m=>[m.type,m.shaft,m.host,front.has(m.host)?'seat-remap':m.port,m.stud,m.friction].join('|'),known=new Set(after.mates.map(otherKey)),seats=(p,index)=>p?.ports.find(q=>q.index===index);
 if(changedShafts.size!==rear.retention.length||rear.retention.length===0)problems.push({kind:'duplicate-or-empty-retention'});
 for(const m of before.mates){
  if(!changedShafts.has(m.shaft)){if(!known.has(otherKey(m)))problems.push({kind:'unrelated-seat-loss',mate:m});continue;}
  const old=oldMap.get(m.shaft),next=newMap.get(m.shaft),oldPort=seats(oldMap.get(m.host),m.port),newPort=seats(newMap.get(m.host),m.port),n=after.mates.find(q=>q.shaft===m.shaft&&q.host===m.host&&q.port===m.port&&q.type==='free-rotation');
  if(m.type!=='pin-joint'||old?.def.kind!=='pin'||next?.def.kind!=='axle'||!axisY(old?.axis)||!axisY(next?.axis)||!oldPort||!newPort||oldPort.type!=='round'||newPort.type!=='round'||!axisY(oldPort.axis)||!axisY(newPort.axis)||!same(oldPort.depth,newPort.depth)||!same(oldPort.center[0],newPort.center[0])||!same(oldPort.center[2],newPort.center[2])||!n){problems.push({kind:'rear-seat-transition',mate:m,after:after.mates.filter(q=>q.shaft===m.shaft&&q.host===m.host)});continue;}
  transitions.push({shaft:m.shaft,host:m.host,port:m.port,from:m.type,to:n.type,transverseSeatPreserved:true,oldFriction:m.friction??null,newFriction:n.friction??null});
 }
 for(const s of rear.retention){
  if(!transitions.some(t=>t.shaft===s.shaft)||!s.nominalOpposedFaceStops||s.faces.length!==2||new Set(s.faces.map(f=>f.side)).size!==2||!s.faces.every(f=>f.side==='low'||f.side==='high')||!s.stops.length){problems.push({kind:'invalid-opposed-stop-inventory',shaft:s.shaft});continue;}
  for(const f of s.faces){const port=seats(newMap.get(f.host),f.port),y=port?port.center[1]+(f.side==='low'?-1:1)*port.depth/2:null,stop=s.stops.find(id=>{
    const p=newMap.get(id);if(!p||p.def.id!=='4265c'||p.def.kind!=='bush'||!axisY(p.axis)||!same(p.position[1]+(f.side==='low'?1:-1)*.25,y))return false;
    return after.mates.some(m=>m.shaft===s.shaft&&m.host===id);
  });if(!port||!axisY(port.axis)||!same(f.y,y)||!stop||!after.mates.some(m=>m.shaft===s.shaft&&m.host===f.host&&m.port===f.port))problems.push({kind:'missing-exact-opposed-face',shaft:s.shaft,face:f});}
  if(s.stops.some(id=>!after.mates.some(m=>m.shaft===s.shaft&&m.host===id)))problems.push({kind:'missing-stop-seat',shaft:s.shaft});
 }
 return {eligible:problems.length===0,transitions,problems,allUnrelatedMatesRetained:!problems.some(p=>p.kind==='unrelated-seat-loss'),axialRetentionAccepted:false,physicalFitCertified:false};
}
module.exports=Object.freeze({verify});
