/* v0.55: read-only exact-part/colour allocation for an original prototype BOM. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TechnicPrototypeInventory=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const schema='technic-prototype-inventory-comparison-v1',unspecified='unspecified',
  key=(part,colour)=>JSON.stringify([part,colour]),colourValid=c=>typeof c==='string'&&/^(unspecified|rb:\d{1,5})$/.test(c),
  scope='Recorded inventory quantities only; not verified loose stock, a reservation, purchase instruction, colour substitution or physical buildability check. Verify unclassified colours and actual availability before buying.';
 const sum=(rows,field)=>rows.reduce((n,r)=>n+r[field],0);
 function compare(pack,stock){
   if(pack?.schema!=='technic-gearbox-prototype-test-pack-v1'||!Array.isArray(pack.parts)||!pack.parts.length||!Array.isArray(pack.reference?.placements))throw Error('Prepare an exact prototype pack first.');
   if(!Array.isArray(stock))throw Error('Inventory must be successfully loaded before comparing.');
   const required=new Map(),partIds=new Set(),positions=new Set();
   for(const p of pack.parts){
     if(typeof p.partId!=='string'||!p.partId||!colourValid(p.colourKey)||!Number.isSafeInteger(p.quantity)||p.quantity<1||!Array.isArray(p.placementIds)||p.placementIds.length!==p.quantity)throw Error('Invalid prototype parts checklist.');
     const k=key(p.partId,p.colourKey);if(required.has(k))throw Error('Duplicate prototype part and colour.');
     for(const id of p.placementIds){if(positions.has(id))throw Error('Duplicate required placement.');positions.add(id);}
     required.set(k,p);partIds.add(p.partId);
   }
   if(positions.size!==pack.reference.partCount||pack.reference.placements.length!==positions.size)throw Error('Incomplete prototype parts checklist.');
   for(const p of pack.reference.placements){if(!required.get(key(p.part,p.colour_key))?.placementIds.includes(p.id))throw Error('Prototype checklist does not match its captured placement.');}
   const byPart=new Map(),seen=new Set();
   for(const s of stock){
     if(!s||typeof s.part_id!=='string')throw Error('Invalid inventory response.');
     if(!partIds.has(s.part_id))continue;
     if(!colourValid(s.colour_key)||!Number.isSafeInteger(s.quantity)||s.quantity<0||s.quantity>1000000)throw Error('Invalid recorded quantity or colour for '+s.part_id+'.');
     const k=key(s.part_id,s.colour_key);if(seen.has(k))throw Error('Duplicate inventory part and colour; reload before comparing.');seen.add(k);
     if(!byPart.has(s.part_id))byPart.set(s.part_id,[]);
     byPart.get(s.part_id).push({colourKey:s.colour_key,quantity:s.quantity,remaining:s.quantity});
   }
   // Match all specified colour requests before flexible ones. Never spend one piece twice.
   const order=[...required.values()].sort((a,b)=>Number(a.colourKey===unspecified)-Number(b.colourKey===unspecified)||a.partId.localeCompare(b.partId)||a.colourKey.localeCompare(b.colourKey));
   const rows=order.map(p=>{
     let need=p.quantity;const allocations=[],pool=(byPart.get(p.partId)||[]).slice().sort((a,b)=>Number(b.colourKey===unspecified)-Number(a.colourKey===unspecified)||a.colourKey.localeCompare(b.colourKey));
     for(const s of pool){
       if(p.colourKey!==unspecified&&s.colourKey!==p.colourKey)continue;
       const allocated=Math.min(need,s.remaining);if(allocated){s.remaining-=allocated;need-=allocated;allocations.push({colourKey:s.colourKey,quantity:allocated});}
       if(!need)break;
     }
     return {partId:p.partId,name:p.name,colourKey:p.colourKey,required:p.quantity,recordedMatch:p.quantity-need,recordedShortfall:need,allocations,placementIds:p.placementIds.slice()};
   }).sort((a,b)=>a.partId.localeCompare(b.partId)||a.colourKey.localeCompare(b.colourKey));
   const unclassified= [...partIds].sort().map(partId=>({partId,quantity:(byPart.get(partId)||[]).filter(s=>s.colourKey===unspecified).reduce((n,s)=>n+s.remaining,0)})).filter(r=>r.quantity>0&&rows.some(p=>p.partId===r.partId&&p.recordedShortfall>0&&p.colourKey!==unspecified));
   return {schema,source:'authenticated-recorded-inventory',reference:JSON.parse(JSON.stringify(pack.reference)),scope,rows,
     totals:{required:sum(rows,'required'),recordedMatch:sum(rows,'recordedMatch'),recordedShortfall:sum(rows,'recordedShortfall'),shortfallRows:rows.filter(r=>r.recordedShortfall>0).length},
     unusedUnclassifiedStockForReview:unclassified,physicalFitCertified:false,buildabilityPromoted:false};
 }
 function csv(report){
   if(report?.schema!==schema)throw Error('Compare inventory first.');
   const safe=v=>{const s=String(v??'');return '"'+(/^[=+\-@\t\r]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';};
   return [['part_id','name','required_colour_key','required_quantity','recorded_match','recorded_shortfall'],...report.rows.filter(r=>r.recordedShortfall>0).map(r=>[r.partId,r.name,r.colourKey,r.required,r.recordedMatch,r.recordedShortfall])].map(r=>r.map(safe).join(',')).join('\r\n')+'\r\n';
 }
 return Object.freeze({compare,csv});
});
