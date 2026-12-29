'use strict';
const A=require('node:assert/strict'),R=require('./car-pickup-local-support');
const raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
const frames=[-7,7].map((z,i)=>raw('frame-'+i,'64179',[8,7,z],[0,0,1],[1,0,0]));
const mates=frames.flatMap(f=>[5,9,13,6,14].map(p=>({shaft:f.id+'-guest-'+p,host:f.id,type:'pin-joint',port:p})));
const fixed=[raw('obstruction','32278',[6,6,-7],[0,1,0],[0,0,1])];
const g=R.geometry(frames,mates,fixed),r=R.enumerate(g,{maxPlans:50});
A.equal(g.required.length,10);A(r.results.length>0);A(g.rows[1].every(a=>!(a.start<=6&&a.start+a.length>6)));
for(const p of r.results){A.equal(p.added.length,26);A.equal(p.pinIds.length,16);A.equal(p.rows.length,5);A(p.joins.every(x=>x[1]-x[0]>=2));for(let j=1;j<p.joins.length;j++)A(p.joins[j].every(x=>!p.joins[j-1].includes(x)));A.equal(p.physicalFitCertified,false);}
A.throws(()=>R.geometry(frames,mates.concat({shaft:'bad',host:frames[0].id,type:'pin-joint',port:4}),fixed),/unsupported/);
console.log('PICKUP_LOCAL_SUPPORT_PLAN '+JSON.stringify({stats:r.stats,plans:r.results.length,example:r.results[0].rows}));
