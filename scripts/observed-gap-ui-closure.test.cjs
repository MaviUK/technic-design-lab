'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),worker='car-observed-gap-worker.js',evidence='car-observed-gap-replay.js';
function realm(){
 const sandbox={console,URL,TextEncoder,TextDecoder,performance,atob,btoa,setTimeout,clearTimeout,postMessage(){throw Error('Unexpected worker execution');}},loaded=[];
 sandbox.self=sandbox;const ctx=vm.createContext(sandbox),load=n=>vm.runInContext(read(n),ctx,{filename:n});
 sandbox.importScripts=(...names)=>{for(const n of names){A.match(n,/^[a-zA-Z0-9-]+\.js$/);A(!loaded.includes(n),'Duplicate '+n);loaded.push(n);load(n);}};
 return {sandbox,load,loaded};
}
const a=realm();a.load(worker);A.equal(typeof a.sandbox.onmessage,'function');A(a.sandbox.TechnicSelectedObservedGap.ready(),'worker must provide every stock route');
a.load(evidence);A.equal(typeof a.sandbox.TechnicObservedGapReplay.verifyRuntime,'function');
// Bind the exact prior source and base before a visible UI route can start.
const E=a.sandbox.TechnicObservedGapReplay,H=a.sandbox.TechnicAccessSHA256,hash=x=>H.hash(JSON.stringify(x)),scopeFlags={releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const p={placements:[{id:'seed'}]},target={x:1},source={side:{basis:'uploaded-photo',frame:1}},base={placements:[{id:'seed'}]},placementHash=hash(p.placements),prior={schema:'technic-selected-shallow-bent-corner-carrier-v1',candidate:p,summary:{inputHash:hash({target,source}),baseHash:hash(base.placements),ending:1,chapterCount:1,...scopeFlags},access:{candidateId:'seed',placements:p.placements,placementHash,report:{chapters:[['seed']]}},instructionEvidence:{candidateId:'seed',placementHash},...scopeFlags},job={target,source,base,parent:p,prior};
A(E.matchesSelectedPrior(job));
for(const edit of [j=>j.source.side.frame++,j=>j.target.x++,j=>j.base.placements[0].id='other',j=>j.prior.schema='unbound',j=>j.prior.summary.chapterCount++,j=>j.prior.instructionEvidence.placementHash='wrong',j=>j.prior.access.placements[0].id='forged',j=>j.prior.summary.physicalFitCertified=true]){const copy=JSON.parse(JSON.stringify(job));edit(copy);A(!E.matchesSelectedPrior(copy),'Unbound or forged selected prior matched');}
const b=realm(),html=read('index.html'),tags=[...html.matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]),selected=tags.filter(x=>a.loaded.includes(x)||x===evidence);
for(const n of selected)b.load(n);
A(b.sandbox.TechnicSelectedObservedGap.ready(),'actual page lost a native route');
A.equal(typeof b.sandbox.TechnicObservedGapReplay.verifyRuntime,'function');
A(tags.indexOf('car-selected-observed-gap.js')<tags.indexOf(evidence)&&tags.indexOf(evidence)<tags.indexOf('car-photo-ui.js'));
for(const id of ['car-large-body-observed-gap-start','car-large-body-observed-gap-status'])A.equal(html.split('id="'+id+'"').length,2,'Expected one control '+id);
const build=read('scripts/build.cjs');for(const n of [...a.loaded,worker,evidence])A(build.includes("'"+n+"'"),'Static deploy omits '+n);
const ui=read('car-photo-ui.js'),start=ui.indexOf('function startObservedGap(){'),end=ui.indexOf('if(largeBodyGapStart)largeBodyGapStart.onclick=startObservedGap;',start);
A(start>=0&&end>start);const actualFunction=ui.slice(start,end);
function harness(){
 const mock=Function(actualFunction+`
 const history=[],largeBodyHistory=history,largeBodyGapStart={disabled:false},largeBodyGapStatus={textContent:''},largeBodyResult={classList:{remove(){}}};
 let largeBodyJob={incumbent:{id:'seed'}},largeBodySelection={candidate:{id:'shallow'},schema:'shallow'},largeBodyWorker=null,largeBodyAuto=null,largeBodyStockActive=false,largeBodyStockMode=null,selectedIndex=-1,created=null,verified=0,withheld=0,allowed=true,controls=0;
 const root={Worker:class{constructor(url){this.url=url;created=this;}postMessage(input){this.input=input;}terminate(){this.dead=true;}}};
 const GapEvidence={canAttemptSelected(input,p){return allowed&&input.prior===largeBodySelection&&p===input.parent;},withheld(input,r){withheld++;if(r.access)throw Error('bad withheld');},verifyRuntime(input,r){verified++;if(!r.valid)throw Error('bad proof');}};
 function largeBodyControls(){controls++;}
 function selectLargeBody(i){selectedIndex=i;}
 return {start:startObservedGap,get worker(){return created;},get status(){return largeBodyGapStatus.textContent;},get active(){return largeBodyStockActive;},get history(){return history;},get index(){return selectedIndex;},get verified(){return verified;},get withheld(){return withheld;},disallow(){allowed=false;},cancel(){largeBodyWorker.terminate();largeBodyWorker=null;largeBodyStockActive=false;largeBodyStockMode=null;},replaceParent(){largeBodySelection={candidate:{id:'replacement'}};}};
 `)();return mock;
}
let h=harness();h.disallow();A.equal(h.start(),false);A.equal(h.worker,null);
h=harness();A(h.start());A(h.active);A.equal(h.worker.url,worker);A.equal(h.worker.input.parent.id,'shallow');A.equal(h.start(),false);
h.worker.onmessage({data:{type:'progress',message:'checking'}});A.equal(h.status,'checking');h.cancel();h.worker.onmessage({data:{type:'result',result:{candidate:{},valid:true}}});A.equal(h.history.length,0);A.equal(h.verified,0);
h=harness();A(h.start());h.replaceParent();h.worker.onmessage({data:{type:'result',result:{candidate:{},valid:true}}});A.equal(h.history.length,0);
h=harness();A(h.start());h.worker.onmessage({data:{type:'result',result:{candidate:null,summary:{reason:'withheld'}}}});A.equal(h.withheld,1);A.equal(h.history.length,0);A(!h.active);A(h.worker.dead);A.match(h.status,/Selected model retained/);
h=harness();A(h.start());h.worker.onmessage({data:{type:'result',result:{candidate:{},valid:false}}});A.equal(h.verified,1);A.equal(h.history.length,0);A(!h.active);
h=harness();A(h.start());const result={candidate:{},valid:true};h.worker.onmessage({data:{type:'result',result}});A.equal(h.verified,1);A.equal(h.history[0],result);A.equal(h.index,0);A(!h.active);A(h.worker.dead);
console.log('PASS exact observed-gap worker/page closure and seven simulated control-state checks, including cancellation, stale selection, withholding and mandatory proof before history. Full uploaded-photo UI remains separately gated.');
