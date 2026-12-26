const assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),P=require('../car-differential-source-profile'),Q=require('../car-differential-shifted-search'),T=require('../car-differential-input-source-profile');
const down=x=>Math.floor(x*1e6)/1e6,up=x=>Math.ceil(x*1e6)/1e6;
function measure(folder){
 const crown=P.records.find(r=>r.id==='crown'),ts=S.triangles(L.parse(S.bundle(folder,crown.modelId)),crown),delta=Q.search().selected.proof.caseShiftRangeLdu;
function clip(poly,z,lower){const inside=p=>lower?p[2]>=z:p[2]<=z,out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],x=inside(a),y=inside(b);if(x)out.push(a);if(x!==y){const t=(z-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),z]);}}return out;}


 const bush=L.parse(S.bundle(folder,'32123a')),bt=S.triangles(bush,{position:[20,40,35],matrix:[1,0,0,0,1,0,0,0,1]});
const seg=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/d)):0;return Math.hypot(a[0]+t*dx,a[1]+t*dy);};
const distance=poly=>{if(!poly.length)return Infinity;assert(poly.every(p=>p[0]>0&&p[1]>0),'Origin-side half-plane not guaranteed');return Math.min(...poly.map((p,i)=>seg(p,poly[(i+1)%poly.length])));};

 const width=.125,rows=[];for(let z=30;z<40;z+=width){const hi=Math.min(40,z+width),c=ts.flatMap(t=>clip(clip(t,z-delta[1],true),hi-delta[0],false)),polys=bt.map(t=>clip(clip(t,z,true),hi,false)),cr=c.length?Math.max(...c.map(v=>Math.hypot(v[0],v[1]))):0,br=Math.min(...polys.map(distance));assert(Number.isFinite(br));rows.push({lo:z,hi,crown:cr,bush:br,margin:br-Math.max(cr,T.maximumNonCrownRadialLdu)});}rows.sort((a,b)=>a.margin-b.margin);const w=rows[0];return {collarPart:'32123a',collarPositionLdu:[20,40,35],crownPart:crown.modelId,caseShiftRangeLdu:delta,sliceWidthLdu:width,slices:rows.length,worstIntervalLdu:[w.lo,w.hi],crownRadialUpperLdu:up(w.crown),collarRadialLowerLdu:down(w.bush),guardedGapLowerLdu:down(w.margin-.001),clearanceAccepted:false};
}
module.exports={measure};
