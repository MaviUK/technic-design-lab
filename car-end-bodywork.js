/* Nominal front and rear body faces on two supported pin connections.
 * No invented headlights, bumper moulds or grille texture. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview);if(local)module.exports=api;else root.TechnicCarEnds=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],NZ=[0,0,-1],beams={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
 const raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),copy=x=>JSON.parse(JSON.stringify(x)),key=(x,y)=>x+','+y;
 const scope='Connected front and rear face panels or liftarm edge courses using free vertical round bores and fully seated two-hole pins. Shape, static tyre reservations and conservative nominal collisions checked. No exact grille, lighting, bumper, structural strength or physical fit claim.';
 function refine(layout,{maxParts=250,largeContours=false}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.endBodywork)throw Error('A scale concept without end bodywork is required.');
   const out=copy(layout),d=out.dimensions,front=out.source.frontEnd,base=out.placements.slice();let parts=base,review=C.validateAssembly(parts);
   if(!review.ok)throw Error('End bodywork requires a valid nominal assembly.');
   if(!Number.isInteger(maxParts)||maxParts<parts.length||maxParts>(largeContours?M.CAPACITY:M.MAX))throw Error('Invalid end-bodywork budget.');
   const roles=[],appearance={},ids=[];let trials=0;
   const record={status:'withheld',scope,roles,appearance,partIds:ids,addedParts:0,trials:0,physicalFitCertified:false,staticOnly:true};
   out.endBodywork=record;if(layout.mount?.status!=='nominal-mounted')return out;
   function fits(p,visible,hosts){return C.place(p).cells.every(c=>Body.boxFits(layout,c.box,visible)&&Body.reserveFits(layout,c.box)&&!hosts.some(b=>C.cellOverlap(c,b)));}
   function pairs(zs,maxZ=null){const set=new Set(zs);return [...set].filter(z=>z>0&&set.has(-z)&&(!maxZ||z<=maxZ)).sort((a,b)=>b-a);}
   function candidates(role,isLeft){
     const used=new Set(review.mates.map(m=>m.host+':'+m.port)),hosts=parts.map(C.place),occupied=hosts.flatMap(p=>p.cells),groups=new Map(),axle=isLeft?d.axlesStuds[0]:d.axlesStuds[1];
     const near=x=>isLeft?x<=axle-1:x>=axle+1;
     for(const host of hosts)for(const t of host.ports){const [x,y,z]=t.center;if(!near(x)||t.type!=='round'||t.depth!==1||Math.abs(t.axis[1])!==1||used.has(t.id))continue;const k=key(x,y);if(!groups.has(k))groups.set(k,{x,y,zs:[]});groups.get(k).zs.push(z);}
     const options=[];
     for(const {x,y,zs} of groups.values()){
       const tag='end-'+role,dist=isLeft?x:d.lengthStuds-x;
       for(const anchor of pairs(zs)){
         for(const support of [false,true]){
           // A separate transverse beam provides interior edge bores
           // where distant chassis rails cannot meet the panel directly.
           let before=[],nextHostY=y,free=zs.slice(),localOccupied=occupied;
           if(support){
             const span=2*anchor+1;
             if(!beams[span]||parts.length+6>maxParts)continue;
             const cross=raw(tag+'-support',beams[span],[x,y+1,-anchor],Y,Z);
             if(!fits(cross,false,occupied))continue;
             before=[cross,...[-anchor,anchor].map(z=>raw(tag+'-support-pin-'+z,'2780',[x,y+.5,z]))];
             nextHostY=y+1;free=C.place(cross).ports.filter(t=>Math.abs(t.center[2])<anchor).map(t=>t.center[2]);
             localOccupied=occupied.concat(C.place(cross).cells);
           }
           for(const spec of [{part:'64782',length:11,height:5},{part:'15458',length:11,height:3},{part:'71709',length:7,height:3},...[15,13,11,9,7,5,3].map(n=>({part:beams[n],length:n,height:1}))]){
             // Only the documented complete edge holes may seat pins.
             const panel=spec.height>1,face=raw(tag+'-face',spec.part,panel?[x,nextHostY+(spec.height+1)/2,0]:[x,nextHostY+1,-(spec.length-1)/2],panel?X:Y,panel?NZ:Z);
             if(!fits(face,true,localOccupied))continue;
             const shape=C.place(face),possible=shape.ports.filter(t=>Math.abs(t.axis[1])===1&&t.center[1]===nextHostY+1&&free.includes(t.center[2])).map(t=>t.center[2]);
             for(const z of pairs(possible).filter(z=>z>=1).slice(0,1)){
               // Limit unsupported overhang of liftarms; panel edge
               // bores are set by source geometry rather than invented.
               if(!panel&&(spec.length-1)/2-z>3)continue;
               const pins=[-z,z].map(i=>raw(tag+'-face-pin-'+i,'2780',[x,nextHostY+.5,i]));
               const added=before.concat(face,pins);if(parts.length+added.length>maxParts)continue;
               const score=spec.length*spec.height*.75-dist*3-(support?2:0);
               options.push({added,face,role,score,x,panel,width:spec.length,height:spec.height,anchorZs:[-z,z],support,dist});
             }
           }
         }
       }
     }
     return options.sort((a,b)=>b.score-a.score||a.added.length-b.added.length||a.dist-b.dist);
   }
   for(const role of ['front','rear']){
     const opts=candidates(role,role==='front'?front==='left':front==='right');let built=null;
     const baseline=Shape.review({...out,placements:parts}),seen=new Set();
     for(const c of opts){
       const k=c.added.map(a=>a.part+':'+a.position.join(',')).join('|');if(seen.has(k))continue;seen.add(k);
       if(trials>=60)break;trials++;
       if(!Mount.screenCladding(layout,c.added).ok)continue;
       const next=parts.concat(c.added),v=C.validateAssembly(next);if(!v.ok)continue;
       const valid=c.added.filter(a=>a.part==='2780').every(a=>v.mates.filter(m=>m.shaft===a.id&&m.type==='pin-joint').length===2);
       if(!valid)continue;
       const after=Shape.review({...out,placements:next});if(after.meanOverlapPercent<=baseline.meanOverlapPercent)continue;
       built={...c,next,v,after};break;
     }
     if(!built){roles.push({role,status:'withheld',reason:opts.length?'No connected face increased the whole-envelope overlap within the part budget.':'No supported face fits the sampled end profile and available bores.'});continue;}
     parts=built.next;review=built.v;
     for(const p of built.added){ids.push(p.id);appearance[p.id]=p.id===built.face.id?'body':p.part==='2780'?'pin':'support';}
     roles.push({role,status:'nominal-connected',partId:built.face.id,part:built.face.part,station:built.x,widthStuds:built.width,heightStuds:built.height,panel:built.panel,anchorZs:built.anchorZs,supportedByCrossbar:built.support,addedParts:built.added.length});
   }
   if(ids.length){record.status='nominal-end-bodywork';record.addedParts=ids.length;out.placements=M.validate(parts);out.validation=review;out.bom=M.bom(parts);}
   record.trials=trials;record.partBudget=maxParts;return out;
 }
 return Object.freeze({refine});
});

