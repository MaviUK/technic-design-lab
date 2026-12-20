/* Present only original nominal techniques and clearly unanalysed premium references. */
(function(root){
 'use strict';
 const T=root.TechnicTechniques,section=document.querySelector('#techniques');
 if(!T||!section)return;
 const make=(tag,value,cls)=>{
   const e=document.createElement(tag);
   if(value!=null)e.textContent=value;
   if(cls)e.className=cls;
   return e;
 };
 const grid=document.querySelector('#techniques-grid');
 for(const record of T.records){
   const detail=T.summary(record.id),card=make('article',null,'panel pad technique-card');
   card.append(make('p',record.area,'technique-eyebrow'),make('h3',record.title));
   card.append(make('p',record.purpose),make('p','Focus: '+record.study,'technique-meta'));
   card.append(make('p',detail.partCount+' pieces · '+detail.uniqueParts+' distinct part types','technique-meta'));
   card.append(make('p',detail.nominalStatus==='nominal-pass'?'Nominal connection checks pass':'Nominal checks require review',
     'technique-status'+(detail.nominalStatus==='nominal-pass'?'':' warning')));
   card.append(make('p',record.limitations,'note'));
   const btn=make('button','Open example in 3D builder','button');
   btn.type='button';btn.onclick=()=>{
     const result=T.build(record.id);
     const msg=document.querySelector('#techniques-message');
     if(!result.validation.ok){msg.textContent='This technique needs review and cannot be opened as a checked example.';return;}
     try{
       root.TechnicEditor.loadTechnique(result.placements);
       document.querySelector('[data-tab="editor"]').click();
       msg.textContent='';
     }catch(e){msg.textContent='Could not open example: '+e.message;}
   };
   card.append(btn);grid.append(card);
 }
 const references=document.querySelector('#techniques-references');
 for(const item of T.referenceQueue){
   const card=make('article',null,'technique-reference');
   card.append(make('strong',item.set+' · '+item.name));
   card.append(make('span','Study topics: '+item.topics.join(', '),'technique-meta'));
   card.append(make('span','Selected source pages indexed privately; no independently checked assemblies imported.','note'));
   references.append(card);
 }
})(window);