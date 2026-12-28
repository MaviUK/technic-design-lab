(() => {
 'use strict';
 const M=TechnicEditorModel,P=TechnicParts,C=TechnicConnections,q=s=>document.querySelector(s);
 const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const opt=(value,label)=>{const e=n('option',label);e.value=String(value);return e;};
 const hidden=(selector,hide)=>q(selector).classList.toggle('hidden',hide);
 let parts=[],selected=null,palettePart='32524',seq=0,undo=[],redo=[],renderer=null,opened=false,report=null,activeView='iso',previewPaint=new Map();
 const get=()=>parts.find(p=>p.id===selected);
 const id=()=>{let x;do{x='piece-'+(++seq);}while(parts.some(p=>p.id===x));return x;};
 const label=p=>P.byId[p.part].name;
 const defaultRGB={'technic-brick':'#9daeb2',plate:'#738993',tile:'#9daeb2',slope:'#9daeb2',beam:'#c9d0d0',axle:'#697d86','stopped-axle':'#697d86',pin:'#2788c3',bush:'#b7c0c2',gear:'#bfc9cc',frame:'#899ca0',wheel:'#8a9da2',tyre:'#27343a',shock:'#c5a347',rack:'#7f9499',link:'#9dacaf',ldraw:'#a5bbc0'};
 const rgb=p=>window.TechCloud?.editorColour(p.colour_key)?.rgb?('#'+window.TechCloud.editorColour(p.colour_key).rgb):defaultRGB[P.byId[p.part].kind];
 const colourName=k=>window.TechCloud?.editorColour(k)?.name||(k==='unspecified'?'Unspecified':'Colour '+k.slice(3));
 function colourVector(p){if(p.colour_key==='unspecified'&&previewPaint.has(p.id))return previewPaint.get(p.id);const hex=rgb(p);return /^#[0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255*.88+.06):[.55,.63,.65];}
 function colourOptions(el,part,key){
   const options=[opt('unspecified','Unspecified'),...(window.TechCloud?.editorColours(part)||[]).map(c=>opt('rb:'+c.colour_id,c.name))];
   if(!options.some(o=>o.value===key))options.push(opt(key,colourName(key)+' (saved)'));
   el.replaceChildren(...options);el.value=key;
 }
 function status(msg='',error=false){const e=q('#editor-message');e.textContent=msg;e.classList.toggle('error',error);}
 function safePaint(raw,items){const keep=new Set(items.map(p=>p.id)),out=new Map();if(!Array.isArray(raw)||raw.length>M.CAPACITY)return out;for(const entry of raw){if(!Array.isArray(entry)||entry.length!==2||!keep.has(entry[0])||!Array.isArray(entry[1])||entry[1].length!==3||!entry[1].every(v=>Number.isFinite(v)&&v>=0&&v<=1))continue;out.set(entry[0],entry[1].slice());}return out;}
 function historyState(){return {parts:M.copy(parts),selected,paint:[...previewPaint]};}
 function snapshot(){const s=M.snapshot(parts);if(s&&previewPaint.size)s.result.previewPaint=[...previewPaint];return s;}
 function setState(state){parts=M.validate(state.parts);previewPaint=safePaint(state.paint,parts);selected=parts.some(p=>p.id===state.selected)?state.selected:parts.at(-1)?.id||null;refresh();}
 function commit(next,sel=selected,paint=[...previewPaint]){const valid=M.validate(next);undo.push(historyState());if(undo.length>80)undo.shift();redo=[];setState({parts:valid,selected:sel,paint});}
 function update(p){commit(parts.map(old=>old.id===p.id?p:old),p.id);}
 function choose(id){selected=parts.some(p=>p.id===id)?id:null;refresh();}
 function action(fn){try{fn();status();}catch(e){status(e.message,true);}}
 function guarded(fn){return ()=>action(fn);}
 function thumb(def){
   // Original diagrammatic part thumbnails, not catalogue photographs.
   const area=n('span',null,'editor-part-thumb');
   if(def.kind==='beam'){
     const count=Math.min(8,def.holes),w=34,step=count>1?w/(count-1):0;
     area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="2" y="9" width="40" height="12" rx="6" fill="#607c80"/>'+Array.from({length:count},(_,i)=>'<circle cx="'+(5+i*step)+'" cy="15" r="'+Math.min(2.5,step*.36)+'" fill="#e9f0ee"/>').join('')+'</svg>';
   }else if(def.kind==='stud-pin')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="8" y="11" width="22" height="8" rx="3" fill="#358fc0"/><rect x="28" y="8" width="4" height="14" rx="2" fill="#226c94"/><rect x="32" y="11" width="7" height="8" rx="2" fill="#358fc0"/></svg>';
   else if(def.kind==='pin')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="7" y="11" width="30" height="8" rx="3" fill="#358fc0"/><rect x="19" y="8" width="6" height="14" rx="2" fill="#226c94"/></svg>';
   else if(def.kind==='stopped-axle')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="3" y="12" width="38" height="6" rx="1" fill="#53666e"/><rect x="3" y="9" width="3" height="12" fill="#53666e"/></svg>';
   else if(def.kind==='axle')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="3" y="12" width="38" height="6" rx="1" fill="#53666e"/><rect x="3" y="14" width="38" height="2" fill="#94a4a5"/></svg>';
   else if(def.kind==='panel'||def.kind==='curved-panel')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><path d="M3 10L31 5L41 13L13 20Z" fill="#a5b5b9"/><path d="M3 10V17L13 25L41 18V13L13 20Z" fill="#718689"/><circle cx="9" cy="17" r="1.7" fill="#eff3f2"/><circle cx="35" cy="16" r="1.7" fill="#eff3f2"/></svg>';
   else if(def.kind==='frame')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="3" y="4" width="38" height="22" rx="3" fill="#607c80"/><rect x="10" y="10" width="24" height="10" rx="1" fill="#eff3f2"/><circle cx="7" cy="7" r="1.8" fill="#eff3f2"/><circle cx="37" cy="23" r="1.8" fill="#eff3f2"/></svg>';
   else if(def.kind==='gear')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><circle cx="22" cy="15" r="10" fill="#718689" stroke="#526b70" stroke-width="5" stroke-dasharray="2 3"/><circle cx="22" cy="15" r="3" fill="#eff3f2"/></svg>';
   else if(def.kind==='wheel'||def.kind==='tyre')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><circle cx="22" cy="15" r="12" fill="'+(def.kind==='tyre'?'#24373c':'#718689')+'"/><circle cx="22" cy="15" r="'+(def.kind==='tyre'?8:3)+'" fill="#eff3f2"/></svg>';
   else if(def.kind==='shock')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><path d="M7 15h30M10 10l4 10 4-10 4 10 4-10 4 10 4-10" stroke="#a27e35" stroke-width="2" fill="none"/><circle cx="5" cy="15" r="4" fill="#718689"/><circle cx="39" cy="15" r="4" fill="#718689"/></svg>';
   else if(def.kind==='slope')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><path d="M5 23V7h15l19 14v2z" fill="#718689"/></svg>';
   else if(def.kind==='tile'||def.kind==='plate')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><path d="M5 15l25-6 9 5-25 7z" fill="#a5b5b9"/><path d="M5 15v5l9 6 25-7v-5l-25 7z" fill="#718689"/></svg>';
   else if(def.kind==='rack'||def.kind==='link')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="5" y="12" width="34" height="7" rx="2" fill="#718689"/><circle cx="6" cy="15" r="3" fill="#eff3f2"/><circle cx="38" cy="15" r="3" fill="#eff3f2"/></svg>';
   else area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><circle cx="22" cy="15" r="10" fill="#718689"/><path d="M20 8h4v5h5v4h-5v5h-4v-5h-5v-4h5z" fill="#e9f0ee"/></svg>';
   return area;
 }
 function palette(){
   const term=q('#editor-search').value.trim().toLowerCase(),kind=q('#editor-category').value,list=q('#editor-palette');
   const visible=[...M.placeable,...P.visualParts()].filter(d=>(!kind||kind===d.kind||kind==='axle'&&d.kind==='stopped-axle')&&[d.name,d.id,d.kind].join(' ').toLowerCase().includes(term));
   list.replaceChildren();
   for(const d of visible){const b=n('button',null,'editor-part');b.type='button';b.setAttribute('aria-pressed',String(palettePart===d.id));b.dataset.partId=d.id;const desc=n('span');desc.append(n('b',d.name),n('small',d.id+(d.geometryStatus==='preview'?' · Visual only':'')));b.append(thumb(d),desc);b.onclick=()=>{palettePart=d.id;palette();};list.append(b);}
   if(!visible.length)list.append(n('p','No modelled parts match.','note'));
   if(!visible.some(d=>d.id===palettePart))palettePart=visible[0]?.id||null;
   for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.partId===palettePart));
   const colour=q('#editor-add-colour'),prev=colour.value;colourOptions(colour,palettePart,'unspecified');
   if([...colour.options].some(o=>o.value===prev))colour.value=prev;
   q('#editor-add').disabled=!palettePart||parts.length>=M.CAPACITY;
 }
 function addPart(part,colour='unspecified'){
   if(parts.length>=M.CAPACITY)throw Error('Assembly limit: '+M.CAPACITY+' pieces.');
   // Add near but outside the current assembly; explicit snap or nudge controls place the piece.
   let pos=[0,0,0];
   if(parts.length){const b=M.bounds(parts),own=M.bounds([M.create('preview',part)]);pos=[Math.ceil((b.center[0]+b.size[0]/2+1-own.center[0]+own.size[0]/2)*2)/2,Math.round(b.center[1]*2)/2,Math.round(b.center[2]*2)/2];}
   const p=M.create(id(),part,pos,colour);commit([...parts,p],p.id);renderer?.fit();return p.id;
 }
 function example(){
   const sample=M.example(q('#editor-example-mode').value||'pin');
   commit(sample,sample[0].id,[]);renderer?.fit();
 }
 function restore(design){
   const restored=M.restore(design);if(!restored)return false;
   // Opening another saved design must not expose the former account's undo history.
   opened=true;undo=[];redo=[];setState({parts:restored,selected:restored[0].id,paint:design.result?.previewPaint});renderer?.fit();status('Saved 3D assembly opened.');return true;
 }
 function loadTechnique(raw,paint=[]){
   const sample=M.validate(raw);
   if(!sample.length)throw Error('Technique has no editable parts.');
   opened=true;commit(sample,sample[0].id,paint);renderer?.fit();
   status(previewPaint.size?'Car concept opened with preview-only paint. Catalogue colours are not assigned.':'Construction example loaded. Nominal checks do not certify physical fit.');
   return true;
 }
 function fillHoleSelect(el,p,prev){
   const placed=p?C.place(p):null,visual=placed?.def.kind==='ldraw';
   const ports=visual?[...placed.candidatePorts,...placed.candidateInterfaces]:(placed?.ports||[]);
   el.replaceChildren(...ports.map((port,i)=>opt(i,visual
     ?'Candidate '+(i+1)+' · '+(port.kind==='gear'?port.teeth+'T spur gear':
        port.kind==='axle'?'Axle shaft':port.kind==='pin'?(port.friction?'Friction pin':'Pin'):
        port.type==='cross'?'Cross bore':'Round bore')+' · '+port.sourcePrimitive
     :'Hole '+(i+1)+(placed.def.kind==='frame'?' · '+port.center.join(', ')+' / '+['X','Y','Z'][port.axis.findIndex(v=>v!==0)]:''))));
   if(prev!==''&&Number(prev)<ports.length)el.value=prev;
   return ports.length;
 }
 function snapFields(){
   const p=get(),target=parts.find(x=>x.id===q('#editor-target').value);
   const own=q('#editor-own-hole'),tgt=q('#editor-target-hole');
   const ownN=fillHoleSelect(own,p,own.value),targetN=fillHoleSelect(tgt,target,tgt.value);
   const a=p&&P.byId[p.part],b=target&&P.byId[target.part],isAxle=[a?.kind,b?.kind].some(k=>k==='axle'||k==='stopped-axle');
   const isGear=a?.kind==='gear'&&b?.kind==='gear',isTyre=[a?.kind,b?.kind].includes('tyre');
   const preview=[a?.geometryStatus,b?.geometryStatus].includes('preview');
   const compatibleTyre=isTyre&&((a?.kind==='tyre'&&b?.kind==='wheel'&&a.fits.includes(b.id))||(b?.kind==='tyre'&&a?.kind==='wheel'&&b.fits.includes(a.id)));
   const provisional=a?.kind==='ldraw'&&b?.geometryStatus==='nominal'&&ownN>0;
   const placed=provisional?C.place(p):null;
   const ownHint=provisional?[...placed.candidatePorts,...placed.candidateInterfaces][Number(own.value)]:null;
   const otherPort=provisional?C.place(target).ports[Number(tgt.value)]:null;
   const verdict=provisional?window.LDrawInterfaces.checkCandidatePair(ownHint,b,otherPort):null;
   const unsupported=provisional?!verdict?.possible:preview||(isTyre&&!compatibleTyre)||(!isTyre&&!isGear&&!ownN&&!targetN);
   hidden('#editor-own-hole-label',!ownN||isGear||isTyre);hidden('#editor-target-hole-label',!targetN||isGear||isTyre||provisional&&ownHint?.kind==='gear');
   hidden('#editor-offset-label',provisional||!isAxle||isTyre);hidden('#editor-side-label',!provisional&&(isAxle||isTyre));
   q('#editor-snap').disabled=!p||!target||unsupported;
   q('#editor-snap').textContent=provisional?'Align candidate interface':isGear?'Mesh gears':isTyre?'Fit tyre':'Align & snap';
   q('#editor-snap-note').textContent=a?.kind==='ldraw'&&!ownN?'No complete, supported Technic interface primitives detected for this model.':!target?'Add a nominal engineering part as a target.':provisional?(verdict.reason+(verdict.possible?' Connection, clearance and strength remain unverified.':'')):preview?'Select the LDraw piece to align its candidate with a nominal part; other previews remain manual only.':isGear?'Align gear pitches in the same plane. Tooth phase is not checked.':isTyre?(compatibleTyre?'Known compatible rim and tyre.':'Select a compatible rim or tyre.'):unsupported?'Choose a host with a hole.':ownN&&targetN?'Align two bores with clearance; add a shaft to connect them.':isAxle?'Align the axle with the selected bore.':[a?.kind,b?.kind].includes('stud-pin')?'Seat the half pin in the bore; choose its outward stud side.':'Seat a pin half a stud from the hole centre.';
 }
 function renderSelection(){
   const p=get();hidden('#editor-no-selection',!!p);hidden('#editor-selection',!p);
   q('#editor-selection-id').textContent=p?p.id:'None';q('#editor-piece-count').textContent=parts.length+' piece'+(parts.length===1?'':'s');q('#editor-list-count').textContent=parts.length;
   const list=q('#editor-piece-list');list.replaceChildren();
   for(const item of parts){const b=n('button',null,'ghost');b.setAttribute('aria-pressed',String(item.id===selected));b.dataset.instance=item.id;b.append(n('span',label(item)),n('small',item.id));b.onclick=()=>choose(item.id);list.append(b);}
   if(!parts.length)list.append(n('p','No pieces placed.','note'));
   if(!p)return;
   q('#editor-selection-name').textContent=label(p)+' · '+p.part+(P.byId[p.part].geometryStatus==='preview'?' · Visual only':'');
   const source=P.byId[p.part],hintLabel=q('#editor-hint-note');
   hintLabel.textContent=source.kind==='ldraw'?(source.candidatePorts.length+' bore centres and '+(source.candidateInterfaces||[]).length+' possible axle/pin/gear interfaces. These are unverified geometry clues.'):'';
   for(const [i,axis] of ['x','y','z'].entries()){const input=q('#editor-'+axis);input.value=p.position[i];input.step=source.kind==='ldraw'?'any':source.kind==='bush'?'.05':['plate','tile','slope','technic-brick'].includes(source.kind)?'.1':'.5';}
   colourOptions(q('#editor-selected-colour'),p.part,p.colour_key);
   const target=q('#editor-target'),old=target.value,candidates=parts.filter(i=>i.id!==p.id);
   target.replaceChildren(...candidates.map(i=>opt(i.id,i.id+' · '+label(i))));if(candidates.some(i=>i.id===old))target.value=old;
   snapFields();
 }
 function renderReport(){
   report=parts.length?C.validateAssembly(parts):null;
   const badge=q('#editor-badge'),content=q('#editor-report');
   badge.textContent=!report?'Empty assembly':report.ok?'Nominal checks passed':'Check connections';badge.className='badge'+(report?.ok?'':' warn');
   q('#editor-validation-count').textContent=report?report.mates.length+' connections · '+report.components.length+' groups · '+report.issues.length+' issues':'Add modelled pieces to validate.';
   content.replaceChildren();
   if(report?.ok)content.append(n('p','No issues detected by the nominal validator.'));
   else for(const i of report?.issues.slice(0,50)||[])content.append(n('p',i.message,'error'));
   for(const mate of report?.mates.filter(m=>m.type==='gear-pitch'||m.type==='rim-tyre')||[])content.append(n('p',mate.shaft+' / '+mate.host+(mate.type==='gear-pitch'?' · Pitch match ('+Number(mate.ratio.toFixed(3))+':1)':' · Compatible rim and tyre')));
   if(report?.issues.length>50)content.append(n('p','Plus '+(report.issues.length-50)+' additional issues.'));
   if(parts.some(p=>P.byId[p.part].kind==='ldraw')){
     const clearance=window.LDrawClearance.screen(parts);
     content.append(n('p','Visual clearance screening: '+clearance.potentialIntersections.length+
       ' potential overlaps across '+clearance.screenedPairs+' source-to-nominal pairs'+
       (clearance.skipped.length?' ('+clearance.skipped.length+' source meshes skipped)':'')+'.'));
     for(const hit of clearance.potentialIntersections.slice(0,12))
       content.append(n('p',hit.parts.join(' / ')+' · Possible geometric overlap; inspect manually.','error'));
     content.append(n('p',clearance.note,'note'));
   }
   const table=q('#editor-bom');table.replaceChildren();
   const signed=window.TechCloud?.editorSignedIn()||false;
   for(const item of M.bom(parts)){
     const tr=n('tr'),col=n('td'),sw=n('span',null,'editor-swatch');sw.style.backgroundColor=rgb({part:item.id,colour_key:item.colour_key});col.append(sw,document.createTextNode(colourName(item.colour_key)));
     const count=signed?window.TechCloud.editorQuantity(item.id,item.colour_key):null;
     tr.append(n('td',item.name+' · '+item.id),col,n('td',item.quantity),n('td',count==null?'—':count));if(count!=null&&count<item.quantity)tr.lastChild.className='error';table.append(tr);
   }
   if(!parts.length){const tr=n('tr'),td=n('td','No parts yet.');td.colSpan=4;tr.append(td);table.append(tr);}
   q('#editor-bom-note').textContent=signed?'Owned quantities are compared by exact recorded part and colour.':'Sign in to compare with your inventory.';
   q('#editor-cad-export').disabled=!parts.length||!window.TechnicCadBridge;q('#editor-bom-export').disabled=!parts.length;q('#editor-export').disabled=!parts.length;q('#editor-save').disabled=!parts.length;
 }
 function refresh(){
   q('#editor-undo').disabled=!undo.length;q('#editor-redo').disabled=!redo.length;q('#editor-add').disabled=!palettePart||parts.length>=M.CAPACITY;
   hidden('#editor-empty',parts.length>0);hidden('#editor-paint-note',previewPaint.size===0);renderSelection();renderReport();renderer?.setScene(parts,selected,colourVector);
 }
 function show(){
   if(!opened){opened=true;if(!parts.length&&!undo.length)example();}
   if(!renderer){try{renderer=TechnicRenderer.makeRenderer(q('#editor-canvas'),msg=>status(msg,true));renderer.setScene(parts,selected,colourVector);renderer.fit();if(renderer.mode==='software')q('#editor-render-mode').textContent='Software 3D';}catch(e){status(e.message,true);}}
   palette();refresh();renderer?.schedule();
 }
 function clearPrivate(){
   parts=[];previewPaint=new Map();selected=null;undo=[];redo=[];opened=true;status('Private assembly cleared from this browser session.');refresh();renderer?.fit();
 }
 function selectFromCatalogue(part){
   if(!M.placeable.some(p=>p.id===part))return;
   palettePart=part;q('#editor-search').value=part;q('#editor-category').value='';q('[data-tab="editor"]').click();palette();
   status('Choose a colour and add this part.');
 }
 async function addFromLDrawCatalogue(p){
   try{
     if(p?.ldraw_release!=='2026-11'||!p.ldraw_model_id)throw Error('No supported LDraw geometry for this part.');
     status('Loading LDraw geometry…');
     if(!P.byId[p.part_id]){
       const model=await window.LDrawPreview.get(p.ldraw_model_id);
       P.registerVisualPart({id:p.part_id,name:p.name,modelId:p.ldraw_model_id,model});
     }
     if(P.byId[p.part_id]?.kind!=='ldraw')throw Error('This part already has a nominal engineering model.');
     palettePart=p.part_id;q('#editor-search').value=p.part_id;q('#editor-category').value='';
     q('[data-tab="editor"]').click();palette();addPart(p.part_id);
     status('LDraw model added for visual layout only. Connections, collisions and stability are not verified.');
   }catch(e){status('Could not add visual model: '+e.message,true);}
 }
 async function hydrate(design){
   const sources=design?.result?.modelSources||[];
   if(!Array.isArray(sources)||sources.length>30)throw Error('Invalid saved visual-model list.');
   const used=new Set(design?.result?.placements?.map(p=>p.part)||[]);
   for(const entry of sources){
     if(!used.has(entry.id)||P.byId[entry.id])continue;
     const model=await window.LDrawPreview.get(entry.modelId);
     P.registerVisualPart({id:entry.id,name:entry.name,modelId:entry.modelId,model});
   }
 }
 q('#editor-search').oninput=palette;q('#editor-category').onchange=palette;
 q('#editor-add').onclick=guarded(()=>{if(palettePart)addPart(palettePart,q('#editor-add-colour').value);});
 q('#editor-new').onclick=guarded(()=>{if(parts.length)commit([],null);renderer?.fit();});
 q('#editor-example').onclick=guarded(example);
 q('#editor-undo').onclick=guarded(()=>{if(!undo.length)return;redo.push(historyState());setState(undo.pop());});
 q('#editor-redo').onclick=guarded(()=>{if(!redo.length)return;undo.push(historyState());setState(redo.pop());});
 for(const axis of ['x','y','z'])q('#editor-'+axis).onchange=()=>action(()=>{const p=get();if(!p)return;const pos=['x','y','z'].map(a=>{const v=q('#editor-'+a).value;if(!v.trim())throw Error('Enter all three coordinates.');return Number(v);});update(M.clean({...p,position:pos}));});
 for(const b of document.querySelectorAll('[data-nudge]'))b.onclick=guarded(()=>{const p=get(),[i,d]=b.dataset.nudge.split(',').map(Number);if(p)update(M.move(p,i,d));});
 for(const b of document.querySelectorAll('[data-rotate]'))b.onclick=guarded(()=>{const p=get();if(p)update(M.rotate(p,Number(b.dataset.rotate)));});
 q('#editor-selected-colour').onchange=()=>action(()=>{const p=get();if(p)update({...p,colour_key:q('#editor-selected-colour').value});});
 q('#editor-remove').onclick=guarded(()=>{if(get())commit(parts.filter(p=>p.id!==selected),null);});
 q('#editor-duplicate').onclick=guarded(()=>{const p=get();if(!p)return;const clone=M.clean({...p,id:id(),position:M.add(p.position,[0,1,0])});commit([...parts,clone],clone.id);renderer?.fit();});
 q('#editor-target').onchange=snapFields;
 q('#editor-snap').onclick=guarded(()=>{const p=get(),t=parts.find(x=>x.id===q('#editor-target').value);if(!p||!t)throw Error('Choose a target part.');update(M.snap(p,t,{selectedHole:Number(q('#editor-own-hole').value||0),targetHole:Number(q('#editor-target-hole').value||0),side:Number(q('#editor-side').value),axialOffset:Number(q('#editor-offset').value||0)}));});
 q('#editor-export').onclick=()=>{const s=snapshot();if(s)download('technic-assembly.json',JSON.stringify(s,null,2),'application/json');};
 q('#editor-cad-export').onclick=()=>{try{const B=window.TechnicCadBridge,p=B.exportModel(parts);if(!B.verifyRoundTrip(parts).unchanged)throw Error('CAD round-trip changed the nominal assembly.');download('technic-assembly.ldr',p.ldr,'text/plain');status('LDraw file exported. Colours unspecified; no assembly sequence certified.');}catch(e){status(e.message,true);}};
 let cadImportRevision=0;
 q('#editor-cad-import').onchange=async()=>{const ticket=++cadImportRevision;const input=q('#editor-cad-import'),file=input.files?.[0];input.value='';if(!file)return;try{if(!/\.ldr$/i.test(file.name)||file.size>4e6)throw Error('Choose a flat LDraw .ldr file up to 4 MB.');const before=JSON.stringify(historyState()),parsed=window.TechnicCadBridge.importModel(await file.text()),clean=M.validate(parsed.placements);if(ticket!==cadImportRevision)return;if(before!==JSON.stringify(historyState()))throw Error('Assembly changed while reading the file. Please import again.');if(!window.confirm('Replace the editor assembly with '+clean.length+' imported placements? Undo restores the previous model.'))return;loadTechnique(clean);status('Imported '+clean.length+' LDraw placements. Nominal checks rerun; no physical fit or sequence certification.');}catch(e){status(e.message,true);}};
 q('#editor-bom-export').onclick=()=>{const rows=M.bom(parts);const cell=v=>'"'+String(v).replace(/"/g,'""')+'"';download('technic-assembly-parts.csv','Part ID,Part,Colour,Colour key,Quantity\n'+rows.map(i=>[i.id,i.name,colourName(i.colour_key),i.colour_key,i.quantity].map(cell).join(',')).join('\n'),'text/csv');};
 for(const b of document.querySelectorAll('[data-editor-view]'))b.onclick=()=>{activeView=b.dataset.editorView;for(const item of document.querySelectorAll('[data-editor-view]'))item.setAttribute('aria-pressed',String(item===b));renderer?.view(activeView);};
 q('#editor-fit').onclick=()=>renderer?.fit();q('#editor-zoom-in').onclick=()=>renderer?.zoom(1.25);q('#editor-zoom-out').onclick=()=>renderer?.zoom(.8);
 const canvas=q('#editor-canvas');let pointers=new Map(),dragged=false;
 canvas.addEventListener('pointerdown',e=>{if(!renderer)return;canvas.setPointerCapture(e.pointerId);if(!pointers.size)dragged=false;else dragged=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===1||e.button===2});});
 canvas.addEventListener('pointermove',e=>{
   const prev=pointers.get(e.pointerId);if(!prev||!renderer)return;
   const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
   if(pointers.size===2){const other=[...pointers].find(([id])=>id!==e.pointerId)[1],old=Math.hypot(prev.x-other.x,prev.y-other.y),now=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(old>1&&now>1)renderer.zoom(now/old);renderer.pan(dx/2,dy/2);dragged=true;}
   else if(Math.abs(dx)+Math.abs(dy)>1||dragged){dragged=true;prev.pan?renderer.pan(dx,dy):renderer.orbit(dx,dy);}
   pointers.set(e.pointerId,{...prev,x:e.clientX,y:e.clientY});
 });
 canvas.addEventListener('pointerup',e=>{if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!dragged&&!pointers.size&&e.button===0)choose(renderer?.pick(e.clientX,e.clientY));});
 canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{e.preventDefault();renderer?.zoom(Math.exp(-Math.max(-150,Math.min(150,e.deltaY))*.003));},{passive:false});
 window.addEventListener('resize',()=>{if(!q('#editor').classList.contains('hidden'))renderer?.schedule();});
 window.TechnicEditor={show,snapshot,restore,loadTechnique,hydrate,addFromLDrawCatalogue,clearPrivate,selectFromCatalogue,cloudChange(){if(opened){palette();refresh();}}};
 q('#editor-model-count').textContent=M.placeable.length+' nominal/preview types + loaded LDraw models';palette();refresh();
})();

