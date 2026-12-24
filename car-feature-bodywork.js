/* Image-guided nominal feature modules. Never count guides as parts or
 * imply that opaque placeholder tiles/panels are transparent moulds. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork);if(local)module.exports=api;else root.TechnicCarFeatureBody=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body){
 'use strict';
 const unit=(i,s=1)=>[0,1,2].map(j=>j===i?s:0),idx=a=>a.findIndex(v=>v!==0),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),key=(v,a)=>v.join(',')+'|'+idx(a),copy=x=>JSON.parse(JSON.stringify(x)),round=x=>Math.round(x*100)/100;
 const raw=(id,part,position,axis,along)=>({id,part,position:position.map(v=>Math.round(v*10)/10),axis,along,colour_key:'unspecified'});
 const scope='Estimated photo cues guide actual connected brick/tile lamp modules, grille beams and opaque side-window placeholder panels. Nominal seated pins, stud clutch, envelope and static wheel-volume checks only. Window placeholders are not transparent glass or exact moulds; paint is preview-only. Unmounted features remain review guides, not parts.';
 const mergeBox=cells=>({min:[0,1,2].map(i=>Math.min(...cells.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...cells.map(c=>c.box.max[i])))});
 const groupOverlap=(a,b,axes)=>axes.every(i=>Math.min(a.max[i],b.max[i])-Math.max(a.min[i],b.min[i])>.01);
 function refine(layout,cues,{maxParts=M.MAX,deferSideWindow=false}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.featureBodywork)throw Error('Start with a scale layout without feature bodywork.');
   if(typeof deferSideWindow!=='boolean'||!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX)throw Error('Invalid feature part budget.');
   const out=copy(layout),record={schema:'technic-car-feature-body-v1',status:'reference-only',scope,roles:[],appearance:{},partIds:[],trials:0,addedParts:0,physicalFitCertified:false};
   out.featureBodywork=record;
   const features=cues?.features||[];if(!Array.isArray(features)||features.length>20)throw Error('Invalid feature cues.');
   const roles=['side-window','windscreen','grille','headlight','rear-window','rear-lamp'],d=layout.dimensions,L=d.lengthStuds,g=layout.mount?.groundPlaneStuds??0;
   if(layout.mount?.status!=='nominal-mounted')return out;
   let parts=M.validate(layout.placements),v=C.validateAssembly(parts);if(!v.ok)throw Error('Feature placement requires valid nominal geometry.');
   const screen=arr=>Mount.screenCladding(layout,arr).ok,allFits=pp=>pp.cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box));
   function scene(){
     const hosts=parts.map(C.place),solid=hosts.flatMap(p=>p.cells),used=new Set(v.mates.map(m=>m.host+':'+m.port)),free=hosts.flatMap(h=>h.ports).filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id));
     return {solid,free,map:new Map(free.map(p=>[key(p.center,p.axis),p]))};
   }
   function visible(box,solid,axis,sign){
     const a=[0,1,2].filter(i=>i!==axis),face=sign===1?box.max[axis]:box.min[axis];
     return !solid.some(c=>groupOverlap(c.box,box,a)&&(sign===1?c.box.max[axis]>face+.05:c.box.min[axis]<face-.05));
   }
   function target(f){
     const b=f.box;return {z:(b.left+b.width/2-.5)*d.overallWidthStuds,y:g+(1-b.top-b.height/2)*d.heightStuds,width:b.width*d.overallWidthStuds,height:b.height*d.heightStuds};
   }
   const endSign=view=>((view==='front')===(layout.source.frontEnd==='left'))?-1:1;
   const validCue=f=>f&&roles.includes(f.role)&&f.view===({'side-window':'side',windscreen:'front',grille:'front',headlight:'front','rear-window':'rear','rear-lamp':'rear'})[f.role]&&f.box&&['left','top','width','height'].every(k=>Number.isFinite(f.box[k])&&f.box[k]>=0&&f.box[k]<=1)&&f.box.width>0&&f.box.height>0&&f.box.left+f.box.width<=1.001&&f.box.top+f.box.height<=1.001;
   function tryGroup(added,paint,role){
     if(parts.length+added.length>maxParts||record.trials>=75)return false;record.trials++;
     if(!screen(added))return false;
     const next=parts.concat(added),audit=C.validateAssembly(next);if(!audit.ok)return false;
     for(const p of added)if(p.part==='2780'&&audit.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length!==2)return false;
     for(const p of added)if(p.part==='3069b'&&audit.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length!==2)return false;
     parts=next;v=audit;for(const p of added){record.partIds.push(p.id);record.appearance[p.id]=paint[p.id]||'support';}
     record.roles.push({role,status:'nominal-connected',partIds:added.map(p=>p.id),visibleIds:Object.keys(paint),previewOnly:true});return true;
   }
   function lampPair(fs,role){
     const positive=fs.slice().sort((a,b)=>a.box.left-b.box.left)[1],tar=target(positive),sign=endSign(positive.view),label='detail-'+role,sc=scene(),candidates=[];
     for(const p of sc.free){
       const ai=idx(p.axis);if(ai===0)continue;
       const axis=unit(ai),along=ai===1?unit(2,sign):unit(1,-sign),outward=unit(0,sign);
       if(sign===-1?p.center[0]>d.axlesStuds[0]-1:p.center[0]<d.axlesStuds[1]+1)continue;
       if(Math.abs(p.center[0]-(sign===-1?0:L))>6)continue;
       for(const ds of [-1,1]){
         const n=unit(ai,ds),q=sc.map.get(key(add(p.center,along),axis));if(!q)continue;
         const pos=add(p.center,n),lampId=label+'-a',brick=raw(lampId+'-mount','32000',pos,axis,along),tile=raw(lampId+'-tile','3069b',add(pos,mul(outward,.9)),axis,along),
           pins=[p,q].map((port,j)=>raw(lampId+'-pin-'+j,'2780',add(port.center,mul(n,.5)),axis,along));
         const b=C.place(brick),t=C.place(tile),box=mergeBox(t.cells),z=(box.min[2]+box.max[2])/2,y=(box.min[1]+box.max[1])/2;
         if(z<.5||Math.abs(z-Math.abs(tar.z))>2.8||Math.abs(y-tar.y)>2.6||!allFits(b)||!allFits(t)||!visible(box,sc.solid,0,sign))continue;
         if([b,t].some(s=>s.cells.some(c=>sc.solid.some(v=>C.cellOverlap(c,v)))))continue;
         // Reflect across the centreline. A vertical axis retains studs
         // facing the same end by reversing the brick's two-hole ordering;
         // a transverse bore retains the outward orientation.
         const reflect=pp=>{const a=[...pp.axis],l=[...pp.along],position=[...pp.position];position[2]*=-1;
           if(ai===1){position[2]-=pp.part==='32000'||pp.part==='3069b'?l[2]:0;/* two-hole origin shifts one stud */}
           // Transverse bore centres reflect; keep the stud face pointed outward.
           // Pins have symmetric shapes; axis/along remain perpendicular.
           return raw(pp.id.replace('-a-','-b-'),pp.part,position,a,l);};
         let mirror=[brick,tile,...pins].map(reflect);
         // For vertical axis, reflected positions of the pins (no origin
         // correction) seat the two mirrored supported bores.
         if(mirror.some(pp=>pp.part!=='2780'&&!allFits(C.place(pp))))continue;
         const mt=mergeBox(C.place(mirror[1]).cells);if(!visible(mt,sc.solid,0,sign))continue;
         const score=Math.abs(z-Math.abs(tar.z))*2+Math.abs(y-tar.y)*2+Math.abs(pos[0]-(sign===-1?0:L))*.45;
         candidates.push({score,added:[brick,tile,...pins,...mirror],paint:{[tile.id]:role,[mirror[1].id]:role}});
       }
     }
     for(const c of candidates.sort((a,b)=>a.score-b.score).slice(0,16))if(tryGroup(c.added,c.paint,role))return true;
     return false;
   }
   function grille(f){
     const tar=target(f),sign=endSign(f.view),sc=scene(),axis=unit(1),along=unit(2),options=[],beamIds={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525'};
     for(const xy of new Set(sc.free.filter(t=>idx(t.axis)===1).map(t=>t.center.slice(0,2).join(',')))){
       const [x,y]=xy.split(',').map(Number);if(Math.abs(x-(sign===-1?0:L))>6||Math.abs(y+1-tar.y)>2.7)continue;
       for(const n of [3,5,7,9,11]){
         if(n>tar.width+2||n<tar.width*.4)continue;
         const half=(n-1)/2,id='detail-grille-beam',beam=raw(id,beamIds[n],[x,y+1,-half],axis,along),bb=C.place(beam),box=mergeBox(bb.cells);
         if(!allFits(bb)||!visible(box,sc.solid,0,sign)||bb.cells.some(c=>sc.solid.some(t=>C.cellOverlap(c,t))))continue;
         for(let z=half;z>=1;z--){if(![-z,z].every(zz=>sc.map.has(key([x,y,zz],axis))))continue;
           const pins=[-z,z].map((zz,j)=>raw('detail-grille-pin-'+j,'2780',[x,y+.5,zz],axis,along));
           options.push({score:Math.abs(n-tar.width)+Math.abs(y+1-tar.y)*2+Math.abs(x-(sign===-1?0:L))*.5,added:[beam,...pins],paint:{[id]:'grille'}});break;}
       }
     }
     for(const c of options.sort((a,b)=>a.score-b.score).slice(0,15))if(tryGroup(c.added,c.paint,'grille'))return true;
     // Reuse an already connected exposed transverse beam only when it is
     // close to the image cue and wholly inside a plausible grille width.
     const existing=parts.filter(p=>!record.appearance[p.id]&&C.place(p).def.kind==='beam'&&Math.abs(p.along[2])===1).map(p=>{const s=C.place(p),box=mergeBox(s.cells),width=box.max[2]-box.min[2],y=(box.min[1]+box.max[1])/2,x=(box.min[0]+box.max[0])/2;
       return {p,box,width,y,x};}).filter(c=>Math.abs(c.x-(sign===-1?0:L))<4&&Math.abs(c.y-tar.y)<1.8&&c.width>=tar.width*.55&&c.width<=tar.width+1&&Math.abs(c.box.min[2]+c.box.max[2])<1&&visible(c.box,sc.solid,0,sign));
     if(existing.length){const b=existing.sort((a,b)=>Math.abs(a.y-tar.y)-Math.abs(b.y-tar.y))[0];record.appearance[b.p.id]='grille';record.roles.push({role:'grille',status:'existing-part-preview',partIds:[],visibleIds:[b.p.id],previewOnly:true});return true;}
     return false;
   }
   function sideWindow(f){
     const b=f.box,x0=b.left*L,x1=(b.left+b.width)*L,y0=g+(1-b.top-b.height)*d.heightStuds,y1=g+(1-b.top)*d.heightStuds,sc=scene(),axis=unit(2),along=unit(0),opts=[];
     for(const part of ['71709','15458']){
       const spec=C.place(raw('template',part,[0,0,0],axis,along));
       for(const host of sc.free)for(const port of spec.ports){
         if(idx(host.axis)!==idx(port.axis))continue;
         for(const s of [-1,1]){
           const pos=sub(add(host.center,unit(idx(port.axis),s)),port.center);
           if(pos[2]<1||pos[0]<(x0+x1)/2-3||pos[0]>(x0+x1)/2+3||pos[1]<(y0+y1)/2-2||pos[1]>(y0+y1)/2+2)continue;
           const panel=raw('detail-window-a',part,pos,axis,along),shape=C.place(panel),box=mergeBox(shape.cells);
           const overlap=Math.max(0,Math.min(box.max[0],x1)-Math.max(box.min[0],x0))*Math.max(0,Math.min(box.max[1],y1)-Math.max(box.min[1],y0));
           if(overlap<(box.max[0]-box.min[0])*(box.max[1]-box.min[1])*.6||!allFits(shape)||!visible(box,sc.solid,2,1)||shape.cells.some(c=>sc.solid.some(o=>C.cellOverlap(c,o))))continue;
           const mirror=raw('detail-window-b',part,[pos[0],pos[1],-pos[2]],axis,along),ms=C.place(mirror);
           if(!allFits(ms)||!visible(mergeBox(ms.cells),sc.solid,2,-1)||ms.cells.some(c=>sc.solid.some(o=>C.cellOverlap(c,o))))continue;
           function pins(shape,prefix){const opts=[];for(const q of shape.ports)for(const sign of [-1,1]){
             const norm=unit(idx(q.axis),sign),other=sc.map.get(key(add(q.center,norm),q.axis));if(other)opts.push({q,other,norm});}
             for(const a of opts)for(const b of opts)if(a.q.id!==b.q.id&&a.other.id!==b.other.id&&Math.hypot(...sub(a.q.center,b.q.center))>=2)return [a,b].map((p,i)=>raw(prefix+'-pin-'+i,'2780',add(p.q.center,mul(p.norm,.5)),p.q.axis,unit((idx(p.q.axis)+1)%3)));return null;}
           const ap=pins(shape,panel.id),bp=pins(ms,mirror.id);if(ap&&bp)opts.push({score:overlap,added:[panel,mirror,...ap,...bp],paint:{[panel.id]:'side-window',[mirror.id]:'side-window'}});
         }
       }
     }
     const seen=new Set();for(const o of opts.sort((a,b)=>b.score-a.score)){const k=o.added[0].part+'|'+o.added[0].position.join(',');if(seen.has(k))continue;seen.add(k);if(seen.size>12)break;if(tryGroup(o.added,o.paint,'side-window'))return true;}
     return false;
   }
   for(const role of ['headlight','rear-lamp','grille','side-window','windscreen','rear-window']){
     const fs=features.filter(f=>validCue(f)&&f.role===role);
     if(!fs.length){record.roles.push({role,status:'not-extracted',reason:'No reliable reference cue for this role.'});continue;}
     if(role==='side-window'&&deferSideWindow){record.roles.push({role,status:'guide-only',reason:'Deferred to the precise cabin-depth and supported glazing search.'});continue;}
     let placed=false;
     if((role==='headlight'||role==='rear-lamp')&&fs.length===2&&fs.every(f=>['image-left','image-right'].includes(f.pair))&&fs[0].pair!==fs[1].pair&&Math.abs(fs[0].box.left+fs[1].box.left+fs[0].box.width-1)<.02)placed=lampPair(fs,role);
     if(role==='grille')placed=grille(fs[0]);if(role==='side-window')placed=sideWindow(fs[0]);
     if(!placed)record.roles.push({role,status:'guide-only',reason:role==='windscreen'||role==='rear-window'?'Angled transparent glazing geometry is not supported yet.':'No connected exterior module passed the location, clearance and connection gates.'});
   }
   if(record.partIds.length){out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);record.addedParts=record.partIds.length;record.status='nominal-feature-modules';}
   else if(Object.keys(record.appearance).length)record.status='existing-feature-preview';
   return out;
 }
 return Object.freeze({refine});
});
