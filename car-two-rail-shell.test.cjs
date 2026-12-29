'use strict';
const A=require('node:assert/strict'),T=require('./car-two-rail-shell'),C=require('./connections'),B=require('./cad-bridge');
const make=(id,y,z=6,x=10)=>({skins:[id+'-p',id+'-m'],sign:1,added:[{id:id+'-p',part:'3666',position:[x,y,z],axis:[0,-1,0],along:[1,0,0],colour_key:'unspecified'},{id:id+'-m',part:'3666',position:[x,y,-z],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'}],roots:[{type:'stud-clutch',shaft:'prior-'+id,host:id+'-p',stud:'prior-'+id+':stud:0'},{type:'stud-clutch',shaft:'prior-'+id+'-m',host:id+'-m',stud:'prior-'+id+'-m:stud:0'}]});
const a=T.rail(make('low',6)),b=T.rail(make('up',9)),q=T.outerPairs(a,b,'test');A(a&&b&&q.length>0);A(q.some(o=>o.part==='3036'));
for(const o of q){for(const [i,side] of ['p','m'].entries()){const p=[a.o.added[i],b.o.added[i],o.outer[i]],v=C.validateAssembly(p);A(v.ok&&v.components.length===1&&B.audit(p).complete&&B.verifyRoundTrip(p).unchanged);const roots=o.outerRoots.filter(r=>r.host===p[2].id);A(roots.length>=4);A(new Set(roots.map(r=>r.shaft)).size===2);A(roots.every(r=>v.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))));}}
A.equal(T.outerPairs(a,T.rail(make('same',6)),'same').length,0);
A.equal(T.outerPairs(a,T.rail(make('off',9,6.5)),'off').length,0);
A.equal(T.outerPairs(a,T.rail(make('half',9,6,10.5)),'half').length,0);
const bad=make('dup',9);bad.roots[0]=a.o.roots[0];A.equal(T.outerPairs(a,T.rail(bad),'dup').length,0);
console.log('PASS native two-row broad shell seats both independent carriers, exact mirrored sockets and no mismatched grid');
