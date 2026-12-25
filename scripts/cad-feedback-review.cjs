#!/usr/bin/env node
// Offline-only consumption of trusted worker outputs. No user-controlled
// commands or reference images transmitted to external CI.
const fs=require('node:fs'),path=require('node:path'),F=require('./cad-fixed-frame.cjs');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
function review(ref,designs,root){
 if(!Array.isArray(designs)||!designs.length||designs.length>5||designs.some(d=>!/^[-a-zA-Z0-9_]{1,80}$/.test(d.id)))throw Error('Invalid checkpoint IDs.');
 const results=designs.map(d=>F.evaluate(ref,d,F.loadVerified(d,path.join(root,d.id))));
 return F.choose(ref,designs,results);
}
if(require.main===module){
 const [mode,refFile,designFile,root]=process.argv.slice(2);
 if(!root||!['compare','diagnose'].includes(mode))throw Error('Usage: cad-feedback-review.cjs compare reference.json designs.json evidence-root | diagnose reference.json design.json evidence-folder');
 const ref=read(refFile),d=read(designFile);
 const result=mode==='compare'?review(ref,d,root):F.evaluate(ref,d,F.loadVerified(d,root));
 console.log(JSON.stringify(result,null,2));
}
module.exports={review};
