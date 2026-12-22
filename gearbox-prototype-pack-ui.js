/* Prepare and download a local prototype test package for the captured review. */
(function(root){
 'use strict';
 const Pack=root.TechnicGearboxPrototypePack,Draw=root.TechnicPrototypePrintDiagrams;if(!Pack||!Draw)return;
 const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;};
 function create(holder,{downloadFile,say,hasUnattachedEdits}){
   const main=el('details',null,'physical-measure-group'),intro=el('p','Generate a private test pack from the captured review. Includes exact part and colour keys, original provisional assembly paths, test checklist and blank measurement templates. No order, certified instructions or power testing.','note'),
     prepare=el('button','Prepare prototype test pack','button'),content=el('div');
   prepare.type='button';main.append(el('summary','Prototype testing package'),intro,prepare,content);holder.append(main);
   let active=null,pack=null,draw=null,busy=false,exporting=false,revision=0,index=0,buttons=[],inventoryUI=null;
   function controls(){prepare.disabled=busy||exporting||!active;for(const n of buttons)n.disabled=busy||exporting||!pack;}
   function clear(){inventoryUI?.dispose();inventoryUI=null;++revision;pack=null;draw=null;exporting=false;index=0;buttons=[];content.replaceChildren();controls();}
   const file=(data,name,mime)=>downloadFile(data,name,mime),json=(data,name)=>file(JSON.stringify(data,null,2),name,'application/json');
   const name=(ext)=>'technic-prototype-'+String(pack.reference.ratio).replace(/[^0-9.]/g,'')+'-to-1.'+ext;
   function show(){
     content.replaceChildren();buttons=[];
     content.append(el('strong',pack.reference.ratio+':1 · '+pack.reference.partCount+' parts · '+pack.distinctPartIds+' exact part IDs'));
     content.append(el('p',pack.sequence.status==='withheld'?'Sequence withheld: '+pack.sequence.reasons.join(' '):pack.sequence.steps.length+' nominal steps; '+pack.sequence.temporarySupportSteps+' with temporary loose-group support.','note'));
     const actions=el('div',null,'actions');
     function button(title,fn){const n=el('button',title,'ghost');n.type='button';n.onclick=()=>{if(!n.disabled&&pack&&!busy&&!exporting){if(hasUnattachedEdits()){say('Attach the edited bearing worksheet before exporting this prototype pack.',true);return;}return fn();}};buttons.push(n);actions.append(n);return n;}
     button('Download complete JSON pack',()=>{json(pack,name('json'));say('Downloaded the exact prototype review package and blank measurement templates.');});
     button('Download parts checklist CSV',()=>{file(Pack.csv(pack),name('csv'),'text/csv;charset=utf-8');say('Downloaded exact design part quantities and internal colour keys; not a retailer import or availability check.');});
     button('Download printable illustrated HTML',async()=>{
       const ticket=++revision,selected=pack,diagrams={};exporting=true;controls();say('Preparing printable nominal diagrams…');
       try{
         if(draw){
           const canvas=el('canvas');
           try{for(const s of selected.sequence.steps){
             if(ticket!==revision)return;
             Draw.paint(canvas,draw.raster(s.number));diagrams[s.number]=canvas.toDataURL('image/png');
             if(root.setTimeout&&s.number%4===0)await new Promise(resolve=>root.setTimeout(resolve,0));
           }}catch(e){/* Text and coordinates remain complete if canvas encoding fails. */}
         }
         if(ticket!==revision)return;
         file(Pack.html(selected,diagrams),name('html'),'text/html;charset=utf-8');
         say('Downloaded printable prototype pack'+(Object.keys(diagrams).length===selected.sequence.steps.length&&selected.sequence.steps.length?' with all nominal step diagrams.':'; where diagrams are unavailable the coordinate sequence remains printable.')+' Open locally and use Print / Save as PDF.');
       }catch(e){if(ticket===revision)say('Cannot export printable pack: '+e.message,true);}
       finally{if(ticket===revision){exporting=false;controls();}}
     });
     for(const [kind,w] of Object.entries(pack.measurementWorksheets))button('Download blank '+kind+' worksheet',()=>{json(w,'technic-'+kind+'-measurement-template.json');say('Downloaded blank '+kind+' worksheet tied to this captured design.');});
     content.append(actions);
     const bom=el('details',null,'physical-measure-group');bom.append(el('summary','Required parts and quantities'));
     for(const p of pack.parts)bom.append(el('p',p.quantity+' × '+p.partId+' · '+p.name+' · '+p.colourKey,'note'));
     bom.append(el('p',pack.colourScope,'note'));content.append(bom);
     inventoryUI=root.TechnicPrototypeInventoryUI?.create(content,{pack,downloadFile,say,hasUnattachedEdits});
     if(pack.sequence.steps.length){
       const preview=el('details',null,'physical-measure-group'),canvas=el('canvas',null,'prototype-step-canvas'),desc=el('div'),nav=el('div',null,'actions'),prev=el('button','Previous step','ghost'),next=el('button','Next step','ghost');prev.type=next.type='button';
       preview.append(el('summary','Preview provisional assembly steps'),canvas,desc,nav);nav.append(prev,next);
       function step(){
         const s=pack.sequence.steps[index];desc.replaceChildren();
         desc.append(el('strong','Step '+s.number+'/'+pack.sequence.steps.length+' · '+s.name+' ('+s.partId+')'),el('p','Target (X,Y,Z) '+s.targetStuds.join(', ')+' studs · axis '+s.axis.join(', ')+' · along '+s.along.join(', '),'note'));
         if(s.approachFrom)desc.append(el('p','Approach from '+s.approachFrom+'; slide '+s.insertionDirection+' in the nominal model.','note'));
         if(s.temporarySupport)desc.append(el('p','Temporary support: '+s.groupCount+' loose nominal groups.','drivetrain-issue'));
         for(const a of s.assumptions)desc.append(el('p',a,'note'));
         try{if(!draw)throw Error('No diagram');Draw.paint(canvas,draw.raster(s.number));canvas.hidden=false;}
         catch(e){canvas.hidden=true;desc.append(el('p','Diagram unavailable; use exact coordinates and the original assembly review.','note'));}
         prev.disabled=index===0;next.disabled=index===pack.sequence.steps.length-1;
       }
       prev.onclick=()=>{if(index>0){index--;step();}};next.onclick=()=>{if(index<pack.sequence.steps.length-1){index++;step();}};
       content.append(preview);step();
     }
     const checklist=el('details',null,'physical-measure-group');checklist.append(el('summary','Physical testing checklist'));
     for(const t of pack.manualChecklist)checklist.append(el('strong',t.title),el('p',t.instructions,'note'));
     checklist.append(el('p',pack.scope,'note'));content.append(checklist);controls();
   }
   prepare.onclick=()=>{if(prepare.disabled||!active)return;if(hasUnattachedEdits()){say('Attach the edited bearing worksheet before preparing the prototype pack.',true);return;}try{
     clear();pack=Pack.create(active);if(pack.sequence.steps.length){try{draw=Draw.prepare(pack);}catch(e){draw=null;}}
     show();say('Prepared the exact captured prototype test pack. Existing warnings and physical limitations remain visible.');
   }catch(e){clear();say('Cannot prepare test pack: '+e.message,true);}};
   controls();
   return Object.freeze({set(r){if(r!==active){active=r;clear();}},busy(b){busy=b;inventoryUI?.busy(b);if(b&&exporting){++revision;exporting=false;}controls();}});
 }
 root.TechnicGearboxPrototypePackUI=Object.freeze({create});
})(window);
