/* v0.62 Original large-scale upper contour modules, constructed from
 * existing straight liftarms and open Technic frames. Optional supported
 * flat panel mode. No glazing or physical build claims. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork);
 if(local)module.exports=api;else root.TechnicCarUpper=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body){
 'use strict';
 const BASE_MAX=250,EPS=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],copy=o=>JSON.parse(JSON.stringify(o)),round=n=>Math.round(n*100)/100;
 const beamIds={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},widths=[15,13,11,9,7,5];
 const frames={5:{part:'64179',height:7,along:Y},7:{part:'64179',height:5,along:X},11:{part:'39794',height:7,along:X}};
 const scope='Original connected upper-body contour skeleton from existing liftarms and open frames. Bonnet/boot/roof are suggested structural regions, not recognised panels; windscreen positioning is a silhouette-based guide only. Nominal sampled envelopes, seated pins and static tyre reservations only; no glazing, smooth moulded body, hinge, strength, physical fit, assembly sequence or moving clearance certification.';
 const median=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)];};
 function regions(layout){
   const s=layout.target.stations,L=layout.dimensions.lengthStuds,front=layout.source.frontEnd;
   const range=(a,b)=>s.filter(v=>v.x>=Math.ceil(a)&&v.x<=Math.floor(b));
   let left=median(range(L*.06,L*.25).map(t=>t.top)),right=median(range(L*.75,L*.94).map(t=>t.top));
   const interior=range(L*.25,L*.75),peak=interior.slice().sort((a,b)=>b.top-a.top||Math.abs(a.x-L/2)-Math.abs(b.x-L/2))[0],high=peak.top;
   function assess(l,r){
     const rise=high-Math.max(l,r),threshold=Math.max(l,r)+Math.max(1,rise*.55);let a=peak.x,b=peak.x;
     while(a>1&&s[a-1].top>=threshold)a--;
     while(b<L-1&&s[b+1].top>=threshold)b++;
     return {a,b,distinct:rise>=Math.max(2,high*.15)&&b-a>=5&&a>=5&&b<=L-5};
   }

   // Research opt-in: the band and transition come from separately registered
   // observed window cues, never from candidate or independent holdout geometry.
   const r=layout.researchCabinReference;
   if(r?.schema==='technic-research-source-cabin-reference-v1'&&r.status==='estimated-source-corroborated'&&Number.isInteger(r.cabinStart)&&Number.isInteger(r.cabinEnd)&&r.cabinStart>=5&&r.cabinEnd<=L-5&&r.cabinEnd-r.cabinStart>=6&&r.transitions?.length===2){
     const a=r.cabinStart,b=r.cabinEnd,ld=range(L*.06,Math.max(L*.09,a-3)),rd=range(Math.min(L*.91,b+3),L*.94);
     const lh=ld.length?median(ld.map(t=>t.top)):left,rh=rd.length?median(rd.map(t=>t.top)):right,tr=r.transitions.find(t=>t.role==='windscreen'),g=layout.mount.groundPlaneStuds;
     if(tr&&[lh,rh,tr.halfWidthStuds,...tr.foot,...tr.crest].every(Number.isFinite)&&high-Math.max(lh,rh)>=1.5){
       return {bands:[{role:front==='right'?'boot':'bonnet',start:1,end:a-1},{role:'cabin',start:a,end:b},{role:front==='right'?'bonnet':'boot',start:b+1,end:L-1}],distinctCabin:true,method:'registered four-source window cue architecture (research estimate)',reference:{leftDeckTopStuds:round(lh),rightDeckTopStuds:round(rh),centralPeakStuds:round(high),cabinStart:a,cabinEnd:b},windscreen:{status:'estimated-guide',basis:'Observed end window cue projected to fixed estimated hull; not measured glass.',frontEnd:front,lowerStation:Math.round(tr.foot[0]),upperStation:Math.round(tr.crest[0]),lower:[tr.foot[0],round(tr.foot[1]+g)],upper:[tr.crest[0],round(tr.crest[1]+g)],halfWidthStuds:tr.halfWidthStuds,actualPart:false},researchSourceCue:true};
     }
   }

   let q=assess(left,right),basis='standard end-deck medians';
   // Fastbacks can slope through much of the conventional rear-quarter
   // deck band. Use the outer shoulder only when it demonstrably falls
   // away from the roof. Keep the same minimum roof rise and span gates.
   if(!q.distinct){
     const outerLeft=median(range(L*.06,L*.20).map(t=>t.top)),outerRight=median(range(L*.80,L*.94).map(t=>t.top)),
       l=left-outerLeft>=.35?outerLeft:left,r=right-outerRight>=.35?outerRight:right,alternative=assess(l,r);
     if(alternative.distinct&&(l!==left||r!==right)){left=l;right=r;q=alternative;basis='outer-shoulder fallback for a sloping deck';}
   }
   let {a,b,distinct}=q;
   if(!distinct){a=Math.max(5,Math.round(L*.31));b=Math.min(L-5,Math.round(L*.69));}
   // Reserve a small transition gap. The three bands are deterministic
   // suggestions; no parser claims to recognise a bonnet or a window.
   const leftRole=front==='right'?'boot':'bonnet',rightRole=front==='right'?'bonnet':'boot';
   const bands=[{role:leftRole,start:1,end:a-1},{role:'cabin',start:a,end:b},{role:rightRole,start:b+1,end:L-1}];
   let windscreen=null;
   if(distinct){
     const dir=front==='right'?1:-1,end=front==='right'?b:a,level=front==='right'?right:left;
     let foot=end;while(foot+dir>=1&&foot+dir<=L-1&&s[foot].top>level+(high-level)*.2&&Math.abs(foot-end)<Math.max(3,Math.ceil(L*.18)))foot+=dir;
     if(foot!==end&&s[end].top-s[foot].top>=1){
       const railHalf=(layout.dimensions.railWidthStuds-1)/2,z=Math.min(railHalf,s[foot].planWidth/2-.5,s[end].planWidth/2-.5);
       if(z>0)windscreen={status:'estimated-guide',basis:'Rise from end-deck silhouette into suggested cabin; width limited to rail span, not measured glass.',frontEnd:front,lowerStation:foot,upperStation:end,lower:[foot,round(s[foot].top+layout.mount.groundPlaneStuds)],upper:[end,round(s[end].top+layout.mount.groundPlaneStuds)],halfWidthStuds:round(z),actualPart:false};
     }
   }
   return {bands,distinctCabin:distinct,method:distinct?(basis==='standard end-deck medians'?'raised central contour compared with end-deck heights':'raised central contour compared with '+basis):'assumed central band; no distinct raised cabin contour',reference:{leftDeckTopStuds:round(left),rightDeckTopStuds:round(right),centralPeakStuds:round(high),cabinStart:a,cabinEnd:b},windscreen};
 }
 // Each tower option has an odd longitudinal width. A frame supplies several
 // vertical levels efficiently; flat beam courses handle shallow decks and
 // height quantisation. Actual free vertical ports are checked on every layer.
 function recipes(n,maxHeight){
   const beam={part:beamIds[n],height:1,along:X,frame:false},f=frames[n],out=[];
   for(let k=1;k<=Math.min(4,maxHeight);k++)out.push(Array(k).fill(beam));
   const fs=f?[{...f,frame:true}]:[];
   if(n===7)fs.push({part:'39794',height:11,along:Y,frame:true});
   for(const frame of fs)for(let count=1;count<=2;count++)for(let extra=0;extra<=3;extra++)if(count*frame.height+extra<=maxHeight)out.push([...Array(count).fill(frame),...Array(extra).fill(beam)]);
   return out;
 }
 function vertical(p,y){return p.ports.filter(t=>t.type==='round'&&Math.abs(t.axis[1])===1&&Math.abs(t.center[1]-y)<EPS);}
 function choosePair(available,next=null,needSpare=false){
   const pairs=[];
   for(let i=0;i<available.length;i++)for(let j=i+1;j<available.length;j++){
     const a=available[i],b=available[j];if(b-a<2)continue;
     if(needSpare){const left=(next||available).filter(x=>x!==a&&x!==b);if(!left.some(x=>left.some(y=>y-x>=2)))continue;}
     const lost=needSpare&&next?[a,b].filter(x=>next.includes(x)).length:0;
     pairs.push({pair:[a,b],score:b-a-10*lost});
   }
   return pairs.sort((a,b)=>b.score-a.score||a.pair[0]-b.pair[0])[0]?.pair||null;
 }
 // Large-contour research divides long body bands into independently rooted
 // non-overlapping modules. The default three-band route is unchanged.
 function partitionBands(bands){
   const out=[];
   for(const band of bands){
     const count=Math.max(1,Math.ceil((band.end-band.start+1)/13)),span=band.end-band.start+1;
     for(let i=0;i<count;i++){const start=band.start+Math.floor(i*span/count),end=band.start+Math.floor((i+1)*span/count)-1;out.push({...band,start,end});}
   }
   return out;
 }
 function refine(layout,{reserveSide=true,preferPanels=false,preferPeak=false,maxParts=BASE_MAX,largeContours=false,wideCrossbars=false,sourceEvaluator=null}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||!Array.isArray(layout.placements)||layout.upperBodywork)throw Error('Start with a scale layout without upper bodywork.');
   const out=copy(layout),base=M.validate(layout.placements);
   const withheld=(reason,plan=null)=>({...out,upperBodywork:{status:'withheld',reason,scope,plan,modules:[],addedParts:0,physicalFitCertified:false,staticOnly:true}});
   if(layout.mount?.status!=='nominal-mounted')return withheld('Upper contour modules require the four mounted wheels.');
   const d=layout.dimensions,s=layout.target.stations,L=d.lengthStuds,railHalf=(d.railWidthStuds-1)/2,railY=d.railYStuds,g=layout.mount.groundPlaneStuds;
   if(!Array.isArray(s)||s.length!==L+1||s.some((p,i)=>p.x!==i||![p.top,p.bottom,p.planWidth].every(Number.isFinite)||p.top<p.bottom||p.planWidth<=0)||!beamIds[d.railWidthStuds])throw Error('Invalid scale contour target or rail dimensions.');
   let parts=base.slice(),review=C.validateAssembly(base);
   if(!review.ok)throw Error('The scale chassis has unresolved nominal geometry.');
   if(!Number.isInteger(maxParts)||maxParts<base.length||maxParts>(largeContours?M.CAPACITY:M.MAX))throw Error('Invalid upper-body part budget.');
   const plan=regions(layout),limit=largeContours?maxParts:Math.min(maxParts,base.length+(preferPeak||maxParts>BASE_MAX?128:96), reserveSide&&!layout.scaleBodywork?Math.max(base.length,maxParts-(maxParts>BASE_MAX?70:preferPeak?18:30)):maxParts);
   const result=[],appearance={},skips=[],addedIds=new Set();
   const raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'});
   const moduleLimit=largeContours?12:3;
   let trials=0;
   function allFits(p,visible=false){
     const q=C.place(p);return q.cells.every(c=>Body.boxFits(layout,c.box,visible)&&Body.reserveFits(layout,c.box));
   }
   function buildCandidate(band,c,tag){
     const n=c.n,centre=c.start+(n-1)/2,signs=[-1,1],half=railHalf-(c.offset?1:0),span=d.railWidthStuds-(c.offset?2:0),skinZ=[-(half-1),0,half-1],used=new Set(review.mates.map(m=>m.host+':'+m.port));
     let prevY=railY;
     const rails=parts.filter(p=>p.id.startsWith('wheelbase-rail-')).flatMap(p=>C.place(p).ports).filter(p=>!used.has(p.id)&&p.type==='round'&&p.axis[1]!==0&&p.center[1]===railY);
     let prev=rails.filter(t=>t.center[2]===railHalf&&rails.some(u=>u.center[0]===t.center[0]&&u.center[2]===-railHalf)).map(t=>t.center[0]).sort((a,b)=>a-b);
     const added=[],struct=[],skin=[],joints=[];
     const placeLayer=(spec,y,sign,id)=>raw(id,spec.part,[spec.frame?centre:c.start,y+(spec.height-1)/2,sign*half],spec.frame?Z:Y,spec.along);
     if(c.offset){
       // Short perpendicular risers anchor to two separate free lower
       // rail holes and expose a second bore one stud inboard. They can
       // bridge over existing crossmembers without duplicating a bore.
       const lowerSpec=c.recipe[0],bottom=railY+2,q=C.place(placeLayer(lowerSpec,bottom,1,'candidate'));
       const hostCells=parts.map(C.place).flatMap(p=>p.cells),lowerXs=vertical(q,bottom).map(t=>t.center[0]).sort((a,b)=>a-b);
       const riser=(x,sign,id)=>raw(id,'43857',[x,railY+1,sign*railHalf],Y,[0,0,-sign]);
       const possible=prev.filter(x=>lowerXs.includes(x)&&signs.every(sign=>{const p=riser(x,sign,'candidate');return allFits(p)&&!C.place(p).cells.some(a=>hostCells.some(b=>C.cellOverlap(a,b)));}));
       const nextSpec=c.recipe[1],top=bottom+lowerSpec.height-1,topXs=vertical(q,top).map(t=>t.center[0]);
       const nextXs=nextSpec?vertical(C.place(placeLayer(nextSpec,top+1,1,'candidate')),top+1).map(t=>t.center[0]):topXs;
       const pair=choosePair(possible,nextXs,!lowerSpec.frame);if(!pair)return null;
       for(const sign of signs)for(const x of pair){
         const id=tag+'-riser-'+sign+'-'+x,p=riser(x,sign,id),pin=tag+'-riser-pin-'+sign+'-'+x;added.push(p,raw(pin,'2780',[x,railY+.5,sign*railHalf]));struct.push(id);joints.push(pin);
       }
       prev=pair;prevY=railY+1;
     }
     for(let i=0;i<c.recipe.length;i++){
       const spec=c.recipe[i],bottom=prevY+1,top=bottom+spec.height-1;
       const both=signs.map(sign=>placeLayer(spec,bottom,sign,tag+'-support-'+i+'-'+sign));
       const shape=C.place(both[1]),bottomXs=vertical(shape,bottom).map(t=>t.center[0]).sort((a,b)=>a-b),topXs=vertical(shape,top).map(t=>t.center[0]).sort((a,b)=>a-b);
       const nextSpec=c.recipe[i+1],nextXs=nextSpec?vertical(C.place(placeLayer(nextSpec,top+1,1,'candidate')),top+1).map(t=>t.center[0]):topXs;
       const matched=bottomXs.filter(x=>prev.includes(x)),pair=choosePair(matched,nextXs,!spec.frame);
       if(!pair||!both.every(p=>allFits(p)))return null;
       for(const [index,p] of both.entries()){
         const sign=signs[index];added.push(p);struct.push(p.id);
         for(const x of pair){const id=tag+'-support-pin-'+i+'-'+sign+'-'+x;added.push(raw(id,'2780',[x,prevY+.5,sign*half]));joints.push(id);}
       }
       prev=topXs.filter(x=>spec.frame||!pair.includes(x));prevY=top;
     }
     // Two crossbars sit on opposed top frame/beam ports. Their pins at
     // the outer rail holes leave the interior holes free for deck rails.
     const panelPair=preferPanels&&[7,11].includes(n)&&prev.includes(c.start+1)&&prev.includes(c.start+n-2)?[c.start+1,c.start+n-2]:null;
     const crossPair=panelPair||choosePair(prev);if(!crossPair||crossPair[0]-c.start>2||c.start+n-1-crossPair[1]>2)return null;
     const crossY=prevY+1;
     for(const x of crossPair){
       const id=tag+'-cross-'+x,p=raw(id,beamIds[span],[x,crossY,-half],Y,Z);
       if(!allFits(p,true))return null;added.push(p);skin.push(id);
       for(const sign of signs){const pin=tag+'-cross-pin-'+x+'-'+sign;added.push(raw(pin,'2780',[x,prevY+.5,sign*half]));joints.push(pin);}
     }
     const panelIds=[];
     // Symmetric, fully supported panels with four documented face-normal
     // mounting bores. Keep at least one cell between each exterior
     // support pin and the panel anchors. No printed/virtual skin.
     if(c.wide===2){
       // Co-planar broad skin. Three independently seated narrow panels
       // on each eleven-hole wing, plus an independently rooted centre
       // carrier. No panel may reuse a root bore or lack four pin seats.
       if(!panelPair||half<7)return null;
       const panel=(id,part,y,z,anchors)=>{const p=raw(id,part,[centre,y,z]);if(!allFits(p,true))return false;added.push(p);skin.push(id);panelIds.push(id);
         for(const x of crossPair)for(const zz of anchors){const pin=id+'-pin-'+x+'-'+zz;added.push(raw(pin,'2780',[x,y-.5,zz]));joints.push(pin);}return true;};
       const panelPart=n===7?'71709':'15458';
       for(const sign of signs){
         const root=[sign*(half-4),sign*(half-2)];
         for(const x of crossPair){
           const id=tag+'-broad-wing-'+sign+'-'+x,p=raw(id,'32525',[x,crossY+1,sign>0?half-4:-half-6],Y,Z);
           if(!allFits(p,true))return null;added.push(p);struct.push(id);
           for(const z of root){const pin=id+'-root-'+z;added.push(raw(pin,'2780',[x,crossY+.5,z]));joints.push(pin);}
         }
         for(const [k,c] of [half-2,half+1,half+4].entries()){
           const anchors=[sign*(c-1),sign*(c+1)];
           if(!panel(tag+'-broad-panel-'+sign+'-'+k,panelPart,crossY+2,sign*c,anchors))return null;
         }
       }
       const cp=n===11?'64782':panelPart,centralPins=n===11?[-2,2]:[-1,1],centralRoots=n===11?[-1,1]:[-2,2];
       for(const x of crossPair){
         const id=tag+'-centre-carrier-'+x,p=raw(id,'32316',[x,crossY+1,-2],Y,Z);if(!allFits(p,true))return null;added.push(p);struct.push(id);
         for(const z of centralRoots){const pin=id+'-root-'+z;added.push(raw(pin,'2780',[x,crossY+.5,z]));joints.push(pin);}
       }
       if(!panel(tag+'-broad-centre',cp,crossY+2,0,centralPins))return null;
     }else if(c.wide){
       // Each wing is a seven-hole transverse liftarm, rooted by two
       // separated original crossbar holes; four other pins seat each
       // complete panel above two new wings. A centre panel uses its
       // own four original holes. No unsupported body surface is added.
       if(!panelPair||half<5)return null;
       const panelPart=n===7?'71709':'15458';
       const panel=(id,y,z,anchors)=>{const p=raw(id,panelPart,[centre,y,z]);if(!allFits(p,true))return false;added.push(p);skin.push(id);panelIds.push(id);
         for(const x of crossPair)for(const zz of anchors){const pin=id+'-pin-'+x+'-'+zz;added.push(raw(pin,'2780',[x,y-.5,zz]));joints.push(pin);}return true;};
       for(const sign of signs){
         const zs=[sign*(half-3),sign*(half-1)],outer=[sign*(half+1),sign*(half+3)];
         for(const x of crossPair){
           const id=tag+'-wing-'+sign+'-'+x,p=raw(id,'32524',[x,crossY+1,sign>0?half-3:-half-3],Y,Z);
           if(!allFits(p,true))return null;added.push(p);struct.push(id);
           for(const z of zs){const pin=id+'-root-'+z;added.push(raw(pin,'2780',[x,crossY+.5,z]));joints.push(pin);}
         }
         if(!panel(tag+'-wing-panel-'+sign,crossY+2,sign*(half+2),outer))return null;
       }
       if(!panel(tag+'-centre-panel',crossY+1,0,[-1,1]))return null;
     }else if(panelPair){
       const pack=[];
       if(n===11&&span>=7)pack.push(5);else if(span>=5)pack.push(3);
       while(pack.length<3&&pack.reduce((a,b)=>a+b,0)+6<=span-2&&parts.length+added.length+(pack.length+2)*5<=limit&&added.length+(pack.length+2)*5<=c.bandBudget){pack.unshift(3);pack.push(3);}
       const width=pack.reduce((a,b)=>a+b,0);let z=-width/2;
       for(const w of pack){
         const id=tag+'-panel-'+panelIds.length,centerZ=z+w/2,part=n===7?'71709':w===5?'64782':'15458',p=raw(id,part,[centre,crossY+1,centerZ]);
         if(!allFits(p,true))return null;
         added.push(p);skin.push(id);panelIds.push(id);
         for(const x of crossPair)for(const zz of [z+.5,z+w-.5]){
           const pin=id+'-pin-'+x+'-'+zz;added.push(raw(pin,'2780',[x,crossY+.5,zz]));joints.push(pin);
         }
         z+=w;
       }
     }
     if(!panelIds.length)for(const z of skinZ){
       const id=tag+'-skin-'+z,p=raw(id,beamIds[n],[c.start,crossY+1,z]);
       if(!allFits(p,true))return null;added.push(p);skin.push(id);
       for(const x of crossPair){const pin=tag+'-skin-pin-'+z+'-'+x;added.push(raw(pin,'2780',[x,crossY+.5,z]));joints.push(pin);}
     }
     if(parts.length+added.length>limit||c.wide&&added.length>c.bandBudget||!Mount.screenCladding(layout,added).ok)return null;
     const next=parts.concat(added),v=C.validateAssembly(next);
     if(!v.ok||!joints.every(id=>v.mates.filter(m=>m.shaft===id&&m.type==='pin-joint').length===2))return null;
     return {next,v,added,skin,struct,joints,crossPair,panelIds,topY:crossY+(c.wide?2:1)};
   }
   // Roof first, then front/rear decks. Rank a bounded set of discrete spans
   // and heights by target closeness, coverage and centre of each region.
   const bandOrder=(largeContours?partitionBands(plan.bands):[...plan.bands]).sort((a,b)=>Number(b.role==='cabin')-Number(a.role==='cabin')||Number(b.role==='bonnet')-Number(a.role==='bonnet'));
   for(const [bandIndex,band] of bandOrder.slice(0,moduleLimit).entries()){
     const tag='upper-'+band.role+(largeContours?'-'+band.start:''), mid=(band.start+band.end)/2,options=[];
     // Leave a modest budget for end-deck sections rather than consuming it
     // all on the highest cabin. One band may still be withheld if it lacks
     // enough supported coordinates or parts.
     const remainingBands=bandOrder.length-bandIndex-1,available=limit-parts.length,
       bandBudget=largeContours?Math.min(available,Math.max(24,available-remainingBands*34),90):Math.min(available,Math.max(21,available-remainingBands*29),band.role==='cabin'?(preferPeak?58:40):36);
     for(const n of widths)for(let start=band.start;start+n-1<=band.end;start++)for(const offset of [false,true]){
       const end=start+n-1,stations=s.slice(Math.max(0,start-1),Math.min(s.length,end+2)),minTop=Math.min(...stations.map(t=>t.top))+g,maxHeight=Math.floor(minTop-railY-2.5-(offset?1:0)+EPS),target=stations.reduce((sum,t)=>sum+t.top+g,0)/stations.length;
       if(maxHeight<1||stations.some(t=>t.planWidth<d.railWidthStuds-EPS))continue;
       for(const recipe of recipes(n,Math.min(maxHeight,18))){
         // Research only: leave an outward attachment face inside the estimated
         // body length rather than placing the closed structural frame at x=1.
         const setback=[2,3].includes(layout.constructionRecovery?.endFrameSetback)?layout.constructionRecovery.endFrameSetback:0;
         if(setback&&band.role!=='cabin'&&recipe.some(s=>s.frame)&&(start<setback||end>L-setback))continue;
         const h=recipe.reduce((sum,t)=>sum+t.height,0),added=recipe.length*6+15+(offset?8:0);
         if(added>bandBudget)continue;
         const top=railY+h+2.5+(offset?1:0),peak=Math.max(...s.slice(band.start,band.end+1).map(t=>t.top))+g,score=preferPeak&&band.role==='cabin'?(peak-top)*4+(band.end-band.start+1-n)*.12+Math.abs(start+(n-1)/2-mid)*.08+added*.025-(preferPanels&&[7,11].includes(n)?1:0):(target-top)*2.5+(band.end-band.start+1-n)*.35+Math.abs(start+(n-1)/2-mid)*.10+added*.025+(offset?.2:0)-(preferPanels&&[7,11].includes(n)?3:0);
         options.push({start,n,recipe,score,offset,bandBudget});
         if(largeContours&&wideCrossbars&&preferPanels&&[7,11].includes(n)&&d.railWidthStuds-(offset?2:0)>=11&&h<maxHeight&&added+23<=bandBudget)
           options.push({start,n,recipe,score:score-7,offset,bandBudget,wide:1});
         if(largeContours&&sourceEvaluator&&wideCrossbars&&preferPanels&&[7,11].includes(n)&&d.railWidthStuds-(offset?2:0)>=15&&h<maxHeight&&added+47<=bandBudget)
           options.push({start,n,recipe,score:score-15,offset,bandBudget,wide:2});
       }
     }
     options.sort((a,b)=>a.score-b.score||a.start-b.start||b.n-a.n);
     let built=null,best=null,chosen=null;
     // Avoid spending the search on many almost identical tall recipes.
     // Pre-screen free base anchors and no host overlap at the lowest row.
     const firstCells=parts.filter(p=>C.place(p).cells.length).flatMap(p=>C.place(p).cells);
     const free=(()=>{const used=new Set(review.mates.map(m=>m.host+':'+m.port));return parts.filter(p=>p.id.startsWith('wheelbase-rail-')).flatMap(p=>C.place(p).ports).filter(t=>!used.has(t.id)&&t.center[1]===railY&&t.center[2]===railHalf).map(t=>t.center[0]);})();
     const seenStarts=new Map(),sourceTypes=new Map(),sourceMode=largeContours&&sourceEvaluator&&typeof sourceEvaluator.rankAdditions==='function',bandTrialStart=trials,sourceRows=[];
     for(const c of options){
       if(trials>=(largeContours?900:180)||sourceMode&&trials-bandTrialStart>=150)break;
       const variant=c.wide||0;
       if(sourceMode&&(sourceTypes.get(variant)||0)>=4)continue;
       const k=c.start+':'+c.n+':'+c.offset+(largeContours?':'+variant:''),count=seenStarts.get(k)||0;if(count>=4)continue;
       const spec=c.recipe[0],q=raw('candidate',spec.part,[spec.frame?c.start+(c.n-1)/2:c.start,railY+1+(spec.height-1)/2,railHalf],spec.frame?Z:Y,spec.along),geom=C.place(q);
       if(!c.offset&&(!choosePair(vertical(geom,railY+1).map(t=>t.center[0]).filter(x=>free.includes(x)).sort((a,b)=>a-b))||geom.cells.some(a=>firstCells.some(b=>C.cellOverlap(a,b)))))continue;
       seenStarts.set(k,count+1);trials++;
       const candidate=buildCandidate(band,c,tag);if(!candidate)continue;
       if(!sourceMode){built=candidate;chosen=c;break;}
       sourceTypes.set(variant,(sourceTypes.get(variant)||0)+1);
       let measured;try{measured=sourceEvaluator.rankAdditions({...layout,placements:parts},candidate.added);}catch(e){sourceRows.push({variant,status:'unavailable',reason:e.message});continue;}
       const eligible=measured.eligible&&measured.guardedViews>=2&&measured.recoveredPixels>0&&measured.gain>0;
       sourceRows.push({variant,start:c.start,n:c.n,eligible,gain:measured.gain,recoveredPixels:measured.recoveredPixels,addedExcessPixels:measured.addedExcessPixels,parts:candidate.added.length});
       if(!eligible)continue;
       if(!best||measured.gain>best.measured.gain+EPS||Math.abs(measured.gain-best.measured.gain)<=EPS&&(measured.addedExcessPixels<best.measured.addedExcessPixels||measured.addedExcessPixels===best.measured.addedExcessPixels&&candidate.added.length<best.candidate.added.length))best={candidate,c,measured};
     }
     if(sourceMode&&best){built=best.candidate;chosen=best.c;}
     if(built){const c=chosen;
    parts=built.next;review=built.v;for(const p of built.added){addedIds.add(p.id);appearance[p.id]=built.skin.includes(p.id)?band.role:p.part==='2780'?'pin':'support';}
       result.push({role:band.role,status:'nominal-connected',start:c.start,end:c.start+c.n-1,topStuds:round(built.topY+.5-g),railWidthStuds:d.railWidthStuds-(c.offset?2:0),anchorStyle:c.offset?'inboard offset risers':'direct rail',partIds:built.added.map(p=>p.id),skinPartIds:built.skin,supportPartIds:built.struct,pinIds:built.joints,anchorXs:built.crossPair,panelIds:built.panelIds,...(largeContours?{wideSkin:!!c.wide,wideSkinLevel:c.wide||0}:{}),...(sourceMode?{sourceRank:best.measured,sourceCandidates:sourceRows}:{}),towerLayers:c.recipe.map(t=>({part:t.part,height:t.height}))});
     }
     if(!built){const reason=options.length?'No supported two-anchor contour module passed sampled fit, static wheel reservation and full assembly checks.':'Insufficient silhouette space, supported span or remaining part budget.';result.push({role:band.role,status:'withheld',start:band.start,end:band.end,reason});skips.push(band.role+': '+reason);}
   }
   const added=parts.filter(p=>addedIds.has(p.id)),accepted=result.filter(r=>r.status==='nominal-connected');
   if(!accepted.length){const failure=withheld('No upper contour module passed without altering the existing chassis.',plan);failure.upperBodywork.modules=result;failure.upperBodywork.trials=trials;return failure;}
   const final=M.validate(parts),v=C.validateAssembly(final),screen=Mount.screenCladding(layout,added);
   if(!v.ok||!screen.ok)throw Error('Final upper contour module review failed.');
   const skin=added.filter(p=>['bonnet','boot','cabin'].includes(appearance[p.id])).map(C.place).flatMap(p=>p.cells);
   const samples=s.map(t=>{const cells=skin.filter(c=>t.x>=c.box.min[0]-EPS&&t.x<=c.box.max[0]+EPS);return {x:t.x,targetTop:t.top,modelTop:cells.length?round(Math.max(...cells.map(c=>c.box.max[1]))-g):null,modelWidth:cells.length?round(Math.max(...cells.map(c=>c.box.max[2]))-Math.min(...cells.map(c=>c.box.min[2]))):null};});
   const covered=samples.filter(t=>t.modelTop!==null);
   out.placements=final;out.validation=v;out.bom=M.bom(final);
   out.upperBodywork={status:'nominal-upper-contours',scope,plan,modules:result,appearance,addedParts:added.length,acceptedModules:accepted.length,trials,partBudget:limit,archScreen:screen,profileSamples:samples,coveredStations:covered.length,totalStations:s.length,meanTopGapStuds:round(covered.reduce((n,t)=>n+t.targetTop-t.modelTop,0)/covered.length),skips,staticOnly:true,physicalFitCertified:false};
   out.scope='Nominal stationary four-wheel car concept with connected original upper contour modules. '+(preferPanels?'Source-checked flat panel mounting or liftarm fallback. ':scope);
   out.physicalFitCertified=false;out.buildabilityPromoted=false;
   return out;
 }
 // Compare two bounded assembly orders, because the side sills and
 // upper modules compete for the same rail holes and 250-piece limit.
 // A connected combined body is preferred to a larger incomplete stage.
 function assemble(layout,{preferPanels=false,preferPeak=false,bodyFirst=false}={}){
   const budget=BASE_MAX,upperFirst=Body.refine(refine(layout,{preferPanels,preferPeak,maxParts:budget}),{bodyFirst,maxParts:budget});
   if(layout.mount?.status!=='nominal-mounted'){if(preferPanels)upperFirst.panelBodywork={status:'withheld',panelIds:[],count:0,flatFaceAreaStuds:0,sections:[],physicalFitCertified:false,staticOnly:true,scope:'Mounted wheels and validated upper contours are required before panels can be placed.'};return upperFirst;}
   const sideBudget=Math.min(budget,Math.max(layout.placements.length+14,budget-84));
   const sideFirst=refine(Body.refine(layout,{maxParts:sideBudget,bodyFirst}),{reserveSide:false,preferPanels,preferPeak,maxParts:budget});
   const rank=c=>{
     const u=c.upperBodywork,b=c.scaleBodywork,upper=u.acceptedModules||0,side=b.status==='nominal-side-structure';
     return (upper&&side?1000:0)+upper*100+(preferPanels?u.modules.reduce((n,m)=>n+(m.panelIds?.length||0),0)*28:0)+(side?60:0)+(b.crownCount||0)*12+(b.coveredStations||0)/c.target.stations.length*10+(u.coveredStations||0)/c.target.stations.length*10-(u.meanTopGapStuds||0)*.25;
   };
   const useSide=rank(sideFirst)>rank(upperFirst),out=useSide?sideFirst:upperFirst;
   out.bodyStrategy={order:useSide?'sides-first':'upper-first',comparedOrders:2,nominalOnly:true,sideFirstBudget:sideBudget,partBudget:budget,alternatives:[upperFirst,sideFirst].map(c=>({upperModules:c.upperBodywork.acceptedModules||0,sideStructure:c.scaleBodywork.status,crowns:c.scaleBodywork.crownCount||0,parts:c.placements.length}))};
   if(preferPanels){
     const ids=out.upperBodywork.modules.flatMap(m=>m.panelIds||[]),actual=out.placements.filter(p=>ids.includes(p.id));
     out.panelBodywork={status:ids.length?'nominal-panelled':'withheld',panelIds:ids,count:ids.length,flatFaceAreaStuds:actual.reduce((n,p)=>n+(p.part==='64782'?55:p.part==='15458'?33:21),0),sections:out.upperBodywork.modules.map(m=>({role:m.role,count:m.panelIds?.length||0})),sourceRelease:'LDraw official 2026-11',physicalFitCertified:false,staticOnly:true,scope:'Original nominal panel envelopes and documented mounting-hole positions, not exact moulded meshes or physical fit. Unpanelled regions retain beams or are withheld.'};
     out.upperBodywork.scope=out.panelBodywork.scope+' No glazing or moving clearance approval.';
   }
   out.scope='Nominal fixed-wheel car with whichever original side and upper contour modules passed the bounded connection, silhouette and static reservation gates. '+(preferPanels?out.panelBodywork.scope:scope);
   return out;
 }
 // A genuinely different assembly order: plan broad side panels and
 // their support spines first, fill remaining sills, then build the
 // bonnet / roof / boot. Keep the regular generated route untouched.
 function assemblePanelLed(layout){
   if(layout.mount?.status!=='nominal-mounted'||layout.placements.length>220)return null;
   const led=Body.refinePanelLed(layout,{maxParts:220,maxGroups:5});
   if(!led.panelLed.groups.length)return null;
   const out=refine(Body.refine(led,{maxParts:235,bodyFirst:true}),{reserveSide:false,preferPanels:true,maxParts:360});
   const side=led.panelLed.groups.flatMap(g=>g.ids),upper=out.upperBodywork.modules.flatMap(m=>m.panelIds||[]),ids=side.concat(upper),actual=out.placements.filter(p=>ids.includes(p.id)),area=p=>p.part==='64782'?55:p.part==='15458'?33:21;
   out.panelBodywork={status:'nominal-panelled',panelIds:ids,count:ids.length,flatFaceAreaStuds:actual.reduce((n,p)=>n+area(p),0),sections:[{role:'doors and quarter panels',count:side.length},...out.upperBodywork.modules.map(m=>({role:m.role,count:m.panelIds?.length||0}))],sourceRelease:'LDraw official 2026-11',physicalFitCertified:false,staticOnly:true,scope:led.panelLed.scope+' Upper nominal panel envelopes are not exact moulds.'};
   return out;
 }
 function guides(layout){
   const w=layout.upperBodywork?.plan?.windscreen;
   if(!w)return [];
   const [x,y]=w.lower,[a,b]=w.upper,z=w.halfWidthStuds;
   return [{colour:[.46,.68,1],lines:[[[x,y,-z],[a,b,-z]],[[x,y,z],[a,b,z]],[[x,y,-z],[x,y,z]],[[a,b,-z],[a,b,z]]]}];
 }
 return Object.freeze({refine,assemble,assemblePanelLed,regions,guides});
});

