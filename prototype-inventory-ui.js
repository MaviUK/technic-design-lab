/* A private on-demand comparison; no persistence or mutations. */
(function(root){
 'use strict';
 const Core=root.TechnicPrototypeInventory;if(!Core)return;
 const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;};
 function create(holder,{pack,downloadFile,say,hasUnattachedEdits}){
   const panel=el('details',null,'physical-measure-group'),load=el('button','Compare with my inventory','button'),message=el('p','Sign in and record quantities in My inventory, then compare. No inventory has been checked yet.','note'),results=el('div');
   load.type='button';message.setAttribute?.('role','status');
   panel.append(el('summary','My inventory & missing parts'),el('p','Exact part variants and colours are matched first; unspecified requirements accept any recorded colour of the exact part. Matching does not reserve parts or prove that they are loose.','note'),load,message,results);holder.append(panel);
   let report=null,busy=false,loading=false,disposed=false,revision=0,unsubscribe=null,buttons=[];
   const controls=()=>{load.disabled=disposed||busy||loading;for(const b of buttons)b.disabled=disposed||busy||loading||!report;};
   function invalidate(text){
     revision++;report=null;loading=false;buttons=[];results.replaceChildren();message.textContent=text;controls();
   }
   function show(){
     const t=report.totals;
     results.replaceChildren();buttons=[];
     results.append(el('strong',t.recordedMatch+' / '+t.required+' pieces matched · '+t.recordedShortfall+' not recorded in matching stock'),el('p',report.scope,'note'));
     const wrap=el('div',null,'tablewrap'),table=el('table',null,'inventory-table'),head=el('thead'),hr=el('tr'),body=el('tbody');
     for(const v of ['Part / colour','Required','Matched','Shortfall'])hr.append(el('th',v));head.append(hr);table.append(head,body);wrap.append(table);results.append(wrap);
     for(const row of report.rows){const tr=el('tr');const detail=el('td',row.partId+' · '+row.name+' · '+(row.colourKey==='unspecified'?'Any colour':row.colourKey));if(row.allocations.length)detail.append(el('p',row.allocations.map(a=>a.quantity+' × '+a.colourKey).join(', '),'note'));
       tr.append(detail,el('td',row.required),el('td',row.recordedMatch),el('td',row.recordedShortfall,row.recordedShortfall?'drivetrain-issue':null));body.append(tr);}
     if(report.unusedUnclassifiedStockForReview.length)results.append(el('p','Check unclassified recorded stock before buying: '+report.unusedUnclassifiedStockForReview.map(r=>r.quantity+' × '+r.partId).join(', ')+'. These pieces were not counted as exact colour matches.','drivetrain-issue'));
     if(!t.recordedShortfall)results.append(el('p','No recorded shortfalls in this comparison. Confirm actual loose parts and all mechanical checks separately.','note'));
     const actions=el('div',null,'actions');
     function button(label,fn){const b=el('button',label,'ghost');b.type='button';b.onclick=()=>{if(b.disabled||!report||disposed||busy||loading)return;if(hasUnattachedEdits()){say('Attach the edited bearing worksheet before exporting this comparison.',true);return;}fn();};buttons.push(b);actions.append(b);}
     const name='technic-prototype-'+String(pack.reference.ratio).replace(/[^0-9.]/g,'')+'-to-1';
     button('Download missing-parts CSV',()=>{downloadFile(Core.csv(report),name+'-missing-parts.csv','text/csv;charset=utf-8');say('Downloaded recorded shortfalls only. Verify loose stock and colours before purchasing.');});
     button('Download private inventory comparison JSON',()=>{downloadFile(JSON.stringify(report,null,2),name+'-inventory-comparison.json','application/json');say('Downloaded the private comparison, matched quantities and captured design, without unrelated inventory or account details.');});
     results.append(actions);controls();
   }
   load.onclick=async()=>{
     if(load.disabled||disposed)return;
     if(hasUnattachedEdits()){say('Attach the edited bearing worksheet before comparing this prototype.',true);return;}
     const cloud=root.TechCloud;
     invalidate('Checking recorded inventory…');
     if(!cloud?.prototypeInventory||!cloud.editorSignedIn?.()){message.textContent='Sign in to load your recorded inventory. No shortfall has been calculated.';return;}
     if(!unsubscribe)unsubscribe=cloud.subscribePrototypeInventory?.(()=>invalidate('Account or inventory changed. Compare again to refresh the private result.'));
     const ticket=++revision;loading=true;controls();
     try{
       const stock=await cloud.prototypeInventory([...new Set(pack.parts.map(p=>p.partId))]);
       if(ticket!==revision||disposed)return;
       report={...Core.compare(pack,stock),checkedAt:new Date().toISOString()};message.textContent='Comparison complete using your recorded inventory at the time of this read.';show();
     }catch(e){if(ticket===revision&&!disposed){report=null;results.replaceChildren();buttons=[];message.textContent='Inventory comparison unavailable. No shortfall has been calculated. Try again.';}}
     finally{if(ticket===revision&&!disposed){loading=false;controls();}}
   };
   return Object.freeze({busy(b){busy=b;if(b&&loading)invalidate('Comparison interrupted. Compare again when the review is ready.');controls();},dispose(){disposed=true;unsubscribe?.();invalidate('Comparison cleared.');}});
 }
 root.TechnicPrototypeInventoryUI=Object.freeze({create});
})(window);
