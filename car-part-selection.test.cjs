const assert=require('node:assert/strict'),V=require('./car-vehicle-target'),Core=require('./car-photo-model'),P=require('./car-packaging'),C=require('./connections'),M=require('./editor-model');
const L=30,W=12,axles=[7,23],radius=3,tyreWidth=2;
function fixture(type,top=true,frontEnd='left'){
 const heights={coupe:9,hatchback:10,van:12,pickup:10,sports:7};
 const h=heights[type],deck=type==='sports'?4.5:5;
 const shape=x=>type==='van'?h:type==='hatchback'?deck+(h-deck)*Math.min(1,Math.max(0,(x-6)/5),Math.max(0,(30-x)/3)):type==='pickup'?deck+(h-deck)*Math.min(1,Math.max(0,(x-6)/4),Math.max(0,(18-x)/3)):deck+(h-deck)*Math.min(1,Math.max(0,(x-7)/5),Math.max(0,(24-x)/5));
 const stations=Array.from({length:L+1},(_,x)=>({x,top:shape(x),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=radius?radius-Math.sqrt(radius**2-(x-a)**2):Infinity)),planWidth:type==='van'?W:W-Math.max(0,3-Math.min(x,L-x))}));
 return {schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:top?{view:'top'}:null},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles.slice(),trackStuds:10},wheelProposal:{radiusStuds:radius,widthStuds:tyreWidth,centres:axles.flatMap(x=>[-5,5].map(z=>[x,radius,z]))},target:{stations}};
}
function endProfile(type,h,narrow=false){
 const width=144,height=h*10+20,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),half=type==='van'?6:Y>5?(narrow?2.5:4.5):6;
   const hit=Y>=0&&Y<=h&&Z<=half&&(Y>=2||Z>=4);
   data.set(hit?[80,100,125,255]:[255,255,255,255],(y*width+x)*4);
 }
 return Core.analyse({width,height,data},{view:'front'});
}
const I=require('./car-part-portfolio'),S=require('./car-part-selection');
const inv=I.inventory();assert(inv.summary.nominalSelectable>0);assert.equal(inv.summary.previewOnly,2);assert.equal(inv.summary.pitchOnly,1);
assert.equal(I.orientations.length,24);assert.equal(new Set(I.orientations.map(x=>JSON.stringify(x))).size,24);
assert(!I.describe('3743').selectable);assert.equal(I.describe('3743').localPorts.length,0);
assert(!I.describe('3648').selectable);assert(I.describe('60483').localPorts.some(q=>q.type==='cross'));
assert.equal(I.fitInBox('2780',{min:[0,0,0],max:[.1,.1,.1]}).status,'withheld');
assert.equal(I.fitInBox('2780',{min:[0,0,0],max:[3,3,3]}).status,'static-envelope-only');
const results=[];
for(const type of ['coupe','van','sports']){
 const plan=fixture(type),target=V.reconstruct(plan,{primaryEnd:endProfile(type,plan.dimensions.heightStuds)}),pack=P.generate(target,plan),original=JSON.stringify(pack.summary),study=S.generate(pack);
 assert.equal(study.candidates.length,4);assert.equal(study.summary.physicalFitCertified,false);assert.equal(JSON.stringify(pack.summary),original);assert.equal(study.summary.bayReview.length,10);
 assert(study.summary.bayReview.every(b=>b.physicalFitCertified===false&&!b.mechanismInstalled));
 assert(!JSON.stringify(study.summary).includes('"placements"'));
 assert(!JSON.stringify(study.summary).includes('"cells"'));
 if(!pack.preferredId)assert.equal(study.preferredId,null);
 for(const c of study.candidates){
   assert(c.summary.proposals<=S.policy.maxProposalsPerFamily);assert(c.summary.audits<=S.policy.maxFullAuditsPerFamily);
   if(!c.placements.length){assert.equal(c.summary.status,'withheld');continue;}
   assert.deepEqual(c.placements.slice(0,study.base.placements.length),study.base.placements);assert.equal(c.added.length,6);
   assert.equal(c.added.filter(p=>p.part==='2780').length,4);assert.equal(c.expected.length,4);
   assert(P.audit(target,study.package,c.placements).ok);
   const [a,b]=c.added.slice(0,2).map(C.place).map(I.bounds);assert.deepEqual(b.min,a.min.map((v,i)=>i===2?-a.max[i]:v));assert.deepEqual(b.max,a.max.map((v,i)=>i===2?-a.min[i]:v));
   const e=S.exportStudy(study,c.id);assert.equal(e.physicalFitCertified,false);assert.deepEqual(e.bom,M.bom(c.placements));assert.equal(e.validation.components.length,1);assert.equal(e.attachments.length,4);
   assert(!JSON.stringify(e).includes('"cells"'));assert.equal(e.bom.reduce((n,r)=>n+r.quantity,0),c.placements.length);
 }
 if(type==='van'){
   assert(study.preferredId);assert.deepEqual(S.generate(pack).summary,study.summary);
   const c=study.candidates.find(c=>c.id===study.preferredId);assert.throws(()=>S.exportStudy(study,'missing'),/Choose/);
   const saved=c.expected;c.expected=[saved[0],saved[0],saved[2],saved[3]];assert.throws(()=>S.exportStudy(study,c.id),/audit|identities/);c.expected=saved;
   c.placements[c.placements.length-1]={...c.placements.at(-1),position:[-1,0,0]};assert.throws(()=>S.exportStudy(study,c.id),/changed|audit/);
 }
 results.push({type,preferred:study.preferredId,candidates:study.candidates.map(c=>[c.id,c.summary.partId||c.summary.reason,c.summary.rejects])});
}
const missing=fixture('van',false),provisional=S.generate(P.generate(V.reconstruct(missing),missing));assert.equal(provisional.preferredId,null);
// An isolated broad-hull nominal fixture exercises each family independently
// of the tighter real-vehicle package reservations. It is not a generated or
// promoted vehicle package; the real regression cases above still use all gates.
const wideTarget={dimensions:{lengthStuds:32,heightStuds:12,widthStuds:20},grid:{lo:[0,0,-20],hi:[64,24,20],n:[64,24,40],cells:new Uint8Array(64*24*40).fill(1)}};
const widePackage={id:'fixture',zones:[],wheelReservations:[],complete:false};
const bodyPart=(id,part,position,along=[1,0,0])=>({id,part,position,along,axis:[0,1,0],colour_key:'unspecified'});
const baseParts=[bodyPart('rail-fixture-left','32278',[8,2.5,-4]),bodyPart('rail-fixture-right','32278',[8,2.5,4])];
for(const x of [8,22]){
 baseParts.push(bodyPart('cross-'+x,'40490',[x,1.5,-4],[0,0,1]));
 for(const z of [-4,4])baseParts.push(bodyPart('cross-pin-'+x+'-'+z,'2780',[x,2,z]));
}
assert(P.audit(wideTarget,widePackage,baseParts).ok);
const wide=S.generate({target:wideTarget,packages:[widePackage],preferredId:null,candidates:[{id:'wide-fixture',packageId:'fixture',placements:baseParts,summary:{status:'nominal-frame-incomplete-package'}}]});
assert.equal(wide.preferredId,null);
for(const c of wide.candidates){assert(c.placements.length,c.id+': '+JSON.stringify(c.summary));assert.equal(c.summary.status,'nominal-attachment-provisional');assert(P.audit(wideTarget,widePackage,c.placements).ok);}
results.push({type:'isolated broad-hull fixture',candidates:wide.candidates.map(c=>[c.id,c.summary.partId])});
console.log('PASS v0.91 portfolio, nominal selection, exact two-pin mirror attachments, deterministic search, bay withholding, independent export and tamper rejection',JSON.stringify(results));
