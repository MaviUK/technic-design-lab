/* Research only: observed RGB-window masks plus actual native triangle owner
 * and depth. Whole-part opaque preview labels, never physical glazing. */
'use strict';
const Camera=require('./car-calibrated-holdout-projection'),B=require('./cad-bridge'),R=require('./cad-native-raster'),C=require('./connections'),Cabin=require('./car-cabin-bodywork');
const expected=['left','front','rear','top'],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),kinds=new Set(['plate','tile','panel','curved-panel']);
function create(layout,views,meshes,scale,{overheadColour=false}={}){
 const L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,plan=structuredClone(layout.bodyFirstCabin?.plan),region=Object.fromEntries((plan?.regions??[]).map(r=>[r.role==='windscreen'?'front':'rear',r]));
 if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(g)||!Number.isFinite(L)||L<=0||layout.source.frontEnd!=='left'||!region.front||!region.rear||views.length!==4||expected.some((v,i)=>views[i].id!==v||views[i].camera.projection!=='orthographic'||!views[i].usedForBuild))throw Error('Exact four observed, assigned calibrated views and cabin plan required.');
 const specs=views.map(s=>{const r=s.evidence;if(s.id==='top'&&r?.accepted&&!overheadColour)throw Error('Overhead glass cannot yet be classified safely.');if(r?.accepted&&(r.width!==s.width||r.height!==s.height||!(r.mask instanceof Uint8Array)||r.mask.length!==s.width*s.height||r.mask.some(v=>v!==0&&v!==1)||r.mask.reduce((a,b)=>a+b,0)!==r.count))throw Error('Observed window dimensions or inventory changed.');return {...s,camera:structuredClone(s.camera),evidence:r?.accepted?{...r,mask:r.mask.slice()}:null};});
 const transform=v=>[(v[0]-L/2)*scale,v[2]*scale,v[1]*scale],point=(s,i,depth)=>{const c=s.camera,u=((i%s.width)+.5-s.width/2)/c.scale,v=(s.height/2-Math.floor(i/s.width)-.5)/c.scale,p=c.centre.map((x,k)=>x+u*c.right[k]+v*c.vertical[k]+depth*c.forward[k]);return [p[0]/scale+L/2,p[2]/scale+g,p[1]/scale];};
 // Precompute side half-width by fixed, observed camera column. No source
 // truth roles or camera fitting. Reject interior components behind glazing.
 const sideX=Array.from({length:specs[0].width},(_,i)=>{const p=point(specs[0],i,0),x=p[0];return x>=0&&x<=L?{x,half:Cabin.targetHalf(layout,plan,x)}:null;});
 function physical(s,i,depth){if(!Number.isFinite(depth))return false;const p=point(s,i,depth);
  if(s.id==='top'){
   if(!overheadColour||p[0]<0||p[0]>L)return false;const station=layout.target.stations[clamp(Math.round(p[0]),0,L)],half=Cabin.targetHalf(layout,plan,p[0]);
   return Number.isFinite(station?.top)&&Math.abs(p[1]-(station.top+g))<=2&&Math.abs(p[2])<=half+1.5;
  }
  if(s.id==='left'){const q=sideX[i%s.width];return !!q&&p[2]<=-q.half+2&&p[2]>=-q.half-1.5;}
  const r=region[s.id],lo=r.foot[1],hi=r.crest[1];if(hi<=lo||p[1]<lo-.65||p[1]>hi+.65)return false;
  const t=clamp((p[1]-lo)/(hi-lo),0,1);return Math.abs(p[0]-(r.foot[0]+t*(r.crest[0]-r.foot[0])))<=2.25;
 }
 const geometry=new Map();
 function orientation(p,id){if(id==='top')return overheadColour&&expected.slice(0,3).some(v=>orientation(p,v));const key=JSON.stringify([p.part,p.axis,p.along]),old=geometry.get(key);let d=old;if(!d){const q=C.place(p);if(!kinds.has(q.def.kind))return false;d=[0,1,2].map(k=>Math.max(...q.cells.map(c=>c.box.max[k]))-Math.min(...q.cells.map(c=>c.box.min[k])));geometry.set(key,d);}
  if(d[1]<.95)return false;
  // An exposed top-facing pixel is not supported by the three upright
  // window cues. Withhold that whole-part label until an overhead glazing
  // orientation and colour cue have been independently validated.
  // Thin upright native surface. Cross members, horizontal roof panels,
  // connectors, and thick solid blocks cannot become glazing by colour.
  return id==='left'?d[2]<=.82*d[1]&&d[0]>=1.25:d[0]<=.82*d[1]&&d[2]>=1.25;
 }
 const fixed=JSON.stringify([layout.dimensions,layout.mount.groundPlaneStuds,layout.source.frontEnd,layout.target.stations,layout.upperBodywork?.plan,plan]);
 function assertFixed(l){if(JSON.stringify([l.dimensions,l.mount.groundPlaneStuds,l.source.frontEnd,l.target.stations,l.upperBodywork?.plan,l.bodyFirstCabin?.plan])!==fixed)throw Error('Fixed geometry registration or cabin plan changed.');}
 const cache=new WeakMap();
 function render(l,prior=null){assertFixed(l);const key=JSON.stringify(l.placements),old=cache.get(l.placements);if(old){if(old.key!==key)throw Error('Previously projected placement array was changed.');return old.views;}
  if(l.placements.length>=65535||new Set(l.placements.map(p=>p.id)).size!==l.placements.length)throw Error('Invalid owner inventory.');
  if(prior){assertFixed(prior);if(!prior.placements.every((p,i)=>same(p,l.placements[i])))throw Error('Not an exact append.');}
  const base=prior?render(prior):null,rs=specs.map((s,i)=>Camera.create(s.camera,s.width,s.height,{ownerIds:true,seed:base?.[i]??null})),start=prior?.placements.length??0;
  for(const [i,r] of B.exportModel(l.placements.slice(start)).records.entries()){const native=R.recordMesh(r,meshes.get(r.modelId),g);for(const q of rs)q.draw(native,transform,start+i+1);}
  const out=rs.map(r=>r.result());if(out.some(r=>r.clipped))throw Error('Clipped native owner projection.');cache.set(l.placements,{key,views:out});return out;
 }
 function score(l,{prior=null,retain={},onlyIds=null}={}){
  const raster=render(l,prior),ids=l.placements.map(p=>p.id),n=ids.length,stats=Array.from({length:n},()=>({views:{},matched:0,primaryMatched:0,spill:0,uncertain:0})),orient=specs.map(s=>l.placements.map(p=>orientation(p,s.id))),labelled=new Set(Object.keys(retain));
  for(const [j,s] of specs.entries()){
   const r=raster[j];for(let i=0;i<r.mask.length;i++){
    if(!r.mask[i])continue;const k=r.roles[i]-1,row=stats[k];if(!row)throw Error('Invalid visible part owner.');
    const v=row.views[s.id]??(row.views[s.id]={matched:0,spill:0,uncertain:0,sourceColour:0,wrongOrientation:0,wrongDepth:0});
    if(r.ambiguous[i]){v.uncertain++;row.uncertain++;continue;}
    const inMask=!!s.evidence?.mask[i],facing=orient[j][k],depthOk=inMask&&physical(s,i,r.depth[i]);if(inMask)v.sourceColour++;if(inMask&&!facing)v.wrongOrientation++;if(inMask&&facing&&!depthOk)v.wrongDepth++;
    if(facing&&inMask&&depthOk){v.matched++;row.matched++;if(s.id!=='top')row.primaryMatched++;}else{v.spill++;row.spill++;}
   }
  }
  const accepted=[],evidence=[];
  for(const [i,p] of l.placements.entries()){
   const r=stats[i],eligible=r.primaryMatched>=4&&!r.spill&&!r.uncertain;
   if((r.matched>0||onlyIds?.has(p.id))&&(!onlyIds||onlyIds.has(p.id)))evidence.push({id:p.id,part:p.part,...r,eligible});
   if((!onlyIds||onlyIds.has(p.id))&&eligible){labelled.add(p.id);accepted.push({id:p.id,part:p.part,...r});}
  }
  if([...labelled].some(id=>!ids.includes(id)))throw Error('Retained glass owner absent.');
  // Even a colour-supported overhead face cannot establish a label by
  // itself. Each retained label needs primary upright pixel evidence.
  const unsupportedRetained=[...labelled].filter(id=>stats[ids.indexOf(id)].primaryMatched<4);
  const columns=specs.map((s,j)=>{const r=raster[j],mask=new Uint8Array(r.mask.length),target=s.evidence?.count??0;let match=0,spill=0,uncertain=0;
   for(let i=0;i<r.mask.length;i++){const k=r.roles[i]-1;if(k<0||!labelled.has(ids[k]))continue;
    if(r.ambiguous[i]){uncertain++;continue;}if(orient[j][k]&&s.evidence?.mask[i]&&physical(s,i,r.depth[i])){mask[i]=1;match++;}else spill++;
   }return {id:s.id,target,match,spill,uncertain,mask};});
  return {unsupportedRetained,appearance:Object.fromEntries([...labelled].map(id=>[id,'glass'])),accepted,partEvidence:evidence,views:columns};
 }
 function compare(a,b){const rows=a.views.map((r,i)=>{const q=b.views[i];if(q.id!==r.id||q.target!==r.target)throw Error('Observed window evidence changed.');let lost=0;for(let j=0;j<r.mask.length;j++)if(r.mask[j]&&!q.mask[j])lost++;return {id:r.id,before:r.match,after:q.match,spill:q.spill,uncertain:q.uncertain,lost,eligible:!lost&&!q.spill&&!q.uncertain};});return {eligible:rows.every(r=>r.eligible)&&!b.unsupportedRetained.length,gain:rows.reduce((n,r)=>n+r.after-r.before,0),rows};}
 return Object.freeze({score,compare,orientation,semanticRecognitionCertified:false,physicalFitCertified:false});
}
module.exports=Object.freeze({create});
