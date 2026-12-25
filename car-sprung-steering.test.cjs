const assert=require('node:assert/strict'),C=require('./connections'),P=require('./parts'),ME=require('./car-mechanical-integration'),ST=require('./car-steering-integration'),SP=require('./car-sprung-chassis'),SS=require('./car-sprung-steering'),Front=require('./car-steering-motion'),Rear=require('./car-suspension-motion'),Shocks=require('./car-shock-integration'),M=require('./editor-model');
const radius=Math.PI/180,near=(a,b)=>Math.abs(a-b)<1e-6,part=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
// Verify complete swept boxes, not merely endpoint samples. These
// independent coordinates also exercise interior extrema and translations.
const box={min:[1,-1,-.5],max:[2,2,.5]},range={minDegrees:-20,maxDegrees:25},kf={pivots:{left:[3,0,1]},lever:2},kr={pivots:{left:[0,1,2]}};
for(const [kind,k,g] of [['front',kf,'left'],['front',kf,'tie'],['rear',kr,'left']]){
 const b=SS.sweptCell(box,k,g,range,kind);
 for(let angle=-20;angle<=25;angle+=.25)for(const x of [1,2])for(const y of [-1,2])for(const z of [-.5,.5]){
   const p=part('point','32523',[x,y,z]),kin={...k,groups:{point:g}},q=kind==='front'?Front.pose([p],kin,angle)[0].position:Rear.pose([p],kin,{left:angle})[0].position;
   assert(q.every((v,i)=>v>=b.min[i]-1e-7&&v<=b.max[i]+1e-7));
 }
}
const sb=SS.shockBox({lower:{centre:[6,1,3]},upper:{centre:[7,6,3]}},{pivots:{left:[5,1,3]}},'left',range);
for(let a=-20;a<=25;a+=.25){const lower=Rear.point([6,1,3],[5,1,3],a*radius);for(const p of [lower,[7,6,3]])assert(p.every((n,i)=>n-.5>=sb.min[i]-1e-7&&n+.5<=sb.max[i]+1e-7));}
const zone=[{id:'rear-drive',box:{min:[8,0,-1],max:[11,2,1]}}],obstacle=(id,min,max)=>({id,group:'fixed',box:{min,max}}),bounds=[obstacle('left-wall',[7,-1,-2],[12,3,-.5]),obstacle('right-wall',[7,-1,.5],[12,3,2])];
const q=SS.corridor(zone,bounds);assert.equal(q.status,'nominal-empty-shaft-corridor');assert.equal(q.crossSectionStuds,.75);assert.equal(q.lengthStuds,3);assert.equal(q.marginStuds,.125);assert(!q.installed&&!q.driveConnectionVerified&&!q.physicalFitCertified);
assert.equal(SS.corridor(zone,[...bounds,obstacle('moving-intrusion',[9,0,-.5],[9.01,2,.5])]).status,'withheld');
assert.equal(SS.corridor([],bounds).status,'unavailable');
assert(SS.separation([{group:'front',box:{min:[0,0,0],max:[2,1,1]}},{group:'rear',box:{min:[3,0,0],max:[5,1,1]}}]).ok);
assert(!SS.separation([{group:'front',box:{min:[0,0,0],max:[2,1,1]}},{group:'rear',box:{min:[1.9,0,0],max:[5,1,1]}}]).ok);
// Original four-wheel bench rig: two spliced longitudinal rails, pinned
// bridges, 5x7 frames and real wheel stacks. No private reference assets.
let raw=[],mounts=[],axles=[9.5,29.5];
for(const sign of [-1,1]){
 const z=sign*5;raw.push(part('rail-a-'+sign,'32278',[6.5,4,z]),part('rail-b-'+sign,'41239',[21.5,4,z]),part('splice-'+sign,'32316',[18.5,5,z]));
 for(const x of [19.5,20.5,21.5,22.5])raw.push(part('splice-pin-'+sign+'-'+x,'2780',[x,4.5,z]));
 for(const [i,x] of axles.entries()){
  const id=i+'-'+sign,frame='frame-'+id;raw.push(part(frame,'64179',[x,5,sign*3]));
  const w=ME.makeWheelStack({id,station:i,sign,frameId:frame,x,y:5,outer:5,inner:1,bearings:2},P.byId['44772'],P.byId['2997'],9);
  raw.push(...w.parts);mounts.push({...w.mount,role:i===0?'front':'rear',offsetFromReferenceStuds:[0,0,0]});
  for(const dx of [-3,-1,1,3])raw.push(part('frame-pin-'+id+'-'+dx,'2780',[x+dx,4.5,z]));
 }
}
for(const x of [17.5,24.5]){raw.push(part('cross-'+x,'32525',[x,3,-5],[0,1,0],[0,0,1]));for(const z of [-5,5])raw.push(part('cross-pin-'+x+'-'+z,'2780',[x,3.5,z]));}
assert(C.validateAssembly(raw).ok&&C.validateAssembly(raw).components.length===1);
const source={id:'rig',pkg:{id:'rig',enginePosition:'front',zones:[{id:'rear-drive',box:{min:[28,5.5,-1.5],max:[31,7.5,1.5]},status:'reserved'}]},config:{width:11,axles,y:5,z:9,kind:'stacked',bridgeSign:0},mountedPlacements:raw,summary:{packageId:'rig',mounts,reallocatedBays:[],consumedBays:[]}},target={dimensions:{lengthStuds:44,widthStuds:24,heightStuds:16}},mechanical={study:{target},candidates:[source]};
const steered=ST.generate(mechanical),reinforced=ST.generateReinforced(mechanical,steered),sprung=SP.generate(mechanical),before=JSON.stringify([steered,reinforced,sprung]),study=SS.generate(mechanical,steered,reinforced,sprung),result=study.candidates[0];
assert.equal(JSON.stringify([steered,reinforced,sprung]),before);
assert.equal(result.summary.status,'nominal-sprung-steering-study');assert.equal(result.summary.installedShocks,2);assert.equal(M.bom(result.placements).find(q=>q.id==='73129').quantity,2);
const v=C.validateAssembly(result.placements),k=result.kinematics,m=result.summary.motion;assert(v.ok&&v.components.length===1);assert(result.summary.separation.ok&&result.summary.separation.includesShockCapsules);assert(!result.summary.physicalFitCertified);
const fixed=C.validateAssembly(result.placements.filter(p=>!k.front.groups[p.id]&&!k.rear.groups[p.id]&&!result.pairs.some(q=>q.id===p.id)));assert(fixed.ok&&fixed.components.length===1);
for(const j of [...k.front.joints,...k.rear.joints,...result.pairs.flatMap(p=>p.expected)])assert(v.mates.some(q=>q.shaft===j.shaft&&q.host===j.host&&q.port===j.port&&q.type===j.type&&q.friction===j.friction));
const neutral=SS.pose(result,{front:0,left:0,right:0});assert.deepEqual(neutral,result.placements);
for(const front of [m.front.minDegrees,m.front.maxDegrees])for(const left of [m.rear.sides.left.minDegrees,m.rear.sides.left.maxDegrees])for(const right of [m.rear.sides.right.minDegrees,m.rear.sides.right.maxDegrees]){
 const posed=SS.pose(result,{front,left,right}),f=Front.pose(result.placements,k.front,front),r=Shocks.pose({...result,kinematics:k.rear,summary:{motion:m.rear}},{left,right});
 for(const p of posed){assert.deepEqual(p,(k.front.groups[p.id]?f:r).find(q=>q.id===p.id));const b=k.front.groups[p.id]?result.summary.separation.front:k.rear.groups[p.id]||result.pairs.some(q=>q.id===p.id)?result.summary.separation.rear:null;if(b)assert(p.position[0]>=b.minStuds-1e-6&&p.position[0]<=b.maxStuds+1e-6);}
}
assert.throws(()=>SS.pose(result,{front:m.front.maxDegrees+1}),/outside/i);assert.throws(()=>SS.pose(result,{right:NaN}),/outside/i);assert.throws(()=>SS.exportStudy(study,'invalid'),/Choose/);
const parent=sprung.candidates[0],front=(result.config.dual?reinforced:steered).candidates[0];assert(!SS.build(source,front,{...parent,summary:{...parent.summary,originalChassisRetained:false}}).ok);
const withheld=SS.generate(mechanical,steered,reinforced,{candidates:[]});assert.equal(withheld.candidates[0].summary.installedShocks,0);assert.throws(()=>SS.exportStudy(withheld,withheld.candidates[0].id),/Choose/);
console.log('PASS v1.01 original four-wheel coordinated rig, continuous envelope extrema, exact neutral joints and BOM, three independent inputs, shaft margin and obstruction withholding.',result.placements.length,'parts');
