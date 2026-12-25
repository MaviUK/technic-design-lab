/* Local-only source-study inspector. It never uploads or auto-publishes records.
 * Source citations and permissions are user claims until independently reviewed.
 */
(function(root){
 'use strict';
 const S=root.TechnicSourceStudies,q=s=>document.querySelector(s);
 if(!S||!q('#study-inspect'))return;
 const el=(tag,value,cls)=>{const x=document.createElement(tag);
   if(value!=null)x.textContent=value;if(cls)x.className=cls;return x;};
 const msg=q('#study-status'),text=q('#study-json'),output=q('#study-output');
 let current=null;
 const notice=(message,bad=false)=>{msg.textContent=message;msg.classList.toggle('error',bad);};
 function download(name,body){
   const blob=new Blob([JSON.stringify(body,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download=name;document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
 }
 function render(result){
   output.replaceChildren();
   const {record,parts,validation,features}=result;
   const label=record.source.setNumber?'Set '+record.source.setNumber+' · ':'';
   output.append(el('h3',record.title));
   output.append(el('p',label+record.source.kind+' · '+record.source.creator,'technique-meta'));
   output.append(el('p','Source locator (user entered): '+record.source.locator,'technique-meta'));
   output.append(el('p','Evidence and reuse rights have NOT been independently checked. This remains a local draft.','note'));
   output.append(el('p',parts.reduce((s,p)=>s+p.quantity,0)+' pieces · '+parts.length+
     ' part types · '+record.steps.length+' steps · '+validation.issues.length+' nominal issues','technique-meta'));
   output.append(el('p','Connection patterns: '+(Object.entries(features.connectionTypes)
     .map(([type,count])=>type+' ×'+count).join(', ')||'none detected'),'technique-meta'));
   for(const issue of validation.issues.slice(0,6))output.append(el('p',issue.code+': '+issue.message,'error'));
   for(const step of record.steps){
     const pieceNames=step.add.map(id=>record.placements.find(p=>p.id===id)?.part||'?');
     output.append(el('p','Step '+step.number+': '+pieceNames.join(', ')+(step.note?' — '+step.note:''),'technique-meta'));
   }
   const actions=el('div',null,'actions');
   const open=el('button','Open draft in 3D builder','button');
   open.type='button';open.onclick=()=>{
     try{
       root.TechnicEditor.loadTechnique(record.placements);
       q('[data-tab="editor"]').click();
       notice('Opened a local draft. Source authenticity, permissions and physical fit remain unverified.');
     }catch(e){notice('Could not open assembly: '+e.message,true);}
   };
   const save=el('button','Download draft JSON','ghost');
   save.type='button';save.onclick=()=>download('technic-source-study-'+(record.source.setNumber||'original')+'.json',record);
   actions.append(open,save);output.append(actions);
 }
 function inspect(){
   try{
     current=S.inspect(text.value);
     render(current);
     notice('Valid local study record. Nominal geometry checked; source and physical fit still require human review.');
   }catch(e){current=null;output.replaceChildren();notice(e.message,true);}
 }
 q('#study-inspect').onclick=inspect;
 q('#study-demo').onclick=()=>{text.value=JSON.stringify(S.demo(),null,2);inspect();};
 q('#study-file').onchange=async()=>{
   const file=q('#study-file').files?.[0];
   if(!file)return;
   if(file.size>160000){current=null;output.replaceChildren();notice('Study JSON exceeds the 160 KB local limit.',true);return;}
   try{text.value=await file.text();inspect();}
   catch(e){notice('Could not read the local file: '+e.message,true);}
 };
 // Attach blank templates to the four premium references. No official
 // instruction data is downloaded or inferred from their titles.
 const cards=q('#techniques-references')?.children||[];
 S.template(); // Keep the blank original schema constructible.
 for(let i=0;i<cards.length&&i<root.TechnicTechniques.referenceQueue.length;i++){
   const set=root.TechnicTechniques.referenceQueue[i].set;
   const button=el('button','Download blank study template','ghost');
   button.type='button';button.onclick=()=>download('technic-study-template-'+set+'.json',S.template(set));
   cards[i].append(button);
 }
})(window);