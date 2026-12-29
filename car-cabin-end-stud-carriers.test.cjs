'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),T=require('./car-cabin-end-stud-carriers');
const p={id:'roof-carrier',part:'3036',position:[8,20.9,-2.5],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},layout={placements:[p],dimensions:{lengthStuds:20},source:{frontEnd:'left'},mount:{groundPlaneStuds:0,staticArchReservations:[]},target:{stations:Array.from({length:21},(_,x)=>({x,top:24,bottom:1,planWidth:14}))},bodyFirstCabin:{plan:{regions:[{role:'rear-window',dir:1,foot:[16,18],crest:[14,23]}]}}};
A(C.validateAssembly(layout.placements).ok);const q=T.proposals(layout,'rear-probe'),good=q.groups.map(o=>[o,T.merge(layout,o)]).filter(x=>x[1]);A(good.length>0);
for(const [o,n] of good){A(C.validateAssembly(n.placements).ok&&B.audit(n.placements).complete&&B.verifyRoundTrip(n.placements).unchanged);A.deepEqual(n.placements[0],p);A(o.added.some(p=>p.id.includes('-riser-')&&p.part==='3023'),'Riser must preserve documented half-stud pin grid');A(o.added.filter(p=>p.part==='4274').every(p=>p.position.every(x=>Math.abs(x*2-Math.round(x*2))<1e-7)));A(o.roots.filter(r=>r.shaft===p.id&&r.type==='stud-clutch').length===2*o.skins.length);}
const tight={...layout,target:{stations:layout.target.stations.map(s=>({...s,top:21}))}};A.equal(T.proposals(tight,'too-high').groups.length,0);
const noCabin={...layout,bodyFirstCabin:{plan:{regions:[]}}};A.equal(T.proposals(noCabin,'no-cabin').groups.length,0);
const [o]=good[0];A.equal(T.merge(layout,{...o,roots:o.roots.concat({type:'stud-clutch',shaft:'missing',host:'none'})}),null);
console.log('PASS exact end-facing stud carrier seating, physical grid, retained roots, mirror and target containment');
