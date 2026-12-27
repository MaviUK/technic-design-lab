const assert=require('node:assert/strict'),F=require('./car-fascia'),A=require('./car-accuracy'),Skin=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review');
const raw=(id,part,position,axis=[0,1,0],along=[0,0,1])=>({id,part,position,axis,along,colour_key:'unspecified'});
const cue=(role,z=6.5,y=6.5,w=4,h=2)=>({features:[-z,z].map((x,i)=>({role,view:role==='headlight'?'front':'rear',pair:i?'image-right':'image-left',box:{left:(x-w/2)/20+.5,top:1-(y+h/2)/10,width:w/20,height:h/10}}))});
function fixture(frontEnd,x){return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:20,heightStuds:10,lengthStuds:20,axlesStuds:[6,14]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[6,2,9],[6,2,-9],[14,2,9],[14,2,-9]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd},target:{stations:Array.from({length:21},(_,x)=>({x,top:10,bottom:0,planWidth:20}))},placements:[raw('base','32525',[x,3.5,-5])]};}
const key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
for(const [role,frontEnd,x] of [['headlight','left',4],['rear-lamp','left',16],['headlight','right',16],['rear-lamp','right',4]]){
  const base=fixture(frontEnd,x),c=cue(role),snapshot=JSON.stringify(base),initial=A.refineBodyFascia(base,Skin,c,F,{maxPasses:1}),out=A.refineBodyFascia(base,Skin,c,F),r=out.fascia,old=initial.fascia.roles[0].after,after=r.roles[0].after;
  assert.equal(JSON.stringify(base),snapshot);assert.equal(r.status,'nominal-fascia');assert.equal(r.physicalFitCertified,false);assert.equal(r.removedPartIds.length,0);
  assert.equal(old.coveragePercent,25);assert.equal(after.coveragePercent,37.5);assert(after.boxHits.every((n,i)=>n>old.boxHits[i]));assert(after.precisionPercent>=old.precisionPercent);
  assert.equal(out.placements.length-initial.placements.length,2);assert.deepEqual(out.placements.slice(0,initial.placements.length),initial.placements);
  const v=C.validateAssembly(out.placements),oldV=C.validateAssembly(initial.placements),mates=new Set(v.mates.map(key));assert(v.ok);assert(oldV.mates.every(m=>mates.has(key(m))));assert.deepEqual(out.bom,M.bom(out.placements));
  assert(Mount.screenCladding(initial,out.placements.slice(initial.placements.length)).ok);
  const extensions=r.groups.filter(g=>g.mode==='retained-carrier-lamp-extension');assert.equal(extensions.length,1);const roots=extensions[0].extensionRoots;assert.equal(roots.length,2);assert.notEqual(roots[0].supportId,roots[1].supportId);
  for(const root of roots){
    const tile=out.placements.find(p=>p.id===root.tileId),host=initial.placements.find(p=>p.id===root.supportId);assert(tile&&host);assert.equal(r.appearance[tile.id],role);assert(root.studIds.every(stud=>!oldV.mates.some(m=>m.stud===stud)));assert(root.studIds.every(stud=>v.mates.some(m=>m.type==='stud-clutch'&&m.host===tile.id&&m.shaft===host.id&&m.stud===stud)));
  }
  for(const id of old.visibleIds)assert(after.visibleIds.includes(id),'existing lamp tiles remain visible');
  const beforeShape=Shape.review(initial),afterShape=Shape.review(out);assert(afterShape.side.intersectionOverUnionPercent>=beforeShape.side.intersectionOverUnionPercent&&afterShape.top.intersectionOverUnionPercent>=beforeShape.top.intersectionOverUnionPercent);
  assert(Skin.review(out).every((e,i)=>e.cladSamples>=Skin.review(initial)[i].cladSamples&&e.nearSamples>=Skin.review(initial)[i].nearSamples));assert.deepEqual(F.review(out,c),r.roles.map(e=>({role:e.role,...e.after})));
  assert.deepEqual(A.refineBodyFascia(base,Skin,c,F).placements,out.placements);
  const capped=A.refineBodyFascia(base,Skin,c,F,{maxParts:initial.placements.length});assert(!capped.fascia.groups.some(g=>g.extensionRoots));assert(capped.placements.length<=initial.placements.length);
  const blocked=F.refine(base,c,{protectBody:(_,next)=>!next.placements.some(p=>p.id.endsWith('-extension'))});assert(!blocked.fascia.groups.some(g=>g.extensionRoots));
}
const base=fixture('left',4),noPair=cue('headlight');noPair.features.pop();assert.equal(A.refineBodyFascia(base,Skin,noPair,F).fascia.status,'withheld');
const full=A.refineBodyFascia(base,Skin,cue('headlight',6.5,6.5,2,1),F);assert.equal(full.fascia.roles[0].after.coveragePercent,100);assert(!full.fascia.groups.some(g=>g.extensionRoots));
console.log('Wide lamp clusters: mirrored front and rear additions in both vehicle orientations; existing visible tiles, exact mates, budget, nominal body projection and sample counts retained.');
