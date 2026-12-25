/* Bounded opt-in LDraw shape comparison, never an exhaustive catalogue scan.
 * Uses the existing read-only LDraw preview API, with no new database writes.
 * Results are visual-only, not engineerable, and must not be added to stages.
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?
   require('./part-suggestions.js'):root.TechnicPartSuggestions);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicLDrawMatcher=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(R){
 'use strict';
 const MAX=6;
 function ids(text){
   if(typeof text!=='string'||text.length>180)throw Error('Enter up to six short LDraw IDs.');
   const parts=text.split(/[,;\s]+/).filter(Boolean);
   if(!parts.length||parts.length>MAX)throw Error('Enter 1–6 LDraw model IDs.');
   if(parts.some(id=>!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(id)||id.includes('..')))
     throw Error('Only simple LDraw part model IDs are accepted.');
   return [...new Set(parts)];
 }
 async function compare(region,modelIds,api,{imageWidth=1,imageHeight=1,limit=5,onProgress}={}){
   const selected=ids(modelIds);
   if(!api||typeof api.available!=='function'||typeof api.get!=='function')
     throw Error('LDraw geometry service is unavailable.');
   // Validate image evidence before any remote model data is requested.
   const initial=R.rankExtra(region,new Map(),{imageWidth,imageHeight,limit});
   if(region.pixels<20||region.origin==='manual-point')
     return {results:initial,attempted:0,skipped:[],availableCount:0,
       scope:'Insufficient region evidence; no geometry requested.'};
   const available=await api.available();
   if(!(available instanceof Set))throw Error('LDraw availability list was invalid.');
   const skipped=[],templates=new Map();let attempted=0;
   for(const id of selected){
     if(!available.has(id)){skipped.push({id,reason:'Model unavailable in this project'});continue;}
     attempted++;
     try{
       const model=await api.get(id);
       const candidates=[];
       for(let i=0;i<R.views.length;i++){
         const template=R.renderLDrawTemplate(model,id,i);
         if(template)candidates.push(template);
       }
       if(candidates.length)templates.set(id,candidates);
       else skipped.push({id,reason:'No usable shape projections'});
     }catch(_){
       skipped.push({id,reason:'Geometry load or projection failed'});
     }
     if(typeof onProgress==='function')onProgress({attempted,total:selected.length});
   }
   const results=R.rankExtra(region,templates,{imageWidth,imageHeight,limit})
     .map(row=>({...row,visualOnly:true,source:'LDraw model geometry',status:'unverified-match'}));
   return {
     results,attempted,skipped,availableCount:available.size,selected:selected.length,
     scope:'On-demand comparison against at most six named available LDraw models only. Not a search over the full catalogue, not calibrated recognition, and not valid for engineering assembly placement.'
   };
 }
 return Object.freeze({ids,compare,maxCandidates:MAX});
});