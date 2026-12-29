/* Compare multiple independently checked broad-panel routes against one fixed original model. */
'use strict';
importScripts('car-broad-shell-worker.js');
self.onmessage=async({data})=>{
 try{
  const progress=message=>self.postMessage({type:'progress',message}),strategies=['portfolio','two-rail','direct'],results=[];
  progress('Checking pinned native source assets for body panels…');
  const meshes=await self.TechnicBrowserNativeAssets.load();
  for(const [i,strategy] of strategies.entries()){
   const caption='Route '+(i+1)+' of '+strategies.length+' · '+({'portfolio':'combined search','two-rail':'independent rail supports','direct':'direct plate seats'}[strategy]);
   progress(caption);
   try{const result=await self.TechnicSelectedBroadShell.run({...structuredClone(data),strategy},meshes,message=>progress(caption+' · '+message));results.push({strategy,result});}
   catch(e){results.push({strategy,error:e?.message||'Local route unavailable.'});}
  }
  self.postMessage({type:'result',results});
 }catch(e){self.postMessage({type:'error',message:e?.message||'Local body panel comparison failed.'});}
};