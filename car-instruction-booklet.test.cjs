/* Actual exact source 190-part fixture. Complete sequence, all diagrams,
 * PNG bytes, chapter membership, HTML scope, tamper/cancel/size withholding. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Z=require('node:zlib'),vm=require('node:vm'),B=require('./cad-bridge'),N=require('./car-nine-view-evaluation'),R=require('./cad-native-raster'),V=require('./car-fixed-view-visuals'),Access=require('./car-candidate-access'),I=require('./car-instruction-illustrator'),Book=require('./car-instruction-booklet'),Assets=require('./car-browser-native-assets'),F=require('./scripts/cad-fixed-frame.cjs'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xedb88320:c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const v of b)c=(c>>>8)^table[(c^v)&255];return (c^0xffffffff)>>>0;}
function decode(bytes){
 const buf=Buffer.from(bytes);A.deepEqual([...buf.subarray(0,8)],[137,80,78,71,13,10,26,10]);let offset=8,width=0,height=0,channels=0,colourType=null,ended=false,packed=[];
 while(offset<buf.length){A(offset+12<=buf.length);const n=buf.readUInt32BE(offset),name=buf.toString('ascii',offset+4,offset+8),p0=offset+8,p1=p0+n;A(p1+4<=buf.length);A.equal(buf.readUInt32BE(p1),crc(buf.subarray(offset+4,p1)));if(name==='IHDR'){A.equal(offset,8);A.equal(n,13);width=buf.readUInt32BE(p0);height=buf.readUInt32BE(p0+4);colourType=buf[p0+9];A.equal(buf[p0+8],8);A([2,6].includes(colourType));A.deepEqual([...buf.subarray(p0+10,p0+13)],[0,0,0]);channels=colourType===2?3:4;}else if(name==='IDAT'){A(width>0&&!ended);packed.push(buf.subarray(p0,p1));}else if(name==='IEND'){A.equal(n,0);A.equal(p1+4,buf.length);ended=true;}else A.fail('Unexpected PNG chunk '+name);offset=p1+4;}
 A(ended&&width>0&&height>0&&width<=I.width&&height<=I.height&&packed.length);const stride=width*channels,raw=Z.inflateSync(Buffer.concat(packed)),pixels=Buffer.alloc(width*height*channels),filters=[0,0,0,0,0];A.equal(raw.length,(stride+1)*height);
 for(let y=0;y<height;y++){const start=y*(stride+1),f=raw[start];A(f>=0&&f<=4);filters[f]++;for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?pixels[i-channels]:0,b=y?pixels[i-stride]:0,c=y&&x>=channels?pixels[i-stride-channels]:0,t=a+b-c,da=Math.abs(t-a),db=Math.abs(t-b),dc=Math.abs(t-c);const predictor=f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):da<=db&&da<=dc?a:db<=dc?b:c;pixels[i]=(raw[start+1+x]+predictor)&255;}}
 const rgba=Buffer.alloc(width*height*4);for(let i=0;i<width*height;i++){rgba[i*4]=pixels[i*channels];rgba[i*4+1]=pixels[i*channels+1];rgba[i*4+2]=pixels[i*channels+2];rgba[i*4+3]=channels===4?pixels[i*4+3]:255;}
 return {width,height,colourType,filters,rgba};
}
function auditImage(image,bytes,d){
 const v=decode(bytes);A.equal(v.width,image.width);A.equal(v.height,image.height);A.equal(Buffer.compare(v.rgba,Buffer.from(image.data)),0,'Encoded RGBA changed');A.equal(v.colourType,d.colourType);A.deepEqual(v.filters,d.filters);A.equal(d.selectedBytes,bytes.length);A.equal(d.selectedBytes,Math.min(d.legacyBytes,d.candidateBytes));if(v.colourType===2)A(d.opaque);return v;
}
(async()=>{
 const opaque={width:2,height:1,data:Uint8Array.of(1,2,3,255,4,5,6,255)},transparent={width:2,height:2,data:Uint8Array.of(7,8,9,128,25,26,27,0,7,8,9,255,25,26,27,64)};
 for(const image of [opaque,transparent]){const p=await Book.png(image,auditImage),q=decode(p);A.equal(q.width,image.width);A.equal(q.height,image.height);A.deepEqual(q.rgba,Buffer.from(image.data));if(image===transparent)A.equal(q.colourType,6);const corrupt=Buffer.from(p);corrupt[29]^=1;A.throws(()=>decode(corrupt));}
 const frozen=require('./scripts/fixtures/access-projected-coupe-synthetic.json'),removed=new Set(frozen.removedIds),placements=[...frozen.parent.filter(p=>!removed.has(p.id)),...frozen.added],design={id:'original-coupe-190',ground:0,placements};
 const prepared=Bench.syntheticPrepared(fixture('coupe').target),reference=F.pack(prepared),meshes=await Assets.load(async url=>new Response(fs.readFileSync(url))),source=R.createRasters(prepared,meshes).raster(placements),visuals=V.pack(prepared.frames,source,source),access=await Access.review(design);A.equal(access.report.status,Access.complete);
 const input={design,access,reference,visuals},session=await I.prepare(input,meshes),book=Book.plan(input,session.summary);
 A.equal(book.total,190);A.equal(book.operations,session.summary.operations.length);A.equal(book.chapters.length,access.report.chapters.length);A.deepEqual(book.chapters.flatMap(c=>c.ids),access.report.chapters.flat());A.equal(book.chapters.flatMap(c=>c.operations).filter(x=>x.checkpoint).length,book.chapters.length);
 const x=book.chapters.flatMap(c=>c.operations).find(x=>!x.checkpoint),ordinary=session.render(x.row.key),focused=session.renderFocused(x.row.key);A.deepEqual(focused.views,ordinary.views.slice(2));A.deepEqual(Book.checkRender(focused,x,book,design),focused);
 const bad=structuredClone(session.summary);bad.operations[0].addedCount++;A.throws(()=>Book.plan(input,bad),/manifest/);
 const tampered=structuredClone(input);tampered.access.report.chapters[0].pop();A.throws(()=>Book.plan(tampered,session.summary),/Chapter placement order/);
 const r=structuredClone(focused);r.addedIds[0]='forged';A.throws(()=>Book.checkRender(r,x,book,design),/membership/);
 const masked=structuredClone(focused);masked.views[0].image.width--;A.throws(()=>Book.checkRender(masked,x,book,design),/dimensions/);
 const forgedCamera=structuredClone(focused);forgedCamera.views[0].illustrationCamera.visibleAddedCount=forgedCamera.views[0].illustrationCamera.addedCount+1;A.throws(()=>Book.checkRender(forgedCamera,x,book,design),/camera visibility/);
 await A.rejects(Book.create(input,session,{maxBytes:100}),/size budget/);
 await A.rejects(Book.create(input,session,{cancelled:()=>true}),/cancelled/);
 let calls=0,audited=0;const result=await Book.create(input,session,{imageAudit:(image,bytes,d)=>{auditImage(image,bytes,d);audited++;},progress:progress=>{calls++;A.equal(progress.done,calls);if(calls%24===0||calls===progress.total)console.log('BOOKLET_PROGRESS '+JSON.stringify(progress));}});
 A.equal(result.parts,190);A.equal(result.chapters,book.chapters.length);A.equal(result.operations,book.operations);A.equal(result.diagrams,result.operations*2+result.chapters*2);A.equal(calls,result.operations);A.equal(audited,result.diagrams);A.equal(result.bytes,Buffer.byteLength(result.html));A.equal(result.physicalFitCertified,false);A.equal(result.independentCADAccepted,false);
 A.equal((result.html.match(/<section id="chapter-/g)||[]).length,result.chapters);A.equal((result.html.match(/<article class="operation/g)||[]).length,result.operations);A.equal((result.html.match(/data:image\/png;base64,/g)||[]).length,result.diagrams);
 A(result.html.includes('CAD-derived provisional guide — not physically verified')&&result.html.includes(access.placementHash)&&result.html.includes("default-src 'none'")&&!/<script\b|https?:\/\//i.test(result.html));
 const first=result.html.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)"/);A(first);const v=decode(Buffer.from(first[1],'base64'));A.equal(v.width,I.width);A.equal(v.height,I.height);A.equal(v.rgba.length,v.height*v.width*4);

 // Verify the actual isolated browser worker returns the same complete
 // guide, not just synthetic main-thread UI transport data.
 const ctx=vm.createContext({console,crypto:require('node:crypto').webcrypto,Response,Blob,CompressionStream,DecompressionStream,TextDecoder,TextEncoder,btoa,atob,structuredClone,setTimeout,clearTimeout,fetch:async url=>{A.match(url,/^cad-native-bundles\/(?:manifest\.json|source-\d\d\.json\.gz)$/);fetched.push(url);return new Response(fs.readFileSync(url));}}),messages=[],fetched=[];
 ctx.self=ctx;ctx.postMessage=m=>messages.push(m);ctx.importScripts=(...names)=>names.forEach(n=>vm.runInContext(fs.readFileSync(P.join(__dirname,n),'utf8'),ctx,{filename:n}));
 vm.runInContext(fs.readFileSync('car-instruction-booklet-worker.js','utf8'),ctx);ctx.input=JSON.stringify(input);await vm.runInContext("self.onmessage({data:{type:'create',input:JSON.parse(input)}})",ctx);
 const reply=messages.at(-1);A.equal(reply.type,'result',reply.message);A.equal(reply.result.html,result.html);A.equal(reply.result.bytes,result.bytes);A.equal(reply.result.placementHash,result.placementHash);A.equal(reply.result.operations,result.operations);A.deepEqual(fetched,['cad-native-bundles/manifest.json',...require('./cad-native-bundles/manifest.json').chunks.map(c=>'cad-native-bundles/'+c.file)]);A(messages.some(m=>m.type==='progress'&&m.done===result.operations));
 console.log('BOOKLET_ACTUAL_WORKER '+JSON.stringify({parts:reply.result.parts,operations:reply.result.operations,diagrams:reply.result.diagrams,bytes:reply.result.bytes,exactHtml:true,physicalFitCertified:false}));
 if(process.argv[2]){fs.mkdirSync(process.argv[2],{recursive:true});fs.writeFileSync(P.join(process.argv[2],'original-provisional-vehicle-guide.html'),result.html);const {html,...summary}=result;fs.writeFileSync(P.join(process.argv[2],'booklet-report.json'),JSON.stringify(summary));}
 console.log('BOOKLET_COMPLETE '+JSON.stringify({parts:result.parts,chapters:result.chapters,operations:result.operations,diagrams:result.diagrams,bytes:result.bytes,physicalFitCertified:false,independentCADAccepted:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
