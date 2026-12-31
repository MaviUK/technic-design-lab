/* Exact chapter-organised, offline diagram booklet for a replayed nominal
 * assembly. No remote assets, photos, scripts, hidden extra part count,
 * or claims of physical construction certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./car-candidate-access'):root.TechnicCandidateAccess,l?require('./car-instruction-illustrator'):root.TechnicInstructionIllustrator,l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./car-access-sha256'):root.TechnicAccessSHA256,l?require('./parts'):root.TechnicParts,l?require('./car-chapter-stock-cards'):root.TechnicChapterStockCards);if(l)module.exports=api;else root.TechnicInstructionBooklet=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Access,I,B,H,Parts,Cards){
'use strict';
const schema='technic-provisional-instruction-booklet-v1',maxHtmlBytes=48*1024*1024,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(v,m)=>{if(!v)throw Error(m);},escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const crcTable=Uint32Array.from({length:256},(_,i)=>{let x=i;for(let k=0;k<8;k++)x=(x&1)?0xedb88320^(x>>>1):x>>>1;return x>>>0;});
const word=n=>Uint8Array.of(n>>>24,n>>>16&255,n>>>8&255,n&255);
function join(arr){const n=arr.reduce((s,a)=>s+a.length,0),out=new Uint8Array(n);let i=0;for(const a of arr){out.set(a,i);i+=a.length;}return out;}
function chunk(name,data){const type=Uint8Array.from(name,c=>c.charCodeAt(0));let crc=0xffffffff;for(const a of [type,data])for(const x of a)crc=crcTable[(crc^x)&255]^(crc>>>8);return join([word(data.length),type,data,word((crc^0xffffffff)>>>0)]);}
/* Lossless research packaging: preserve every RGBA pixel. Select the
 * smaller of the legacy RGBA filter-0 PNG and adaptive PNG; opaque diagrams
 * can use the exact RGB format. No resolution or colour quantisation. */
