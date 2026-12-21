/* v0.34: record independent, user-entered measurement evidence. No measured
 * values are fabricated, no fit tolerances inferred, no generator changes.
 * LDraw's 0.4 mm/LDU conversion is a real-world approximation:
 * https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?
   require('./gear-mesh-section.js'):root.TechnicGearMeshSection);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicGearPhysicalCalibration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M){
 'use strict';
 const SCHEMA='technic-physical-gear-calibration-v2', LEGACY='technic-physical-gear-calibration-v1', IDS=M.ids,
   RIG_IDS=Object.freeze(['10928','3648b']),
   MM_PER_LDU=.4,MM_PER_STUD=8,SOURCE='https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification';
 const METRICS=Object.freeze([
   Object.freeze({key:'tipDiameter',label:'Opposing tooth-tip diameter',unit:'mm'}),
   Object.freeze({key:'rootDiameter',label:'Opposing valley diameter',unit:'mm'}),
   Object.freeze({key:'overallWidth',label:'Overall axial thickness',unit:'mm'}),
   Object.freeze({key:'tipFaceWidth',label:'Axial tooth-tip width',unit:'mm'})
 ]);
 const ROTATIONS=['not-attempted','free-three-turns','binding','incomplete'];
 const fail=s=>{throw Error(s);};
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const rounded=x=>Math.round(x*1e6)/1e6;
 const empty=()=>[null,null,null];
 const blankGear=()=>({specimen:'',condition:'',readings:Object.fromEntries(METRICS.map(x=>[x.key,empty()]))});
 function blank(){
   return {measurementDate:'',instrument:{calliper:'',mmResolution:null,zeroed:false,angularInstrument:'',angleResolution:null,angleZeroed:false},
     gears:Object.fromEntries(IDS.map(id=>[id,blankGear()])),
     rig:{centerDistance:empty(),backlashDegrees:empty(),setupChecked:false,rotation:'not-attempted',notes:''}};
 }
 function text(x,name,max){
   if(typeof x!=='string'||x.length>max)fail(name+' must be text of at most '+max+' characters.');
   return x.trim();
 }
 function bool(x,name){if(typeof x!=='boolean')fail(name+' must be true or false.');return x;}
 function numeric(x,name,min,max){
   if(x===null)return null;
   if(!finite(x)||x<min||x>max)fail(name+' is out of range. Enter a finite number from '+min+' to '+max+' or leave blank.');
   return x;
 }
 function readings(x,name,min,max){
   if(!Array.isArray(x)||x.length!==3)fail(name+' requires exactly three reading slots.');
   return x.map((v,i)=>numeric(v,name+' reading '+(i+1),min,max));
 }
 function validate(input){
   if(!input||typeof input!=='object')fail('Invalid measurement worksheet.');
   const i=input.instrument||{},g=input.gears||{},rig=input.rig||{};
   const date=text(input.measurementDate,'Measurement date',10);
   if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
     new Date(date).toISOString().slice(0,10)!==date))fail('Enter a valid measurement date or leave blank.');
   return {measurementDate:date,
     instrument:{calliper:text(i.calliper,'Calliper description',100),mmResolution:numeric(i.mmResolution,'Calliper resolution',.001,2),
       zeroed:bool(i.zeroed,'Calliper zero check'),angularInstrument:text(i.angularInstrument,'Angular instrument description',100),
       angleResolution:numeric(i.angleResolution,'Angular resolution',.01,30),angleZeroed:bool(i.angleZeroed,'Angular zero check')},
     gears:Object.fromEntries(IDS.map(id=>{
       const p=g[id]||{};
       return [id,{specimen:text(p.specimen,id+' specimen label',80),condition:text(p.condition,id+' condition',250),
         readings:Object.fromEntries(METRICS.map(m=>[m.key,readings(p.readings?.[m.key],id+' '+m.label,.001,100)]))}];
     })),
     rig:{centerDistance:readings(rig.centerDistance,'Axle centre distance',.001,100),
       backlashDegrees:readings(rig.backlashDegrees,'24T gear angular free play',0,180),
       setupChecked:bool(rig.setupChecked,'Rig setup check'),
       rotation:ROTATIONS.includes(rig.rotation)?rig.rotation:fail('Invalid rotation observation.'),
       notes:text(rig.notes,'Rig observations',1000)}
   };
 }
 // Compute CAD values from the already fetched mesh, not from physical claims.
 // Opposing diameters are the sum of radii of opposite rays of the same
 // centre section; width at tooth tips is the axial span of near-outermost
 // mesh vertices (0.05 LDU radial selection band, not a tolerance).
 function cadReference(id,mesh){
   if(!IDS.includes(id))fail('Unsupported gear reference.');
   const extracted=M.extract(id,mesh),mid=extracted.sections.find(x=>x.zStuds===0),
     r=mid.radii,opposed=r.slice(0,r.length/2).map((x,i)=>(x+r[i+r.length/2])*MM_PER_STUD);
   let maxRadius=0,zmin=Infinity,zmax=-Infinity;
   const f=mesh.faces,visit=fn=>{
     for(let j=0;j<f.length;j+=12)for(let k=0;k<9;k+=3)
       fn(Math.hypot(f[j+k],f[j+k+1]),f[j+k+2]);
   };
   visit(radius=>{maxRadius=Math.max(radius,maxRadius);});
   visit((radius,z)=>{if(radius>=maxRadius-.05){zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);}});
   if(!finite(zmin)||!finite(zmax)||zmax<=zmin)fail('CAD tooth-tip axial span could not be determined.');
   return {partId:id,release:extracted.release,sourceUrl:extracted.sourceUrl,
     author:extracted.author,licence:extracted.licence,triangles:extracted.triangles,
     dimensionsMm:{tipDiameter:rounded(Math.max(...opposed)),rootDiameter:rounded(Math.min(...opposed)),
       overallWidth:rounded(mesh.size[2]*MM_PER_LDU),tipFaceWidth:rounded((zmax-zmin)*MM_PER_LDU)},
     method:'Opposed 720-ray centre-section envelope diameters; Z bounding extent; Z span of vertices within 0.05 LDU of maximum radius.',
     scale:'0.4 mm per LDU (approximate LDraw conversion)',unitSource:SOURCE,
     provenance:'LDraw community CAD estimate; not a manufactured part measurement'};
 }
 function summarize(values,resolution){
   const entered=values.filter(x=>x!==null),count=entered.length;
   if(count!==3)return {count,status:count?'incomplete-readings':'not-recorded',statistics:null};
   const mean=entered.reduce((s,n)=>s+n,0)/3,min=Math.min(...entered),max=Math.max(...entered),
     range=max-min,sd=Math.sqrt(entered.reduce((s,n)=>s+(n-mean)**2,0)/2);
   return {count,status:'three-user-readings',statistics:{mean:rounded(mean),minimum:rounded(min),maximum:rounded(max),
     range:rounded(range),sampleStdDev:rounded(sd),
     repeatability:resolution===null?'resolution-not-recorded':
       range>2*resolution+1e-9?'spread-exceeds-two-resolution-increments':'spread-within-two-resolution-increments'}};
 }
 function compare(values,res,reference,eligible,reason){
   const summary=summarize(values,res);
   const row={readings:[...values],...summary,referenceMm:reference?.value??null,
     referenceKind:reference?.kind??'unavailable',differenceMm:null,comparisonStatus:'no-comparison',observedBandMm:null,
     comparisonReason:reason||null};
   if(summary.statistics&&eligible&&res!==null&&reference){
     const s=summary.statistics,lower=s.minimum-res,upper=s.maximum+res;
     row.differenceMm=rounded(s.mean-reference.value);
     row.observedBandMm=[rounded(lower),rounded(upper)];
     row.comparisonStatus=reference.value>=lower-1e-9&&reference.value<=upper+1e-9?
       'reference-inside-expanded-observed-range':'reference-outside-expanded-observed-range';
     row.comparisonReason='Observed min/max expanded by one stated display increment; a descriptive comparison, not an accuracy or fit tolerance.';
   }
   return row;
 }
 function consistency(p){
   const warnings=[],avg=k=>summarize(p.readings[k],null).statistics?.mean;
   const tip=avg('tipDiameter'),root=avg('rootDiameter'),width=avg('overallWidth'),face=avg('tipFaceWidth');
   if(tip!==undefined&&root!==undefined&&root>=tip)warnings.push('Valley diameter is not smaller than tooth-tip diameter; check measurement method.');
   if(width!==undefined&&face!==undefined&&face>width)warnings.push('Axial tooth-tip width exceeds overall axial thickness; check measurement method.');
   return warnings;
 }
 function createReport(input,cadRefs={}){
   const data=validate(input),i=data.instrument,
     caliperReady=!!i.calliper&&i.mmResolution!==null&&i.zeroed,
     angularReady=!!i.angularInstrument&&i.angleResolution!==null&&i.angleZeroed,
     pairReady=RIG_IDS.every(id=>data.gears[id].specimen);
   const parts=IDS.map(id=>{
     const p=data.gears[id],ref=cadRefs[id]||null,warnings=consistency(p);
     const eligible=!!p.specimen&&caliperReady&&warnings.length===0;
     const result=Object.fromEntries(METRICS.map(m=>{
       const value=ref?.dimensionsMm?.[m.key],reference=finite(value)&&value>0?{value,kind:'ldraw-cad-estimate'}:null;
       return [m.key,compare(p.readings[m.key],i.mmResolution,reference,eligible,
         !p.specimen?'Identify the actual specimen.':!caliperReady?'Record calliper identity, resolution and zero check.':
         warnings.length?'Resolve contradictory dimensions before comparing.':!reference?'Load CAD reference for this gear.':null)];
     }));
     return {partId:id,specimen:p.specimen,condition:p.condition,source:ref?{
       release:ref.release,sourceUrl:ref.sourceUrl,author:ref.author,licence:ref.licence,
       triangles:ref.triangles,method:ref.method,provenance:ref.provenance,scale:ref.scale,unitSource:ref.unitSource
     }:null,dimensions:result,warnings};
   });
   const rigReady=pairReady&&data.rig.setupChecked,center=compare(data.rig.centerDistance,i.mmResolution,
     {value:16,kind:'nominal-two-stud-pitch-centre-spacing'},rigReady&&caliperReady,
     !pairReady?'Identify both physical gear specimens.':!data.rig.setupChecked?'Confirm supported parallel axles and correct test setup.':
     !caliperReady?'Record calliper identity, resolution and zero check.':null);
   const backlash=summarize(data.rig.backlashDegrees,i.angleResolution);
   return {schema:SCHEMA,input:data,parts,rig:{centerDistance:center,
     backlash:{readings:[...data.rig.backlashDegrees],...backlash,unit:'degrees',
       setupAndInstrumentRecorded:rigReady&&angularReady,
       reference:null,comparisonStatus:'no-cad-backlash-reference',
       reason:rigReady&&angularReady?'Observed 24T driven gear free play; actual backlash tolerance is not inferred.':'Identify both specimens, confirm rig setup, and record angular instrument and zero check.'},
     observation:data.rig.rotation,setupAndSpecimensRecorded:rigReady,notes:data.rig.notes,
     observationStatus:data.rig.rotation==='not-attempted'?'not-tested':'user-reported-not-independently-verified'},
     evidenceType:'user-entered-readings-and-cad-estimates',physicalVerification:'not-independently-verified',
     physicalFitCertified:false,buildabilityPromoted:false,readyForPublicLearning:false,
     method:'Three readings per metric. Spread and reference comparison are descriptive, not a calibrated uncertainty budget or acceptance test.',
     limitations:'Instrument display resolution is not accuracy; user measurements, gear variants, contact, loads, and assembly remain unverified.'};
 }
 function importWorksheet(payload){
   // Import only the input. Never trust derived numbers, CAD values, or
   // validation claims from any file supplied by the user.
   if(!payload||![SCHEMA,LEGACY].includes(payload.schema))fail('Unsupported measurement report format.');
   if(payload.schema===LEGACY){
     const old=payload.input;
     if(!old?.gears?.['10928']||!old?.gears?.['3648b'])fail('Legacy worksheet is missing original gear entries.');
     // Migrate only the two valid old input records. New forms are blank,
     // and imported derived comparisons or certification claims are ignored.
     return validate({...old,gears:{...blank().gears,'10928':old.gears['10928'],'3648b':old.gears['3648b']}});
   }
   return validate(payload.input);
 }
 return Object.freeze({schema:SCHEMA,ids:IDS,metrics:METRICS,blank,validate,cadReference,createReport,importWorksheet});
});
