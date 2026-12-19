/* Validate every bundled geometry using the actual browser parser. Do not advertise unsupported models. */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),L=require('../ldraw-preview.js');
const dir=process.argv[2];if(!dir)throw Error('Expected model directory');
const filename=path.join(dir,'available.json'),manifest=JSON.parse(fs.readFileSync(filename,'utf8'));
const palette=JSON.parse(fs.readFileSync(path.join(dir,'palette.json'),'utf8'));
const errorsFile=path.join(dir,'excluded.json'),failed=fs.existsSync(errorsFile)?JSON.parse(fs.readFileSync(errorsFile,'utf8')):{};
let ready=[],max=0;
for(const id of manifest.models){
 if(!/^[a-z0-9._-]+$/.test(id)||id.includes('..'))throw Error('Invalid model identifier');
 const file=path.join(dir,id+'.json.gz');
 try{
  const model=L.parse(JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),palette);
  if(model.faces.length===0||model.size.some(x=>!Number.isFinite(x)))throw Error('Invalid geometry');
  max=Math.max(max,model.faces.length/12);ready.push(id);
 }catch(e){failed[id]=e.message;fs.unlinkSync(file);}
}
fs.writeFileSync(filename,JSON.stringify({...manifest,models:ready}));fs.writeFileSync(errorsFile,JSON.stringify(failed));
console.log('Geometry verified:',ready.length,'models; excluded:',Object.keys(failed).length,'; largest model:',max,'triangles');
if(ready.length<1000)throw Error('Expanded geometry library unexpectedly incomplete');
