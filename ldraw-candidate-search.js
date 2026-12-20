/* Find model IDs by public catalogue text, without loading geometry.
 * The actual visual comparison still requires separate user action and
 * is limited to six model IDs.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicLDrawCatalogueSearch=api;
})(typeof globalThis!=='undefined'?this:globalThis,function(){
 'use strict';
 const validId=id=>typeof id==='string'&&
   /^[a-z0-9][a-z0-9._-]{0,79}$/.test(id)&&!id.includes('..');
 function shortlist(page,available,{limit=12,release='2026-11'}={}){
   if(!page||!Array.isArray(page.rows)||page.rows.length>100||
      !(available instanceof Set)||!Number.isInteger(limit)||limit<1||limit>20)
     throw Error('Invalid bounded LDraw candidate search result.');
   const items=[],seen=new Set();
   for(const p of page.rows){
     if(!p||typeof p!=='object')continue;
     const id=p.ldraw_model_id;
     if(!validId(id)||!available.has(id)||
       (p.ldraw_release!=null&&p.ldraw_release!==release)||seen.has(id))continue;
     seen.add(id);
     items.push({id,
       name:typeof p.name==='string'&&p.name.trim()?p.name.trim().slice(0,180):'Unknown part',
       partId:typeof p.part_id==='string'?p.part_id.slice(0,80):'',
       category:typeof p.source_category==='string'?p.source_category.slice(0,100):'',
       status:'visual-only',
       modelSource:'LDraw Parts Library'});
     if(items.length>=limit)break;
   }
   return {items,searchReturned:page.rows.length,
     totalMatches:Number.isFinite(page.total)?page.total:null,
     truncated:page.truncated===true||page.rows.length===100,
     availableCount:available.size};
 }
 async function search(query,api,options={}){
   if(typeof query!=='string'||query.trim().length<2||query.trim().length>80)
     throw Error('Enter 2–80 characters for part name search.');
   if(!api||typeof api.search!=='function'||typeof api.available!=='function')
     throw Error('Catalogue search is unavailable.');
   const page=await api.search(query.trim());
   const available=await api.available();
   return shortlist(page,available,options);
 }
 return Object.freeze({shortlist,search});
});