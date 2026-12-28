/* Explicit regression of the lost native stud-owner field on the fixed
 * combined baseline. The legacy code stays intact for exact reproduction. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections');
const dir=process.argv[2],x=JSON.parse(fs.readFileSync(P.join(dir,'real-combined-cabin-body-study.json'))),l=x.result;
A.equal(l.placements.length,567);A(C.validateAssembly(l.placements).ok);
const ids=new Set(l.placements.map(p=>p.id)),placed=new Map(l.placements.map(p=>[p.id,C.place(p)])),rows=[];
for(const kind of ['wide','directed'])for(const variant of ['','-precise']){
 const o=require('../car-'+kind+'-surface-cladding'+variant).proposals(l,'probe-'+kind+variant),undefinedIdentity=o.filter(q=>q.roots.some(m=>typeof m.shaft!=='string'||typeof m.host!=='string')).length,studGroups=o.filter(q=>q.roots.some(m=>ids.has(m.shaft)&&m.type==='stud-clutch')).length;
 if(variant){A.equal(undefinedIdentity,0);A(studGroups>0);for(const q of o)for(const r of q.roots.filter(r=>r.type==='stud-clutch'&&ids.has(r.shaft)))A(placed.get(r.shaft).studs.some(s=>s.id===r.stud),'Exact owner must own the cited native stud');}
 rows.push({kind,variant:variant||'legacy',groups:o.length,undefinedIdentity,studGroups});
}
A.deepEqual(rows.map(x=>[x.groups,x.undefinedIdentity,x.studGroups]),[[14,0,0],[48,0,34],[750,622,0],[750,0,403]]);
fs.writeFileSync(P.join(dir,'surface-root-regression.json'),JSON.stringify({schema:'technic-native-surface-root-regression-v1',rows,physicalFitCertified:false}));
console.log('SURFACE_ROOT_REGRESSION '+JSON.stringify(rows));
