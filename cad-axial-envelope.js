/* v0.48: conservative, rotation-independent axial envelopes of supported
 * community CAD triangles. No solid Boolean, radial bore fit or certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,
   local?require('./axial-range-core'):root.TechnicAxialRange);
 if(local)module.exports=api;else root.TechnicCadAxialEnvelope=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Range){
 'use strict';
 const schema='technic-cad-axial-envelope-v2',step=.05,EPS=1e-6,release='2026-11';
 // Source axes inspected in the actual LDraw bundles. Do not silently
 // substitute 4265a (type 1) for 4265c. BrickLink 4265c maps to
 // two official LDraw variants; bound both because the catalogue ID
 // does not identify the internal hole mould. All axle axes inspected.
 const refs=Object.freeze({
   '10928':{axis:2,size:[24.86,24.86,20],author:'Daniele Benedettelli [benedettelli]'},
   '3648b':{axis:2,size:[64.78,64.78,19.25],author:'Remco Braak'},
   '4019':{axis:2,size:[43.28,43.28,20],author:'James Jessiman'},
   '3649':{axis:2,size:[104.7,104.7,20],author:'Adriano Aicardi'},
   '3713':{axis:2,size:[18,18,20],author:'James Jessiman'},
   '32062':{axis:0,size:[39,12,12],author:'Steve Bliss [sbliss]'},
   '4519':{axis:0,size:[59,12,12],author:'James Jessiman'},
   '3705':{axis:0,size:[79,12,12],author:'James Jessiman'},
   '32073':{axis:0,size:[99,12,12],author:'Magnus Forsberg [MagFors]'},
   '3706':{axis:0,size:[119,12,12],author:'James Jessiman'},
   '44294':{axis:0,size:[139,12,12],author:'Magnus Forsberg [MagFors]'},
   '3707':{axis:0,size:[159,12,12],author:'James Jessiman'},
   '60485':{axis:0,size:[179,12,12],author:'Philippe Hurbain [Philo]'},
   '3737':{axis:0,size:[199,12,12],author:'James Jessiman'},
   '23948':{axis:0,size:[219,12,12],author:'Rolf Osterthun [Rolf]'},
   '3708':{axis:0,size:[239,12,12],author:'James Jessiman'},
   '32123a':{axis:2,size:[18,18,10],author:'Steve Bliss [sbliss]',sourceUrl:'https://library.ldraw.org/parts/5578',
     archiveSha256:'c66b3deb6130fec24fb1f3e5ce78ca1ed8065b15c57f94fa8f5fedb6a893cf98'},
   '32123b':{axis:2,size:[18,18,10],author:'J.C. Tchang [tchang]',sourceUrl:'https://library.ldraw.org/parts/5579',
     archiveSha256:'640e80421f4c6fd9ae13cb47f7e3d6000353f9a075e080802c59f318972261cd'}
 });
 const halfBushIds=Object.freeze(['32123a','32123b']);
 const supportedIds=Object.freeze([...Object.keys(refs).filter(id=>!halfBushIds.includes(id)),'4265c']);
 function sourceIds(id){return id==='4265c'?[...halfBushIds]:supportedIds.includes(id)?[id]:[];}
 function loadIds(partIds){return [...new Set(partIds.flatMap(sourceIds))];}
 const round=x=>Math.round(x*1e6)/1e6,fail=x=>{throw Error(x);},
   kinds=new Set(['gear','bush','axle']),clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function requiredIds(raw){
   return [...new Set(raw.map(C.place).filter(p=>kinds.has(p.def.kind)).map(p=>p.part))].sort();
 }
 // Cut a triangle by an axial halfspace, retaining its boundary. The
 // maximum radial norm over the clipped polygon occurs at a vertex.
 function clip(poly,z,above){
   const out=[];
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],inside=p=>above?p[2]>=z:p[2]<=z,ai=inside(a),bi=inside(b);
     if(ai)out.push(a);
     if(ai!==bi){const t=(z-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),z]);}
   }
   return out;
 }
 function extract(id,mesh){
   const ref=refs[id];if(!ref)fail('Exact CAD variant/axis mapping not validated.');
   const f=mesh?.faces;
   if(!(Array.isArray(f)||ArrayBuffer.isView(f))||!f.length||f.length%12||f.length>12*180000)fail('Missing or invalid CAD mesh.');
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],triangles=[],radial=[0,1,2].filter(x=>x!==ref.axis);
   for(let i=0;i<f.length;i+=12){
     const tri=[0,3,6].map(j=>{
       const p=[f[i+j],f[i+j+1],f[i+j+2]];
       if(!p.every(Number.isFinite))fail('Non-finite CAD vertex.');
       p.forEach((v,k)=>{lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);});
       return [...radial.map(k=>p[k]/20),p[ref.axis]/20];
     });triangles.push(tri);
   }
   // Source positions are centered at zero; reject wrong versions/scaling
   // rather than resizing/centering. Small allowance for float parsing.
   if(lo.some((l,k)=>Math.abs((l+hi[k])/2)>.01||Math.abs(hi[k]-l-ref.size[k])>.05))
     fail('CAD source dimensions/origin do not match the validated variant.');
   const min=lo[ref.axis]/20,max=hi[ref.axis]/20,n=Math.ceil((max-min)/step-EPS),
     slabs=Array.from({length:n},(_,i)=>({min:min+i*(max-min)/n,max:min+(i+1)*(max-min)/n,radius:0}));
   for(const tri of triangles){
     const a=Math.min(...tri.map(p=>p[2])),b=Math.max(...tri.map(p=>p[2]));
     for(const slab of slabs){
       if(b<slab.min||a>slab.max)continue;
       const poly=clip(clip(tri,slab.min,true),slab.max,false);
       for(const p of poly)slab.radius=Math.max(slab.radius,Math.hypot(p[0],p[1]));
     }
   }
   // Empty sections cannot be inferred to be empty solids: use the
   // overall radius for any slab lacking surface vertices.
   const radius=Math.max(...slabs.map(s=>s.radius));
   if(!radius||!Number.isFinite(radius))fail('Degenerate CAD envelope.');
   const fallbackSlabs=slabs.filter(s=>!s.radius).length;
   for(const s of slabs)if(!s.radius)s.radius=radius;
   return {id,release:ref.archiveSha256?'official-download-2026-12-21':release,
     sourceUrl:ref.sourceUrl||'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',author:ref.author,
     ...(ref.archiveSha256?{archiveUrl:'https://library.ldraw.org/library/official/parts/'+id+'.zip',archiveSha256:ref.archiveSha256,
       bundleScope:'Original official DAT files with dependencies, bundled locally; see original source headers.'}:{}),
     license:'CC BY 4.0; see bundled LDraw attribution',sourceAxis:['X','Y','Z'][ref.axis],sourceOriginLdu:[0,0,0],
     triangleCount:triangles.length,axialMin:min,axialMax:max,radialMax:radius,slabs,fallbackSlabs};
 }
 // Take the union of both verified half-bush outer envelopes. An
 // unknown internal mould cannot be screened by only one variant.
 function extractPart(id,meshes){
   if(id!=='4265c')return extract(id,meshes?.[id]);
   const models=[],errors=[];
   for(const sourceId of halfBushIds){
     try{models.push(extract(sourceId,meshes?.[sourceId]));}
     catch(e){errors.push(sourceId+': '+String(e.message).slice(0,100));}
   }
   if(errors.length)fail('Both mapped LDraw variants required; '+errors.join('; '));
   const [a,b]=models;
   if(a.slabs.length!==b.slabs.length||a.slabs.some((x,i)=>Math.abs(x.min-b.slabs[i].min)>EPS||Math.abs(x.max-b.slabs[i].max)>EPS))
     fail('Mapped half-bush variants do not share the validated axial grid.');
   const slabs=a.slabs.map((x,i)=>({min:Math.min(x.min,b.slabs[i].min),max:Math.max(x.max,b.slabs[i].max),radius:Math.max(x.radius,b.slabs[i].radius)}));
   return {id,sourceVariants:models,sourceAxis:'Z',sourceOriginLdu:[0,0,0],axialMin:Math.min(a.axialMin,b.axialMin),axialMax:Math.max(a.axialMax,b.axialMax),
     radialMax:Math.max(a.radialMax,b.radialMax),slabs,
     mappingScope:'BrickLink 4265c covers LDraw 32123a and 32123b. Union of both outer envelopes; internal hole geometry is not checked.',
     catalogueUrl:'https://www.bricklink.com/v2/catalog/catalogitem.page?P=4265c'};
 }
 function relative(a,b,coords){
   let min=0,max=0;const minPose={},maxPose={};
   for(const c of coords){
     const coef=Number(a.includes(c.id))-Number(b.includes(c.id));
     const l=coef===1?c.min:coef===-1?c.max:0,h=coef===1?c.max:coef===-1?c.min:0;
     min+=coef*l;max+=coef*h;minPose[c.id]=l;maxPose[c.id]=h;
   }
   return {min,max,minPose,maxPose};
 }
 function witness(r,d,coords){
   const t=r.max-r.min>EPS?clamp((d-r.min)/(r.max-r.min),0,1):0;
   return Object.fromEntries(coords.map(c=>[c.id,r.minPose[c.id]+t*(r.maxPose[c.id]-r.minPose[c.id])]));
 }
 function interval(p,s){
   const z=p.position[2],sign=p.axis[2];
   return sign===1?[z+s.min,z+s.max]:[z-s.max,z-s.min];
 }
 function comparePair(a,b,A,B,coords){
   const r=relative(Range.components(a.id,coords),Range.components(b.id,coords),coords),
     distance=Math.hypot(a.position[0]-b.position[0],a.position[1]-b.position[1]);
   let best=null;
   for(const x of A.slabs)for(const y of B.slabs){
     // Include radial tangency as a possible contact, not a solid overlap.
     const radialGap=distance-x.radius-y.radius;
     if(radialGap>EPS)continue;
     const [al,ah]=interval(a,x),[bl,bh]=interval(b,y),
       d=clamp((bl+bh-al-ah)/2,r.min,r.max),
       gap=Math.max(bl-ah-d,al+d-bh),
       overlap=Math.max(0,Math.min(ah+d,bh)-Math.max(al+d,bl));
     const status=gap<-EPS&&radialGap<-EPS?'possible-envelope-overlap':gap<=EPS?'possible-envelope-contact':'separated-envelopes',
       severity=status==='possible-envelope-overlap'?2:status==='possible-envelope-contact'?1:0;
     if(!best||severity>best.severity||(severity===best.severity&&gap<best.gap))
       best={severity,status,gap,radialGap,overlap,d,slabs:[[x.min,x.max],[y.min,y.max]]};
   }
   const base={placementIds:[a.id,b.id],partIds:[a.part,b.part],kinds:[a.def.kind,b.def.kind],relativeShiftRangeStuds:[round(r.min),round(r.max)]};
   if(!best)return {...base,status:'radially-separated-envelopes',radialGapStuds:round(distance-A.radialMax-B.radialMax)};
   return {...base,status:best.status,axialGapAtWitnessStuds:round(best.gap),
     radialGapAtWitnessStuds:round(best.radialGap),slabIntersectionAtWitnessStuds:round(best.overlap),
     localSlabsStuds:best.slabs.map(x=>x.map(round)),witnessOffsets:witness(r,best.d,coords)};
 }
 function analyse(raw,meshes={}){
   const coords=Range.analyse({base:raw}).report.coordinates,placed=raw.map(C.place).filter(p=>kinds.has(p.def.kind)),
     required=requiredIds(raw),models={},missing=[];
   if(placed.some(p=>Math.abs(p.axis[2])!==1))fail('CAD axial screen requires parallel Z shafts.');
   for(const id of required){
     try{models[id]=extractPart(id,meshes);}catch(e){missing.push({id,reason:String(e.message).slice(0,180)});}
   }
   const mates=C.validateAssembly(raw).mates,
     intended=new Set(mates.filter(m=>m.type==='gear-pitch').map(m=>Range.key(m.shaft,m.host))),
     hostMates=new Map(mates.filter(m=>m.type==='keyed').map(m=>[Range.key(m.shaft,m.host),m])),
     pairs=[],unchecked=[],coverage=[],excluded={intendedGearMates:0,axleHostMates:0};
   for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++){
     const a=placed[i],b=placed[j],key=Range.key(a.id,b.id),A=models[a.part],B=models[b.part];
     if(intended.has(key)){excluded.intendedGearMates++;continue;}
     const mate=hostMates.get(key);
     if(mate){
       excluded.axleHostMates++;
       if(!A||!B){coverage.push({placementIds:[a.id,b.id],status:'unavailable'});continue;}
       const [shaft,host,S,H]=mate.shaft===a.id?[a,b,A,B]:[b,a,B,A],
         [sl,sh]=interval(shaft,{min:S.axialMin,max:S.axialMax}),[hl,hh]=interval(host,{min:H.axialMin,max:H.axialMax}),
         r=relative(Range.components(host.id,coords),Range.components(shaft.id,coords),coords),
         margin=Math.min(hl+r.min-sl,sh-hh-r.max);
       coverage.push({placementIds:[shaft.id,host.id],partIds:[shaft.part,host.part],status:margin<-EPS?'possible-host-extent-overhang':'host-extent-covered',
         minimumAxialExtentMarginStuds:round(margin),scope:'Outer axial extents only; not bore depth, cross-hole fit or friction.'});
       continue;
     }
     if(!A||!B){unchecked.push({placementIds:[a.id,b.id],partIds:[a.part,b.part],missingIds:[...new Set([!A?a.part:null,!B?b.part:null].filter(Boolean))]});continue;}
     pairs.push(comparePair(a,b,A,B,coords));
   }
   const warnings=pairs.filter(p=>p.status==='possible-envelope-overlap'),contacts=pairs.filter(p=>p.status==='possible-envelope-contact'),
     overhangs=coverage.filter(p=>p.status==='possible-host-extent-overhang');
   return {schema,release,sourceSet:'Imported LDraw 2026-11 plus official half-bush archives downloaded 2026-12-21',slabMaximumWidthStuds:step,coordinates:coords,requiredIds:required,missing,
     models:Object.values(models),pairs,unchecked,coverage,excluded,
     counts:{checkedPairs:pairs.length,uncheckedPairs:unchecked.length,overlapWarnings:warnings.length,possibleContacts:contacts.length,
       extentChecks:coverage.filter(p=>p.status!=='unavailable').length,uncheckedExtentChecks:coverage.filter(p=>p.status==='unavailable').length,extentOverhangWarnings:overhangs.length},
     status:warnings.length||overhangs.length?'possible-cad-envelope-warning':missing.length?'incomplete-cad-coverage':contacts.length?'possible-cad-envelope-contact':'no-warning-in-cad-envelope-screen',
     scope:'Non-intended gear, bush and axle pairs only. Entire conditional affine Z range, with shared-shaft translation cancelled. Each clipped triangle slab uses its outer radius for all rotation phases; bores/voids are filled in the envelope. Intended tooth mates and axle-host bore mates excluded; axle-host outer extent coverage reported separately. Stationary supports still use existing nominal checks.',
     limitations:'Community CAD, not mould measurements. Independent coordinate box may include inaccessible positions. Slab envelopes may overlap without solid contact; no physical backlash, bore fit, friction, load or tolerance model. BrickLink 4265c uses the union of both documented official variants; missing references are not substituted. No generator filtering.',
     physicalVerification:'not-tested',buildabilityPromoted:false};
 }
 return Object.freeze({schema,requiredIds,extract,analyse,relative,comparePair,supportedIds,sourceIds,loadIds,extractPart});
});
