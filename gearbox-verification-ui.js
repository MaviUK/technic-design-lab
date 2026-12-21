/* Private evidence snapshot. Never modifies the editor, generation or cloud.
 * Optional CAD requests are bound to the captured placements, not the active UI.
 */
(function(root){
 'use strict';
 const V=root.TechnicGearboxVerification,q=id=>document.querySelector(id);
 if(!V||!q('#gearbox-verification-selected'))return;
 const selected=q('#gearbox-verification-selected'),editor=q('#gearbox-verification-editor'),
   cad=q('#gearbox-verification-cad'),save=q('#gearbox-verification-export'),
   status=q('#gearbox-verification-status'),output=q('#gearbox-verification-results');
 const labels={'nominal-pass':'Nominal check passed','conditional':'Conditional model','warning':'Warning',
   'limited':'Limited evidence','sampled-no-warning':'No sampled CAD warning','not-run':'Not checked',
   'unavailable':'Unavailable','not-tested':'Not tested'};
 let report=null,source='',revision=0;
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;
 };
 const say=(message,bad=false)=>{status.textContent=message;status.classList.toggle('error',bad);};
 function clear(){++revision;report=null;source='';output.replaceChildren();cad.disabled=true;save.disabled=true;}
 function show(r){
   report=r;output.replaceChildren();
   output.append(el('strong',r.ratio+':1 gearbox · '+r.partCount+' pieces · '+r.supportLayout.replaceAll('-',' ')));
   output.append(el('p',source+' · '+r.footprint.widthStuds+' × '+r.footprint.depthStuds+' × '+r.footprint.heightStuds+' studs. Captured snapshot; review again after editing or choosing another candidate.','technique-meta'));
   output.append(el('p',r.counts.warning+' warning(s) · '+r.counts['nominal-pass']+' nominal checks passed · '+r.counts['not-run']+' checks not run. No overall physical pass is assigned.','note'));
   const cards=el('div',null,'verification-check-list');
   for(const c of r.checks){
     const row=el('div',null,'verification-check');
     const header=el('div',null,'verification-check-header');
     header.append(el('strong',c.title),el('span',labels[c.status],'verification-state verification-'+c.status));
     row.append(header,el('p',c.detail,'note'));
     if(c.id==='cad'&&r.evidence.cadSections)for(const part of r.evidence.cadSections.parts){
       const link=el('a','LDraw '+part.id+' · '+part.author+' (CC BY 4.0)');link.href=part.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';row.append(link);
     }
     cards.append(row);
   }
   output.append(cards,el('p',r.scope,'note'));
   cad.disabled=!r.cad.supported;save.disabled=false;
 }
 function capture(raw,label){
   clear();
   try{
     source=label;
     show(V.analyse(raw));
     say('Captured and checked original placements locally. CAD loading is optional; physical testing remains outstanding.',report.status==='static-review-rejected');
   }catch(e){clear();say('Cannot create verification report: '+e.message,true);}
 }
 selected.onclick=()=>{
   const p=root.TechnicMechanismSelection?.current?.();
   if(p?.kind!=='two-stage-gearbox'){clear();say('Generate and select an original two-stage gearbox first.',true);return;}
   capture(p.placements,'Selected generated proposal');
 };
 editor.onclick=()=>{
   const snapshot=root.TechnicEditor?.snapshot?.();
   if(snapshot?.kind!=='custom'||!Array.isArray(snapshot.result?.placements)){
     clear();say('Open an original compound gearbox in the 3D editor first.',true);return;
   }
   capture(snapshot.result.placements,'3D editor snapshot');
 };
 cad.onclick=async()=>{
   if(!report?.cad.supported||cad.disabled)return;
   const request=++revision,active=report;
   cad.disabled=true;save.disabled=true;
   say('Loading reference bundles for the captured gearbox…');
   let meshes=null;
   try{
     if(!root.LDrawPreview?.get)throw Error('CAD mesh service unavailable.');
     meshes=Object.fromEntries(await Promise.all(active.cad.partIds.map(async id=>[id,await root.LDrawPreview.get(id)])));
   }catch(e){/* missing CAD data is a distinct unavailable state, not a pass */}
   if(request!==revision||report!==active)return;
   try{
     show(V.analyse(active.placements,{cadRequested:true,meshes}));
     const checked=report.checks.find(c=>c.id==='cad');
     say(checked.status==='unavailable'?'CAD review unavailable; other recomputed checks are retained.':'CAD comparison completed for the captured geometry. Nominal-model warnings remain visible.',checked.status==='unavailable');
   }catch(e){show(active);say('Cannot complete CAD review: '+e.message,true);}
 };
 save.onclick=()=>{
   if(!report||save.disabled)return;
   try{
     // The full report was computed from a cloned canonical placement snapshot;
     // never accept a supplied claim or substitute current editor geometry.
     const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=el('a');
     a.href=url;a.download='technic-gearbox-verification-review.json';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded the captured original geometry, parts list and check evidence. Not physical certification.');
   }catch(e){say('Cannot export verification review: '+e.message,true);}
 };
 clear();say('Generate or open a nominal two-stage gearbox to begin.');
})(window);
