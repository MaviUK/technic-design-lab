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
test('both blocked split outer courses may retain two fixed seat anchors and connect inner rail directly to an independent stationary part',()=>{
 const {frame,base,fixed}=coupon(1),obstacles=[raw('left-up','32523',[-3,1,7]),raw('left-down','32523',[-3,-1,7]),raw('right-up','32523',[1,1,7]),raw('right-down','32523',[1,-1,7])],host=raw('retained-inner-host','43857',[-2,1,3]),all=fixed.concat(obstacles,host);
 const required=new Set(base.slice(1,3).flatMap(x=>{const a=C.place(x).ports;return [a[0],a[2]];}).map(p=>p.center.join('/')+'|'+p.axis.map(Math.abs).join('/')));
 const q=Frame.staggeredCourses(frame,base,required,all.map(C.place),all,3,7,1);
 A(q.stats.stationaryRelayCandidates>0&&q.rows.length>0);A(q.rows.every(x=>x.settings[0]==='staggered-native-stationary-root-relay'));
 const direct=q.rows.find(x=>x.additions.some(p=>p.id.includes('relay')&&p.id.endsWith('-direct')));A(direct,'Expected direct adjacent native retained host seat');
 const pin=direct.additions.find(p=>p.id.endsWith('-direct')),v=C.validateAssembly(direct.additions.concat(all)),mates=v.mates.filter(m=>m.shaft===pin.id);A.equal(mates.length,2);A(mates.some(m=>m.host==='retained-inner-host')&&mates.some(m=>m.host===base[0].id));
 const no=Frame.staggeredCourses(frame,base,new Set(),all.map(C.place),all,3,7,1);A.equal(no.stats.stationaryRelayCandidates,0);
});
