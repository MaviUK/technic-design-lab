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
function priority(views){const interior=views.flatMap(({id,groups})=>groups.filter(g=>g.internal&&g.size>=16).map(g=>({id,...g})));return interior.sort((a,b)=>b.referenceFraction-a.referenceFraction||b.size-a.size||a.id.localeCompare(b.id)||a.pixels[0]-b.pixels[0])[0]??null;}
// A deterministic proposal-order hint from one frozen measured mask. It is
// deliberately only a nominal footprint estimate: exact native triangles,
// retained roots, all-view source and construction gates still decide acceptance.
// Coordinates match the native camera convention [x,y-ground,z].
function focus(component,prior,frame,ground,w,h){
 if(!component?.pixels?.length||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>65535||prior?.length!==w*h||!Number.isFinite(ground)||!Number.isFinite(frame?.scale)||frame.scale<=0||![frame.ox,frame.oy,...(frame.u??[]),...(frame.v??[])].every(Number.isFinite)||frame.u?.length!==3||frame.v?.length!==3)throw Error('Invalid fixed proposal focus.');
 const n=w*h,target=new Uint8Array(n),dist=new Uint16Array(n).fill(65535),queue=new Uint16Array(n);let a=0,b=0;
 for(const p of component.pixels){if(!Number.isInteger(p)||p<0||p>=n)throw Error('Invalid frozen target pixel.');if(!prior[p]&&!target[p]){target[p]=1;dist[p]=0;queue[b++]=p;}}
 const total=b;
 while(a<b){const p=queue[a++],x=p%w,y=Math.floor(p/w),d=dist[p]+1,ns=[];if(x>0)ns.push(p-1);if(x<w-1)ns.push(p+1);if(y>0)ns.push(p-w);if(y<h-1)ns.push(p+w);for(const q of ns)if(dist[q]===65535){dist[q]=d;queue[b++]=q;}}
 const dot=(p,v)=>p.reduce((s,x,i)=>s+x*v[i],0);
 const point=p=>{const u=[p[0],p[1]-ground,p[2]];return [frame.ox+dot(u,frame.u)*frame.scale,frame.oy-dot(u,frame.v)*frame.scale];};
 const clamp=(x,k)=>Math.max(0,Math.min(k-1,x)),distance=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=clamp(i,w),v=clamp(j,h);return dist[v*w+u]+Math.abs(u-i)+Math.abs(v-j);};
 function points(values){let nearest=Infinity;for(const p of values){const [x,y]=point(p);nearest=Math.min(nearest,distance(x,y));}return nearest;}
 function boxes(values){
  const covered=new Set();let nearest=Infinity;
  for(const box of values){
   const p=[];for(const x of [box.min[0],box.max[0]])for(const y of [box.min[1],box.max[1]])for(const z of [box.min[2],box.max[2]])p.push(point([x,y,z]));
   const loX=Math.floor(Math.min(...p.map(x=>x[0]))),hiX=Math.ceil(Math.max(...p.map(x=>x[0])))-1,loY=Math.floor(Math.min(...p.map(x=>x[1]))),hiY=Math.ceil(Math.max(...p.map(x=>x[1])))-1;
   for(const [x,y] of p)nearest=Math.min(nearest,distance(x,y));
   for(let y=Math.max(0,loY);y<=Math.min(h-1,hiY);y++)for(let x=Math.max(0,loX);x<=Math.min(w-1,hiX);x++){const i=y*w+x;nearest=Math.min(nearest,dist[i]);if(target[i])covered.add(i);}
  }
  return {hits:covered.size,distance:nearest};
 }
 return Object.freeze({total,points,boxes});
}
return Object.freeze({components,remaining,newlyCovered,priority,focus});
});
