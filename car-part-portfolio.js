/* v0.91: versioned, geometry-aware view of the existing source-linked catalogue.
 * Never upgrades a visual clue into a nominal interface or assumes a colour SKU. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel);
 if(local)module.exports=api;else root.TechnicCarPortfolio=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M){
 'use strict';
 const version='technic-vehicle-part-portfolio-v1',EPS=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],
   signed=[X,Y,Z,...[X,Y,Z].map(v=>v.map(n=>-n||0))],dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),round=n=>Math.round(n*1000000)/1000000||0;
 const orientations=Object.freeze(signed.flatMap(axis=>signed.filter(along=>dot(axis,along)===0).map(along=>Object.freeze({axis:Object.freeze(axis.slice()),along:Object.freeze(along.slice())}))));
 const scope='Versioned interpretation of the existing original nominal connection envelopes and source links, not freshly measured mould geometry or a CAD-certified fit. Visual-only and pitch-only parts cannot be installed by the selector. Colour availability and inventory are not established; all generated pieces use unspecified catalogue colours.';
 const roles=Object.freeze({beam:['structure','body-support'],frame:['structure','body-support'],panel:['body-support','flat-skin'], 'curved-panel':['body-support','curved-skin'],
   plate:['studded-skin'],tile:['studded-skin'],slope:['studded-skin'], 'technic-brick':['structure','studded-support'],
   pin:['fastener'], 'stud-pin':['fastener','studded-support'], axle:['transmission'],bush:['transmission'],gear:['transmission'],wheel:['wheel'],tyre:['wheel'],shock:['suspension'],connector:['steering'],rack:['steering'],link:['steering']});
 const roleList=kind=>(roles[kind]||[]).slice();
 const cells=p=>p.rod?[{box:p.rod.box}]:p.cells;
 function bounds(placed){
   const bs=cells(placed).map(c=>c.box);
   if(!bs.length)return null;
   return {min:X.map((_,i)=>Math.min(...bs.map(b=>b.min[i]))),max:X.map((_,i)=>Math.max(...bs.map(b=>b.max[i])))};
 }
 const size=b=>b&&b.min.map((n,i)=>round(b.max[i]-n));
 const copy=v=>JSON.parse(JSON.stringify(v));
 function describe(id){
   const p=P.byId[String(id)];if(!p)throw Error('Unknown catalogue part '+id+'.');
   let placed=null,b=null;
   if(p.geometryStatus==='nominal'||p.geometryStatus==='preview'){placed=C.place({id:'portfolio',part:p.id,position:[0,0,0],axis:Z,along:X});b=bounds(placed);}
   const nominal=p.geometryStatus==='nominal';
   return {id:p.id,name:p.name,kind:p.kind,geometryStatus:p.geometryStatus,selectable:nominal,roles:p.cadCompactPanel?['cad-compact-native-panel-v316']:p.cadHandedMate?['cad-handed-skin-v127']:p.cadSkin?['cad-skin-v124']:p.cadPalette?['cad-body-support-v123']:p.cadBodySupport?['cad-body-support']:roleList(p.kind),
     source:{url:p.source??null,referenceRelease:p.referenceRelease??null,basis:nominal?'existing source-linked nominal model':p.geometryStatus==='preview'?'visual/candidate evidence only':'pitch reference only'},
     dimensionsStuds:size(b),localBounds:b,localPorts:nominal?placed.ports.map(q=>({index:q.index,type:q.type,center:q.center.slice(),axis:q.axis.slice(),depth:q.depth})):[],
     localStuds:nominal?placed.studs.map(q=>({center:q.center.slice(),normal:q.normal.slice()})):[],
     localSockets:nominal?placed.sockets.map(q=>({center:q.center.slice(),normal:q.normal.slice()})):[],
     shaft:nominal&&placed.rod?{kind:placed.rod.kind,lengthStuds:placed.rod.length,axis:placed.rod.axis.slice()}:null,
     ...(p.cadHandedMate?{mirrorMate:p.cadHandedMate}:{}),curvature:p.cadSkin?'source-clipped conservative column reservation; actual source rendering separately':p.kind==='curved-panel'?'stepped curved panel envelope; actual surface/radius unknown':p.kind==='panel'?'flat panel envelope':p.kind==='slope'?'nominal sloped-cell envelope':null,
     colourAvailability:'not-verified',physicalFitCertified:false};
 }
 const base=P.catalog.map(p=>describe(p.id));
 function inventory(){
   const entries=base.map(copy);
   return {schema:version,entries,summary:{catalogueEntries:entries.length,nominalSelectable:entries.filter(e=>e.selectable).length,previewOnly:entries.filter(e=>e.geometryStatus==='preview').length,pitchOnly:entries.filter(e=>e.geometryStatus==='pitch-only').length,nominalByKind:Object.fromEntries([...new Set(entries.filter(e=>e.selectable).map(e=>e.kind))].sort().map(k=>[k,entries.filter(e=>e.selectable&&e.kind===k).length])),physicalFitCertified:false,scope}};
 }
 function find(role,includeWithheld=false){return base.filter(e=>e.roles.includes(role)&&(includeWithheld||e.selectable)).map(copy);}
 const within=(a,b)=>a&&a.min.every((v,i)=>v>=b.min[i]-EPS&&a.max[i]<=b.max[i]+EPS);
 function boxOK(b){return b&&Array.isArray(b.min)&&Array.isArray(b.max)&&b.min.length===3&&b.max.length===3&&b.min.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b.max[i])&&v<b.max[i]&&Math.abs(v)<=100&&Math.abs(b.max[i])<=100);}
 // A component is not a working module. This tests each of the 24 proper
 // cardinal rotations and the actual part origin/grid. No attachment, motion
 // or compatibility with another component is inferred from these results.
 function fitInBox(id,b){
   if(!boxOK(b))throw Error('Provide a bounded 3D search box.');
   const e=describe(id);if(!e.selectable)return {id:e.id,status:'withheld',reason:'Part has no nominal executable geometry.',physicalFitCertified:false};
   const def=P.byId[e.id],step=def.kind==='bush'?.05:['plate','tile','slope','technic-brick'].includes(def.kind)?.1:.5;
   for(const {axis,along} of orientations){
     const raw={id:'fit-study',part:e.id,position:[0,0,0],axis,along,colour_key:'unspecified'},local=bounds(C.place(raw));if(!local)continue;
     const lo=b.min.map((v,i)=>Math.ceil((v-local.min[i]-EPS)/step)*step),hi=b.max.map((v,i)=>Math.floor((v-local.max[i]+EPS)/step)*step);
     if(lo.some((v,i)=>v>hi[i]+EPS))continue;
     const position=lo.map((v,i)=>round(Math.max(v,Math.min(hi[i],Math.round(((v+hi[i])/2)/step)*step))));
     const p=M.validate([{...raw,position}])[0],world=bounds(C.place(p));if(!within(world,b))continue;
     return {id:e.id,status:'static-envelope-only',dimensionsStuds:size(world),axis:p.axis,along:p.along,position:p.position,attachmentsVerified:false,physicalFitCertified:false};
   }
   return {id:e.id,status:'withheld',reason:'No cardinal, grid-aligned nominal envelope fits the requested box.',physicalFitCertified:false};
 }
 function reviewBays(pkg){
   const zoneRole=z=>z.id==='steering'?'steering':z.id==='rear-drive'?'differential':z.id.includes('suspension')?'suspension':z.id==='transmission'?'transmission':z.id==='engine'?'engine':z.id.includes('seat')?'seat':null;
   return pkg.zones.map(z=>{
     const role=zoneRole(z),pool=find(role,true);
     if(z.status!=='reserved')return {zoneId:z.id,label:z.label,role,status:'space-withheld',reason:z.reason??'Requested space is unavailable.',fitIds:[],excludedIds:pool.map(e=>e.id),mechanismInstalled:false,attachmentsVerified:false,physicalFitCertified:false};
     const checked=pool.map(e=>fitInBox(e.id,z.box)),fits=checked.filter(e=>e.status==='static-envelope-only');
     return {zoneId:z.id,label:z.label,role,status:fits.length?'static-component-options':pool.length?'no-executable-fit':'no-modelled-functional-part',
       fitIds:fits.map(f=>f.id),fits:fits.map(f=>({id:f.id,dimensionsStuds:f.dimensionsStuds,axis:f.axis,along:f.along})),
       excludedIds:checked.filter(f=>f.status==='withheld').map(f=>f.id),mechanismInstalled:false,attachmentsVerified:false,
       reason:fits.length?'Individual nominal envelopes only; no connected mechanism has been installed.':pool.length?'No supported part from this role fits the reserved box.':'No executable model of this functional part type is in the reviewed portfolio.',physicalFitCertified:false};
   });
 }
 return Object.freeze({version,inventory,describe,find,fitInBox,reviewBays,orientations,bounds,cells,scope});
});
