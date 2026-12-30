/* Original-source research only: two fixed native backing plates on either
 * face of an existing mounting course, joined by two separate keyed axles.
 * The extended port rows can host independently anchored thin bearings.
 * No physical fit, preload, clutch or loaded motion is asserted. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),Steer=require('./car-registered-front-steering');
const E=1e-7,near=(a,b)=>Math.abs(a-b)<E,eq=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i])),abs=a=>a.map(Math.abs),mirror=a=>[a[0],a[1],-a[2]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dir=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),at=(p,y)=>[p[0],y,p[2]],flags={physicalFitCertified:false,loadedMotionCertified:false,releaseEligible:false};
function column(label,a,b,c){
 const seats=[a,b,c].sort((x,y)=>x.center[1]-y.center[1]);if(new Set(seats.map(x=>x.host)).size!==3||!seats.every(x=>['round','cross'].includes(x.type)&&near(x.depth,1)&&near(x.center[0],b.center[0])&&near(x.center[2],b.center[2]))||!near(seats[1].center[1]-seats[0].center[1],1.5)||!near(seats[2].center[1]-seats[1].center[1],1.5))return null;
 const lo=seats[0].center[1]-.5,hi=seats[2].center[1]+.5,shaft=Steer.bestShaft((lo-.525)*20,(hi+.525)*20);if(!shaft)return null;
 const ax=raw(label+'-axle',shaft.part,at(b.center,shaft.centerLdu/20)),bushes=[lo-.275,seats[0].center[1]+.75,seats[1].center[1]+.75,hi+.275].map((y,i)=>raw(label+'-bush-'+i,'4265c',at(b.center,y))),added=[ax,...bushes],expected=seats.map(x=>({shaft:ax.id,host:x.host,port:x.port,type:x.type==='cross'?'keyed':'free-rotation'})).concat(bushes.map(x=>({shaft:ax.id,host:x.id,port:0,type:'keyed'})));
 try{added.forEach(C.place);if(!B.audit(added).complete)return null;}catch{return null;}return {added,expected,minimumKeyMarginLdu:shaft.minimumKeyMarginLdu,span:[lo,hi]};
}
function candidates(retained,v,fx,y,limit=3){
 const used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),fixed=retained.map(C.place),hostCells=fixed.filter(x=>!x.rod&&x.def.kind!=='ldraw').flatMap(x=>x.cells),seats=fixed.filter(p=>/^(mount-frame-|wheelbase-|frame-)/.test(p.id)).flatMap(p=>p.ports.filter(t=>['round','cross'].includes(t.type)&&near(t.depth,1)&&Math.abs(t.axis[1])===1&&!used.has(t.id)&&Math.abs(t.center[0]-fx)<=5&&Math.abs(t.center[1]-y)<=2.5&&Math.abs(t.center[2])>=2).map(t=>({host:p.id,port:t.index,center:t.center,type:t.type,depth:t.depth}))),left=seats.filter(t=>t.center[2]<0),right=seats.filter(t=>t.center[2]>0),diag={rootPorts:seats.length,poses:0,geometry:0,pivotRows:0,nominalTested:0,nominalAccepted:0,rejected:{},best:[]},opts=[],seen=new Set(),seenShapes=new Set();
 const seat=(p,t)=>({host:p.id,port:t.index,center:t.center,type:t.type,depth:t.depth}),atPort=(p,c)=>p.ports.find(t=>['round','cross'].includes(t.type)&&near(t.depth,1)&&Math.abs(t.axis[1])===1&&eq(t.center,c)),rightOf=x=>right.find(q=>q.type===x.type&&eq(q.center,mirror(x.center)));
 const stock=['32526','32524','32316','32523','43857','40490','32525'].filter(x=>Native.parts[x]);
 for(const part of stock)for(const a of [[0,1,0],[0,-1,0]])for(const along of dir){
  let t;try{t=C.place(raw('template',part,[0,0,0],a,along));}catch{continue;}
  const pp=t.ports.filter(p=>p.type==='round'&&near(p.depth,1)&&Math.abs(p.axis[1])===1);
  for(const p of pp)for(const root of left){const other=rightOf(root);if(!other)continue;const pos=root.center.map((x,i)=>x-p.center[i]),sig=JSON.stringify([part,pos,a,along]);if(seen.has(sig))continue;seen.add(sig);diag.poses++;const core=raw('virtual-backing',part,pos,a,along),L=C.place(core);
   const roots=L.ports.flatMap(t=>t.type==='round'?left.filter(q=>eq(q.center,t.center)&&rightOf(q)):[]);if(roots.length<2)continue;
   const prefix='mount-frame-steer-backing-'+diag.poses,axesR=mirror(a).map(x=>-x),alongR=mirror(along),pL=raw(prefix+'-left-lower',part,at(pos,pos[1]-1.5),a,along),pU=raw(prefix+'-left-upper',part,at(pos,pos[1]+1.5),a,along),qL=raw(prefix+'-right-lower',part,mirror(pL.position),axesR,alongR),qU=raw(prefix+'-right-upper',part,mirror(pU.position),axesR,alongR),pieces=[pL,pU,qL,qU],placed=pieces.map(C.place);
   if(placed.some(p=>p.cells.some(c=>hostCells.some(d=>C.cellOverlap(c,d)))))continue;diag.geometry++;
   const k=JSON.stringify(placed.map(p=>p.cells.map(c=>[c.box.min,c.box.max]).sort()));if(seenShapes.has(k))continue;seenShapes.add(k);
   for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++){const rs=[roots[i],roots[j]];if(Math.hypot(rs[0].center[0]-rs[1].center[0],rs[0].center[2]-rs[1].center[2])<2-E)continue;
    const rsR=rs.map(rightOf),occupied=rs.map(x=>[x.center[0],x.center[2]]),free=L.ports.filter(t=>t.type==='round'&&near(t.depth,1)&&!occupied.some(q=>eq(q,[t.center[0],t.center[2]]))),corridors=[];
    for(const px of [fx-1,fx+1])for(const outer of [8,9,10]){const row=free.filter(t=>near(t.center[2],-outer)&&Math.abs(t.center[0]-px)>=1-E&&Math.abs(t.center[0]-px)<=6+E);if(row.length>=2&&Math.max(px,...row.map(p=>p.center[0]))-Math.min(px,...row.map(p=>p.center[0]))<=6+E)corridors.push({px,outer,ports:row.map(p=>p.center)});}
    if(!corridors.length)continue;diag.pivotRows++;
    const cols=[];for(const [z,rr] of [[0,rs],[1,rsR]])for(const [k,r] of rr.entries()){const low=placed[z*2],high=placed[z*2+1],a=atPort(low,at(r.center,r.center[1]-1.5)),b=atPort(high,at(r.center,r.center[1]+1.5));if(!a||!b)continue;const c=column(prefix+'-column-'+z+'-'+k,seat(low,a),r,seat(high,b));if(c)cols.push(c);}
    if(cols.length!==4)continue;const added=pieces.concat(cols.flatMap(c=>c.added)),expected=cols.flatMap(c=>c.expected);opts.push({added,expected,proof:{part,frameRootPorts:rs.concat(rsR),corridors,columnsPerSide:2,spacerDepth:.5,marginLdu:Math.min(...cols.map(c=>c.minimumKeyMarginLdu)),...flags},rank:corridors.length*10+Math.max(...corridors.map(x=>x.ports.length))});
   }
  }
 }
 opts.sort((a,b)=>b.rank-a.rank||a.added[0].id.localeCompare(b.added[0].id));const out=[];
 for(const o of opts.slice(0,80)){diag.nominalTested++;let q;try{q=C.validateAssembly(retained.concat(o.added));}catch(e){diag.rejected.grid=(diag.rejected.grid??0)+1;continue;}if(!q.ok){for(const x of q.issues.slice(0,3))diag.rejected[x.code]=(diag.rejected[x.code]??0)+1;continue;}if(!v.mates.every(m=>q.mates.some(n=>same(m,n)))||q.mates.length!==v.mates.length+o.expected.length||!o.expected.every(m=>q.mates.some(n=>Object.entries(m).every(([k,p])=>n[k]===p)))){diag.rejected.graph=(diag.rejected.graph??0)+1;continue;}if(!B.audit(o.added).complete||!B.verifyRoundTrip(retained.concat(o.added)).unchanged)continue;diag.nominalAccepted++;diag.best.push(o.proof);out.push({...o,validation:q});if(out.length>=limit)break;}
 return {options:out,diag};
}
module.exports=Object.freeze({column,candidates,flags});
