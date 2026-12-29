/* Exact depth guard for previously visible source-labelled fascia preview
 * features. A connected, better silhouette can still hide a lamp.
 * Appearance is a local preview role, never a colour-stock/fit claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./car-fascia'):root.TechnicCarFascia);if(local)module.exports=api;else root.TechnicFasciaVisibility=api;})(typeof globalThis!=='undefined'?globalThis:this,function(B,N,R,P,Fascia){'use strict';
const roles=new Set(['headlight','rear-lamp','grille','front-bumper','rear-bumper']),SIZE=N.WIDTH*N.HEIGHT,EPS=1e-6,MAX_CACHE=1024,scope='Exact checked LDraw source-triangle depth visibility of existing preview role parts in independently assigned source cue rectangles. No semantic recognition, measured lighting, available colour, transparent mould, independent CAD or physical fit claim.';
const paint=x=>({...x.featureBodywork?.appearance,...x.fascia?.appearance});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function cuePixels(cue,registration,ref,registered,owner,ambiguous,records,appearance){
 const {box}=cue,indices=[],ids=new Set();
 const left=registration.left+box.left*ref.width*registration.scale,top=registration.top+box.top*ref.height*registration.scale,right=left+box.width*ref.width*registration.scale,bottom=top+box.height*ref.height*registration.scale;
 for(let y=Math.max(0,Math.floor(top));y<Math.min(N.HEIGHT,Math.ceil(bottom));y++)for(let x=Math.max(0,Math.floor(left));x<Math.min(N.WIDTH,Math.ceil(right));x++){
   if(x+.5<left||x+.5>=right||y+.5<top||y+.5>=bottom)continue;
   const i=y*N.WIDTH+x,r=records[owner[i]];if(registered.mask[i]&&r&&!ambiguous[i]&&appearance[r.id]===cue.role){indices.push(i);ids.add(r.id);}
 }return {indices,ids:[...ids].sort()};
}
function depthLoss(base,newDepth,protectedPixels){return protectedPixels.filter(i=>newDepth[i]>base[i]+EPS);}
function nominalPass(before,after){
 return before.filter(a=>a.matchedSamples>0).every(a=>{const b=after.find(x=>x.role===a.role);return b&&b.targetSamples===a.targetSamples&&b.matchedSamples>=a.matchedSamples&&b.overlapPercent>=a.overlapPercent&&a.boxHits.every((v,i)=>b.boxHits[i]>=v)&&(!a.lightBar||b.lightBar&&b.lightBar.longestUninterruptedColumns>=a.lightBar.longestUninterruptedColumns);});
}
function create(original,prepared,meshes){
 const appearance=paint(original),features=(original.featureCues?.features??[]).filter(c=>roles.has(c.role)&&['front','rear'].includes(c.view)&&c.box&&Object.values(c.box).every(Number.isFinite)),retained=features.filter(c=>Object.values(appearance).includes(c.role));
 if(!retained.length)return Object.freeze({active:false,compare:()=>({status:'no-retained-fascia-cues',eligible:true,cues:[],physicalFitCertified:false,scope})});
 const records=B.exportModel(original.placements).records,protectedIds=new Set(records.filter(r=>roles.has(appearance[r.id])).map(r=>r.id)),ground=original.mount?.groundPlaneStuds??0,nominal=Fascia.review(original,original.featureCues),views=[],cache=new Map();
 for(const view of [...new Set(retained.map(c=>c.view))]){
   const i=prepared.frames.findIndex(f=>f.pose.id===view),f=prepared.frames[i],ref=prepared.refs[i]?.mask,r=prepared.registered[i];if(i<0||prepared.refs[i]?.basis!=='uploaded-photo'||!ref||!r||r.clipped)throw Error('Retained fascia cue has no valid fixed uploaded view: '+view);
   const depth=new Float64Array(SIZE).fill(-Infinity),owner=new Int32Array(SIZE).fill(-1),ambiguous=new Uint8Array(SIZE),data=new Uint8ClampedArray(SIZE*4);
   for(const [j,p] of records.entries()){const q=P.project(R.recordMesh(p,meshes.get(p.modelId),ground),f,{depth,owner,ambiguous,ownerId:j,data,colour:[160,170,180]});if(q.clipped)throw Error('Original fascia owner map clips '+view);}
   const reg=N.registration(ref,f),cues=retained.filter(c=>c.view===view).map((c,j)=>({id:view+':'+c.role+':'+(c.pair??j),role:c.role,pair:c.pair??null,...cuePixels(c,reg,ref,r,owner,ambiguous,records,appearance)}));
   views.push({view,index:i,f,depth,cues,protectedPixels:[...new Set(cues.flatMap(c=>c.indices))]});
 }
 function loss(record,v){
   const key=JSON.stringify([record.modelId,record.position,record.matrix,v.view]);if(cache.has(key))return cache.get(key);const depth=new Float64Array(SIZE).fill(-Infinity),data=new Uint8ClampedArray(SIZE*4);
   const p=P.project(R.recordMesh(record,meshes.get(record.modelId),ground),v.f,{depth,data,colour:[160,170,180]});const q={clipped:p.clipped,pixels:depthLoss(v.depth,depth,v.protectedPixels)};if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);cache.set(key,q);return q;
 }
 function compare(candidate,replaceIds=[]){
   const nextPaint=paint(candidate),removed=new Set(replaceIds);if(!Array.isArray(replaceIds)||removed.size!==replaceIds.length||replaceIds.some(id=>protectedIds.has(id)||!original.placements.some(p=>p.id===id)))return {status:'unapproved-fascia-replacement-identity',eligible:false,cues:[],physicalFitCertified:false,scope};const retained=original.placements.filter(p=>!removed.has(p.id));if(!Array.isArray(candidate?.placements)||candidate.placements.length<retained.length||!retained.every((p,i)=>same(p,candidate.placements[i]))||candidate.placements.some(p=>removed.has(p.id))||[...protectedIds].some(id=>appearance[id]!==nextPaint[id])||!same(original.featureCues,candidate.featureCues))return {status:'retained-fascia-identity-changed',eligible:false,cues:[],physicalFitCertified:false,scope};
   const added=candidate.placements.slice(retained.length),extra=added.length?B.exportModel(added).records:[],cues=[];let clipping=false;
   for(const v of views){const lost=new Set();for(const p of extra){const q=loss(p,v);clipping||=q.clipped;for(const i of q.pixels)lost.add(i);}
     for(const c of v.cues){const occluded=c.indices.filter(i=>lost.has(i)).length;cues.push({id:c.id,view:v.view,role:c.role,pair:c.pair,baselinePixels:c.indices.length,occludedPixels:occluded,retainedPixels:c.indices.length-occluded,visiblePlacementIds:c.ids,scoreable:c.indices.length>0});}
   }
   const nominalRetained=nominalPass(nominal,Fascia.review(candidate,original.featureCues)),eligible=!clipping&&nominalRetained&&cues.every(c=>c.occludedPixels===0);
   return {status:'retained-fascia-visibility-reviewed',eligible,nominalRetained,clipping,cues,exactGuardedCues:cues.filter(c=>c.scoreable).length,physicalFitCertified:false,scope};
 }
 return Object.freeze({active:true,compare});
}
return Object.freeze({create,cuePixels,depthLoss,nominalPass,scope});
});
