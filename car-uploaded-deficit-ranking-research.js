'use strict';
/* Source-only eight-score deficit; no estimated or holdout views in ranking. */
function goalRank(target) {
  const ids=['front','left','rear','overhead'],sets=[['canonical',target.views],['foreground',target.foreground?.views]];
  const weights={front:1,left:1,rear:1,overhead:2};
  const targets=sets.flatMap(([kind,rows])=>ids.map(id=>{
    const row=rows?.find(v=>v.id===id);
    if(!row||row.basis!=='uploaded-photo'||!Number.isFinite(row.iouPercent)||row.iouPercent<0||row.iouPercent>100||row.advisory)throw Error('Missing fixed uploaded target '+kind+':'+id);
    return {kind,id,score:row.iouPercent,weight:weights[id]};
  }));
  return function rank(comparison) {
    if(!comparison?.eligible||!comparison.foreground?.eligible)return null;
    let before=0,after=0;const views=[];
    for(const t of targets){
      const rows=t.kind==='canonical'?comparison.views:comparison.foreground.views;
      const row=rows?.find(v=>v.id===t.id);
      if(!row||row.basis!=='uploaded-photo'||row.nonRegression!==true||!Number.isFinite(row.before)||!Number.isFinite(row.after)||row.after<row.before-1e-7)return null;
      const a=Math.max(0,t.score-row.before),b=Math.max(0,t.score-row.after);
      before+=a*t.weight;after+=b*t.weight;
      views.push({...t,before:a,after:b,recovered:a-b});
    }
    return {before,after,gain:before-after,views};
  }
}
module.exports=Object.freeze({create:goalRank});
