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
test('native keyed corner relay attaches perpendicular retained round seats in mirrored exact configurations',()=>{
 const signatures=[];
 for(const sign of [-1,1]){
   const a=raw('end'+sign,'43857',[0,0,0],[0,0,sign],[1,0,0]),b=raw('main'+sign,'43857',[2,-2,sign],[1,0,0],[0,1,0]),frame=raw('frame'+sign,'64179',[0,0,0]);
   const q=Frame.keyedEndRelays(frame,{settings:[],additions:[a,b]},a,new Set(),[],0,sign);A.equal(q.stats.accepted,1);A.equal(q.rows.length,1);const r=q.rows[0],v=C.validateAssembly(r.additions);A(v.ok&&v.components.length===1&&B.verifyRoundTrip(r.additions).unchanged);A.equal(v.mates.length,6);A.equal(v.mates.filter(m=>m.type==='keyed').length,2);A.equal(v.mates.filter(m=>m.type==='pin-joint').length,4);signatures.push(r.settings);
 }
 A.deepEqual(signatures[0],signatures[1]);
});

test('longer exact native keyed relays span two, three and four stud bore separations',()=>{
 const stock={2:'4519',3:'3705',4:'32073'};
 for(const span of [2,3,4]){const choices=[];
 for(const sign of [-1,1]){
  const a=raw('end'+sign,'43857',[0,0,0],[0,0,sign],[1,0,0]),b=raw('main'+sign,'43857',[2,-2,sign*span],[1,0,0],[0,1,0]),frame=raw('frame'+sign,'64179',[0,0,0]);
  const q=Frame.keyedEndRelays(frame,{settings:[],additions:[a,b]},a,new Set(),[],0,sign),r=q.rows.find(r=>r.additions.at(-1).part===stock[span]);A(r&&q.stats.byLength[span+1]>0);
  const v=C.validateAssembly(r.additions);A(v.ok&&v.components.length===1&&B.audit(r.additions).complete&&B.verifyRoundTrip(r.additions).unchanged);A.equal(v.mates.length,6);A.equal(v.mates.filter(m=>m.type==='keyed').length,2);A.equal(v.mates.filter(m=>m.type==='pin-joint').length,4);choices.push(r.settings);
 }
 A.deepEqual(choices[0],choices[1]);}
});
