/* v0.94 — confidence-aware silhouette feedback on the SAME fixed cameras.
 * Do not extrapolate beyond observed row/column bounds; bounded gaps
 * between existing row AND column extents are hypothesised as reflections. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation);
 if(local)module.exports=api;else root.TechnicVisualFeedback=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N){
 'use strict';
 const W=N.WIDTH,H=N.HEIGHT,round=n=>Math.round(n*10000)/10000||0,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const scope='Bounded silhouette interior recovery and confidence-weighted feedback, not calibrated reconstruction. Recovered pixels are hypotheses and may close real openings, not extra observed material. Oblique confidence is heuristic; high repair fractions or poor pose fit withhold their influence. All available angles remain diagnostic; straight-on comparisons and nominal engineering constraints independently gate rebuilds.';
 const policy=Object.freeze({maxObliqueRepairPercent:25,maxObliqueAspectErrorPercent:20,lowRepairPercent:8,minimumWeightedGain:.15,maxTrustedViewLoss:.35,maxObliqueLoss:.75,minimumTrustedViews:3});
 function recover(mask,w=W,h=H){
   if(mask.length!==w*h)throw Error('Invalid source mask.');
   const rows=Array.from({length:h},()=>[w,-1]),cols=Array.from({length:w},()=>[h,-1]),out=new Uint8Array(mask);let observed=0,added=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){observed++;rows[y][0]=Math.min(rows[y][0],x);rows[y][1]=Math.max(rows[y][1],x);cols[x][0]=Math.min(cols[x][0],y);cols[x][1]=Math.max(cols[x][1],y);}
   for(let y=0;y<h;y++)for(let x=rows[y][0];x<=rows[y][1];x++)if(!out[y*w+x]&&y>=cols[x][0]&&y<=cols[x][1]){out[y*w+x]=1;added++;}
   return {mask:out,observed,added,repairPercent:observed+added?round(100*added/(observed+added)):null};
 }
 function prepare(prepared){
   const {target,frames,registered}=prepared;
   const entries=frames.map((f,i)=>{
     const r=registered[i],raw=r&&!r.clipped&&r.mask.some(Boolean)?r.mask:null;
     if(!raw)return {id:f.pose.id,f,raw:null,mask:null,weight:0,confidence:'unavailable',repairPercent:null,reason:'No registered source silhouette.'};
     const repaired=f.pose.oblique?recover(raw):{mask:raw,added:0,repairPercent:0};
     let weight=1,confidence='reviewed-orthogonal',reason=null;
     if(f.pose.oblique){
       if(repaired.repairPercent>policy.maxObliqueRepairPercent||f.aspectErrorPercent>policy.maxObliqueAspectErrorPercent){weight=0;confidence='withheld';reason='Interior recovery or camera aspect mismatch exceeds the heuristic gate.';}
       else if(repaired.repairPercent>policy.lowRepairPercent){weight=.25;confidence='provisional-recovered';}
       else{weight=.5;confidence='provisional-oblique';}
     }
     return {id:f.pose.id,f,raw,mask:repaired.mask,weight,confidence,repairPercent:repaired.repairPercent,reason};
   });
   const trusted=entries.filter(e=>e.weight===1).map(e=>e.id),ready=trusted.length>=policy.minimumTrustedViews&&trusted.includes('left')&&trusted.includes('overhead')&&trusted.some(id=>id==='front'||id==='rear');
   const evidence=entries.map(e=>({id:e.id,confidence:e.confidence,weight:e.weight,repairPercent:e.repairPercent,aspectErrorPercent:e.f.aspectErrorPercent,reason:e.reason}));
   function score(rendered){
     const regions=Array.from({length:3},()=>({target:0,missing:0,excess:0}));let weighted=0,weights=0,orth=0,no=0,all=0,na=0;
     const views=entries.map((e,i)=>{
       const model=rendered[i],valid=e.mask&&!model.clipped,longitudinal=e.id==='left'||e.id==='right'||e.id==='overhead';let t=0,m=0,o=0,ro=0,rt=0;
       if(valid)for(let j=0;j<e.mask.length;j++){
         const a=e.mask[j],b=model.mask[j],r=e.raw[j];t+=a;m+=b;o+=a&&b?1:0;rt+=r;ro+=r&&b?1:0;
         if(longitudinal&&(a||b)){
           // Fixed cameras map horizontal pixels to the real target X axis.
           // No reverse/semantic guess: anchor groups use low-to-high world X.
           const x=((j%W+.5)-e.f.ox)/(e.f.scale*e.f.u[0]),z=regions[clamp(Math.floor(x/target.dimensions.lengthStuds*3),0,2)];
           z.target+=a;z.missing+=a&&!b?1:0;z.excess+=!a&&b?1:0;
         }
       }
       const iou=valid&&t+m-o?round(100*o/(t+m-o)):null,rawIoU=valid&&rt+m-ro?round(100*ro/(rt+m-ro)):null;
       if(iou!==null){all+=iou;na++;if(e.weight){weighted+=iou*e.weight;weights+=e.weight;}if(e.weight===1){orth+=iou;no++;}}
       return {id:e.id,iouPercent:iou,rawIoUPercent:rawIoU,missingPixels:valid?t-o:null,excessPixels:valid?m-o:null,clipped:model.clipped,weight:e.weight};
     });
     const valid=ready&&entries.every((e,i)=>!e.weight||views[i].iouPercent!==null)&&entries.every((e,i)=>!e.mask||!rendered[i].clipped);
     const guidance=regions.map(z=>z.target?round(z.missing/z.target):0);
     const summary={valid,weightedIoUPercent:weights?round(weighted/weights):null,orthogonalMeanIoUPercent:no?round(orth/no):null,allViewMeanIoUPercent:na?round(all/na):null,scoredViews:na,views,regions:regions.map((z,i)=>({...z,region:i===1?'middle':(i===0)===(target.frontEnd==='left')?'front-third':'rear-third',missingPercent:z.target?round(100*z.missing/z.target):null}))};
     return {summary,guidance,rendered};
   }
   const rasters=placements=>{const solids=N.geometry({placements});return frames.map(f=>N.raster(solids,f,true));};
   function assess(placements){return score(rasters(placements));}
   function addition(prior,placements){
     const added=rasters(placements);
     return score(added.map((r,i)=>{const a=prior.rendered[i],mask=new Uint8Array(r.mask.length);for(let j=0;j<mask.length;j++)mask[j]=a.mask[j]|r.mask[j];return {mask,clipped:a.clipped||r.clipped};}));
   }
   // External silhouettes must already be registered to these exact frames.
   // No rescaling or translation to fit a candidate.
   function assessRasters(rendered){
     if(!Array.isArray(rendered)||rendered.length!==frames.length||rendered.some(r=>!(r?.mask instanceof Uint8Array)||r.mask.length!==W*H||typeof r.clipped!=='boolean'||r.mask.some(v=>v!==0&&v!==1)))throw Error('Invalid externally registered silhouettes.');
     return score(rendered);
   }
   return {ready,evidence,assess,addition,assessRasters,scope,policy};
 }
 function decision(before,after,minimumGain=policy.minimumWeightedGain){
   if(!Number.isFinite(minimumGain)||minimumGain<0)throw Error('Invalid visual gain threshold.');
   if(!before.valid||!after.valid||before.weightedIoUPercent===null||after.weightedIoUPercent===null)return {ok:false,reason:'Insufficient reliable common source views or clipping.'};
   const gain=round(after.weightedIoUPercent-before.weightedIoUPercent);
   if(gain<minimumGain)return {ok:false,reason:'Confidence-weighted overlap did not improve enough.',gain};
   if(after.orthogonalMeanIoUPercent+1e-6<before.orthogonalMeanIoUPercent)return {ok:false,reason:'Reviewed orthogonal mean regressed.',gain};
   for(const b of before.views){
     const a=after.views.find(v=>v.id===b.id);
     if(b.weight&&(!a||b.iouPercent===null||a.iouPercent===null||a.iouPercent+(b.weight===1?policy.maxTrustedViewLoss:policy.maxObliqueLoss)+1e-6<b.iouPercent))return {ok:false,reason:'A trusted view exceeded its regression limit: '+b.id,gain};
   }
   return {ok:true,gain,reason:null};
 }
 return Object.freeze({prepare,recover,decision,policy,scope});
});
