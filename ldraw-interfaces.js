/* LDraw source-derived *candidate* male interfaces and spur gear clues.
 * This is not a physical fit, collision, force or movement validator.
 * Only complete, explicitly named LDraw primitives are recognised.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LDrawInterfaces=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const SHAFT=new Map([['axle.dat',{kind:'axle',profile:'cross'}],
   ['connect.dat',{kind:'pin',profile:'round',friction:false}],
   ['connect2.dat',{kind:'pin',profile:'round',friction:false}],
   ['confric.dat',{kind:'pin',profile:'round',friction:true}],
   ['confric2.dat',{kind:'pin',profile:'round',friction:true}]]);
 const TOOTH=new Map([['tooth8.dat',8],['tooth16.dat',16],
   ['tooth24.dat',24],['tooth40.dat',40]]);
 const I=[1,0,0,0,1,0,0,0,1],LIMIT=120000;
 const mul=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],
   m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
 const add=(a,b)=>a.map((x,i)=>x+b[i]);
 const compose=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>
   a[3*i]*b[j]+a[3*i+1]*b[j+3]+a[3*i+2]*b[j+6]));
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const magnitude=v=>Math.hypot(...v);
 const round=v=>{const n=Math.round(v*100000)/100000;return n===0?0:n;};
 const toStud=(point,centre)=>[(point[0]-centre[0])/20,
   -(point[1]-centre[1])/20,(point[2]-centre[2])/20].map(round);
 const safePart=path=>/^p\/(?:8\/|48\/)?([a-z0-9_-]+\.dat)$/.exec(path)?.[1]||null;
 function resolve(bundle,parent,name){
   const normalized=name.replace(/\\/g,'/').toLowerCase();
   if(normalized.startsWith('/')||normalized.split('/').includes('..'))throw Error('Invalid LDraw dependency');
   const dir=parent.slice(0,parent.lastIndexOf('/')+1);
   const result=[dir+normalized,'parts/'+normalized,'p/'+normalized].find(p=>Object.hasOwn(bundle.files,p));
   if(!result)throw Error('Missing LDraw dependency: '+normalized);
   return result;
 }
 function axisFrom(m,requireUnitY){
   const x=[m[0],m[3],m[6]],y=[m[1],m[4],m[7]],z=[m[2],m[5],m[8]];
   const len=magnitude(y);
   if(!(len>=.3&&len<=2000)||
     Math.abs(magnitude(x)-1)>.015||Math.abs(magnitude(z)-1)>.015||
     Math.abs(dot(x,y))>.015||Math.abs(dot(x,z))>.015||Math.abs(dot(y,z))>.015||
     (requireUnitY&&Math.abs(len-1)>.015))return null;
   const shifted=[y[0]/len,-y[1]/len,y[2]/len],abs=shifted.map(Math.abs);
   const i=abs.indexOf(Math.max(...abs));
   if(abs[i]<.999||abs.some((v,j)=>j!==i&&v>.025))return null;
   const axis=[0,0,0];axis[i]=Math.sign(shifted[i]);
   return {axis,lengthStuds:round(len/20)};
 }
 function extractCandidateInterfaces(bundle,model){
   if(typeof bundle?.root!=='string'||!bundle.files||!Object.hasOwn(bundle.files,bundle.root)||
     !Array.isArray(model?.center)||model.center.length!==3||!model.center.every(Number.isFinite))return [];
   const candidates=[],teeth=new Map(),active=new Set();let refs=0;
   function walk(path,m,t,depth){
     if(depth>36||active.has(path)||++refs>LIMIT)throw Error('LDraw traversal limit');
     active.add(path);
     for(const line of bundle.files[path].split(/\r?\n/)){
       const bits=line.trim().split(/\s+/);
       if(bits[0]!=='1'||bits.length<15)continue;
       const nums=bits.slice(2,14).map(Number);
       if(nums.length!==12||!nums.every(Number.isFinite))continue;
       const child=resolve(bundle,path,bits.slice(14).join(' '));
       const matrix=compose(m,nums.slice(3));
       const translation=add(mul(m,nums.slice(0,3)),t);
       const primitive=safePart(child);
       const tag=primitive&&SHAFT.get(primitive);
       if(tag){
         const axis=axisFrom(matrix,tag.kind==='pin');
         if(axis){
           const localCenter=toStud(translation,model.center);
           if(localCenter.every(n=>Math.abs(n)<=1000)){
             candidates.push({...tag,localCenter,localAxis:axis.axis,
               lengthStuds:tag.kind==='axle'?axis.lengthStuds:null,
               sourcePrimitive:primitive,status:'candidate'});
           }
         }
       }else if(primitive&&TOOTH.has(primitive)){
         const points=teeth.get(primitive)||[];
         points.push(translation);teeth.set(primitive,points);
       }else walk(child,matrix,translation,depth+1);
     }
     active.delete(path);
   }
   try{walk(bundle.root,I,[0,0,0],0);}catch{return [];}
   // A complete regular ring of standard spur-tooth primitives gives only a
   // tentative centre and tooth count, never exact tooth phase or mesh validity.
   for(const [primitive,positions] of teeth){
     const n=TOOTH.get(primitive);
     if(positions.length!==n)continue;
     const centre=[0,1,2].map(i=>positions.reduce((s,p)=>s+p[i],0)/n);
     const spreads=[0,1,2].map(i=>Math.max(...positions.map(p=>p[i]))-
       Math.min(...positions.map(p=>p[i])));
     const normalIndex=spreads.indexOf(Math.min(...spreads));
     const axes=[0,1,2].filter(i=>i!==normalIndex);
     if(spreads[normalIndex]>.5||spreads[axes[0]]<10||spreads[axes[1]]<10)continue;
     const radii=positions.map(p=>Math.hypot(p[axes[0]]-centre[axes[0]],p[axes[1]]-centre[axes[1]]));
     const mean=radii.reduce((s,v)=>s+v,0)/n;
     if(mean<6||mean>180||Math.max(...radii.map(v=>Math.abs(v-mean)))>Math.max(1.5,mean*.10))continue;
     const axis=[0,0,0];axis[normalIndex]=normalIndex===1?-1:1;
     const localCenter=toStud(centre,model.center);
     if(localCenter.some(v=>Math.abs(v)>1000))continue;
     candidates.push({kind:'gear',profile:'spur',teeth:n,pitchRadiusStuds:n/16,
       localCenter,localAxis:axis,sourcePrimitive:primitive,status:'candidate'});
   }
   // Same primitive can be referenced repeatedly as a surface detail.
   const unique=new Map();
   for(const c of candidates){
     const k=[c.kind,c.profile,c.localCenter.join(','),c.localAxis.map(Math.abs).join(','),
       c.teeth||0].join('|');
     if(!unique.has(k))unique.set(k,c);
   }
   return unique.size>96?[]:[...unique.values()];
 }
 function checkCandidatePair(hint,nominalPart,nominalPort){
   if(!hint||!nominalPart||nominalPart.geometryStatus!=='nominal')
     return {possible:false,reason:'Select a nominal engineering target.'};
   if(hint.kind==='gear'){
     if(nominalPart.kind!=='gear'||nominalPart.profile!=='spur'||hint.profile!=='spur')
       return {possible:false,reason:'Preview spur gears are compared with modelled spur gears only.'};
     return {possible:true,reason:'Potential spur pitch pairing; tooth phase, clearance and meshing are unverified.',
       ratio:nominalPart.teeth/hint.teeth,pitchDistanceStuds:hint.pitchRadiusStuds+nominalPart.pitchRadius};
   }
   if(!nominalPort)return {possible:false,reason:'Select an existing target hole.'};
   const kind=hint.kind||'bore',type=nominalPort.type;
   if(kind==='axle'&&(type==='cross'||type==='round'))
     return {possible:true,reason:'Potential axle-to-hole alignment; grip, length and retention are unverified.'};
   if(kind==='pin'&&type==='round')
     return {possible:true,reason:'Potential pin-to-round-hole alignment; friction and seating remain unverified.'};
   if(kind==='bore'&&hint.type===type)
     return {possible:true,reason:'Matching hole profiles; no fastening or physical joint is implied.'};
   return {possible:false,reason:'This interface profile is incompatible with the selected target.'};
 }
 return Object.freeze({extractCandidateInterfaces,checkCandidatePair});
});