/* User-controlled LDraw shortlist discovery via the existing read-only
 * catalogue. This never automatically fetches geometry or adds a LEGO part.
 */
(function(root){
 'use strict';
 const q=s=>document.querySelector(s),S=root.TechnicLDrawCatalogueSearch,
   D=root.TechnicLDrawMatcher;
 const search=q('#ldraw-catalogue-search'),button=q('#ldraw-catalogue-find'),
   output=q('#ldraw-catalogue-results'),status=q('#ldraw-catalogue-status'),
   chosen=q('#ldraw-compare-ids');
 if(!S||!D||!search||!button||!output||!status||!chosen)return;
 let request=0;
 const node=(tag,value,cls)=>{
   const e=document.createElement(tag);
   if(value!=null)e.textContent=value;
   if(cls)e.className=cls;
   return e;
 };
 const message=(txt,bad=false)=>{
   status.textContent=txt;status.classList.toggle('error',bad);
 };
 function appendId(id){
   try{
     const current=chosen.value.trim()?D.ids(chosen.value):[];
     if(current.includes(id)){message('Model '+id+' is already selected.');return;}
     const merged=[...current,id];
     if(merged.length>D.maxCandidates){
       message('Maximum six models can be compared at once. Remove an ID before adding another.',true);
       return;
     }
     chosen.value=merged.join(', ');
     message('Added '+id+' to the shortlist. Click Compare selected LDraw models to inspect shape matches.');
   }catch(e){message(e.message,true);}
 }
 function show(result){
   output.replaceChildren();
   for(const item of result.items){
     const row=node('div',null,'ldraw-catalogue-row'),
       description=node('div',null,'ldraw-catalogue-description');
     description.append(node('strong',item.partId+' · '+item.name),
       node('small','Model '+item.id+'.dat · '+(item.category||'LDraw visual geometry')));
     const add=node('button','Add model ID','ghost');
     add.type='button';add.onclick=()=>appendId(item.id);
     row.append(description,add);output.append(row);
   }
   if(!result.items.length)output.append(node('p',
     'No available LDraw model IDs in this page of catalogue matches. Try a more specific part name.','note'));
   message('Showing '+result.items.length+' available visual models from '+
     result.searchReturned+' catalogue records'+
     (result.truncated?' (search page limited to 100 results).':'.')+
     ' Select IDs to compare; nothing has been recognised or downloaded.');
 }
 button.onclick=()=>{
   const epoch=++request;
   output.replaceChildren();button.disabled=true;
   message('Searching the parts catalogue…');
   void S.search(search.value,{
     search:term=>root.TechCloud?.searchLDrawCatalogue(term),
     available:()=>root.LDrawPreview.available()
   },{limit:12}).then(result=>{if(epoch===request)show(result);})
     .catch(e=>{if(epoch===request)message('Search failed: '+e.message,true);})
     .finally(()=>{if(epoch===request)button.disabled=false;});
 };
})(window);