'use strict';
const A=require('node:assert/strict'),test=require('node:test'),C=require('../connections'),B=require('../cad-bridge'),Frame=require('../car-front-mount-frame-clearance');
const raw=(id,part,position,along=[1,0,0],axis=[0,1,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
function coupon(sign){const frame=raw('mount-frame-coupon-'+sign,'64179',[0,0,5*sign]),base=[raw('inner-'+sign,'32524',[-3,0,3*sign]),raw('outer-a-'+sign,'32523',[-3,0,7*sign]),raw('outer-b-'+sign,'32523',[1,0,7*sign])],fixed=[raw('block-up-'+sign,'32524',[-3,1,5*sign]),raw('block-down-'+sign,'32524',[-3,-1,5*sign])];return {frame,base,fixed};}
test('staggered courses bridge around both blocked straight cross courses with exact native pin mates',()=>{
 const findings=[];
 for(const sign of [-1,1]){const {frame,base,fixed}=coupon(sign),q=Frame.staggeredCourses(frame,base,new Set(),fixed.map(C.place),fixed,3*sign,7*sign,sign);A(q.rows.length>0);A(!q.stats.baseCollision);const r=q.rows[0],v=C.validateAssembly(r.additions);A(v.ok&&v.components.length===1);A(r.additions.length>=13);A(B.verifyRoundTrip(r.additions).unchanged);A(r.additions.filter(x=>x.part==='2780').every(p=>v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2));A(C.validateAssembly(r.additions.concat(fixed)).issues.every(i=>i.code==='DISCONNECTED'));A(r.additions.filter(p=>p.id.includes('relay')&&p.part!=='2780').every(p=>p.position[0]!==0));findings.push(q);}
 A(findings[0].rows.some(a=>findings[1].rows.some(b=>JSON.stringify(a.settings)===JSON.stringify(b.settings))),'No deterministic mirrored combination');
});
test('existing body overlap with replacement base is withheld',()=>{const {frame,base,fixed}=coupon(1),block=raw('blocked-base','32523',[-3,0,3]);const q=Frame.staggeredCourses(frame,base,new Set(),[...fixed,block].map(C.place),[...fixed,block],3,7,1);A(q.stats.baseCollision);A.equal(q.rows.length,0);});
test('an otherwise blocked outer half may use two original fixed seat anchors only',()=>{
 const {frame,base,fixed}=coupon(1),obstacles=[raw('right-up','32523',[1,1,7]),raw('right-down','32523',[1,-1,7])];
 const w=fixed.concat(obstacles),ports=C.place(base[2]).ports,required=new Set([ports[0],ports[2]].map(p=>p.center.join('/')+'|'+p.axis.map(Math.abs).join('/')));
 const q=Frame.staggeredCourses(frame,base,required,w.map(C.place),w,3,7,1);A(q.rows.length>0);A(q.stats.singleRelayCandidates>0);A(q.rows.every(r=>r.settings[0]==='staggered-native-anchored-single-relay'&&r.settings[1]===-1));
 const no=Frame.staggeredCourses(frame,base,new Set(),w.map(C.place),w,3,7,1);A.equal(no.stats.singleRelayCandidates,0);A.equal(no.rows.length,0);
});
test('two occupied original end seats retain exact mates through a mirrored perpendicular native relay',()=>{
 const findings=[];
 for(const sg of [-1,1]){
  const f=raw('mount-frame-end-coupon-'+sg,'64179',[0,0,5*sg]),pre=f.id+'-clear-',root=raw(pre+'end-3','32523',[3,0,4*sg],[0,0,sg],[1,0,0]),main=raw(pre+'bridge-1','32316',[2,1,3*sg],[0,0,sg]),held=raw('retained-end-body-'+sg,'32523',[4,0,4*sg],[0,0,sg],[1,0,0]),pins=[4,6].map(z=>raw('retained-end-pin-'+sg+'-'+z,'2780',[3.5,0,z*sg],[0,1,0],[1,0,0])),rows=[main,root,held,...pins],v=C.validateAssembly(rows);
  A(v.issues.length===1&&v.issues[0].code==='DISCONNECTED'&&v.components.length===2);
  const q=Frame.endSeatRelayOptions(f,rows,v,[main.id],[main,root]);A.equal(q.diag.roots.length,1);A.deepEqual(q.diag.roots[0].center,[3,0,5*sg]);A(q.rows.length>=1);
  for(const r of q.rows){const final=rows.concat(r.added),checked=C.validateAssembly(final);A(checked.ok&&checked.components.length===1);A(v.mates.every(m=>checked.mates.some(n=>JSON.stringify(n)===JSON.stringify(m))));A.equal(checked.mates.length,v.mates.length+4);A.deepEqual(r.added.map(p=>p.part),['6536','2780','32062']);A(B.audit(final).complete&&B.verifyRoundTrip(final).unchanged);}
  const block=raw('occupied-main-course-'+sg,'32523',[2,0,4*sg],[0,0,sg]),blockPins=[4,6].map(z=>raw('occupied-main-pin-'+sg+'-'+z,'2780',[2,.5,z*sg])),blocked=rows.concat(block,blockPins),vb=C.validateAssembly(blocked);A(vb.issues.length===1&&vb.issues[0].code==='DISCONNECTED');A.equal(Frame.endSeatRelayOptions(f,blocked,vb,vb.components.find(a=>a.includes(main.id)),[main,root]).rows.length,0);
  A.equal(Frame.endSeatRelayOptions(f,rows,v,[main.id],[root]).rows.length,0);
  findings.push(q.rows.map(r=>r.signature));
 }
 A.deepEqual(findings[0],findings[1]);
});
