'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib');
const {validId,localBundles,record,importBundles}=require('./import-ldraw.cjs');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ldraw-import-test-'));
 try{
  for(const id of ['1001','2002']){
   const root='parts/'+id+'.dat';
   fs.writeFileSync(path.join(dir,id+'.json.gz'),zlib.gzipSync(JSON.stringify({root,files:{[root]:'0 Sample\n0 !LICENSE CC BY 4.0\n'}})));
  }
  fs.writeFileSync(path.join(dir,'available.json'),JSON.stringify({release:'2026-11',models:['1001','2002']}));
  assert(validId('3001b'));assert(!validId('../x'));assert(!validId('a..b'));
  assert.equal(localBundles(dir).models.length,2);
  assert.equal(record(dir,'2026-11','1001').model_id,'1001');
  const messages=[];
  const dry=await importBundles(dir,{log:x=>messages.push(x)});
  assert.equal(dry.validated,2);assert.equal(dry.imported,0);
  const writes=[];
  const fakeFetch=async (url,init)=>{
   const u=new URL(url);assert.equal(init.headers.apikey,'TEST');
   if(init.method==='GET')return {ok:true,json:async()=>[{model_id:'1001'}]};
   const data=JSON.parse(init.body);writes.push(data);
   assert.equal(u.searchParams.get('on_conflict'),'model_id');
   return {ok:true};
  };
  const result=await importBundles(dir,{apply:true,url:'https://example.supabase.co',key:'TEST',fetcher:fakeFetch,log:x=>messages.push(x)});
  assert.deepEqual([result.imported,result.skipped],[1,1]);
  assert.equal(writes[0].model_id,'2002');
  assert.equal(writes[0].compressed_bytes,Buffer.from(writes[0].bundle_base64,'base64').length);
  fs.writeFileSync(path.join(dir,'available.json'),JSON.stringify({release:'2026-11',models:['../x']}));
  assert.throws(()=>localBundles(dir),/Invalid or duplicate/);
  console.log('PASS LDraw importer dry run, validation, resumable skip and privileged reads.');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
