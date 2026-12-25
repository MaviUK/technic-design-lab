/* Private dashboard for the current report and explicitly tracked designs. */
(function(root){
 'use strict';
 const R=root.TechnicGearboxValidationRegister;if(!R)return;
 const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;};
 const states={blocker:'Blocker','reported-concern':'Reported concern','model-warning':'Model warning','evidence-needed':'Evidence needed',deferred:'Deferred','model-recorded':'Model recorded','user-recorded':'User evidence recorded'};
 const attention=c=>c.blocker+c['reported-concern']+c['model-warning'];
 const pending=c=>c['evidence-needed']+c.deferred;
 function create(holder,{open,download,say,hasUnattachedEdits}){
   const register=R.create(),head=el('div',null,'validation-dashboard-head'),current=el('div'),list=el('div'),actions=el('div',null,'actions'),name=el('input'),track=el('button','Track / update current review','button'),
     exportBtn=el('button','Download design register','ghost'),importWrap=el('label',null,'field physical-import-label'),file=el('input'),filter=el('select'),note=el('p','Session-private register. Explicitly track a review, download to keep it, or import raw designs and worksheets. CAD is reloaded after reopening; no automatic save or buildability approval.','note');
   name.type='text';name.placeholder='Optional design title';name.maxLength=100;file.type='file';file.accept='.json,application/json';track.type=exportBtn.type='button';
   importWrap.append(el('span','Import design register'),file);
   for(const [v,t] of [['outstanding','Outstanding and deferred'],['all','All review items'],['warnings','Warnings and reported concerns'],['physical','Physical evidence tasks']]){const o=el('option',t);o.value=v;filter.append(o);}filter.value='outstanding';
   const label=el('label',null,'field');label.append(el('span','Show review items'),filter);
   const title=el('label',null,'field');title.append(el('span','Design title'),name);
   actions.append(title,track,exportBtn,importWrap);head.append(el('h4','Validation dashboard'),note,actions,label);holder.append(head,current,el('h4','Tracked designs'),list);
   let active=null,worksheets={},busy=false,version=0,activeKey=null;
   function reviewCards(){
     current.replaceChildren();
     if(!active){current.append(el('p','Capture an original gearbox to see its review queue.','note'));return;}
     const p=active.validationPlan,c=p.counts,next=p.tasks.find(x=>x.id===p.nextAction);
     const cards=el('div',null,'validation-summary-grid');
     for(const [n,d] of [[attention(c),'Warnings / blockers / concerns'],[c['evidence-needed'],'Evidence needed'],[c.deferred,'Deferred'],[c['model-recorded']+c['user-recorded'],'Recorded items, not approvals']]){
       const box=el('div',null,'validation-summary-tile');box.append(el('strong',String(n)),el('span',d));cards.append(box);
     }
     current.append(el('strong',active.ratio+':1 captured gearbox · '+active.partCount+' pieces'),cards,el('p',p.physicalEvidence==='none-recorded'?'No physical readings or observations recorded.':'User-reported physical evidence present; not independently verified.','note'));
     if(next)current.append(el('p','Next review: '+next.title+' — '+next.action,'drivetrain-issue'));
     const tasks=p.tasks.filter(t=>filter.value==='all'||filter.value==='physical'&&t.category==='physical'||filter.value==='warnings'&&t.priority<=2||filter.value==='outstanding'&&t.priority<5);
     const rows=el('div',null,'verification-check-list');
     for(const t of tasks){const row=el('div',null,'verification-check'),top=el('div',null,'verification-check-header');
       top.append(el('strong',t.title),el('span',states[t.state],t.priority<=2?'verification-state verification-warning':'verification-state verification-limited'));
       row.append(top,el('p',t.detail,'note'),el('p',t.action,'note'));
       if(t.coverage?.unchecked||t.coverage?.extentUnchecked)row.append(el('p',(t.coverage.unchecked??0)+' unchecked pairs; '+(t.coverage.extentUnchecked??0)+' unchecked extent checks. Coverage remains incomplete.','drivetrain-issue'));
       rows.append(row);
     }
     if(!tasks.length)rows.append(el('p','No items in this filter. Other evidence may still be outstanding.','note'));
     current.append(rows,el('p',p.scope,'note'));
   }
   function listCards(){
     list.replaceChildren();const items=register.list();
     if(!items.length)list.append(el('p','No designs tracked yet.','note'));
     for(const item of items){
       const s=item.summary,row=el('div',null,'verification-check'),buttons=el('div',null,'actions'),openBtn=el('button','Open raw review','ghost'),removeBtn=el('button','Remove','ghost');
       row.append(el('strong',item.title+(item.key===activeKey?' · current design':'')),el('p',s.ratio+':1 · '+s.partCount+' pieces · '+s.supportLayout.replaceAll('-',' '),'note'),
         el('p',attention(s.counts)+' warnings / blockers / concerns · '+pending(s.counts)+' evidence-needed / deferred · '+(s.physicalEvidence==='none-recorded'?'No physical evidence':'User-reported physical evidence'),'note'),
         el('p',s.origin==='imported-recomputed-without-cad'?'Imported raw inputs; CAD not yet loaded.':s.cadRequested||s.axialCadRequested?'Last saved session CAD review; reopen then reload CAD to recompute.':'Last saved session review; no CAD requested.','note'));
       if(s.nextAction)row.append(el('p','Next review: '+s.nextAction,'note'));
       openBtn.type=removeBtn.type='button';openBtn.disabled=removeBtn.disabled=busy;
       openBtn.onclick=()=>{if(busy)return;if(hasUnattachedEdits()){say('Attach or discard bearing worksheet edits before opening a different tracked review.',true);return;}try{open(register.get(item.key));}catch(e){say('Cannot open tracked design: '+e.message,true);}};
       removeBtn.onclick=()=>{if(busy)return;register.remove(item.key);refresh();say('Removed design from the session register; current review and downloaded files are unchanged.');};
       buttons.append(openBtn,removeBtn);row.append(buttons);list.append(row);
     }
     track.disabled=busy||!active;name.disabled=busy||!active;exportBtn.disabled=busy||!items.length;file.disabled=busy;
   }
   function refresh(){reviewCards();listCards();}
   track.onclick=()=>{if(track.disabled)return;if(hasUnattachedEdits()){say('Attach the edited bearing worksheet before tracking the review.',true);return;}try{const entry=register.track(active,worksheets,String(name.value??''));name.value=entry.title;refresh();say('Saved current exact review in the session register. Download the register to retain it.');}catch(e){say('Cannot track design: '+e.message,true);}};
   exportBtn.onclick=()=>{if(exportBtn.disabled)return;download(register.export(),'technic-validation-register.json');say('Downloaded private design register with raw placements and worksheets. Imported CAD findings must be recomputed.');};
   file.onchange=async()=>{const selected=file.files?.[0];if(!selected||busy)return;const ticket=++version;busy=true;listCards();try{
       if(selected.size>2*1024*1024)throw Error('Register exceeds 2 MB.');
       const payload=JSON.parse(await selected.text());if(ticket!==version)return;
       const n=register.import(payload);say('Imported '+n+' designs from raw validated inputs; CAD and approval claims were not imported.');
     }catch(e){if(ticket===version)say('Cannot import register: '+e.message,true);}
     finally{file.value='';if(ticket===version){busy=false;refresh();}}};
   filter.onchange=reviewCards;
   refresh();
   return Object.freeze({set(r,w={}){
     const k=r?R.key(r.placements):null;if(k!==activeKey){name.value=k?register.get(k)?.title??'':'';activeKey=k;}
     active=r;worksheets=w;refresh();
   },busy(b){++version;busy=b;listCards();}});
 }
 root.TechnicGearboxValidationDashboardUI=Object.freeze({create});
})(window);
