/* v0.26 nominal preflight workspace. Original designs only.
 * Current editor's existing placements are inspected read-only; no changes
 * to Supabase, training sets, copyrighted instruction imagery, or public rules.
 */
(function(root){
 'use strict';
 const D=root.TechnicDrivetrainPreflight,q=s=>document.querySelector(s);
 if(!D||!q('#drivetrain-check'))return;
 const choice=q('#drivetrain-kind'),angle=q('#drivetrain-angle'),
   status=q('#drivetrain-status'),out=q('#drivetrain-results');
 let latest=null;
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);
   if(value!==undefined)n.textContent=value;
   if(cls)n.className=cls;
   return n;
 };
 const say=(text,bad=false)=>{
   status.textContent=text;status.classList.toggle('error',bad);
 };
 function report(result){
   latest=result;out.replaceChildren();
   out.append(el('h4',result.kind==='spur-gear-pair'?
     'Spur-gear preflight':'Supported axle preflight'));
   const summary=el('p',
     result.status==='nominal-preflight-pass'?
       'Nominal software checks passed — physical testing still required.':
       'Nominal issues identified — correct the assembly before a physical test.',
     'technique-status'+(result.status==='nominal-preflight-pass'?'':' warning'));
   out.append(summary);
   if(result.pitch){
     out.append(el('p','Nominal centre spacing: '+result.pitch.expectedCentreStuds+
       ' studs · placed '+result.pitch.actualCentreStuds+' studs · offset '+
       result.pitch.centreErrorStuds+' studs.','technique-meta'));
     out.append(el('p',result.driver.teeth+'T driver → '+result.driven.teeth+
       'T driven · ideal output for '+result.idealMotion.selected.driverDegrees+
       '° input: '+result.idealMotion.selected.drivenDegrees+
       '° (algebraic estimate, not animation).','technique-meta'));
   }
   const support=el('div',null,'drivetrain-shaft-list');
   for(const item of (result.support||result.shafts||[])){
     const card=el('p',item.axleId+' · '+item.lengthStuds+'L · '+
       item.roundBearingCount+' separate round bearings · '+
       item.negativeSideSupports+' before / '+item.positiveSideSupports+
       ' after keyed working element · '+item.status,'drivetrain-shaft');
     support.append(card);
   }
   out.append(support);
   if(result.issues.length){
     out.append(el('strong',result.issues.length+' geometry concern(s)'));
     for(const item of result.issues.slice(0,24))
       out.append(el('p',item.code+': '+item.message,'drivetrain-issue'));
   }
   const untested=el('div',null,'drivetrain-untested');
   untested.append(el('strong','Still untested in the physical world'));
   for(const label of result.untested)
     untested.append(el('p','• '+label,'note'));
   out.append(untested);
   out.append(el('p','This checks nominal parts, simplified radial envelopes and theoretical gear ratios. It does not simulate rotating 3D teeth, loaded suspension, real clearances, or fatigue. No mechanism is approved for public learning.','note'));
 }
 function checkedEditor(){
   const snapshot=root.TechnicEditor?.snapshot?.();
   if(!snapshot||snapshot.kind!=='custom'||snapshot.parameters?.editor!=='3d-v1'||
     !Array.isArray(snapshot.result?.placements))
     throw Error('Open an editable nominal assembly in the 3D builder first.');
   return snapshot.result.placements;
 }
 const check=parts=>{
   const isGear=choice.value==='spur-gear-pair',
     turns=Number(angle.value);
   if(isGear&&(!angle.value.trim()||!Number.isFinite(turns)))
     throw Error('Enter a finite driver rotation.');
   report(isGear?D.gearPreflight(parts,{inputDegrees:turns}):D.axlePreflight(parts));
   say('Completed local nominal preflight. A passing result is not a physical verification.');
 };
 q('#drivetrain-load').onclick=()=>{
   try{
     const model=choice.value==='spur-gear-pair'?
       D.originalGearCoupon():D.originalAxleCoupon();
     root.TechnicEditor.loadTechnique(model);
     q('[data-tab="editor"]').click();
     check(model);
     say('Loaded an original two-sided support prototype in the 3D editor. Preflight checks are nominal only.');
   }catch(e){say('Cannot load original prototype: '+e.message,true);}
 };
 q('#drivetrain-check').onclick=()=>{
   try{check(checkedEditor());}
   catch(e){latest=null;out.replaceChildren();say('Cannot check current model: '+e.message,true);}
 };
 q('#drivetrain-export').onclick=()=>{
   try{
     if(!latest)throw Error('Run a preflight first.');
     const record=D.safeExport(latest),
       blob=new Blob([JSON.stringify(record,null,2)],{type:'application/json'}),
       url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='technic-original-'+record.kind+'-preflight.json';
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded a nominal mechanism report. No instruction pages or independent verification included.');
   }catch(e){say('Cannot export: '+e.message,true);}
 };
 choice.onchange=()=>{
   latest=null;out.replaceChildren();
   angle.disabled=choice.value!=='spur-gear-pair';
   say('Select an original example or run checks on a compatible existing 3D assembly.');
 };
 choice.value='spur-gear-pair';choice.onchange();
})(window);