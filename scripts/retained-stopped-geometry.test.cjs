'use strict';
const A=require('node:assert/strict'),C=require('../connections'),M=require('../car-steering-motion'),E=require('../car-finished-front-steering-evidence'),fs=require('node:fs'),read=p=>JSON.parse(fs.readFileSync(p)),clone=o=>JSON.parse(JSON.stringify(o));
const raw=fs.readFileSync(require('node:path').join(__dirname,'../research/fixtures/retained-stopped-geometry.json.gz'));A.equal(require('node:crypto').createHash('sha256').update(raw).digest('hex'),'5d28476a8a401195df45d137f997b021ba48b331658d57023381d08a297e5067');const f=JSON.parse(require('node:zlib').gunzipSync(raw)),p=f.p,job={base:f.base,parent:p};
const fx=(p.source.frontEnd==='left'?Math.min:Math.max)(...p.mount.mounts.map(m=>m.centre[0])),front=p.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]),stackRemoved=front.flatMap(m=>[m.axleId,m.rimId,m.tyreId,'mount-inboard-stop-'+m.id,'mount-outboard-stop-'+m.id,...p.placements.filter(x=>x.id.startsWith('mount-spacer-'+m.id+'-')).map(x=>x.id)]);
const c=f.c,trimmed=f.trimmed,patch={...f.patch,id:'front-cladding-recovery-0'};
const q={...p,placements:p.placements.filter(x=>!stackRemoved.concat(trimmed).includes(x.id)).concat(c.extra,patch)},k={...c.k,groups:{...c.k.groups,[patch.id]:'fixed'}},rec={route:'retained-stopped-wheel-v1',trimmed,patch:patch.id},s={recovery:rec,frameSettings:['retained-native-frame'],settings:c.settings,relays:[],motion:M.sweep(q.placements,k,[],12)};
q.researchSteering={kinematics:k,recovery:rec};
A.deepEqual(E.verifyRetainedStopped(job,p,q,s,front,stackRemoved).removed,stackRemoved.concat(trimmed));
for(const [name,mutate] of [
 ['stock shaft substitution',(q,s)=>q.placements.find(x=>x.id==='front-left-wheel-axle').part='3706'],
 ['forged rim orientation',(q,s)=>q.placements.find(x=>x.id==='front-left-wheel-rim').axis=[0,0,-1]],
 ['false trim role',(q,s)=>{s.recovery.trimmed[0]=job.base.placements[0].id;q.researchSteering.recovery=clone(s.recovery)}],
 ['source support alteration',(q,s)=>{s.settings.support.outer=9}],
 ['moving cladding',(q,s)=>q.researchSteering.kinematics.groups[patch.id]='left'],
 ['forged motion',(q,s)=>s.motion.maxDegrees=12],
 ['patch unmapped stock',(q,s)=>q.placements.at(-1).part='32523']
]){const x=clone(q),y=clone(s);mutate(x,y);A.throws(()=>E.verifyRetainedStopped(job,p,x,y,front,stackRemoved),undefined,name);console.log('REJECT '+name);}
console.log('PASS independent retained source stock, exact blocker trim and fixed patch evidence, seven coordinated negative checks.');
