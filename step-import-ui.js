/* Local stage-by-stage study viewer and self-attested review worksheet.
 * It never downloads premium instructions or promotes a source to verified.
 */
(function(root){
 'use strict';
 const I=root.TechnicStepImporter,q=s=>document.querySelector(s);
 if(!I||!q('#step-inspect'))return;
 const input=q('#step-json'),file=q('#step-file'),status=q('#step-status'),output=q('#step-output');
 let active=null,controls=[];
 const make=(tag,text,cls)=>{
   const el=document.createElement(tag);
   if(text!=null)el.textContent=text;
   if(cls)el.className=cls;
   return el;
 };
 const message=(text,bad=false)=>{
   status.textContent=text;status.classList.toggle('error',bad);
 };
 function download(filename,data){
   const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
 }
 function openStage(stage){
   try{
     root.TechnicEditor.loadTechnique(stage.placements);
     q('[data-tab="editor"]').click();
     message('Opened assembly through stage '+stage.number+
       '. Intermediate assemblies may be unseated or disconnected. This is not a verified build instruction.');
   }catch(e){message('Cannot open stage: '+e.message,true);}
 }
 function render(result){
   output.replaceChildren();controls=[];
   const record=result.record;
   output.append(make('h4',record.title));
   output.append(make('p',result.stages.length+' stages, '+record.placements.length+
     ' nominal placements, '+result.validation.issues.length+
     ' final nominal issues. Source and reuse rights unverified.','note'));
   output.append(make('p','Source claim: '+record.source.creator+' · '+
     (record.source.setNumber?'set '+record.source.setNumber+' · ':'')+record.source.locator,
     'technique-meta'));
   for(const stage of result.stages){
     const card=make('div',null,'stage-record');
     card.append(make('h4','Stage '+stage.number+' · +'+stage.addedCount+
       ' pieces · '+stage.totalCount+' cumulative','stage-heading'));
     card.append(make('p','Source: '+stage.locator,'technique-meta'));
     card.append(make('p','New nominal contacts: '+stage.introducedMates+
       ' · '+stage.connectedGroups+' groups · '+stage.nominalIssues.length+
       ' nominal issues','technique-meta'));
     if(stage.note)card.append(make('p',stage.note,'note'));
     const details=stage.nominalIssues.map(x=>x.code);
     if(details.length)card.append(make('p','Nominal warnings: '+[...new Set(details)].join(', ')+
       ' (can be expected during an unfinished build)','note'));
     const preview=make('button','Open through this stage in 3D builder','ghost');
     preview.type='button';preview.onclick=()=>openStage(stage);
     card.append(preview);
     const review=make('div',null,'stage-review');
     const label=make('label','My manual comparison (not independent verification)','field');
     const select=make('select');
     for(const [value,title] of [
       ['not-reviewed','Not reviewed'],['compared-by-user','Compared with source (self-attested)'],
       ['needs-correction','Needs correction']]){
       const option=make('option',title);option.value=value;
       select.append(option);
     }
     select.value='not-reviewed';label.append(select);
     const noteLabel=make('label','My review notes (optional)','field');
     const note=make('textarea');note.maxLength=300;note.rows=2;
     noteLabel.append(note);review.append(label,noteLabel);card.append(review);
     controls.push({select,note});output.append(card);
   }
   const actions=make('div',null,'actions');
   const exportStudy=make('button','Download normalised source-study draft','ghost');
   exportStudy.type='button';exportStudy.onclick=()=>download(
     'technic-normalised-study-'+(record.source.setNumber||'original')+'.json',record);
   const exportWorksheet=make('button','Download review worksheet','button');
   exportWorksheet.type='button';exportWorksheet.onclick=()=>{
     try{
       const choices=controls.map(x=>({status:x.select.value,note:x.note.value}));
       download('technic-review-worksheet-'+(record.source.setNumber||'original')+'.json',
         I.worksheet(JSON.parse(input.value),choices));
       message('Downloaded a self-attested review worksheet. No independent approval or rights check is implied.');
     }catch(e){message('Could not export review: '+e.message,true);}
   };
   actions.append(exportStudy,exportWorksheet);output.append(actions);
 }
 function inspect(){
   try{
     active=I.parse(input.value);render(active);
     message('Locally checked staged record. This does not independently verify a manual, licence or physical fit.');
   }catch(e){active=null;controls=[];output.replaceChildren();message(e.message,true);}
 }
 q('#step-inspect').onclick=inspect;
 q('#step-demo').onclick=()=>{input.value=JSON.stringify(I.demo(),null,2);inspect();};
 file.onchange=async()=>{
   const item=file.files?.[0];if(!item)return;
   if(item.size>160000){active=null;output.replaceChildren();message('Step JSON exceeds 160 KB.',true);return;}
   try{input.value=await item.text();inspect();}
   catch(e){message('Could not read local file: '+e.message,true);}
 };
 // A blank research template contains no inferred parts, pages, or steps.
 const cards=q('#techniques-references')?.children||[];
 const research=root.TechnicTechniques.referenceQueue;
 for(let i=0;i<cards.length&&i<research.length;i++){
   const set=research[i].set,btn=make('button','Download blank step-sequence template','ghost');
   btn.type='button';btn.onclick=()=>download('technic-steps-template-'+set+'.json',I.template(set));
   cards[i].append(btn);
 }
})(window);