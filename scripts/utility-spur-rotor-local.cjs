const fs=require('fs'),Assets=require('../car-browser-native-assets'),G=require('../car-native-spur-source-separation'),Rot=require('../car-two-rotor-spur-source-review');
(async()=>{
const m=await Assets.load(async p=>new Response(fs.readFileSync(p)));
const orig=require('../../artifacts/combined629/candidate.json'), source=G.source('4019',m), proofs=new Map();
for(const f of fs.readdirSync('..').filter(f=>/^drive-pitch-.*\.json$/.test(f)).sort((a,b)=>Number(!a.endsWith('-0.json'))-Number(!b.endsWith('-0.json'))||a.localeCompare(b))){
const l=JSON.parse(fs.readFileSync('../'+f)),inp=l.placements.find(p=>p.id==='input-shaft'),out=l.mechanicalResearch.shaft,delta=[inp.position[0]-out.position[0],inp.position[1]-out.position[1]];
const k=JSON.stringify(delta);if(!proofs.has(k))proofs.set(k,G.continuous(source,source,delta,11.25));const proof=proofs.get(k);
console.log('GEAR_DIRECTION',JSON.stringify({f,delta,eligible:proof.eligible,reason:proof.reason,phase:proof.phaseDegrees}));
const study={schema:'technic-two-rotor-spur-source-research-v1',placements:l.placements,gearProof:proof,outputShaft:out,inputShaft:inp,outputGear:l.placements.find(p=>p.id==='drive-output-gear'),inputGear:l.placements.find(p=>p.id==='drive-input-gear'),rearWheelIds:orig.mount.mounts.filter(x=>x.axleId===out.id).map(x=>x.rimId),additions:l.placements.slice(629)};
const audit=Rot.audit(study,m);console.log('ROTOR_RESULT',JSON.stringify({f,eligible:audit.eligible,reason:audit.reason,added:audit.added,groups:audit.groups,unresolved:audit.rows?.filter(r=>r.changed&&!r.continuousSourceSurfaceSeparation&&!(r.status==='conditional-round-bore-local-contact-only'&&r.outsideBoreSeparation)).map(r=>({pair:r.pair,status:r.status,overlap:r.axialOverlapLdu,radialMargin:r.radialMarginLdu}))}));
fs.writeFileSync('../rotor-audit-'+f,JSON.stringify({study,audit}));
}
})().catch(e=>{console.error(e);process.exit(1)});
