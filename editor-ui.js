(() => {
 'use strict';
 const M=TechnicEditorModel,P=TechnicParts,C=TechnicConnections,q=s=>document.querySelector(s);
 const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const opt=(value,label)=>{const e=n('option',label);e.value=String(value);return e;};
 const hidden=(selector,hide)=>q(selector).classList.toggle('hidden',hide);
 let parts=[],selected=null,palettePart='32524',seq=0,undo=[],redo=[],renderer=null,opened=false,report=null,activeView='iso';
 const get=()=>parts.find(p=>p.id===selected);
 const id=()=>{let x;do{x='piece-'+(++seq);}while(parts.some(p=>p.id===x));return x;};
 const label=p=>P.byId[p.part].name;
 const defaultRGB={beam:'#c9d0d0',axle:'#697d86',pin:'#2788c3',bush:'#b7c0c2'};
 const rgb=p=>window.TechCloud?.editorColour(p.colour_key)?.rgb?('#'+window.TechCloud.editorColour(p.colour_key).rgb):defaultRGB[P.byId[p.part].kind];
 const colourName=k=>window.TechCloud?.editorColour(k)?.name||(k==='unspecified'?'Unspecified':'Colour '+k.slice(3));
 function colourVector(p){const hex=rgb(p);return /^#[0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255*.88+.06):[.55,.63,.65];}
 function colourOptions(el,part,key){
   const options=[opt('unspecified','Unspecified'),...(window.TechCloud?.editorColours(part)||[]).map(c=>opt('rb:'+c.colour_id,c.name))];
   if(!options.some(o=>o.value===key))options.push(opt(key,colourName(key)+' (saved)'));
   el.replaceChildren(...options);el.value=key;
 }
 function status(msg='',error=false){const e=q('#editor-message');e.textContent=msg;e.classList.toggle('error',error);}
 function historyState(){return {parts:M.copy(parts),selected};}
 function setState(state){parts=M.validate(state.parts);selected=parts.some(p=>p.id===state.selected)?state.selected:parts.at(-1)?.id||null;refresh();}
 function commit(next,sel=selected){const valid=M.validate(next);undo.push(historyState());if(undo.length>80)undo.shift();redo=[];setState({parts:valid,selected:sel});}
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
   }else if(def.kind==='pin')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="7" y="11" width="30" height="8" rx="3" fill="#358fc0"/><rect x="19" y="8" width="6" height="14" rx="2" fill="#226c94"/></svg>';
   else if(def.kind==='axle')area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><rect x="3" y="12" width="38" height="6" rx="1" fill="#53666e"/><rect x="3" y="14" width="38" height="2" fill="#94a4a5"/></svg>';
   else area.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><circle cx="22" cy="15" r="10" fill="#718689"/><path d="M20 8h4v5h5v4h-5v5h-4v-5h-5v-4h5z" fill="#e9f0ee"/></svg>';
   return area;
 }
 function palette(){
   const term=q('#editor-search').value.trim().toLowerCase(),kind=q('#editor-category').value,list=q('#editor-palette');
   const visible=M.nominal.filter(d=>(!kind||kind===d.kind)&&[d.name,d.id,d.kind].join(' ').toLowerCase().includes(term));
   list.replaceChildren();
   for(const d of visible){const b=n('button',null,'editor-part');b.type='button';b.setAttribute('aria-pressed',String(palettePart===d.id));b.dataset.partId=d.id;const desc=n('span');desc.append(n('b',d.name),n('small',d.id));b.append(thumb(d),desc);b.onclick=()=>{palettePart=d.id;palette();};list.append(b);}
   if(!visible.length)list.append(n('p','No modelled parts match.','note'));
   if(!visible.some(d=>d.id===palettePart))palettePart=visible[0]?.id||null;
   for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.partId===palettePart));
   const colour=q('#editor-add-colour'),prev=colour.value;colourOptions(colour,palettePart,'unspecified');
   if([...colour.options].some(o=>o.value===prev))colour.value=prev;
   q('#editor-add').disabled=!palettePart||parts.length>=M.MAX;
 }
 function addPart(part,colour='unspecified'){
   if(parts.length>=M.MAX)throw Error('Assembly limit: '+M.MAX+' pieces.');
   // Add near but outside the current assembly; explicit snap or nudge controls place the piece.
   let pos=[0,0,0];
   if(parts.length){const b=M.bounds(parts);pos=[Math.round((b.center[0]+b.size[0]/2+1.5)*2)/2,Math.round(b.center[1]*2)/2,Math.round(b.center[2]*2)/2];}
   const p=M.create(id(),part,pos,colour);commit([...parts,p],p.id);renderer?.fit();return p.id;
 }
 function example(){
   const data=C.beamCoupon({beam:'32524',pin:'2780',index:0,offset:0,secondPin:true});
   const sample=data.placements.map(p=>M.clean({...p,colour_key:'unspecified'}));
   commit(sample,sample[0].id);renderer?.fit();
 }
 function restore(design){
   const restored=M.restore(design);if(!restored)return false;
   // Opening another saved design must not expose the former account's undo history.
   opened=true;undo=[];redo=[];setState({parts:restored,selected:restored[0].id});renderer?.fit();status('Saved 3D assembly opened.');return true;
 }
 function fillHoleSelect(el,p,prev){
   const count=p?C.place(p).ports.length:0;
   el.replaceChildren(...Array.from({length:count},(_,i)=>opt(i,'Hole '+(i+1))));
   if(prev!==''&&Number(prev)<count)el.value=prev;
   return count;
 }
 function snapFields(){
   const p=get(),target=parts.find(x=>x.id===q('#editor-target').value);
   const own=q('#editor-own-hole'),tgt=q('#editor-target-hole');
   const ownN=fillHoleSelect(own,p,own.value),targetN=fillHoleSelect(tgt,target,tgt.value);
   hidden('#editor-own-hole-label',!ownN);hidden('#editor-target-hole-label',!targetN);
   const a=p&&P.byId[p.part],b=target&&P.byId[target.part],isAxle=[a?.kind,b?.kind].includes('axle'),twoRods=!ownN&&!targetN;
   hidden('#editor-offset-label',!isAxle);hidden('#editor-side-label',isAxle);
   q('#editor-snap').disabled=!p||!target||twoRods;
   q('#editor-snap-note').textContent=!target?'Add another piece to align it.':twoRods?'Choose a host with a hole.':ownN&&targetN?'Stack two holes one stud apart. Add a shaft to connect them.':isAxle?'Align the axle with the selected bore.':'Seat a pin half a stud from the hole centre.';
 }
 function renderSelection(){
   const p=get();hidden('#editor-no-selection',!!p);hidden('#editor-selection',!p);
   q('#editor-selection-id').textContent=p?p.id:'None';q('#editor-piece-count').textContent=parts.length+' piece'+(parts.length===1?'':'s');q('#editor-list-count').textContent=parts.length;
   const list=q('#editor-piece-list');list.replaceChildren();
   for(const item of parts){const b=n('button',null,'ghost');b.setAttribute('aria-pressed',String(item.id===selected));b.dataset.instance=item.id;b.append(n('span',label(item)),n('small',item.id));b.onclick=()=>choose(item.id);list.append(b);}
   if(!parts.length)list.append(n('p','No pieces placed.','note'));
   if(!p)return;
   q('#editor-selection-name').textContent=label(p)+' · '+p.part;
   for(const [i,axis] of ['x','y','z'].entries())q('#editor-'+axis).value=p.position[i];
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
   if(report?.issues.length>50)content.append(n('p','Plus '+(report.issues.length-50)+' additional issues.'));
   const table=q('#editor-bom');table.replaceChildren();
   const signed=window.TechCloud?.editorSignedIn()||false;
   for(const item of M.bom(parts)){
     const tr=n('tr'),col=n('td'),sw=n('span',null,'editor-swatch');sw.style.backgroundColor=rgb({part:item.id,colour_key:item.colour_key});col.append(sw,document.createTextNode(colourName(item.colour_key)));
     const count=signed?window.TechCloud.editorQuantity(item.id,item.colour_key):null;
     tr.append(n('td',item.name+' · '+item.id),col,n('td',item.quantity),n('td',count==null?'—':count));if(count!=null&&count<item.quantity)tr.lastChild.className='error';table.append(tr);
   }
   if(!parts.length){const tr=n('tr'),td=n('td','No parts yet.');td.colSpan=4;tr.append(td);table.append(tr);}
   q('#editor-bom-note').textContent=signed?'Owned quantities are compared by exact recorded part and colour.':'Sign in to compare with your inventory.';
   q('#editor-bom-export').disabled=!parts.length;q('#editor-export').disabled=!parts.length;q('#editor-save').disabled=!parts.length;
 }
 function refresh(){
   q('#editor-undo').disabled=!undo.length;q('#editor-redo').disabled=!redo.length;q('#editor-add').disabled=!palettePart||parts.length>=M.MAX;
   hidden('#editor-empty',parts.length>0);renderSelection();renderReport();renderer?.setScene(parts,selected,colourVector);
 }
 function show(){
   if(!opened){opened=true;if(!parts.length&&!undo.length)example();}
   if(!renderer){try{renderer=TechnicRenderer.makeRenderer(q('#editor-canvas'),msg=>status(msg,true));renderer.setScene(parts,selected,colourVector);renderer.fit();if(renderer.mode==='software')q('#editor-render-mode').textContent='Software 3D';}catch(e){status(e.message,true);}}
   palette();refresh();renderer?.schedule();
 }
 function clearPrivate(){
   parts=[];selected=null;undo=[];redo=[];opened=true;status('Private assembly cleared from this browser session.');refresh();renderer?.fit();
 }
 function selectFromCatalogue(part){
   if(!M.nominal.some(p=>p.id===part))return;
   palettePart=part;q('#editor-search').value=part;q('#editor-category').value='';q('[data-tab="editor"]').click();palette();
   status('Choose a colour and add this part.');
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
 q('#editor-export').onclick=()=>{const s=M.snapshot(parts);if(s)download('technic-assembly.json',JSON.stringify(s,null,2),'application/json');};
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
 window.TechnicEditor={show,snapshot:()=>M.snapshot(parts),restore,clearPrivate,selectFromCatalogue,cloudChange(){if(opened){palette();refresh();}}};
 palette();refresh();
})();
