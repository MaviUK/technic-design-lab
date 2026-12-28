/* Original nominal Technic assembly editor. No exact mould geometry. */
(function(root,factory){
 const model=factory(typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,typeof module==='object'&&module.exports?require('./ldraw-interfaces.js'):root.LDrawInterfaces,typeof module==='object'&&module.exports?require('./gear-profile.js'):root.TechnicToothProfile);
 if(typeof module==='object'&&module.exports)module.exports=model;else root.TechnicEditorModel=model;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,I,Tooth){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],AXES=[X,Y,Z],MAX=500,CAPACITY=C.MAX; // MAX preserves the existing automatic-generation budget.
 const add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,n)=>a.map(v=>v*n), sub=(a,b)=>add(a,mul(b,-1)), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>mul(a,1/(Math.hypot(...a)||1));
 const copy=x=>JSON.parse(JSON.stringify(x));
 const nominal=P.catalog.filter(p=>p.geometryStatus==='nominal');
 const placeable=P.catalog.filter(p=>['nominal','preview'].includes(p.geometryStatus));
 const defaultAlong=axis=>[X,Y,Z].find(v=>dot(v,axis)===0).slice();
 function clean(raw){
   const p=C.place(raw);if(p.def.geometryStatus==='research')throw Error('Research-only source geometry is not placeable in the ordinary editor.');
   if(p.position.some(v=>Math.abs(v)>1000))throw Error('Position exceeds the editor range (±1000 studs).');
   const colourKey=raw.colour_key||'unspecified';
   if(!/^(unspecified|rb:\d{1,5})$/.test(colourKey))throw Error('Unknown colour key.');
   return {id:p.id,part:p.part,position:p.position,axis:p.axis,along:p.along||defaultAlong(p.axis),colour_key:colourKey,...(p.shockSpanStuds!==undefined?{shockSpanStuds:p.shockSpanStuds}:{})};
 }
 function validate(raw){
   if(!Array.isArray(raw)||raw.length>CAPACITY)throw Error('Use up to '+CAPACITY+' pieces per assembly.');
   const cleaned=raw.map(clean);
   if(cleaned.filter(p=>P.byId[p.part].kind==='ldraw').length>20)throw Error('Use no more than 20 visual LDraw parts per assembly for responsive editing.');
   if(new Set(cleaned.map(p=>p.id)).size!==cleaned.length)throw Error('Duplicate piece IDs.');
   return cleaned;
 }
 function create(id,part,position=[0,0,0],colour_key='unspecified'){
   return clean({id,part,position,axis:Z,along:X,colour_key});
 }
 function rotate(p,axisIndex,sign=1){
   if(![0,1,2].includes(axisIndex)||![-1,1].includes(sign))throw Error('Invalid rotation.');
   const a=AXES[axisIndex],turn=v=>add(mul(a,dot(a,v)),mul(cross(a,v),sign)).map(v=>v||0);
   return clean({...p,axis:turn(p.axis),along:turn(p.along)});
 }
 function move(p,i,delta){
   if(![0,1,2].includes(i)||!Number.isSafeInteger(delta*2))throw Error('Use half-stud increments.');
   return clean({...p,position:add(p.position,mul(AXES[i],delta))});
 }
 // Map an arbitrary local bore (including the perpendicular frame ports) onto a world axis.
 const signedAxes=AXES.flatMap(v=>[v,mul(v,-1)]);
 const transform=(v,along,axis)=>add(add(mul(along,v[0]),mul(cross(axis,along),v[1])),mul(axis,v[2]));
 function orientFor(p,localAxis,desired){
   const candidates=[];
   for(const axis of signedAxes)for(const along of signedAxes){
     if(dot(axis,along)!==0)continue;
     const world=transform(localAxis,along,axis);
     if(dot(world,desired)!==1)continue;
     candidates.push({axis,along,score:dot(axis,p.axis)*2+dot(along,p.along)});
   }
   candidates.sort((a,b)=>b.score-a.score);
   if(!candidates.length)throw Error('Cannot align that hole direction.');
   return candidates[0];
 }
 function snap(selected,target,{selectedHole=0,targetHole=0,side=1,axialOffset=0}={}){
   if(selected.id===target.id)throw Error('Select a different target.');
   if(![-1,1].includes(side)||!Number.isSafeInteger(axialOffset*2))throw Error('Invalid snap offset.');
   const a=C.place(selected),b=C.place(target);
   if(a.def.kind==='gear'&&b.def.kind==='gear'){
     const distance=a.def.pitchRadius+b.def.pitchRadius;
     if(!Number.isSafeInteger(distance*2))throw Error('These gears require a quarter-stud centre spacing, outside the current grid.');
     return clean({...selected,position:add(b.position,mul(b.along,side*distance)),axis:b.axis,along:b.along});
   }
   if(a.def.kind==='tyre'||b.def.kind==='tyre'){
     const tyre=a.def.kind==='tyre'?a:b,wheel=a.def.kind==='tyre'?b:a;
     if(wheel.def.kind!=='wheel'||!tyre.def.fits.includes(wheel.part))throw Error('Choose a known compatible wheel rim for this tyre.');
     return clean({...selected,position:b.position,axis:b.axis,along:b.along});
   }
   if(a.def.kind==='ldraw'){
     // Source refs provide possible interface alignment, never a mechanically
     // certified joint, actual seating depth, tooth phase, or collision result.
     const options=[...a.candidatePorts,...a.candidateInterfaces];
     const hint=options[Number(selectedHole)],targetPort=b.ports[Number(targetHole)];
     if(!hint)throw Error('Choose a source-derived connector candidate.');
     const judgement=I.checkCandidatePair(hint,b.def,targetPort);
     if(!judgement.possible)throw Error(judgement.reason);
     const targetAxis=hint.kind==='gear'?b.axis:targetPort.axis;
     const orientation=orientFor(a,hint.localAxis,targetAxis);
     const anchor=hint.kind==='gear'
       ?add(b.position,mul(b.along,side*judgement.pitchDistanceStuds))
       :hint.kind==='axle'||hint.kind==='pin'
         ?targetPort.center
         :add(targetPort.center,mul(targetPort.axis,side));
     const position=sub(anchor,transform(hint.localCenter,orientation.along,orientation.axis));
     return clean({...selected,position,axis:orientation.axis,along:orientation.along});
   }
   if(a.def.geometryStatus==='preview'||b.def.geometryStatus==='preview')throw Error('Attachment for this preview-only part is not modelled. Move it manually.');
   if(a.rod&&b.rod)throw Error('A shaft needs a compatible hole as its target.');
   const port=(part,i)=>{const p=part.ports[Number(i)];if(!p)throw Error('Choose an existing hole.');return p;};
   let position,axis,along;
   if(a.rod){
     const hole=port(b,targetHole);
     if(a.rod.kind==='stud-pin'){if(hole.type!=='round'||hole.depth!==1||axialOffset!==0)throw Error('A half pin needs a complete round bore and no offset.');const axis=mul(hole.axis,side).map(v=>v||0);return clean({...selected,position:hole.center,axis,along:defaultAlong(axis)});}
     if(a.rod.kind==='pin'&&(hole.type!=='round'||hole.depth!==1))throw Error('Pins require round holes of one-stud depth; use an axle for a cross hole.');
     axis=hole.axis;
     position=add(hole.center,mul(axis,a.rod.kind==='pin'?side*.5:axialOffset));
     if(a.def.kind==='stopped-axle')position=sub(position,mul(axis,a.def.rodCentre));
     if(a.rod.kind==='axle'&&Math.abs(axialOffset)+hole.depth/2>a.rod.length/2+1e-8)throw Error('Axle offset leaves the bore unseated.');
     along=defaultAlong(axis);
   }else{
     const hole=port(a,selectedHole),targetPort=b.rod?null:port(b,targetHole);
     if(b.rod?.kind==='pin'&&(hole.type!=='round'||hole.depth!==1))throw Error('Pins require round holes of one-stud depth.');
     const desired=b.rod?b.axis:targetPort.axis;
     if(b.rod?.kind==='stud-pin'&&(hole.type!=='round'||hole.depth!==1||axialOffset!==0))throw Error('A half pin needs a complete round bore and no offset.');
     ({axis,along}=orientFor(a,hole.localAxis,desired));
     const depth=targetPort?Math.ceil((hole.depth+targetPort.depth)-1e-8)/2:0;
     const offset=b.rod?(b.rod.kind==='pin'?side*.5:axialOffset):side*depth;
     if(b.rod?.kind==='axle'&&Math.abs(offset)+hole.depth/2>b.rod.length/2+1e-8)throw Error('Axle offset leaves the bore unseated.');
     const center=add(b.rod?b.rod.center:targetPort.center,mul(desired,offset));
     position=sub(center,transform(hole.localCenter,along,axis));
   }
   return clean({...selected,position,axis,along});
 }
 function bom(raw){
   const tally=new Map();
   for(const p of validate(raw)){const k=p.part+'|'+p.colour_key,row=tally.get(k)||{id:p.part,name:P.byId[p.part].name,colour_key:p.colour_key,quantity:0};row.quantity++;tally.set(k,row);}
   return [...tally.values()].sort((a,b)=>a.id.localeCompare(b.id)||a.colour_key.localeCompare(b.colour_key));
 }
 function snapshot(raw){
   const placements=validate(raw); if(!placements.length)return null;
   const modelSources=[...new Set(placements.filter(p=>P.byId[p.part].kind==='ldraw').map(p=>p.part))]
     .map(id=>({id,modelId:P.byId[id].modelId,name:P.byId[id].name}));
   return {kind:'custom',parameters:{editor:'3d-v1'},
     result:{placements,modelSources,validation:C.validateAssembly(placements)},parts:bom(placements)};
 }
 function restore(design){if(design?.kind!=='custom'||design.parameters?.editor!=='3d-v1')return null;const p=validate(design.result?.placements);return p.length?p:null;}
 function example(mode='pin'){
   if(mode==='pin')return C.beamCoupon({beam:'32524',pin:'2780',index:0,offset:0,secondPin:true}).placements.map(clean);
   if(mode==='gear'){
     const host=create('bearing','32316'),small=create('driver','10928',[1,0,1]),large=create('driven','3648b',[3,0,1]);
     return [host,small,large,create('shaft-1','4519',[1,0,.5]),create('shaft-2','4519',[3,0,.5])];
   }
   if(mode==='rolling'){
     const result=[create('frame','64179')];
     for(const [i,x] of [-2,2].entries()){
       result.push(clean({id:'axle-'+i,part:'3737',position:[x,0,0],axis:Y,along:X}));
       for(const side of [-1,1]){
         const rim=clean({id:'rim-'+i+'-'+side,part:'55982',position:[x,side*3.5,0],axis:Y,along:X});
         result.push(rim,snap(create('tyre-'+i+'-'+side,'30648'),rim));
       }
     }
     // Lay the rolling chassis flat, with axle axes horizontal and tyres vertical.
     return result.map(p=>clean({...rotate(p,0),position:[p.position[0],-p.position[2]||0,p.position[1]]}));
   }
   throw Error('Unknown example.');
 }
 function bounds(raw){
   // Streaming extent reduction avoids allocating every solid box at once and
   // passing a very large array into Math.min/max on detailed assemblies.
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let count=0;
   const include=b=>{count++;for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],b.min[i]);hi[i]=Math.max(hi[i],b.max[i]);}};
   for(const item of raw){const p=C.place(item);if(p.rod)include(p.rod.box);for(const c of p.cells)include(c.box);}
   if(!count)return {center:[0,0,0],size:[7,7,7],floor:-.5};
   return {center:lo.map((v,i)=>(v+hi[i])/2),size:sub(hi,lo),floor:lo[1]};
 }
 // Generate original simplified triangular solids in local coordinates (Z = bore/shaft axis).
 function mesh(def,segments=32){
   if(def.kind==='ldraw')return def.mesh;
   const vs=[],ns=[];
   const tri=(a,b,c)=>{const n=norm(cross(sub(b,a),sub(c,a)));vs.push(...a,...b,...c);ns.push(...n,...n,...n);};
   const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
   const plane=(xy,z)=>[xy[0],xy[1],z];
   const circle=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r];
   const crossRadius=(t,r)=>Math.min(r/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))),r*.42/Math.min(Math.max(1e-9,Math.abs(Math.cos(t))),Math.max(1e-9,Math.abs(Math.sin(t)))));
   const N=[12,16,24,32].includes(segments)?segments:32;
   function ring(cx,outer,inner,half,{count=N,cy=0,cz=0,direction=Z}={}){
     const along=defaultAlong(direction);
     const world=v=>add([cx,cy,cz],transform(v,along,direction));
     const pos=(xy,z)=>world([xy[0],xy[1],z]);
     for(let i=0;i<count;i++){
       const ta=i*2*Math.PI/count,tb=(i+1)*2*Math.PI/count;
       const coord=(t,fn)=>fn(t);
       const a=coord(ta,outer),b=coord(tb,outer),c=coord(tb,inner),d=coord(ta,inner);
       quad(pos(a,half),pos(b,half),pos(c,half),pos(d,half));
       quad(pos(d,-half),pos(c,-half),pos(b,-half),pos(a,-half));
       quad(pos(a,-half),pos(b,-half),pos(b,half),pos(a,half));
       quad(pos(d,-half),pos(d,half),pos(c,half),pos(c,-half));
     }
   }
   function shaft(len,shape,z0=0){
     for(let i=0;i<N;i++){
       const a=shape(i*2*Math.PI/N),b=shape((i+1)*2*Math.PI/N),lo=z0-len/2,hi=z0+len/2;
       quad(plane(a,lo),plane(b,lo),plane(b,hi),plane(a,hi));
       tri([0,0,hi],plane(a,hi),plane(b,hi));tri([0,0,lo],plane(b,lo),plane(a,lo));
     }
   }
   function box(center,half){
     const v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p=>add(center,p.map((v,i)=>v*half[i])));
     for(const f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]])quad(...f.map(i=>v[i]));
   }
   function rodX(x0,x1,r){
     for(let i=0;i<N;i++){
       const a=circle(i*2*Math.PI/N,r),b=circle((i+1)*2*Math.PI/N,r);
       const lo=p=>[x0,p[0],p[1]],hi=p=>[x1,p[0],p[1]];
       quad(lo(a),lo(b),hi(b),hi(a));tri([x0,0,0],lo(b),lo(a));tri([x1,0,0],hi(a),hi(b));
     }
   }
   const round=t=>circle(t,.30),crossHole=t=>circle(t,crossRadius(t,.30));
   const square=t=>circle(t,Math.min(.5/Math.max(.000001,Math.abs(Math.cos(t))),.5/Math.max(.000001,Math.abs(Math.sin(t)))));
   if(def.kind==='technic-brick'){
     const half=def.holeXs.length===1?1:.5;
     for(const x of def.holeXs){
       const outer=t=>{const c=Math.cos(t),s=Math.sin(t);return circle(t,Math.min(half/Math.max(1e-8,Math.abs(c)),(s>=0?.5:.7)/Math.max(1e-8,Math.abs(s))));};
       ring(x,outer,round,.5);
     }
     for(const x of def.studXs)ring(x,t=>circle(t,.3),t=>circle(t,.22),.09,{cy:.59,direction:Y});
   }else if(def.kind==='plate'||def.kind==='tile'){
     // Original simplified face details; reserve the same conservative tile
     // bounding cells and stud sockets in the nominal connection model.
     if(def.roundFace)ring(0,t=>circle(t,.5),t=>circle(t,.001),.2,{cy:-.2,direction:Y});
     else if(def.grilleFace){box([.5,-.28,0],[1,.12,.5]);for(const z of [-.36,0,.36])box([.5,-.08,z],[1,.08,.10]);}
     else box([(def.length-1)/2,-.2,(def.width-1)/2],[def.length/2,.2,def.width/2]);
     if(def.kind==='plate')for(let x=0;x<def.length;x++)for(let z=0;z<def.width;z++)ring(x,t=>circle(t,.3),t=>circle(t,.001),.09,{cy:.09,cz:z,direction:Y});
   }else if(def.kind==='slope'){
     // Extrude an original simplified longitudinal profile, high end at local x=0.
     const p=[[-.5,0],[def.length-.5,0],[def.length-.5,def.lowHeight],...(def.plateau?[[def.plateau-.5,def.height]]:[]),[-.5,def.height]];
     const v=(a,z)=>[a[0],a[1],z];
     for(let i=1;i<p.length-1;i++){tri(v(p[0],.5),v(p[i],.5),v(p[i+1],.5));tri(v(p[0],-.5),v(p[i+1],-.5),v(p[i],-.5));}
     for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];quad(v(a,-.5),v(b,-.5),v(b,.5),v(a,.5));}
     for(let x=0;x<def.plateau;x++)ring(x,t=>circle(t,.3),t=>circle(t,.001),.09,{cy:def.height+.09,direction:Y});
   }else if(def.kind==='beam'){
     for(let i=0;i<def.holes;i++){
       const outer=t=>{const x=Math.cos(t),y=Math.sin(t);const rounded=(i===0&&x<0)||(i===def.holes-1&&x>0);const r=rounded?.47:Math.min(.5/Math.max(.000001,Math.abs(x)),.47/Math.max(.000001,Math.abs(y)));return circle(t,r);};
       const inner=t=>circle(t,def.portTypes[i]==='cross'?crossRadius(t,.30):.30);
       ring(i,outer,inner,.45);
     }
   }else if(def.cadSkin){
     for(const p of def.ports)ring(p.center[0],square,round,.5,{cy:p.center[1],cz:p.center[2],direction:p.axis});
     for(const b of def.bodyBoxes)box(b.center,b.half);
   }else if(def.kind==='panel'||def.kind==='curved-panel'){
     const curved=def.kind==='curved-panel';
     // Original simplified geometry; flat faces are continuous, edge
     // openings use the same source-checked nominal locations as physics.
     for(let x=-(def.length-1)/2;x<=(def.length-1)/2;x++)for(let y=curved?0:-(def.width-1)/2;y<=(curved?2:(def.width-1)/2);y++)for(let z=curved?-1:0;z<=0;z++){
       const c=[x,y,z],p=def.ports.find(p=>p.center.every((v,i)=>v===c[i]));
       if(p)ring(x,square,round,.5,{cy:y,cz:z,direction:p.axis});
       else if(!curved||(y===0&&z===0)||(y===2&&z===-1))box(c,[.5,.5,.5]);
     }
     if(curved){
       // Original rounded transition between lower and upper rows;
       // collision remains the larger rectangular reservation.
       const profile=[[.5,.5],[.75,.44],[1,.25],[1.25,-.04],[1.5,-.5],[1.5,-1.5],[1.25,-1.25],[1,-1],[.75,-.75],[.5,-.5]];
       const a=-5.5,b=5.5;for(let i=0;i<profile.length;i++){const [y,z]=profile[i],[yy,zz]=profile[(i+1)%profile.length];quad([a,y,z],[b,y,z],[b,yy,zz],[a,yy,zz]);}
       for(let i=1;i<profile.length-1;i++){const pts=[profile[0],profile[i],profile[i+1]];tri(...pts.map(([y,z])=>[a,y,z]));tri(...pts.slice().reverse().map(([y,z])=>[b,y,z]));}
     }
   }else if(def.kind==='connector'){
     for(const p of def.ports)ring(p.center[0],def.roundedThinEnds&&p.type==='cross'?t=>circle(t,.45):square,t=>circle(t,p.type==='cross'?crossRadius(t,.30):.30),def.thinArm?.25:.5,{cy:p.center[1],cz:p.center[2],direction:p.axis});
     // The connection envelope includes the curved infill as full cells.
     for(const c of def.bodyCells||[])box(c,[.5,.5,.5]);
     for(const b of def.bodyBoxes||[])box(b.center,b.half);
   }else if(def.kind==='frame'){
     for(const p of def.ports)ring(p.center[0],square,round,.5,{cy:p.center[1],direction:p.axis});
   }else if(def.kind==='gear'){
     if(def.profile==='spur'&&def.geometryStatus==='nominal'&&Tooth){
       // The 3D nominal gear's polygon samples now match the same 2D
       // involute-inspired outline used in the phase trial. It is NOT
       // measured mould geometry or a verified involute tooth profile.
       const outline=Tooth.outline(def),inner=v=>crossHole(v.theta);
       const outer=(v,z)=>[v.x,v.y,z],
         bore=(v,z)=>[...inner(v),z];
       for(let i=0;i<outline.length;i++){
         const a=outline[i],b=outline[(i+1)%outline.length];
         quad(outer(a,.45),outer(b,.45),bore(b,.45),bore(a,.45));
         quad(bore(a,-.45),bore(b,-.45),outer(b,-.45),outer(a,-.45));
         quad(outer(a,-.45),outer(b,-.45),outer(b,.45),outer(a,.45));
         quad(bore(a,-.45),bore(a,.45),bore(b,.45),bore(b,-.45));
       }
     }else{
       // The preview-only non-spur/pitch-only gears keep legacy diagrammatic
       // meshes; they never participate in the nominal phase validator.
       const n=def.teeth,root=Math.max(.38,def.pitchRadius-.14);
       const tooth=t=>{const phase=Math.round(t/(2*Math.PI)*n*6)%6;return circle(t,[0,5].includes(phase)?root:[1,4].includes(phase)?def.pitchRadius:def.radius);};
       ring(0,tooth,crossHole,.45,{count:n*6});
     }
   }else if(def.kind==='wheel'){
     if(def.hubDepth){
       // Original simplified rim, six spokes, actual nominal keyed bore depth.
       ring(0,t=>circle(t,def.radius),t=>circle(t,def.radius*.82),def.depth/2,{count:48});
       ring(0,t=>circle(t,.6),crossHole,def.hubDepth/2,{cz:def.hubOffset,count:32});
       for(let i=0;i<6;i++){
         const t=i*Math.PI/3,dir=[Math.cos(t),Math.sin(t)],side=[-dir[1],dir[0]],r0=.55,r1=def.radius*.84,w=.14,z=def.hubOffset;
         const v=(r,s,h)=>[r*dir[0]+s*side[0],r*dir[1]+s*side[1],z+h];
         const vs=[v(r0,-w,-.22),v(r1,-w,-.22),v(r1,w,-.22),v(r0,w,-.22),v(r0,-w,.22),v(r1,-w,.22),v(r1,w,.22),v(r0,w,.22)];
         for(const f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])quad(...f.map(j=>vs[j]));
       }
     }else{
       ring(0,t=>circle(t,def.radius),crossHole,def.depth/2,{count:Math.max(N,32)});
       // Raised rim lip, centre hub remains visibly axle-keyed.
       ring(0,t=>circle(t,def.radius),t=>circle(t,def.radius*.83),def.depth/2+.035,{count:Math.max(N,32)});
     }
   }else if(def.kind==='tyre'){
     ring(0,t=>circle(t,def.radius*(Math.round(t/(2*Math.PI)*48)%2?.994:1)),t=>circle(t,def.innerRadius),def.depth/2,{count:48});
   }else if(def.kind==='shock'){
     ring(0,t=>circle(t,.46),round,.45);ring(def.eyeSpan,t=>circle(t,.46),round,.45);
     rodX(.35,def.eyeSpan-.35,.19);rodX(.42,2.2,.35);
     // Helical spring represented by eight-sided swept wire along the shock's X axis.
     const coils=9,steps=coils*12,R=.34,wire=.065,start=1.1,end=def.eyeSpan-.65;
     function coil(i,k){const t=i/steps*coils*2*Math.PI,psi=k/8*2*Math.PI;return [start+(end-start)*i/steps+wire*Math.sin(psi),(R+wire*Math.cos(psi))*Math.cos(t),(R+wire*Math.cos(psi))*Math.sin(t)];}
     for(let i=0;i<steps;i++)for(let k=0;k<8;k++)quad(coil(i,k),coil(i+1,k),coil(i+1,(k+1)%8),coil(i,(k+1)%8));
   }else if(def.kind==='rack'){
     box([0,-.12,0],[def.length/2,.29,.44]);for(let i=0;i<10;i++)box([-1.8+i*.4,.24,0],[.12,.14,.43]);
   }else if(def.kind==='link'){
     ring(-(def.length-1)/2,t=>circle(t,.43),t=>circle(t,.28),.32);
     ring((def.length-1)/2,t=>circle(t,.43),t=>circle(t,.28),.32);
     rodX(-(def.length-1)/2+.35,(def.length-1)/2-.35,.15);
   }else if(def.kind==='bush'){ring(0,t=>circle(t,def.radius??.47),t=>circle(t,crossRadius(t,.30)),.45*def.length);}
   else if(def.kind==='pin'){shaft(1.94,t=>circle(t,.25));shaft(.15,t=>circle(t,.36));shaft(.12,t=>circle(t,.29),.83);shaft(.12,t=>circle(t,.29),-.83);}
   else if(def.kind==='stud-pin'){shaft(.94,t=>circle(t,.25));shaft(.10,t=>circle(t,.36),.45);shaft(.2,t=>circle(t,.30),.60);}
   else if(def.kind==='axle'){shaft(def.length-.05,t=>circle(t,crossRadius(t,.29)));}
   else if(def.kind==='stopped-axle'){shaft(def.rodLength,t=>circle(t,crossRadius(t,.29)),def.rodCentre);shaft(def.flangeDepth,t=>circle(t,def.flangeRadius),def.flangeCentre);}
   else throw Error('No nominal mesh for '+def.id);
   return {positions:new Float32Array(vs),normals:new Float32Array(ns)};
 }
 return Object.freeze({nominal,placeable,MAX,CAPACITY,AXES,add,sub,mul,dot,cross,norm,copy,clean,validate,create,rotate,move,snap,bom,snapshot,restore,bounds,mesh,example});
});
