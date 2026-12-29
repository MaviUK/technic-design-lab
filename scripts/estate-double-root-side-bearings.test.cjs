'use strict';
const A=require('node:assert/strict'),test=require('node:test'),C=require('../connections'),B=require('../cad-bridge'),S=require('../car-selected-finished-front-steering');
const raw=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
test('double-rooted side bearings retain two separate stationary pin roots per side with native exact seats',()=>{
 const base=[raw('mount-frame-coupon','32524',[0,0,-3],[0,1,0],[0,0,1])],v=C.validateAssembly(base),r=S.splitSupports(base,v,1,0);A(v.ok&&r.supports.length>0&&r.variants>0);
 for(const s of r.supports){const rows=base.concat(s.extra),next=C.validateAssembly(rows);A(next.ok&&next.components.length===1&&B.audit(rows).complete&&B.verifyRoundTrip(rows).unchanged);A.equal(s.extra.length,18);A.equal(next.mates.length,24);A(s.extra.every(p=>p.id!=='front-support-crossmember'));for(const side of ['left','right']){const roots=s.extra.filter(p=>p.id.startsWith('front-support-'+side+'-root-pin-'));A.equal(roots.length,2);A(new Set(roots.map(p=>p.position[2])).size===2&&roots.every(p=>next.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2));}A.equal(new Set([s.a.host,s.a2.host,s.b.host,s.b2.host]).size,4);}
});
test('one retained root on each side cannot be presented as double-rooted support',()=>{
 const base=[raw('mount-frame-coupon','32523',[0,0,-1],[0,1,0],[0,0,1])],r=S.splitSupports(base,C.validateAssembly(base),1,0);A.equal(r.supports.length,0);A.equal(r.variants,0);
});
