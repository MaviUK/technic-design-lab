/* v1.05: independent LDraw/LeoCAD interoperability. Native LDU=20/stud.
 * Source-to-local transforms are explicit, not guessed from part IDs.
 * Geometry transfer is not a new mechanical or physical validation.
 */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./parts'):root.TechnicParts,local?require('./cad-native-parts'):root.TechnicCadNativeParts);
 if(local)module.exports=api;else root.TechnicCadBridge=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,P,N){
 'use strict';
 const scope='Native LDraw placement interchange only. Colour 16 means unspecified, not confirmed sale colour. Neutral geometry is not proof of collision freedom, connections, strength or assembly sequence.';
 const I=[1,0,0,0,1,0,0,0,1],F=[1,0,0,0,-1,0,0,0,-1],MAX=10000,EPS=1e-6;
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,n)=>a.map(v=>v*n);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const tr=m=>[0,1,2].flatMap(i=>[0,1,2].map(j=>m[3*j+i]));
 const mul=(m,v)=>[0,1,2].map(i=>dot(m.slice(3*i,3*i+3),v));
 const mm=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>dot(a.slice(3*i,3*i+3),[b[j],b[j+3],b[j+6]])));
 const basis=(x,y,z)=>[0,1,2].flatMap(i=>[x[i],y[i],z[i]]);
 const round=x=>Number(x.toFixed(8))||0;
 const near=(a,b,t=EPS)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=t);
 const matrixOk=m=>m.length===9&&m.every(Number.isFinite)&&near(mm(tr(m),m),I,1e-5)&&Math.abs(dot(m.slice(0,3),cross(m.slice(3,6),m.slice(6,9)))-1)<1e-5;
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_.:-]{1,100}$/.test(id);
 const partName=id=>typeof id==='string'&&/^[a-z0-9_-]+$/.test(id);
 const axialWheelParts=new Set(['41896','41897','44772','2997']),axialWheelModels=new Set([...axialWheelParts].map(id=>N.parts[id].modelId)),wheelMarker='!TECHNIC_WHEEL_AXIAL_RESEARCH',obliqueMarker='!TECHNIC_OBLIQUE_PANEL_RESEARCH';
 const colour=p=>p.colour_key===undefined||p.colour_key==='unspecified'||p.colour_key===null?'16':null;
 function toRecord(p){
   if(!validId(p?.id))throw Error('Invalid placement ID.');
   const def=P.byId[p.part],native=N.parts[p.part];
   if(!def||!native)throw Error('No source-checked native origin for '+p.part+'.');
   if(p.sourceAxialWheelResearch!==undefined&&(p.sourceAxialWheelResearch!==true||!axialWheelParts.has(p.part)))throw Error('Unsupported axial wheel research marker.');
   if(p.shockSpanStuds!==undefined&&Math.abs(p.shockSpanStuds-def.eyeSpan)>EPS)throw Error('Compressed shock geometry cannot be exported as an uncompressed library part.');
   const c=colour(p);if(c===null)throw Error('Catalogue colour '+p.colour_key+' lacks an explicit LDraw colour mapping.');
   const a=C.place(p),B=basis(a.along,cross(a.axis,a.along),a.axis),R=mm(mm(F,B),native.matrix),t=mul(F,add(scale(a.position,20),mul(B,native.offset)));
   if(!matrixOk(R)||!t.every(Number.isFinite))throw Error('Invalid rigid native orientation.');
   return {id:p.id,part:p.part,modelId:native.modelId,colour:c,position:t.map(round),matrix:R.map(round)};
 }
 function inventory(records){const counts=new Map();for(const r of records){const k=r.modelId+'|'+r.colour;counts.set(k,(counts.get(k)||0)+1);}return [...counts].sort(([a],[b])=>a.localeCompare(b)).map(([k,quantity])=>{const [modelId,colour]=k.split('|');return {modelId,colour,quantity};});}
 function audit(raw){
   if(!Array.isArray(raw)||!raw.length||raw.length>MAX)throw Error('Select 1–'+MAX+' actual placements.');
   const ids=new Set(),records=[],issues=[],researchOnly=raw.some(p=>P.byId[String(p?.part)]?.geometryStatus==='research');
   for(const p of raw){if(ids.has(p?.id))throw Error('Duplicate placement ID.');ids.add(p?.id);try{records.push(toRecord(p));}catch(e){issues.push({id:p?.id,part:p?.part,reason:e.message});}}
   return {schema:'technic-cad-bridge-v1',release:N.release,total:raw.length,transferable:records.length,complete:!issues.length,issues,records,inventory:inventory(records),...(researchOnly?{researchOnly:true,diagnosticCountsOnly:true,ordinaryInterchangeAccepted:false}:{}),physicalFitCertified:false,scope};
 }
 function exportModel(raw,{steps}={}){
   const a=audit(raw);if(a.researchOnly)throw Error('Research-only source records cannot use ordinary CAD interchange or steps.');if(!a.complete)throw Error('CAD export withheld: '+a.transferable+'/'+a.total+' placements mapped. '+[...new Set(a.issues.map(x=>x.reason))].slice(0,6).join(' '));
   let groups=[a.records];if(steps!==undefined){
     if(!Array.isArray(steps)||steps.some(g=>!Array.isArray(g)||!g.length))throw Error('Use non-empty explicit step groups.');
     const all=steps.flat();if(all.length!==raw.length||new Set(all).size!==all.length)throw Error('Steps must contain each placement exactly once.');
     const byId=new Map(a.records.map(x=>[x.id,x]));groups=steps.map(g=>g.map(id=>{if(!byId.has(id))throw Error('Unknown step placement '+id);return byId.get(id);}));
   }
   // Do not invent a building order. STEP markers are only emitted for an explicit complete order.
   const header=['0 Technic Design Lab - original neutral CAD interchange','0 Name: technic-design.ldr','0 Author: Technic Design Lab','0 '+scope,'0 LDraw library release '+N.release+'; geometry not embedded.','0 '+(steps?'Explicit supplied step groups; assembly order not certified.':'Single unsequenced assembly; not building instructions.')];
   const researchIds=new Set(raw.filter(p=>p.sourceAxialWheelResearch===true).map(p=>p.id)),obliqueIds=new Set(raw.filter(p=>p.sourceObliquePanelResearch===true).map(p=>p.id));
   const lines=groups.flatMap((g,i)=>[...(i?['0 STEP']:[]),...g.flatMap(r=>['0 !TECHNIC_ID '+r.id,...(researchIds.has(r.id)?['0 '+wheelMarker+' '+r.id]:[]),...(obliqueIds.has(r.id)?['0 '+obliqueMarker+' '+r.id]:[]),'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])]);
   return {...a,ldr:header.concat(lines).join('\r\n')+'\r\n',stepCount:groups.length,explicitSteps:steps!==undefined};
 }

 // Immutable mapping index for fixed-source local proposal evaluation.
 // Reuse is based only on every input consulted by toRecord/C.place,
 // not generated IDs alone, reference equality or a mutable object hash.
 function createRecordIndex(raw){
   const initial=exportModel(raw).records,scalar=['id','part','colour_key','sourceAxialWheelResearch','sourceObliquePanelResearch','sourceBlindKeyResearch','shockSpanStuds'],vector=['position','axis','along'],plain=p=>p&&typeof p==='object'&&(Object.getPrototypeOf(p)===Object.prototype||Object.getPrototypeOf(p)===null)&&scalar.every(k=>p[k]===undefined||p[k]===null||['string','number','boolean'].includes(typeof p[k]))&&vector.every(k=>p[k]===undefined||Array.isArray(p[k])&&p[k].every(Number.isFinite)),snapshot=p=>plain(p)?Object.fromEntries([...scalar.map(k=>[k,p[k]]),...vector.map(k=>[k,Array.isArray(p[k])?Object.freeze(p[k].slice()):p[k]])]):null,same=(p,s)=>s&&plain(p)&&scalar.every(k=>Object.is(p[k],s[k]))&&vector.every(k=>{const a=p[k],b=s[k];return Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&b.every((v,i)=>Object.is(a[i],v)):Object.is(a,b);});
   const freeze=r=>Object.freeze({...r,position:Object.freeze(r.position.slice()),matrix:Object.freeze(r.matrix.slice())}),base=new Map(raw.map((p,i)=>[p.id,{input:snapshot(p),record:freeze(initial[i])}])),stats={initial:raw.length,reused:0,mapped:0,candidates:0};
   function records(candidate){
     if(!Array.isArray(candidate)||candidate.length>MAX)throw Error('Select 1–'+MAX+' actual placements.');
     if(!candidate.length)return [];
     const ids=new Set(),changed=[],result=new Array(candidate.length);
     for(const [i,p] of candidate.entries()){
       if(ids.has(p?.id))throw Error('Duplicate placement ID.');ids.add(p?.id);
       const v=base.get(p?.id);if(v&&same(p,v.input)){result[i]=v.record;stats.reused++;}
       else changed.push({i,p});
     }
     // Same checked ordinary CAD export path for every changed record.
     if(changed.length){const mapped=exportModel(changed.map(x=>x.p)).records;for(const [j,x] of changed.entries())result[x.i]=freeze(mapped[j]);stats.mapped+=changed.length;}
     stats.candidates++;return result;
   }
   return Object.freeze({base:()=>initial.map(freeze),records,stats:()=>({...stats})});
 }

 // Strict, flat LDR reader for neutral assembly interchange; no arbitrary
 // geometry, submodels, reflections, colour meta, or external file access.
 function parseLdr(text){
   if(typeof text!=='string'||text.length>4e6)throw Error('Invalid or oversized LDraw file.');
   const records=[];let id=null,step=1,wheelResearch=false,obliqueResearch=false;const ids=new Set();
   for(const raw of text.split(/\r?\n/)){
     const l=raw.trim();if(!l)continue;const t=l.split(/\s+/);
     if(t[0]==='0'){
       if(t[1]==='STEP'){if(id!==null)throw Error('Unpaired placement marker.');step++;}
       else if(t[1]==='!TECHNIC_ID'){if(t.length!==3||!validId(t[2])||id!==null||ids.has(t[2]))throw Error('Invalid or duplicate placement marker.');id=t[2];}
       else if(t[1]===wheelMarker){if(t.length!==3||id===null||t[2]!==id||wheelResearch||obliqueResearch)throw Error('Invalid or unpaired axial wheel research marker.');wheelResearch=true;}
       else if(t[1]===obliqueMarker){if(t.length!==3||id===null||t[2]!==id||obliqueResearch||wheelResearch)throw Error('Invalid or unpaired oblique panel research marker.');obliqueResearch=true;}
       else if(['FILE','NOFILE','!COLOUR','BFC','ROTSTEP'].includes(t[1]))throw Error('Unsupported LDraw meta: '+t[1]);
       continue;
     }
     if(t[0]!=='1'||t.length!==15||!/^\d+$/.test(t[1])||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(t[2])||!t.slice(2,14).every(x=>/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(x)))throw Error('Unsupported LDraw record.');
     const n=t.slice(2,14).map(Number),modelId=t[14].toLowerCase().replace(/\.dat$/,'');
     if(!partName(modelId)||!t[14].toLowerCase().endsWith('.dat')||!n.every(Number.isFinite)||n.slice(0,3).some(x=>Math.abs(x)>2e5)||!matrixOk(n.slice(3)))throw Error('Invalid native part transform.');
     if(wheelResearch&&!axialWheelModels.has(modelId))throw Error('Axial wheel research marker requires a source-mapped rim or tyre.');
     if(id!==null)ids.add(id);
     records.push({id,modelId,colour:t[1],position:n.slice(0,3),matrix:n.slice(3),step,...(wheelResearch?{sourceAxialWheelResearch:true}:{}),...(obliqueResearch?{sourceObliquePanelResearch:true}:{})});id=null;wheelResearch=false;obliqueResearch=false;
     if(records.length>MAX)throw Error('Too many placements.');
   }
   if(id!==null||!records.length)throw Error('Incomplete LDraw assembly.');
   return {records,inventory:inventory(records),steps:step,physicalFitCertified:false};
 }
 // Inverse transform for known parts. Revalidate the engine coordinates with C.place.
 // Reject modified colours until a real cross-catalogue mapping is defined.
 function importModel(text){
   const parsed=parseLdr(text),byNative=new Map(Object.entries(N.parts).map(([k,v])=>[v.modelId,[k,v]]));
   const placements=parsed.records.map((r,i)=>{
     const entry=byNative.get(r.modelId);if(!entry)throw Error('Unknown native model '+r.modelId+'.');if(r.colour!=='16')throw Error('Imported colour requires explicit catalogue mapping.');
     const [part,native]=entry,B=mm(mm(F,r.matrix),tr(native.matrix));
     const pos=scale(sub(mul(F,r.position),mul(B,native.offset)),1/20).map(round);
     const p={id:r.id??'cad-import-'+(i+1),part,position:pos,along:[B[0],B[3],B[6]].map(round),axis:[B[2],B[5],B[8]].map(round),colour_key:'unspecified',...(r.sourceAxialWheelResearch===true?{sourceAxialWheelResearch:true}:{}),...(r.sourceObliquePanelResearch===true?{sourceObliquePanelResearch:true}:{})};
     if(P.byId[part].kind==='shock'&&p.along.some(n=>![-1,0,1].includes(n)))p.shockSpanStuds=P.byId[part].eyeSpan;
     C.place(p);return p;
   });if(new Set(placements.map(p=>p.id)).size!==placements.length)throw Error('Duplicate imported placement ID.');
   return {placements,inventory:parsed.inventory,steps:parsed.steps,physicalFitCertified:false,scope};
 }
 function verifyRoundTrip(raw){
   const ex=exportModel(raw),im=importModel(ex.ldr),again=exportModel(im.placements);
   const sameAxialWheelResearch=raw.length===im.placements.length&&raw.every((p,i)=>p.sourceAxialWheelResearch===im.placements[i].sourceAxialWheelResearch&&p.sourceObliquePanelResearch===im.placements[i].sourceObliquePanelResearch);
   const unchanged=sameAxialWheelResearch&&ex.records.length===again.records.length&&ex.records.every((r,i)=>r.id===again.records[i].id&&r.modelId===again.records[i].modelId&&r.colour===again.records[i].colour&&near(r.position,again.records[i].position)&&near(r.matrix,again.records[i].matrix));
   const before=C.validateAssembly(raw),after=C.validateAssembly(im.placements),sameMates=JSON.stringify(before.mates)===JSON.stringify(after.mates),sameIssues=JSON.stringify(before.issues)===JSON.stringify(after.issues);
   return {unchanged:unchanged&&sameMates&&sameIssues,sameMates,sameIssues,parts:ex.total,inventory:ex.inventory,physicalFitCertified:false};
 }
 // Same camera convention as the existing nine-view review: front direction
 // follows actual vehicle orientation, 45 degree yaw / 15 degree oblique pitch.
 function cameras(raw,frontEnd='left'){
   const a=audit(raw);if(!a.complete)throw Error('Use a completely mapped model.');
   const placed=raw.map(p=>C.place(p)),bounds=placed.flatMap(p=>(p.rod?[p.rod.box,...p.cells.map(c=>c.box)]:p.cells.map(c=>c.box)));
   const lo=[0,1,2].map(i=>bounds.reduce((v,b)=>Math.min(v,b.min[i]),Infinity)),hi=[0,1,2].map(i=>bounds.reduce((v,b)=>Math.max(v,b.max[i]),-Infinity));
   const target=scale(add(lo,hi),10),d=Math.max(100,Math.hypot(...sub(hi,lo))*20*2.5),f=frontEnd==='right'?1:-1;
   const poses=[['front',0,1],['front-left',1,1],['left',1,0],['rear-left',1,-1],['rear',0,-1],['rear-right',-1,-1],['right',-1,0],['front-right',-1,1],['overhead',0,0]];
   return poses.map(([id,side,end])=>{const oblique=side&&end,ang=oblique?Math.PI/4:end?0:Math.PI/2,e=oblique?Math.PI/12:0,x=f*end*Math.cos(ang),z=-f*side*Math.sin(ang),n=id==='overhead'?[0,1,0]:[x*Math.cos(e),Math.sin(e),z*Math.cos(e)],up=id==='overhead'?[0,0,f]:[-x*Math.sin(e),Math.cos(e),-z*Math.sin(e)];
     return {id,position:mul(F,add(target,scale(n,d))).map(round),target:mul(F,target).map(round),up:mul(F,up).map(round),orthographic:true};});
 }
 return Object.freeze({audit,exportModel,createRecordIndex,parseLdr,importModel,verifyRoundTrip,cameras,scope});
});
