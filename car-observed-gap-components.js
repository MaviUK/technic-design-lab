/* Exact observed-mask components, never a reconstruction of hidden solid geometry.
 * Four-neighbour connectivity; original mask is immutable for all candidate trials. */
(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.TechnicObservedGapComponents=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
function components(target,model,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>65535||target.length!==w*h||model.length!==w*h)throw Error('Invalid fixed source mask.');
 const n=w*h,seen=new Uint8Array(n),q=new Uint16Array(n),result=[];
 const refPixels=target.reduce((s,v)=>s+(v?1:0),0);
 for(let i=0;i<n;i++){if(!target[i]||model[i]||seen[i])continue;
  let a=0,b=0,boundary=false,left=w,right=-1,top=h,bottom=-1;seen[i]=1;q[b++]=i;
  while(a<b){const j=q[a++],x=j%w,y=Math.floor(j/w);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   if(x===0||x===w-1||y===0||y===h-1)boundary=true;
   const ns=[];if(x>0)ns.push(j-1);if(x<w-1)ns.push(j+1);if(y>0)ns.push(j-w);if(y<h-1)ns.push(j+w);
   for(const k of ns){if(!target[k])boundary=true;else if(!model[k]&&!seen[k]){seen[k]=1;q[b++]=k;}}
  }
  const pixels=Array.from(q.slice(0,b)).sort((a,b)=>a-b);
  result.push({pixels,size:b,internal:!boundary,referenceFraction:b/Math.max(1,refPixels),bounds:[left,top,right,bottom]});
 }
 return result.sort((a,b)=>b.size-a.size||a.pixels[0]-b.pixels[0]);
}
function remaining(component,mask){if(!component?.pixels?.length||component.pixels.some(p=>!Number.isInteger(p)||p<0||p>=mask.length))throw Error('Invalid frozen source component.');return component.pixels.reduce((s,p)=>s+(mask[p]?0:1),0);}
function newlyCovered(component,prior,addition){if(prior.length!==addition.length)throw Error('Different fixed camera masks.');return component.pixels.reduce((s,p)=>s+(!prior[p]&&addition[p]?1:0),0);}
// A bounded alternate may target only the largest enclosed component in a
// different original view, never an arbitrary small/easy pixel patch.
function priorities(views){const interior=views.flatMap(({id,groups})=>groups.filter(g=>g.internal&&g.size>=16).map(g=>({id,...g})));const seen=new Set();return interior.sort((a,b)=>b.referenceFraction-a.referenceFraction||b.size-a.size||a.id.localeCompare(b.id)||a.pixels[0]-b.pixels[0]).filter(g=>{if(seen.has(g.id))return false;seen.add(g.id);return true;});}
function priority(views){return priorities(views)[0]??null;}
function atRank(views,rank=0){if(!Number.isInteger(rank)||rank<0||rank>=4)throw Error('Invalid observed gap target rank');return priorities(views)[rank]??null;}
return Object.freeze({components,remaining,newlyCovered,priority,priorities,atRank});
});
