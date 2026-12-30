'use strict';const A=require('node:assert/strict'),M=require('./car-retained-frame-crossbeam');const a={type:'round',depth:1,center:[7,7,-6],axis:[0,1,0]};A(M.matching(a,{...a,axis:[0,-1,0]}));A(!M.matching(a,{...a,center:[7,7,-5.5]}));A(!M.matching(a,{...a,axis:[1,0,0]}));A(!M.matching(a,{...a,type:'cross'}));A(!M.matching(a,{...a,depth:.5}));console.log('RETAINED_FRAME_EXACT_PORT_CONTROLS_PASS');

const req=[{mate:{shaft:'a'}},{mate:{shaft:'b'}},{mate:{shaft:'c'}},{mate:{shaft:'d'}}],g=M.retainedComponentPredicate(['a','b','c','d'],[{host:'a',shaft:'b'}],req);
A.equal(g.components,3);A.deepEqual(g.component,[0,0,1,2]);A(!g.connected([[0,1],[2,3]]));A(g.connected([[0,2],[1,3]]));A(g.connected([[0,1,2,3]]));A(!g.connected([[0,2],[8]]));
const envelope=M.localEnvelope([{box:{min:[2,3,4],max:[3,4,5]}},{box:{min:[3,3,5],max:[4,4,7]}}]);
A(M.insideEnvelope({box:{min:[0,2,3.5],max:[6,5,7.5]}},envelope));A(!M.insideEnvelope({box:{min:[0,1.99,3.5],max:[6,5,7.5]}},envelope));
console.log('RETAINED_COMPONENT_AND_LOCAL_ENVELOPE_CONTROLS_PASS');

const rows=[{canon:'left',cover:[0],size:1,extra:0},{canon:'right',cover:[1],size:1,extra:0},{canon:'centre',cover:[2,3],size:2,extra:0},{canon:'missing',cover:[4],size:1,extra:0},{canon:'badleft',cover:[0],size:1,extra:0},{canon:'badright',cover:[0],size:1,extra:0}];
const mirror=r=>({left:'right',right:'left',centre:'centre',missing:'other',badleft:'badright',badright:'badleft'})[r.canon],pairs=M.mirroredOptionGroups(rows,mirror,()=>false);
A.equal(pairs.length,2);A(pairs.some(x=>x.items.length===2&&x.cover.length===2));A(pairs.some(x=>x.items.length===1));A.equal(M.mirroredOptionGroups(rows,mirror,(x,y)=>x.canon==='left'||y.canon==='left').length,1);console.log('DIRECT_MIRRORED_CARRIER_RECIPE_CONTROLS_PASS');
