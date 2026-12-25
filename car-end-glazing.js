/* Labelled end-window appearance from actual outermost nominal cells.
 * Stepped opaque plates/paint, not optical glass or measured vehicle geometry. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(...(local?['editor-model','connections','car-wheel-mount','car-scale-bodywork','car-shape-review','car-cabin-bodywork','car-roof-skin','car-window-surround','car-exterior-skin','car-cabin-glazing','car-fascia'].map(n=>require('./'+n)):[root.TechnicEditorModel,root.TechnicConnections,root.TechnicCarMount,root.TechnicCarScaleBodywork,root.TechnicCarShapeReview,root.TechnicCarCabin,root.TechnicCarRoofSkin,root.TechnicCarSurround,root.TechnicCarExteriorSkin,root.TechnicCarGlazing,root.TechnicCarFascia]));if(local)module.exports=api;else root.TechnicCarEndGlazing=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape,Cabin,Roof,Surround,Skin,Side,Fascia){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],mul=(p,n)=>p.map(v=>v*n||0),add=(p,q,n=1)=>p.map((v,i)=>v+q[i]*n),round=x=>Math.round(x*100)/100,pitch=.5,copy=x=>JSON.parse(JSON.stringify(x)),raw=(id,part,position,axis,along)=>({id,part,position:position.map(v=>Math.round(v*10)/10||0),axis,along,colour_key:'unspecified'});
 const scope='Labelled contrast cue intersected with the separate side-derived cabin transition and accepted end width. Half-stud visible end rays use conservative nominal envelopes and a proximity band (2 studs inboard, 0.75 outward), not exact glass or CAD. New opaque courses require two exact pin joints per pin; plates require at least two exact stud joints (four for 6L or longer), seated adapters, symmetry, static tyre/envelope clearance, preserved existing joints and protected geometry/detail scores. Recolouring is appearance-only, no actual LEGO colour, transparency, physical strength or fit claim.';
 const valid=f=>f?.box&&['left','top','width','height'].every(k=>Number.isFinite(f.box[k])&&f.box[k]>=0&&f.box[k]<=1)&&f.box.width>0&&f.box.height>0&&f.box.left+f.box.width<=1.001&&f.box.top+f.box.height<=1.001;
 function targets(l,cues){
   const d=l.dimensions,g=l.mount?.groundPlaneStuds,plan=l.cabinBodywork?.plan;
   if(!d||!Number.isFinite(g)||!Number.isFinite(d.overallWidthStuds)||!Number.isFinite(d.heightStuds)||d.overallWidthStuds<=0||d.overallWidthStuds>60||d.heightStuds<=0||d.heightStuds>100)return [];
   const W=d.overallWidthStuds,H=d.heightStuds,cols=Math.ceil((W/2+1)/pitch)*2,z0=-cols/2,y0=Math.floor((g-1)/pitch),y1=Math.ceil((g+H+1)/pitch),size=cols*(y1-y0),features=cues?.features;
   if(!Array.isArray(features)||features.length>20)return [];
   return ['windscreen','rear-window'].flatMap(role=>{
     const view=role==='windscreen'?'front':'rear',sign=(view==='front')===(l.source.frontEnd==='left')?-1:1,fs=features.filter(f=>f?.role===role&&f.view===view&&valid(f)),rs=plan?.regions?.filter(r=>r.role===role)||[];
     if(fs.length!==1||rs.length!==1||!plan?.widthEvidence?.sourceViews?.includes(view))return [];
     const r=rs[0],b=fs[0].box,a=r.foot,h=r.crest;
     if(!a||!h||a.length!==2||h.length!==2||![...a,...h].every(Number.isFinite)||h[1]-a[1]<1||(a[0]-h[0])*sign<1||r.cabinWidth?.sourceView!==view)return [];
     const zlo=(b.left-.5)*W,zhi=(b.left+b.width-.5)*W,lo=g+(1-b.top-b.height)*H,hi=g+(1-b.top)*H,depth=new Float64Array(size);depth.fill(NaN);let samples=0;
     for(let j=y0;j<y1;j++){const y=(j+.5)*pitch;if(y<lo||y>hi||y<a[1]||y>h[1])continue;const f=(y-a[1])/(h[1]-a[1]),x=a[0]+(h[0]-a[0])*f,half=Cabin.targetHalf(l,plan,x);
       for(let k=z0;k<z0+cols;k++){const z=(k+.5)*pitch;if(z<zlo||z>zhi||Math.abs(z)>half)continue;depth[(j-y0)*cols+k-z0]=x*sign;samples++;}
     }
     return samples>=4?[{role,view,sign,cols,z0,y0,y1,size,depth,samples,lo,hi,foot:a,crest:h}]:[];
   });
 }
 const blank=t=>({depth:new Float64Array(t.size).fill(-Infinity),owners:Array(t.size).fill(null)});
 function draw(t,r,parts){for(const p of parts)for(const c of p.rod?[{box:p.rod.box}]:p.cells){const b=c.box,depth=t.sign>0?b.max[0]:-b.min[0];
   for(let j=Math.max(t.y0,Math.floor(b.min[1]/pitch));j<Math.min(t.y1,Math.ceil(b.max[1]/pitch));j++)for(let k=Math.max(t.z0,Math.floor(b.min[2]/pitch));k<Math.min(t.z0+t.cols,Math.ceil(b.max[2]/pitch));k++){
     const y=(j+.5)*pitch,z=(k+.5)*pitch,i=(j-t.y0)*t.cols+k-t.z0;if(y<b.min[1]||y>b.max[1]||z<b.min[2]||z>b.max[2])continue;
     if(c.radial&&Math.abs(c.radial.axis[0])===1&&Math.hypot(y-c.radial.center[1],z-c.radial.center[2])>c.radial.radius)continue;
     if(depth>r.depth[i]+1e-8){r.depth[i]=depth;r.owners[i]=p.id;}
   }
 }return r;}
 const near=(t,r,i)=>Number.isFinite(t.depth[i])&&r.depth[i]>=t.depth[i]-2&&r.depth[i]<=t.depth[i]+.75;
 function grade(t,r,paint){let matched=0,visible=0,nearSamples=0,occluded=0;for(let i=0;i<t.size;i++){
   if(near(t,r,i))nearSamples++;if(Number.isFinite(t.depth[i])&&r.depth[i]>t.depth[i]+.75)occluded++;
   if(paint(r.owners[i])!==t.role)continue;visible++;if(near(t,r,i))matched++;
 }return {role:t.role,samples:t.samples,nearSamples,nearPercent:round(100*nearSamples/t.samples),blockedSamples:occluded,matchedSamples:matched,visibleSamples:visible,coveragePercent:round(100*matched/t.samples),precisionPercent:visible?round(100*matched/visible):null,overlapPercent:round(100*matched/(t.samples+visible-matched))};}
 function review(l,cues){const placed=l.placements.map(C.place);return targets(l,cues).map(t=>grade(t,draw(t,blank(t),placed),id=>l.endGlazing?.appearance?.[id]));}
 const atLeast=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a>=b,stable=(a,b)=>a.length===b.length&&a.every((x,i)=>x.role===b[i].role&&x.samples===b[i].samples&&atLeast(x.nearSamples,b[i].nearSamples)&&atLeast(x.matchedSamples,b[i].matchedSamples)&&x.blockedSamples<=b[i].blockedSamples&&atLeast(x.overlapPercent,b[i].overlapPercent)&&(b[i].precisionPercent===null||atLeast(x.precisionPercent,b[i].precisionPercent)));
 function refine(l,cues,{maxParts=M.MAX,maxGroups=4}={}){
   if(l?.schema!=='technic-car-scale-layout-v1'||l.endGlazing)throw Error('Start with a final scale layout without end glazing.');
   if(!Number.isInteger(maxParts)||maxParts<l.placements.length||maxParts>M.MAX||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>6)throw Error('Invalid end glazing budget.');
   const out=copy(l),r={schema:'technic-car-end-glazing-v1',status:'withheld',scope,physicalFitCertified:false,groups:[],partIds:[],appearance:{},addedParts:0,trials:0,before:[],after:[]};out.endGlazing=r;
   const fail=reason=>{r.reason=reason;return out;};
   if(l.mount?.status!=='nominal-mounted'||l.mount.staticArchReservations?.length!==4)return fail('Mounted model required.');
   const ts=targets(l,cues);if(!ts.length)return fail('No accepted labelled end-window cue aligned with a distinct cabin transition.');
   let parts=M.validate(l.placements),v=C.validateAssembly(parts);if(!v.ok)return fail('Original assembly is not nominally valid.');
   let model=out;
   const oldDetail=id=>l.cabinGlazing?.appearance?.[id]??l.fascia?.appearance?.[id]??l.featureBodywork?.appearance?.[id];
   const scene=()=>{const placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),rasters=ts.map(t=>draw(t,blank(t),placed)),grades=rasters.map((q,i)=>grade(ts[i],q,id=>r.appearance[id]));return {placed,solid,rasters,grades};};
   const start=scene();r.before=start.grades;r.after=r.before;
   function protectedReview(q){return {shape:Shape.review(q),skin:Skin.review(q),roof:Roof.roofReview(q),side:Side.review(q,cues),fascia:Fascia.review(q,cues),edges:Surround.edgeMetrics(q)};}
   let checks=protectedReview(model);
   const comparable=(a,b,key,count,test)=>a.length===b.length&&a.every((x,i)=>x[key]===b[i][key]&&x[count]===b[i][count]&&test(x,b[i]));
   const sameDetail=(a,b)=>atLeast(a.matchedSamples,b.matchedSamples)&&atLeast(a.overlapPercent,b.overlapPercent)&&(b.precisionPercent===null||atLeast(a.precisionPercent,b.precisionPercent));
   function protectedOK(a,b){return ['side','top'].every(k=>atLeast(a.shape[k].intersectionOverUnionPercent,b.shape[k].intersectionOverUnionPercent))&&a.roof.samples===b.roof.samples&&atLeast(b.roof.meanGapStuds,a.roof.meanGapStuds)&&atLeast(a.roof.nearHeightPercent,b.roof.nearHeightPercent)&&comparable(a.skin,b.skin,'view','samples',(a,b)=>atLeast(a.cladSamples,b.cladSamples)&&atLeast(a.nearSamples,b.nearSamples))&&comparable(a.side,b.side,'side','samples',sameDetail)&&comparable(a.fascia,b.fascia,'role','targetSamples',(a,b)=>sameDetail(a,b)&&a.boxHits.length===b.boxHits.length&&a.boxHits.every((x,i)=>atLeast(x,b.boxHits[i])))&&comparable(a.edges,b.edges,'role','samples',(a,b)=>atLeast(b.meanGapStuds,a.meanGapStuds)&&atLeast(a.nearPercent,b.nearPercent));}
   function options(sc,t,k,tag){
     const result=[],nrm=mul(X,t.sign),axis=mul(Y,t.sign),usedP=new Set(v.mates.filter(m=>m.port!==undefined).map(m=>m.host+':'+m.port)),usedS=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),available=new Map(),seen=new Set();
     const key=p=>p.map(v=>Math.round(v*10)).join(','),isNear=p=>p[1]>=Math.min(t.lo,t.foot[1])-3&&p[1]<=Math.min(t.hi,t.crest[1])+3&&p[0]>=Math.min(t.foot[0],t.crest[0])-3&&p[0]<=Math.max(t.foot[0],t.crest[0])+3;
     function offer(ids,added,ports={},contacts={},mode='existing-window-paint',pinMates={}){
       if(parts.length+added.length>maxParts)return;
       const paint=id=>ids.includes(id)?t.role:r.appearance[id],pp=added.map(C.place),scores=sc.rasters.map((old,i)=>grade(ts[i],draw(ts[i],{depth:old.depth.slice(),owners:old.owners.slice()},pp),paint)),score=scores[k],old=sc.grades[k];
       if(!stable(scores,sc.grades)||score.matchedSamples-old.matchedSamples<4||score.overlapPercent<=old.overlapPercent||score.precisionPercent<66.67)return;
       result.push({role:t.role,ids,added,ports,contacts,pinMates,mode,scores,value:score.matchedSamples-old.matchedSamples+(.3*(score.nearSamples-old.nearSamples))-added.length*.35});
     }
     // Preview existing transverse members only when symmetric and narrow.
     // Never overwrite previous detail paint, or count hidden structure.
     const candidates=sc.placed.filter(p=>['beam','plate','panel','tile'].includes(p.def.kind)&&!r.appearance[p.id]&&(!oldDetail(p.id)||oldDetail(p.id)==='body')&&isNear(p.position)&&v.mates.filter(m=>m.host===p.id&&['pin-joint','stud-clutch'].includes(m.type)).length>=2);
     const bounds=p=>[0,1,2].map(i=>[Math.min(...p.cells.map(c=>c.box.min[i])),Math.max(...p.cells.map(c=>c.box.max[i]))]);
     const pp=candidates.map(p=>({p,b:bounds(p)})).filter(({b})=>b[0][1]-b[0][0]<=1.5);
     for(const a of pp){if(a.b[2][0]<-a.b[2][1]-.001)continue;
       if(Math.abs(a.b[2][0]+a.b[2][1])<.001)offer([a.p.id],[]);
       else {const b=pp.find(b=>b.p.id!==a.p.id&&b.p.part===a.p.part&&a.b.slice(0,2).every((q,i)=>q.every((x,j)=>Math.abs(x-b.b[i][j])<.001))&&Math.abs(a.b[2][0]+b.b[2][1])<.001&&Math.abs(a.b[2][1]+b.b[2][0])<.001);if(b)offer([a.p.id,b.p.id],[]);}
     }
     // Stepped transverse courses can bridge the centre on two symmetric
     // round bores without assuming studded supports exist. Seat both pins
     // explicitly in the selected host and the new beam's exact bore.
     if(parts.length+3<=maxParts){
       const free=sc.placed.flatMap(p=>p.ports).filter(p=>p.type==='round'&&p.depth===1&&!usedP.has(p.id)&&!p.axis[2]&&isNear(p.center)),
         pk=(p,a)=>p.map(v=>Math.round(v*10)).join(',')+'|'+(a[0]?0:1),map=new Map(free.map(p=>[pk(p.center,p.axis),p])),done=new Set();
       for(const h of free){const [x,y,z]=h.center;if(z<.5||Math.abs(z-Math.round(z))>1e-7||!h.center.every(v=>Math.abs(v*2-Math.round(v*2))<1e-7))continue;
         const other=map.get(pk([x,y,-z],h.axis));if(!other)continue;const a=h.axis[0]?X:Y;
         for(const [part,n] of [['32523',3],['32316',5],['32524',7],['40490',9],['32525',11],['41239',13]])for(const sign of [-1,1]){
           const half=(n-1)/2;if(half<z||half-z>2)continue;
           const pos=add([x,y,-half],a,sign),key=part+'|'+pk(pos,a)+'|'+z;if(done.has(key))continue;done.add(key);
           const beam=raw(tag+'-beam',part,pos,a,Z),pp=C.place(beam);
           if(pp.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||sc.solid.some(q=>C.cellOverlap(c,q))))continue;
           const pins=[],mates={};for(const [j,q] of [other,h].entries()){const id=beam.id+'-pin-'+j,host=pp.ports.find(p=>p.center.every((v,i)=>Math.abs(v-add(q.center,a,sign)[i])<1e-7));if(!host)break;
             pins.push(raw(id,'2780',add(q.center,a,sign*.5),a,Z));mates[id]=[q.id,host.id];}
           if(pins.length===2)offer([beam.id],[beam,...pins],{}, {},'centred-two-pin-course',mates);
         }
       }
     }
     if(parts.length+1>maxParts)return result;
     for(const p of sc.placed){for(const s of p.studs)if(s.normal[0]===t.sign&&!usedS.has(s.id)&&isNear(s.center))available.set(key(s.center),{center:s.center,stud:s.id});}
     for(const p of sc.placed)for(const s of p.ports)if(s.type==='round'&&s.depth===1&&Math.abs(s.axis[0])===1&&s.center.every(v=>Math.abs(v*2-Math.round(v*2))<1e-7)&&!usedP.has(s.id)&&isNear(s.center)){const center=add(s.center,nrm,.5);if(!available.has(key(center)))available.set(key(center),{center,port:s});}
     const fits=p=>C.place(p).cells.every(c=>Body.boxFits(l,c.box,true)&&Body.reserveFits(l,c.box)&&!sc.solid.some(o=>C.cellOverlap(c,o)));
     const attach=(p,n,w,occupied)=>{const ids=[],ports={},pins=[],zs=[],ys=[];
       for(const [i,s] of C.place(p).sockets.entries()){const q=available.get(key(s.center));if(!q||q.center.some((x,j)=>Math.abs(x-s.center[j])>1e-7))continue;const id=q.stud||q.port.id;if(occupied.has(id))return null;occupied.add(id);zs.push(Math.floor(i/w));ys.push(i%w);
         if(q.stud)ids.push(q.stud);else{const a=p.id+'-pin-'+i;pins.push(raw(a,'4274',q.port.center,nrm,Y));ports[a]=q.port.id;ids.push(a+':stud:0');}
       }
       if(ids.length<(n>=6?4:2)||Math.min(...zs)>2||n-1-Math.max(...zs)>2||Math.min(...ys)>2||w-1-Math.max(...ys)>2)return null;return {ids,ports,pins};
     };
     // The local across direction is the outward longitudinal axis;
     // plate sockets extend in +axis (height) and +Z (width).
     for(const q of available.values())for(const [part,n,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['78329',5,1],['11212',3,3],['3666',6,1]])for(let i=0;i<n;i++)for(let j=0;j<w;j++){
       const pos=add(add(add(q.center,nrm,.4),Z,-i),axis,-j),id=part+'|'+key(pos);if(seen.has(id))continue;seen.add(id);if(pos[2]+(n-1)/2<-.001)continue;
       const a=raw(tag+'-a',part,pos,axis,Z),mirror=raw(tag+'-b',part,[pos[0],pos[1],-pos[2]-(n-1)],axis,Z),center=Math.abs(pos[2]+(n-1)/2)<.001,plates=center?[a]:[a,mirror];
       if(!center&&pos[2]<.5||!plates.every(fits))continue;
       const occupied=new Set(),added=[],ports={},contacts={};let ok=true;for(const p of plates){const h=attach(p,n,w,occupied);if(!h){ok=false;break;}added.push(...h.pins,p);Object.assign(ports,h.ports);contacts[p.id]=h.ids;}if(ok)offer(plates.map(p=>p.id),added,ports,contacts,center?'centred-supported-plate':'mirrored-supported-plates');
     }
     return result;
   }
   for(let pass=0;pass<maxGroups;pass++){const sc=scene();let accepted=false;
     const ranked=ts.flatMap((t,k)=>options(sc,t,k,'end-glass-'+pass)).sort((a,b)=>b.value-a.value).slice(0,24);
     for(const o of ranked){if(r.trials>=72)break;r.trials++;
       const next=parts.concat(o.added);if(!Mount.screenCladding(l,o.added).ok)continue;const nv=C.validateAssembly(next);if(!nv.ok)continue;
       const old=new Set(nv.mates.map(m=>JSON.stringify(m)));if(v.mates.some(m=>!old.has(JSON.stringify(m))))continue;
       if(Object.entries(o.pinMates).some(([id,arr])=>{const actual=nv.mates.filter(m=>m.type==='pin-joint'&&m.shaft===id).map(m=>m.host+':'+m.port);return arr.length!==actual.length||arr.some(x=>!actual.includes(x));}))continue;
       if(Object.entries(o.ports).some(([id,p])=>nv.mates.filter(m=>m.type==='stud-pin-joint'&&m.shaft===id&&m.host+':'+m.port===p).length!==1))continue;
       if(Object.entries(o.contacts).some(([id,arr])=>{const actual=nv.mates.filter(m=>m.type==='stud-clutch'&&m.host===id).map(m=>m.stud);return arr.length!==actual.length||arr.some(x=>!actual.includes(x));}))continue;
       const changed=o.role;
       const paint={...r.appearance,...Object.fromEntries(o.ids.map(id=>[id,changed]))},candidate={...model,placements:next,endGlazing:{...r,appearance:paint}},scores=review(candidate,cues),nc=protectedReview(candidate);
       if(!stable(scores,sc.grades)||!protectedOK(nc,checks))continue;
       if(!scores.some((x,i)=>x.role===changed&&x.matchedSamples>=sc.grades[i].matchedSamples+4&&x.precisionPercent>=66.67&&x.overlapPercent>sc.grades[i].overlapPercent))continue;
       r.appearance=paint;r.groups.push({role:changed,mode:o.mode,partIds:o.added.map(p=>p.id),visibleIds:o.ids,pinPorts:o.ports,studContacts:o.contacts,pinMates:o.pinMates});r.partIds.push(...o.added.map(p=>p.id));r.after=scores;parts=next;v=nv;checks=nc;model={...model,placements:parts,endGlazing:r};accepted=true;break;
     }
     if(!accepted)break;
   }
   if(!r.groups.length)return fail('No supported and correctly positioned end-window detail passed the protected checks.');
   r.status='opaque-end-window-preview';r.addedParts=r.partIds.length;out.placements=M.validate(parts);out.bom=M.bom(parts);out.validation=v;return out;
 }
 return Object.freeze({review,refine});
});
