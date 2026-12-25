/* Local worksheet editor, mounted beside the captured gearbox report. */
(function(root){
 'use strict';
 const API=root.TechnicBearingPhysicalCalibration;
 if(!API)return;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 function create(container,{apply,download,say}){
   let input=null,fields=null,dirty=false;
   const field=(parent,label,opts={})=>{
     const wrap=el('label',null,'field'),n=el(opts.options?'select':opts.textarea?'textarea':'input');
     if(opts.options){for(const [v,t] of opts.options){const o=el('option',t);o.value=v;n.append(o);}}
     else if(opts.textarea)n.maxLength=500;
     else{n.type=opts.type||'text';if(n.type==='number'){n.min=String(opts.min??.1);n.max=String(opts.max??10);n.step='any';n.inputMode='decimal';n.placeholder='—';}else n.maxLength=100;}
     if(opts.type==='checkbox')n.checked=!!opts.value;else n.value=opts.value??'';
     wrap.append(el('span',label),n);parent.append(wrap);return n;
   };
   const grid=p=>{const g=el('div',null,'image-form-grid');p.append(g);return g;};
   const slots=(p,label,values)=>{const g=grid(p);return values.map((v,i)=>field(g,label+' '+(i+1)+' (mm)',{type:'number',value:v}));};
   const str=n=>String(n.value??'').trim(),num=n=>str(n)===''?null:Number(n.value),nums=a=>a.map(num);
   const detail=(p,title,note,open=false)=>{const n=el('details',null,'physical-measure-group');n.open=open;n.append(el('summary',title),el('p',note,'note'));p.append(n);return n;};
   function read(){
     const c=fields.calliper,g=fields.pinGauges;
     return {placements:input.placements,date:str(fields.date),calliper:{description:str(c.description),resolutionMm:num(c.resolutionMm),accuracyMm:num(c.accuracyMm),zeroChecked:c.zeroChecked.checked},
       pinGauges:{description:str(g.description),toleranceMm:num(g.toleranceMm),sizesChecked:g.sizesChecked.checked},
       pairs:Object.fromEntries(Object.entries(fields.pairs).map(([key,p])=>[key,{axleSpecimen:str(p.axleSpecimen),bearingSpecimen:str(p.bearingSpecimen),matchesVariantAndPort:p.matchesVariantAndPort.checked,
         axleWidthMm:nums(p.axleWidthMm),boreGoMm:nums(p.boreGoMm),boreNoGoMm:nums(p.boreNoGoMm),rotation:str(p.rotation),gentleLooseUnpowered:p.gentleLooseUnpowered.checked,notes:str(p.notes)}]))};
   }
   function set(raw,worksheet=null){
     container.replaceChildren();container.hidden=true;input=null;fields=null;dirty=false;
     if(!raw)return;
     let data,m;
     try{data=worksheet?API.importWorksheet(worksheet):API.blank(raw);m=API.model(raw);}catch(e){return;}
     input=data;container.hidden=false;
     const main=detail(container,'Physical axle and bearing measurements','Optional: measure identified loose pieces, not a loaded or powered gearbox. Each row is tied to the captured digital mate, but does not verify its installed parts.');
     main.open=!!worksheet;const form=el('fieldset',null,'bearing-measure-form');main.append(form);
     const notice=el('p',worksheet?'Attached entries loaded.':'Blank worksheet — no observations entered.','note');form.append(notice);
     const g=grid(form),date=field(g,'Measurement date',{type:'date',value:data.date}),c=data.calliper,pg=data.pinGauges;
     const calliper={description:field(g,'External calliper / micrometer identity',{value:c.description}),
       resolutionMm:field(g,'Display resolution (mm)',{type:'number',min:.001,max:1,value:c.resolutionMm}),
       accuracyMm:field(g,'Stated accuracy ± (mm)',{type:'number',min:.001,max:1,value:c.accuracyMm}),
       zeroChecked:field(g,'External instrument zero checked',{type:'checkbox',value:c.zeroChecked})};
     const gauges=grid(form),pinGauges={description:field(gauges,'Smooth calibrated pin gauge set / identity',{value:pg.description}),
       toleranceMm:field(gauges,'Stated pin-size tolerance ± (mm)',{type:'number',min:.001,max:1,value:pg.toleranceMm}),
       sizesChecked:field(gauges,'Gauge sizes and stated tolerance checked',{type:'checkbox',value:pg.sizesChecked})};
     form.append(el('p','For each repeat, gently reposition the external instrument and record the largest opposite-tip width along the identified bearing contact region. Use smooth, clean, calibrated pin gauges: GO passes through the whole loose bore without force, NO-GO does not. Do not force a gauge or axle; leave uncertain readings blank.','note'));
     const pairs={};
     for(const p of m.mates){
       const v=data.pairs[p.key],n=detail(form,p.shaftId+' → '+p.hostId+' · '+p.axlePartId+' / '+p.bearingPartId+' · hole '+(p.portIndex+1),'Measure a loose specimen of each exact part variant and the identified hole; note wear, mould marks and the measured contact region. Three independent repetitions; entries may be left blank.');
       const q=grid(n);
       pairs[p.key]={axleSpecimen:field(q,'Axle specimen ID / marking',{value:v.axleSpecimen}),bearingSpecimen:field(q,'Bearing specimen ID / marking',{value:v.bearingSpecimen}),
         matchesVariantAndPort:field(n,'I identified the referenced part variants and hole',{type:'checkbox',value:v.matchesVariantAndPort}),
         axleWidthMm:slots(n,'Maximum axle width',v.axleWidthMm),boreGoMm:slots(n,'GO gauge diameter',v.boreGoMm),boreNoGoMm:slots(n,'NO-GO gauge diameter',v.boreNoGoMm),
         gentleLooseUnpowered:field(n,'Loose pair, gentle unpowered hand test',{type:'checkbox',value:v.gentleLooseUnpowered}),
         rotation:field(n,'Hand rotation observation',{value:v.rotation,options:[['not-attempted','Not attempted'],['free-one-turn','One complete turn without observed binding'],['binding-observed','Binding observed — stopped'],['incomplete','Incomplete']]}),
         notes:field(n,'Specimen condition and observations',{textarea:true,value:v.notes})};
     }
     const actions=el('div',null,'actions'),attach=el('button','Calculate and attach readings','button'),save=el('button','Download bearing worksheet','ghost');attach.type=save.type='button';actions.append(attach,save);form.append(actions);
     fields={form,date,calliper,pinGauges,pairs};
     form.oninput=form.onchange=()=>{dirty=true;notice.textContent='Unattached edits. Calculate and attach before exporting the verification report.';};
     attach.onclick=()=>{if(form.disabled)return;try{const payload=API.report(read());if(apply(payload)){dirty=false;input=payload.input;notice.textContent='Readings attached to this captured report. No physical approval.';}}catch(e){say('Cannot attach bearing readings: '+e.message,true);}};
     save.onclick=()=>{if(form.disabled)return;try{download(API.report(read()),'technic-bearing-measurement-worksheet.json');say('Downloaded validated bearing worksheet; attach it separately to include it in the verification report.');}catch(e){say('Cannot download bearing worksheet: '+e.message,true);}};
   }
   return {set,busy:b=>{if(fields)fields.form.disabled=b;},dirty:()=>dirty};
 }
 root.TechnicBearingPhysicalUI=Object.freeze({create});
})(window);
