'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),G=require('./car-native-panel-seat-research');
const raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
const layout={placements:[raw('base','40490',[1,4,2]),raw('host-a','32523',[3,4,1]),raw('host-b','32523',[7,4,1]),raw('pin-a','2780',[4,4,1.5]),raw('pin-b','2780',[8,4,1.5])],dimensions:{lengthStuds:14},exteriorSkin:{appearance:{}}},opts={cap:400,parts:['71709','61071','61070','5427'],maxPoses:100000};
A(C.validateAssembly(layout.placements).ok);const q=G.proposals(layout,'panel-control',()=>({hit:1,score:1,outside:0}),opts),valid=q.groups.map(o=>({o,n:G.merge(layout,o)})).filter(x=>x.n);
A(valid.some(x=>x.o.part==='71709')&&valid.some(x=>['61070','61071'].includes(x.o.part)));A(valid.every(x=>x.o.hosts.length===2&&x.o.hosts[0]!==x.o.hosts[1]&&C.validateAssembly(x.n.placements).ok&&B.verifyRoundTrip(x.n.placements).unchanged&&JSON.stringify(x.n.placements.slice(0,layout.placements.length))===JSON.stringify(layout.placements)));
for(const {o} of valid.slice(0,6)){A.equal(G.merge(layout,{...o,roots:o.roots.slice(1)}),null);A.equal(G.merge(layout,{...o,hosts:[o.hosts[0],o.hosts[0]]}),null);}
const denied={...layout,exteriorSkin:{appearance:{base:'headlight','host-a':'side-window','host-b':'rear-lamp'}}},d=G.proposals(denied,'panel-deny',()=>({hit:1,score:1,outside:0}),opts);A.equal(d.groups.length,0);A(G.stock().length>=20);
console.log('NATIVE_PANEL_TWO_HOST_CONTROLS_PASS '+JSON.stringify({stock:G.stock().length,offered:q.groups.length,valid:valid.length,partKinds:[...new Set(valid.map(x=>x.o.part))],protected:d.groups.length,physicalFitCertified:false}));
