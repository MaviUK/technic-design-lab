/* Original reusable Technic construction coupons.
 * A nominal validator pass is NOT evidence of real-world buildability.
 * Premium set references are a study queue; their build manuals have NOT been parsed.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel,
   typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicTechniques=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C){
 'use strict';
 const records=Object.freeze([
   Object.freeze({
     id:'two-beam-pin',title:'Two-beam pinned joint',area:'Structure',
     purpose:'Compare two adjacent round-hole liftarms joined by friction pins.',
     study:'Pin seating and dual-point alignment',example:'pin',
     limitations:'Strength, friction wear and load limits are not tested.',
     provenance:'Original nominal connection coupon (not extracted from an official set).'
   }),
   Object.freeze({
     id:'supported-axle',title:'Axle in supported bores',area:'Transmission',
     purpose:'Explore an axle running through round and cross-shaped holes with a retainer.',
     study:'Coaxial bearings and keyed transmission',example:'axle',
     limitations:'Axle retention, twist strength and rotation under load are not tested.',
     provenance:'Original nominal axle coupon (not extracted from an official set).'
   }),
   Object.freeze({
     id:'spur-gear-pair',title:'Gear reduction example',area:'Transmission',
     purpose:'Inspect a two-gear layout with modelled pitch spacing and shaft supports.',
     study:'Spur-gear ratios and centre distances',example:'gear',
     limitations:'Tooth phase, meshing force and gearbox efficiency are not tested.',
     provenance:'Original nominal editor example (not extracted from an official set).'
   }),
   Object.freeze({
     id:'rolling-frame',title:'Rolling frame with wheels',area:'Chassis',
     purpose:'Examine a simple open frame and concentric wheel/rim/tyre placements.',
     study:'Axle location, wheel pairing and footprint',example:'rolling',
     limitations:'No steering, suspension travel, real tire load or structural stress test.',
     provenance:'Original nominal editor example (not extracted from an official set).'
   })
 ]);
 // Source-page references exist, but none of these manuals have been
 // reconstructed into independently checked engineering assemblies.
 const referenceQueue=Object.freeze([
   Object.freeze({set:'42083',name:'Bugatti Chiron',topics:['Gearbox','Engine','Chassis'],status:'reference-only'}),
   Object.freeze({set:'42056',name:'Porsche 911 GT3 RS',topics:['Transmission','Structural frame'],status:'reference-only'}),
   Object.freeze({set:'42115',name:'Lamborghini Sián',topics:['Linkages','Transmission','Body attachments'],status:'reference-only'}),
   Object.freeze({set:'42143',name:'Ferrari Daytona SP3',topics:['Gearbox','Structural bracing'],status:'reference-only'}),
   Object.freeze({set:'42172',name:'McLaren P1',topics:['Suspension','Steering','Gears'],status:'reference-only'}),
   Object.freeze({set:'42232',name:"Koenigsegg Sadair's Spear",topics:['Transmission','Chassis','Exterior panels'],status:'reference-only'})
 ]);
 const byId=new Map(records.map(x=>[x.id,x]));
 function build(id){
   const entry=byId.get(id);
   if(!entry)throw Error('Unknown construction technique.');
   const raw=entry.example==='axle'?C.axleCoupon().placements:M.example(entry.example);
   const placements=M.validate(raw);
   const validation=C.validateAssembly(placements),parts=M.bom(placements);
   return {techniqueId:id,provenance:entry.provenance,
     placements,parts,validation,status:validation.ok?'nominal-pass':'review-needed'};
 }
 function summary(id){
   const record=byId.get(id);
   if(!record)throw Error('Unknown construction technique.');
   const result=build(id);
   return {...record,partCount:result.placements.length,uniqueParts:result.parts.length,
     nominalStatus:result.status,issueCount:result.validation.issues.length};
 }
 return Object.freeze({records,referenceQueue,build,summary});
});