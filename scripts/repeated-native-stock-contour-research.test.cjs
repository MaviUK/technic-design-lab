'use strict';
const A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),M=require('../car-repeat-native-stock-contour-research'),mirror=p=>[p[0],p[1],p[2]===0?0:-p[2]],key=p=>p.map(v=>Math.round(v*1e5)).join('/');
const parent={placements:[{id:'deck',part:'3035',position:[1,5,-1.5],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}],dimensions:{lengthStuds:10},mount:{groundPlaneStuds:0},target:{stations:Array.from({length:11},()=>({top:5,planWidth:4}))}},old=C.validateAssembly(parent.placements),studs=new Map(C.place(parent.placements[0]).studs.map(s=>[s.id,s]));
A(old.ok);const all=M.groups(parent,0,'expanded'),repeat=M.groups(parent,0,'repeat'),counts={};
A(all.length>repeat.length);A.deepEqual([...new Set(repeat.map(g=>g.part))].sort(),['3710','54200']);for(const g of all){
 counts[g.part]=(counts[g.part]??0)+1;const [L,W,directional]=M.stock[g.part],v=C.validateAssembly(parent.placements.concat(g.added));
 A(v.ok);A.equal(v.components.length,1);A(B.audit(g.added).complete);A(B.verifyRoundTrip(g.added).unchanged);
 A.equal(new Set(g.added.map(p=>p.id)).size,g.added.length);A.equal(new Set(g.roots.map(r=>r.stud)).size,g.roots.length);
 for(const p of g.added){const expected=g.roots.filter(r=>r.id===p.id);A.equal(expected.length,L*W);const m=v.mates.filter(q=>q.host===p.id||q.shaft===p.id);A.equal(m.length,L*W);for(const r of expected)A(m.some(q=>q.host===p.id&&q.type==='stud-clutch'&&q.shaft===r.host&&q.stud===r.stud));}
 const a=g.roots.filter(r=>r.id===g.added[0].id).map(r=>key(mirror(studs.get(r.stud).center))).sort(),b=g.roots.filter(r=>r.id===g.added.at(-1).id).map(r=>key(studs.get(r.stud).center)).sort();A.deepEqual(a,b);
 if(directional)A.deepEqual(mirror(g.added[0].along),g.added.at(-1).along);
}
A.equal(Object.keys(counts).length,Object.keys(M.stock).length);const chosen=all.find(g=>g.part==='3021');A(chosen);const next=M.merge(parent,chosen,0,C.validateAssembly(parent.placements.concat(chosen.added))),more=M.groups(next,1,'expanded'),retained=new Set(next.placements.map(p=>p.id));A.deepEqual(next.placements.slice(0,parent.placements.length),parent.placements);A.equal(next.nativeStockContour.groups.length,1);A(more.length);A(more.every(g=>g.added.every(p=>!retained.has(p.id))));A(more.every(g=>g.roots.every(r=>!chosen.roots.some(q=>q.stud===r.stud))));
console.log('REPEATED_STOCK_CONTROLS',JSON.stringify({counts,groups:all.length,repeat:repeat.length,next:more.length,allNativeRoundTrips:true,mirroredFullySeated:true,uniqueNewIds:true,physicalFitCertified:false}));