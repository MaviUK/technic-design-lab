/* Original single-stage mechanism proposals, generated and checked in-browser.
 * Never labels the resulting six/four-part coupons as physically verified.
 */
(function(root){
 'use strict';
 const G=root.TechnicMechanismGenerator,q=s=>document.querySelector(s);
 if(!G||!q('#mechanism-generate'))return;
 const kind=q('#mechanism-type'),target=q('#mechanism-ratio'),
   tolerance=q('#mechanism-tolerance'),width=q('#mechanism-width'),
   depth=q('#mechanism-depth'),height=q('#mechanism-height'),
   inventory=q('#mechanism-inventory'),run=q('#mechanism-generate'),
   status=q('#mechanism-status'),out=q('#mechanism-results'),
   download=q('#mechanism-export');
 let latest=null;
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);if(value!=null)n.textContent=value;
   if(cls)n.className=cls;
   return n;
 };
 const say=(text,bad=false)=>{
   status.textContent=text;status.classList.toggle('error',bad);
 };
 const file=(name,record)=>{
   const blob=new Blob([JSON.stringify(record,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=name;
   document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
 };
 function getOptions(){
   return {
     kind:kind.value,targetReduction:target.value,
     tolerancePercent:tolerance.value,
     maxWidthStuds:width.value,maxDepthStuds:depth.value,
     maxHeightStuds:height.value,inventoryText:inventory.value,limit:8
   };
 }
 function render(result){
   out.replaceChildren();
   const summary=el('p',result.candidates.length+
     ' original candidate(s) passing the limited nominal checks. '+
     result.consideredNominalLayouts+
     ' space/ratio-compatible layouts considered, '+
     result.strictPreflightsPerformed+' strict preflights run.','technique-meta');
   out.append(summary);
   if(!result.candidates.length){
     out.append(el('p',result.note,'note'));
     download.disabled=true;return;
   }
   download.disabled=false;
   for(const [i,c] of result.candidates.entries()){
     const card=el('article',null,'mechanism-card');
     const heading=c.kind==='spur-gear-pair'?
       c.driver.teeth+'T → '+c.driven.teeth+'T · '+c.reduction+
         ':1 reduction · '+c.errorPercent+'% target error':
       'Supported axle · '+c.bom.filter(b=>G.beamPartIds.includes(b.id))
         .map(b=>b.name).join(', ');
     card.append(el('h5','Option '+(i+1)+' · '+heading));
     card.append(el('p','Envelope '+c.envelope.widthStuds+' × '+
       c.envelope.depthStuds+' × '+c.envelope.heightStuds+
       ' studs (X × Y × Z); '+c.partCount+' parts.','technique-meta'));
     const bom=el('p',c.bom.map(b=>b.quantity+' × '+b.name+
       ' ['+b.id+']').join(' · '),'mechanism-bom');
     card.append(bom);
     card.append(el('p','Nominal geometry checks passed; tooth phase, friction, retention and physical build still untested.','note'));
     const open=el('button','Open this option in 3D','button');
     open.type='button';
     open.onclick=()=>{
       try{
         if(c.preflight.status!=='nominal-preflight-pass')
           throw Error('This candidate did not pass preflight.');
         const editor=root.TechnicEditor;
         if(!editor||typeof editor.loadTechnique!=='function')
           throw Error('3D editor unavailable.');
         editor.loadTechnique(c.placements);
         q('[data-tab="editor"]').click();
         say('Opened original option '+(i+1)+
           ' in 3D. Placement is editable; physical buildability is not verified.');
       }catch(e){say('Could not open proposal: '+e.message,true);}
     };
     card.append(open);out.append(card);
   }
   out.append(el('p',result.limitations,'note'));
 }
 run.onclick=()=>{
   try{
     const r=G.generate(getOptions());
     latest=r;render(r);
     say(r.candidates.length?
       'Generation completed locally. Options satisfy nominal space, parts and preflight constraints only.':
       'No nominal layouts satisfy all constraints. Try more parts, space or ratio tolerance.',
       !r.candidates.length);
   }catch(e){
     latest=null;out.replaceChildren();download.disabled=true;
     say('Cannot generate: '+e.message,true);
   }
 };
 download.onclick=()=>{
   try{
     if(!latest||!latest.candidates.length)throw Error('Generate at least one passing option first.');
     file('technic-original-mechanism-candidates.json',G.safeExport(latest));
     say('Downloaded original nominal placements and BOM, without source images or physical verification claims.');
   }catch(e){say('Cannot download: '+e.message,true);}
 };
 kind.onchange=()=>{
   const gear=kind.value==='spur-gear-pair';
   target.disabled=!gear;tolerance.disabled=!gear;
   latest=null;out.replaceChildren();download.disabled=true;
   say(gear?'Select a desired single-stage gear reduction.':
     'Supported-axle mode needs two round bearings and a keyed bush; gear-ratio fields are disabled.');
 };
 for(const field of [target,tolerance,width,depth,height,inventory]){
   field.oninput=()=>{
     latest=null;download.disabled=true;out.replaceChildren();
     say('Constraints changed. Generate again to check the new requirements.');
   };
 }
 kind.value='spur-gear-pair';kind.onchange();
})(window);