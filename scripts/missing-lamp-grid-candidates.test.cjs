'use strict';
const test=require('node:test'),A=require('node:assert/strict'),C=require('../connections'),Lamp=require('../car-missing-lamp-recovery');
const raw=(id,part,position,axis=[1,0,0],along=[0,1,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
test('fractional source seat never silently rounds a terminal pin or tile',()=>{
 const diag={rejectedOffGrid:0},pin=raw('legal-pin','4274',[0,0,0]),invalidPin=raw('off-grid-pin','4274',[.25,0,0]),tile=raw('legal-tile','3070b',[.4,0,0],[0,1,0],[0,0,1]),invalidTile=raw('off-grid-tile','3070b',[.45,0,0],[0,1,0],[0,0,1]);
 A.deepEqual(Lamp._candidateGeometry(pin,diag),C.place(pin));A.deepEqual(Lamp._candidateGeometry(tile,diag),C.place(tile));
 A.throws(()=>C.place(invalidPin),/Invalid position/);A.throws(()=>C.place(invalidTile),/Invalid position/);
 A.equal(Lamp._candidateGeometry(invalidPin,diag),null);A.equal(Lamp._candidateGeometry(invalidTile,diag),null);A.equal(diag.rejectedOffGrid,2);
 A.deepEqual(invalidPin.position,[.25,0,0]);A.deepEqual(invalidTile.position,[.45,0,0]);
 A.throws(()=>Lamp._candidateGeometry({...pin,part:'not-in-catalog'},diag),/Unsupported connection geometry/);A.equal(diag.rejectedOffGrid,2);
});
test('valid tenth-grid Technic brick with off-half-grid longitudinal port does not abort finishing proposals',()=>{
 const host=raw('tenth-grid-host','3700',[1.1,3.1,.1],[1,0,0],[0,0,1]),p=C.place(host);
 A(p.ports.some(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[0])===1&&q.center.some(x=>Math.abs(x*2-Math.round(x*2))>1e-6)));
 const l={source:{frontEnd:'left'},dimensions:{lengthStuds:10},placements:[host]},cue={view:'front',box:{left:0,top:0,width:1,height:1}},ctx={registration:{left:0,top:0,scale:1},ref:{width:100,height:100},ground:0,f:{ox:40,oy:40,scale:3,u:[0,0,1],v:[0,1,0]}};
 const result=Lamp.options(l,cue,ctx,new Map(),'grid-regression');
 A(Array.isArray(result));A.equal(result.length,0);A(result.rejectedOffGrid>0);A.deepEqual(l.placements,[host]);
});
