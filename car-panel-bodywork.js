/* v0.63: Source-checked curved panel attachment, never visual-only parts.
 * Conservatively reserve the whole 11 x 3 x 2 bounding cuboid. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork);
 if(local)module.exports=api;else root.TechnicCarPanels=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)),key=v=>v.join(','),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
 function refine(layout){
   if(!layout.panelBodywork||layout.panelBodywork.curved)throw Error('Start with a panel-ready upper layout.');
   const out=copy(layout),p=out.panelBodywork;
   p.curved={count:0,panelIds:[],trials:0,reason:'No mirrored curve pair passed the supported mounting and envelope checks.',physicalFitCertified:false};
   if(layout.mount?.status!=='nominal-mounted')return out;
   let parts=M.validate(layout.placements),review=C.validateAssembly(parts);
   if(!review.ok)throw Error('Unresolved panel-ready assembly.');
   for(let pair=0;pair<2&&parts.length+6<=M.MAX;pair++){
     const used=new Set(review.mates.map(m=>m.host+':'+m.port)),hosts=parts.map(C.place),free=new Map();
     for(const h of hosts)for(const t of h.ports)if(t.type==='round'&&t.depth===1&&Math.abs(t.axis[2])===1&&!used.has(t.id))free.set(key(t.center),t);
     const seeds=[];
     for(const t of free.values()){
       const [x,y,z]=t.center;if(z<=0)continue;
       // All four equally valid lower lateral holes lie at x = ±1, ±3.
       for(const offset of [-3,-1,1,3]){
         const cx=x-offset,cz=z+1;
         const xs=[-3,-1,1,3].map(v=>cx+v).filter(v=>free.has(key([v,y,z]))&&free.has(key([v,y,-z])));
         if(xs.length<2||xs.at(-1)-xs[0]<4)continue;
         seeds.push({cx,y,cz,anchors:[xs[0],xs.at(-1)],score:cz*4+y*.3});
       }
     }
     seeds.sort((a,b)=>b.score-a.score||a.cx-b.cx);
     let found=false;const seen=new Set();
     for(const s of seeds){
       const k=key([s.cx,s.y,s.cz]);if(seen.has(k))continue;seen.add(k);
       if(p.curved.trials>=100)break;p.curved.trials++;
       const added=[],ids=[];
       for(const sign of [-1,1]){
         // Local Y points up; positive local Z faces inward on both sides.
         const axis=[0,0,-sign],along=[-sign,0,0],id='curve-panel-'+pair+'-'+sign;
         added.push(raw(id,'11954',[s.cx,s.y,sign*s.cz],axis,along));ids.push(id);
         for(const x of s.anchors)added.push(raw(id+'-pin-'+x,'2780',[x,s.y,sign*(s.cz-.5)],axis,along));
       }
       const placed=added.filter(a=>a.part==='11954').map(C.place);
       if(placed.some(h=>h.cells.some(c=>!Body.boxFits(layout,c.box,true)||!Body.reserveFits(layout,c.box)||hosts.some(h=>h.cells.some(d=>C.cellOverlap(c,d))))))continue;
       if(!Mount.screenCladding(layout,added).ok)continue;
       const next=parts.concat(added),v=C.validateAssembly(next);
       if(!v.ok||!ids.every(id=>v.mates.filter(m=>m.host===id&&m.type==='pin-joint').length===2))continue;
       parts=next;review=v;found=true;p.curved.panelIds.push(...ids);break;
     }
     if(!found)break;
   }
   const ids=p.curved.panelIds;p.curved.count=ids.length;
   if(ids.length){p.curved.reason=null;p.status='nominal-panelled';p.count+=ids.length;p.panelIds.push(...ids);out.placements=M.validate(parts);out.validation=review;out.bom=M.bom(parts);}
   return out;
 }
 return Object.freeze({refine});
});