function scanlineBytes(d,w,h,channels,adaptive){
 const stride=w*channels,raw=new Uint8Array(h*(stride+1)),counts=[0,0,0,0,0],row=new Uint8Array(stride),prev=new Uint8Array(stride),scratch=Array.from({length:5},()=>new Uint8Array(stride));
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<h;y++){
   for(let x=0;x<w;x++)for(let k=0;k<channels;k++)row[x*channels+k]=d[(y*w+x)*4+k];
   let score=Infinity,filter=0;
   for(let f=0;f<(adaptive?5:1);f++){
     let cost=0;const dest=scratch[f];for(let x=0;x<stride;x++){const a=x>=channels?row[x-channels]:0,b=prev[x],c=x>=channels?prev[x-channels]:0,p=f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c),v=(row[x]-p)&255;dest[x]=v;cost+=Math.min(v,256-v);}
     if(cost<score){score=cost;filter=f;}
   }
   const off=y*(stride+1);raw[off]=filter;raw.set(scratch[filter],off+1);counts[filter]++;prev.set(row);
 }
 return {raw,counts};
}
async function png(image,audit=null){
 const w=image?.width,h=image?.height,d=image?.data;
 assert(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=I.width&&h<=I.height&&(ArrayBuffer.isView(d)||Array.isArray(d))&&d.length===w*h*4,'Invalid exact diagram image.');
 assert(typeof CompressionStream==='function'&&typeof Response==='function','Local PNG compression unavailable.');
 async function encode(channels,adaptive){
   const {raw,counts}=scanlineBytes(d,w,h,channels,adaptive),stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate')),compressed=new Uint8Array(await new Response(stream).arrayBuffer()),colourType=channels===3?2:6,header=join([word(w),word(h),Uint8Array.of(8,colourType,0,0,0)]);
   return {bytes:join([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',header),chunk('IDAT',compressed),chunk('IEND',new Uint8Array(0))]),colourType,counts};
 }
 const opaque=d.every((v,i)=>i%4!==3||v===255),legacy=await encode(4,false),candidate=await encode(opaque?3:4,true),chosen=candidate.bytes.length<legacy.bytes.length?candidate:legacy;
 if(audit!==null){assert(typeof audit==='function','Invalid exact PNG audit callback.');audit(image,chosen.bytes,{legacyBytes:legacy.bytes.length,selectedBytes:chosen.bytes.length,colourType:chosen.colourType,filters:chosen.counts,candidateBytes:candidate.bytes.length,opaque});}
 return chosen.bytes;
}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
function plan(input,summary){
 const {design,access}=input??{},p=access?.report,raw=design?.placements,hash=raw&&H.hash(JSON.stringify(raw));
 assert(design&&Array.isArray(raw)&&raw.length&&access?.schema===Access.schema&&access.candidateId===design.id&&same(access.placements,raw)&&p?.status===Access.complete&&p.staticValid&&p.nativeMapped&&p.stats?.residualParts===0&&p.stats.removedParts===raw.length&&access.placementHash===hash&&p.designHash===hash&&access.physicalFitCertified===false&&access.independentCADAccepted===false&&p.physicalFitCertified===false,'Complete exact local access evidence required.');
 assert(summary?.schema===I.schema&&summary.candidateId===design.id&&summary.placementHash===hash&&summary.physicalFitCertified===false&&summary.independentCADAccepted===false,'Illustration identity changed.');
 assert(Array.isArray(p.chapters)&&p.chapters.length&&Array.isArray(p.steps)&&p.steps.length&&Array.isArray(summary.operations)&&summary.operations.length&&summary.operations.length<=raw.length*4,'Empty or excessive chapter sequence.');
 const byId=new Map(raw.map(x=>[x.id,x]));assert(byId.size===raw.length,'Duplicate design parts.');
 const flat=p.chapters.flat();assert(flat.length===raw.length&&new Set(flat).size===flat.length&&flat.every(id=>byId.has(id))&&same(flat,p.steps.flatMap(s=>s.placementIds)),'Chapter placement order changed.');
 assert(access.chaptersLdr===B.exportModel(raw,{steps:p.chapters}).ldr&&same(B.parseLdr(access.chaptersLdr).inventory,p.nativeInventory),'Native chapter or inventory changed.');
 let ci=0,offset=0,manifestIndex=0;const chapters=p.chapters.map((ids,i)=>({number:i+1,ids,inventory:B.exportModel(ids.map(id=>byId.get(id))).inventory,operations:[]}));
 function visit(steps,ancestors,expected,chapter){
  const seen=[];
  for(const [i,step] of steps.entries()){
   const path=[...ancestors,i+1],key=path.join('.'),ids=step.placementIds;
   assert(step.number===i+1&&step.physicalFitCertified===false&&Array.isArray(ids)&&ids.length&&new Set(ids).size===ids.length&&ids.every(id=>byId.has(id)&&!seen.includes(id))&&path.length<=4,'Operation membership changed.');
   if(!ancestors.length){
    chapter=chapters[ci];assert(chapter&&same(chapter.ids.slice(offset,offset+ids.length),ids),'Operation split across chapter boundary.');offset+=ids.length;
   }
   if(step.internalSteps)visit(step.internalSteps,path,ids,chapter);
   seen.push(...ids);
   const row={key,label:(ancestors.length?'Subassembly ':'Vehicle operation ')+key+(step.internalSteps?' · attach preassembled group':''),scope:ancestors.length?'subassembly':'vehicle',addedCount:ids.length,seatedCount:seen.length,conditional:step.conditional??null,hasInternal:!!step.internalSteps};
   assert(same(summary.operations[manifestIndex++],row),'Illustration operation manifest changed.');
   const checkpoint=!ancestors.length&&offset===chapter.ids.length;
   chapter.operations.push({row,step,prefix:seen.slice(),checkpoint,inventory:B.exportModel(ids.map(id=>byId.get(id))).inventory});
   if(checkpoint){ci++;offset=0;}
  }
  assert(seen.length===expected.length&&new Set(seen).size===expected.length&&expected.every(id=>seen.includes(id)),'Operation family incomplete.');
 }
 visit(p.steps,[],flat,null);
 assert(ci===chapters.length&&offset===0&&manifestIndex===summary.operations.length&&chapters.every(c=>c.operations.length&&c.operations.filter(o=>o.checkpoint).length===1&&c.operations.at(-1).checkpoint),'Chapter or internal sequence incomplete.');
 return {candidateId:design.id,placementHash:hash,byId,chapters,nativeInventory:p.nativeInventory,total:raw.length,operations:manifestIndex};
}
function checkRender(r,entry,book,design){
 const {row,step,prefix,checkpoint,inventory}=entry,ids=step.placementIds;
 assert(r?.schema===I.schema&&r.candidateId===book.candidateId&&r.placementHash===book.placementHash&&r.physicalFitCertified===false&&r.independentCADAccepted===false&&same(r.operation,row)&&same(r.addedIds,ids)&&same(r.prefixIds,prefix)&&same(r.inventory,inventory)&&r.insertionDirectionLabel===step.insertionDirectionLabel&&r.travelStuds===step.travelStuds&&same(r.temporarySupportMayBeRequired,step.temporarySupportMayBeRequired)&&same(r.incompleteShaftSeats,step.incompleteShaftSeats),'Rendered operation identity, membership or path changed.');
 const seats=I.attachmentSeats(step,prefix,new Set(ids),book.byId,design.ground??0),attachment=new Set(ids);for(const s of seats){attachment.add(s.shaft);attachment.add(s.host);}
 assert(same(r.attachmentSeats,seats)&&same(r.attachmentPartIds,prefix.filter(id=>attachment.has(id))), 'Attachment evidence changed.');
 assert(r.views?.length===(checkpoint?4:2)&&r.views.every(v=>typeof v.label==='string'&&v.image?.width===I.width&&v.image?.height===I.height&&v.image?.data?.length===I.width*I.height*4),'Exact diagram count or dimensions changed.');
 assert(r.views[checkpoint?2:0].visibleNewPixels>0,'Added component not visible.');
 const focus=r.views.slice(checkpoint?2:0),n=ids.length,hostCount=attachment.size-n;
 for(const [i,v] of focus.entries()){
   const q=v.illustrationCamera,hosts=i?hostCount:0;
   const x=v.cutaway;if(x)assert(i===1&&seats.length>0&&q?.visibleAddedCount<q?.addedCount&&x.schema==='technic-seated-source-xray-v1'&&x.drawnAtExactSeatedPosition===true&&x.poseChanged===false&&x.physicalFitCertified===false&&same(x.rankingResolution,[I.width,I.height])&&Number.isInteger(x.occludedPixelCount)&&x.occludedPixelCount>0&&Number.isInteger(x.displayedNewPixels)&&x.displayedNewPixels>=x.occludedPixelCount&&x.displayedNewPixels<=I.width*I.height&&Number.isInteger(x.displayedAddedCount)&&x.displayedAddedCount>=0&&x.displayedAddedCount<=n&&v.label.includes('X-ray of hidden seated geometry'),'Seated X-ray overlay evidence changed.');else assert(!v.label.includes('X-ray of hidden seated geometry'),'Seated X-ray label lacks evidence.');
   assert(q&&q.physicalFitCertified===false&&typeof q.cameraId==='string'&&v.label.endsWith(' · '+q.cameraId)&&q.addedCount===n&&q.hostCount===hosts&&same(q.rankingResolution,[I.width/2,I.height/2])&&Number.isInteger(q.visibleAddedCount)&&q.visibleAddedCount>=0&&q.visibleAddedCount<=n&&Number.isInteger(q.visibleHostCount)&&q.visibleHostCount>=0&&q.visibleHostCount<=hosts&&[q.minimumAddedVisibilityPermille,q.minimumHostVisibilityPermille].every(x=>Number.isInteger(x)&&x>=0&&x<=1000)&&Number.isInteger(q.separatedSeatPairs)&&q.separatedSeatPairs>=0&&(i&&seats.length?Number.isInteger(q.approachProjectionPermille)&&q.approachProjectionPermille>=650&&q.approachProjectionPermille<=1001:q.approachProjectionPermille===null),'Local diagram camera visibility evidence changed.');
 }

 return r;
}
// Bounded extra diagrams target operations that actually contain an earlier
// nominal mate. Do not inflate the entire offline booklet with duplicate
// images or invent an approach for the first unsupported part.
function approachSelection(book,design,max=16){
 assert(Number.isInteger(max)&&max>=0&&max<=16,'Invalid approach diagram budget.');
 const rows=book.chapters.flatMap(c=>c.operations).flatMap((e,i)=>{
   const seats=I.attachmentSeats(e.step,e.prefix,new Set(e.step.placementIds),book.byId,design.ground??0),p=I.approachPlan(e.step,seats);
   if(!p||!(e.row.hasInternal||e.step.temporarySupportMayBeRequired||e.row.addedCount>1||seats.length>1))return [];
   return [{entry:e,index:i,rank:[e.row.hasInternal?1:0,e.step.temporarySupportMayBeRequired?1:0,e.row.addedCount,seats.length]}];
 });
 rows.sort((a,b)=>{for(let i=0;i<a.rank.length;i++)if(a.rank[i]!==b.rank[i])return b.rank[i]-a.rank[i];return a.index-b.index;});
 return rows.slice(0,max).map(r=>r.entry.row.key);
}
function checkApproachRender(r,entry,book,input){
 const {design,reference}=input,{step,prefix,row}=entry,ids=step.placementIds,seats=I.attachmentSeats(step,prefix,new Set(ids),book.byId,design.ground??0),p=I.approachPlan(step,seats),attachment=new Set(ids);
 for(const s of seats){attachment.add(s.shaft);attachment.add(s.host);}
 assert(p&&r?.schema===I.approachSchema&&r.candidateId===book.candidateId&&r.placementHash===book.placementHash&&r.operationKey===row.key&&same(r.addedIds,ids)&&same(r.attachmentPartIds,prefix.filter(id=>attachment.has(id)))&&same(r.plan,p)&&r.physicalFitCertified===false&&r.independentCADAccepted===false&&r.sourceContinuousMotionAccepted===false,'Nominal approach witness or placement identity changed.');
 const f=r.frame,c=reference?.views?.find(x=>x.id===f?.cameraId),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 assert(c&&same(f.u,c.u)&&same(f.v,c.v)&&same(f.n,c.n)&&[f.scale,f.ox,f.oy].every(Number.isFinite)&&f.scale>0,'Approach shared camera changed.');
 const projection=Math.hypot(dot(p.direction,f.u),dot(p.direction,f.v)),display=Math.floor(p.illustrationOffsetStuds*projection*f.scale*2);
 assert(Math.floor(projection*1000)>=650&&r.displayPixels===display&&display>=4,'Nominal approach is not visibly projected.');
 assert(r.views?.length===2&&r.views.every((v,i)=>v.label===(i?'B · final seated position — ':'A · nominal approach position — ')+f.cameraId&&v.image?.width===I.width&&v.image?.height===I.height&&v.image?.data?.length===I.width*I.height*4),'Approach pair frame or pixels changed.');
 for(const v of r.views){assert(!v.cutaway&&!v.label.includes('X-ray of hidden seated geometry'),'Approach pair cannot present a seated cutaway.');const q=v.illustrationCamera;assert(q?.physicalFitCertified===false&&q.cameraId===f.cameraId&&q.addedCount===ids.length&&q.hostCount===attachment.size-ids.length&&same(q.rankingResolution,[I.width/2,I.height/2])&&q.approachProjectionPermille===Math.floor(projection*1000)&&Number.isInteger(q.visibleAddedCount)&&q.visibleAddedCount>=0&&q.visibleAddedCount<=q.addedCount&&Number.isInteger(q.visibleHostCount)&&q.visibleHostCount>=0&&q.visibleHostCount<=q.hostCount&&[q.minimumAddedVisibilityPermille,q.minimumHostVisibilityPermille].every(n=>Number.isInteger(n)&&n>=0&&n<=1000),'Approach visibility identity changed.');}
 assert(r.views[0].visibleNewPixels>0&&r.views[0].illustrationCamera.visibleAddedCount>0,'No visible approaching part.');
 return r;
}
const css=':root{font:16px system-ui,sans-serif;color:#162435;background:#fff}body{max-width:960px;padding:24px;margin:auto}h1{font-size:2rem}h2{border-bottom:2px solid #30465b;padding-bottom:8px}h3{margin:0 0 7px}.notice{border:2px solid #7f5e21;background:#fff9ed;padding:14px;border-radius:6px}nav a{display:inline-block;padding:5px 9px;color:#193f68}section{margin-top:38px}.operation{border:1px solid #bdc8d0;margin:14px 0;padding:12px;border-radius:6px;break-inside:avoid;page-break-inside:avoid}.sub{border-left:5px solid #54718a}.figures{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}figure{margin:0}img{width:100%;height:auto;display:block;border:1px solid #dbe1e6}figcaption{font-size:.83rem;color:#46515e;margin:4px 0}.parts{color:#243e51;font-weight:600}.meta{color:#4d5966;font-size:.85rem}.checkpoint{border-top:3px solid #47637a;padding-top:8px}.stock-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.stock-part{border:1px solid #bdc8d0;padding:10px;border-radius:6px;break-inside:avoid;page-break-inside:avoid}.stock-part h3{font-size:1rem;margin:0 0 7px}.stock-part .figures{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.stock-part figcaption{font-size:.72rem}footer{margin-top:32px;font-size:.85rem;color:#4d5966}code{overflow-wrap:anywhere}.chapter-stock-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:10px 0 18px}.chapter-stock{display:grid;grid-template-columns:1fr auto;gap:4px;padding:7px;border:1px solid #b9c5cc;border-radius:5px;text-decoration:none;color:inherit;break-inside:avoid;page-break-inside:avoid;align-items:start}.chapter-stock img{grid-column:1/-1;max-height:72px;object-fit:contain;border:0}.chapter-stock-name{grid-column:1/-1;font-size:.78rem;font-weight:600;line-height:1.1;overflow-wrap:anywhere}.chapter-stock-id{font-size:.72rem;color:#46515e;overflow-wrap:anywhere}.chapter-stock-count{font-size:.85rem}.chapter-stock-heading{margin:15px 0 4px}.chapter-stock-instructions{font-size:.85rem;color:#4d5966;margin:4px 0}@media(max-width:560px){.chapter-stock-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.stock-grid{grid-template-columns:repeat(2,minmax(0,1fr))}body{padding:12px}.figures{grid-template-columns:1fr}}@media print{body{max-width:none;margin:0;padding:0;font-size:10.5pt}nav{display:none}section{break-before:page;page-break-before:always}.operation{break-inside:avoid;page-break-inside:avoid;margin:7px 0;padding:8px}figure{break-inside:avoid}h2,h3{break-after:avoid}img{max-height:63mm;object-fit:contain}.notice{background:white}.chapter-stock-cards{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.chapter-stock img{max-height:17mm}.chapter-stock{padding:4px}a{color:inherit}header{break-after:page}}';
const stockKey=p=>p.modelId+'|'+p.colour,stockId=p=>'stock-'+encodeURIComponent(p.modelId)+'-'+encodeURIComponent(p.colour),inventoryText=(rows,link=false)=>rows.map(p=>(link?'<a href="#'+escape(stockId(p))+'">'+escape(p.modelId)+'</a>':escape(p.modelId))+' × '+p.quantity).join(' · ');
async function create(input,session,{progress=()=>{},cancelled=()=>false,maxBytes=maxHtmlBytes,includePartGallery=false,includeChapterStockCards=false,includeApproachDiagrams=false,imageAudit=null}={}){
 assert(Number.isSafeInteger(maxBytes)&&maxBytes>0&&maxBytes<=maxHtmlBytes,'Invalid booklet size budget.');
 assert(imageAudit===null||typeof imageAudit==='function','Invalid image audit hook.');
 assert(typeof session?.render==='function'&&typeof session?.renderFocused==='function','Exact local illustration session required.');
 assert(!includeChapterStockCards||includePartGallery&&!!Cards,'Chapter stock cards require the verified native stock gallery.');
 const book=plan(input,session.summary),pieces=[],encoder=new TextEncoder(),stockPreviews=new Map(),chapterStock=includeChapterStockCards?Cards.inventory(input.design,input.access):null;const requestedApproaches=includeApproachDiagrams?approachSelection(book,input.design):[],approachSet=new Set(requestedApproaches),renderedApproaches=[],skippedApproaches=[];if(includeApproachDiagrams)assert(typeof session.renderApproach==='function','Exact nominal approach illustration session required.');let bytes=0,done=0,diagrams=0,inventoryDiagrams=0,chapterStockCards=0;
 function add(s){bytes+=encoder.encode(s).length;assert(bytes<=maxBytes,'Offline booklet exceeds the local size budget; no incomplete file was exported.');pieces.push(s);}
 function stop(){assert(!cancelled(),'Booklet generation cancelled; no incomplete file was exported.');}
 stop();
 add('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>Provisional vehicle construction guide</title><style>'+css+'</style></head><body><header><h1>Provisional vehicle construction guide</h1><p>'+book.total+' mapped parts · '+book.chapters.length+' chapters · '+book.operations+' illustrated operations</p><div class="notice"><strong>CAD-derived provisional guide — not physically verified.</strong><p>Follow operations in order. Build nested subassemblies separately before their attachment operation. The modelled paths do not establish real mould clearances, hand/tool access, stability, strength, or movement. Amber marks added geometry, not part colour. Blue rings identify nominal seats and arrows show the modelled approach, not measured travel. Labelled X-ray views highlight hidden seated geometry; these are not ordinary visible surfaces or physical clearance.</p></div><h2>Complete native parts inventory</h2><p class="parts">'+inventoryText(book.nativeInventory,includePartGallery)+'</p><p class="meta">Part IDs are native LDraw references. Part colour and real availability are not certified.</p><nav aria-label="Chapter navigation">'+book.chapters.map(c=>'<a href="#chapter-'+c.number+'">Chapter '+c.number+'</a>').join('')+'</nav></header>');
 if(includePartGallery){
   assert(typeof session.renderStock==='function','Exact stock illustration session required.');
   const exact=B.exportModel(input.design.placements).records,byNative=new Map();for(const r of exact){const key=stockKey(r);if(!byNative.has(key))byNative.set(key,r);}
   assert(byNative.size===book.nativeInventory.length,'Exact native stock inventory changed.');
   add('<section class="stock-gallery"><h2>Illustrated part identification</h2><p>Match the native part IDs and shapes below. The two views show one recorded part orientation; images are individually fitted and not to a common scale. Colour is unspecified, not a confirmed part colour. Select an ID in the guide to locate its stock entry.</p><div class="stock-grid">');
   for(const p of book.nativeInventory){
     stop();const first=byNative.get(stockKey(p)),r=session.renderStock(p.modelId,p.colour);
     assert(r?.schema==='technic-provisional-stock-preview-v1'&&r.candidateId===book.candidateId&&r.placementHash===book.placementHash&&r.modelId===p.modelId&&r.colour===p.colour&&first&&r.part===first.part&&r.representativeId===first.id&&r.name===Parts.byId[String(first.part)]?.name&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=200&&r.physicalFitCertified===false&&r.independentCADAccepted===false&&Array.isArray(r.views)&&r.views.length===2&&r.views.every((v,i)=>v.label===(i?'Example orientation — rear-right':'Example orientation — front-left')&&v.image?.width===I.width/2&&v.image?.height===I.height/2&&v.image.data?.length===I.width*I.height&&v.image.data.some((x,j)=>j%4!==3&&x!==[237,240,243][j%4])),'Exact native stock illustration identity or shape changed.');
     add('<article class="stock-part" id="'+escape(stockId(p))+'"><h3>'+escape(r.name)+'</h3><p class="parts">'+escape(p.modelId)+' × '+p.quantity+'</p><div class="figures">');
     for(const v of r.views){stop();const encoded=await png(v.image,imageAudit),encoded64=base64(encoded);if(chapterStock&&!stockPreviews.has(stockId(p)))stockPreviews.set(stockId(p),{nameHtml:escape(r.name),image:encoded64});add('<figure><img alt="'+escape(r.name+' — '+v.label)+'" src="data:image/png;base64,'+encoded64+'"><figcaption>'+escape(v.label.replace('Example orientation — ',''))+'</figcaption></figure>');inventoryDiagrams++;}
     add('</div></article>');
   }add('</div></section>');
   assert(inventoryDiagrams===book.nativeInventory.length*2,'Native stock illustration coverage incomplete.');
 }
 for(const c of book.chapters){
  stop();add('<section id="chapter-'+c.number+'"><h2>Chapter '+c.number+' of '+book.chapters.length+'</h2><p>'+c.ids.length+' unique new parts. Nested subassembly parts are counted only once.</p>'+(chapterStock?'':'<p class="parts">'+inventoryText(c.inventory,includePartGallery)+'</p>'));
  if(chapterStock){const p=chapterStock[c.number-1];assert(p.number===c.number&&same(p.parts,c.inventory),'Chapter-specific count changed.');add('<h3 class="chapter-stock-heading">Prepare these parts</h3><p class="chapter-stock-instructions">Native shape and quantity for this chapter; select any part to see its full identification entry. Colours and physical fit remain unverified.</p>'+Cards.section(p,stockPreviews));chapterStockCards+=p.parts.length;}
  for(const entry of c.operations){
   stop();const {row,step,checkpoint}=entry;{const r=checkRender(checkpoint?session.render(row.key):session.renderFocused(row.key),entry,book,input.design);
   add('<article class="operation'+(row.scope==='subassembly'?' sub':'')+'" id="operation-'+row.key+'"><h3>'+escape(row.label)+'</h3><p class="parts">'+(row.hasInternal?'Attach these preassembled parts (already counted): ':'Add: ')+inventoryText(r.inventory,includePartGallery)+'</p><p>Modelled approach: '+escape(r.insertionDirectionLabel)+' · '+escape(r.travelStuds)+' studs nominal travel.</p>');
   if(r.temporarySupportMayBeRequired||r.incompleteShaftSeats?.length||row.conditional)add('<p class="meta">'+[r.temporarySupportMayBeRequired?'Temporary support may be required.':'',r.incompleteShaftSeats?.length?r.incompleteShaftSeats.length+' shaft seats remain incomplete.':'',row.conditional?escape(row.conditional):''].filter(Boolean).join(' ')+'</p>');
   const focus=checkpoint?r.views.slice(2):r.views;add('<div class="figures">');
   for(const v of focus){stop();const encoded=await png(v.image,imageAudit),q=v.illustrationCamera,notes=[];if(q.visibleAddedCount<q.addedCount)notes.push(q.visibleAddedCount+' of '+q.addedCount+' new components clearly distinguishable without overlay');if(v.cutaway)notes.push('X-ray highlights '+v.cutaway.displayedAddedCount+' of '+q.addedCount+' individually distinguishable added components in their exact seated positions; hosts are not physically transparent');if(q.visibleHostCount<q.hostCount)notes.push(q.visibleHostCount+' of '+q.hostCount+' attachment hosts clearly distinguishable');add('<figure><img alt="'+escape(v.label)+'" src="data:image/png;base64,'+base64(encoded)+'"><figcaption>'+escape(v.label)+(notes.length?' — '+escape(notes.join('; '))+'. Some geometry is obscured.':'')+'</figcaption></figure>');diagrams++;}
   add('</div>');
   if(approachSet.has(row.key)){
     stop();const a=session.renderApproach(row.key);
     if(a){checkApproachRender(a,entry,book,input);renderedApproaches.push(row.key);add('<div class="approach-pair" data-operation="'+escape(row.key)+'"><h4>Nominal approach and seated position</h4><p class="meta">Same camera and scale. A shows a '+escape(a.plan.illustrationOffsetStuds)+'-stud partial offset opposite the modelled insertion direction; B shows the final seated source geometry. Orange ring: approaching point. Blue ring: final nominal seat. No independently verified source path or physical fit.</p><div class="figures">');for(const v of a.views){stop();const encoded=await png(v.image,imageAudit),q=v.illustrationCamera,pending=[];if(q.visibleAddedCount<q.addedCount)pending.push('some new geometry obscured');if(q.visibleHostCount<q.hostCount)pending.push('some hosts obscured');add('<figure><img alt="'+escape(v.label)+'" src="data:image/png;base64,'+base64(encoded)+'"><figcaption>'+escape(v.label)+(pending.length?' — '+escape(pending.join('; ')):'')+'</figcaption></figure>');diagrams++;}add('</div></div>');}
     else skippedApproaches.push(row.key);
   }
   if(checkpoint){add('<div class="checkpoint"><h3>Chapter checkpoint — assembled vehicle</h3><div class="figures">');for(const v of r.views.slice(0,2)){stop();const encoded=await png(v.image,imageAudit);add('<figure><img alt="'+escape(v.label)+'" src="data:image/png;base64,'+base64(encoded)+'"><figcaption>'+escape(v.label)+'</figcaption></figure>');diagrams++;}add('</div></div>');}
   add('</article>');}
   progress({done:++done,total:book.operations,chapter:c.number,chapters:book.chapters.length}); 
  }add('</section>');
 }
 stop();assert(done===book.operations&&diagrams===done*2+book.chapters.length*2+renderedApproaches.length*2&&renderedApproaches.length+skippedApproaches.length===requestedApproaches.length&&new Set(renderedApproaches.concat(skippedApproaches)).size===requestedApproaches.length,'Booklet coverage incomplete.');
 add('<footer>Candidate <code>'+escape(book.candidateId)+'</code><br>Exact placement SHA-256: <code>'+book.placementHash+'</code><br>Generated from checked native LDraw source geometry and a replayed nominal assembly sequence. Not an independently verified physical instruction manual.</footer></body></html>');
 const html=pieces.join('');assert(encoder.encode(html).length===bytes,'Offline booklet byte count changed.');
 const stockCardProof=chapterStock?Cards.verify(html,input.design,input.access):null;if(stockCardProof)assert(stockCardProof.chapterStockCards===chapterStockCards&&stockCardProof.chapterStockSections===book.chapters.length,'Chapter stock card proof changed.');
 return {schema,candidateId:book.candidateId,placementHash:book.placementHash,parts:book.total,chapters:book.chapters.length,operations:done,diagrams,inventoryDiagrams,inventoryStockEntries:includePartGallery?book.nativeInventory.length:0,...(includeApproachDiagrams?{approachRequested:requestedApproaches,approachPairs:renderedApproaches,approachSkipped:skippedApproaches,approachDiagrams:renderedApproaches.length*2}:{}),...(stockCardProof??{}),bytes,html,physicalFitCertified:false,independentCADAccepted:false};
}
return Object.freeze({schema,maxHtmlBytes,plan,checkRender,approachSelection,checkApproachRender,scanlineBytes,png,create});
});
