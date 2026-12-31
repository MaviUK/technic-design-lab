'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),A=require('node:assert/strict'),N=require('../cad-native-parts'),B=require('../cad-bridge'),C=require('../connections'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),root=path.resolve(__dirname,'..');
(async()=>{
 const [design,lib,config,evidence]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(design)),manifest=JSON.parse(fs.readFileSync(path.join(root,'cad-native-bundles/manifest.json'))),catalog=new Map(Object.values(N.parts).map(p=>[p.modelId,p])),models=new Set(B.audit(d.placements).records.map(p=>p.modelId)),seen=new Set(),files=new Map(),roots=new Map(),bundleRows=[];
 A(C.validateAssembly(d.placements).ok&&B.audit(d.placements).complete&&B.verifyRoundTrip(d.placements).unchanged);A.equal(manifest.release,N.release);A.equal(manifest.models,catalog.size);A.equal(manifest.schema,'technic-browser-native-assets-v1');
 for(const [i,chunk] of manifest.chunks.entries()){
  A.equal(chunk.file,'source-'+String(i).padStart(2,'0')+'.json.gz');const bytes=fs.readFileSync(path.join(root,'cad-native-bundles',chunk.file));A.equal(bytes.length,chunk.compressedBytes);A.equal(sha(bytes),chunk.sha256);const bundles=JSON.parse(zlib.gunzipSync(bytes).toString('utf8'));A(same(Object.keys(bundles).sort(),chunk.models.slice().sort()));
  for(const id of chunk.models){A(catalog.has(id)&&!seen.has(id));seen.add(id);const b=bundles[id],m=catalog.get(id);A.equal(b.root.toLowerCase(),'parts/'+id.toLowerCase()+'.dat');A.equal(sha(b.files[b.root]),m.sourceRootSha256);A.equal(sha(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),m.sourceBundleSha256);await Assets.check(id,b);
   if(!models.has(id))continue;
   roots.set(id,b.root);
   for(const [name,contents] of Object.entries(b.files)){A(typeof contents==='string'&&contents.length>0&&/^(?:parts|p)\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.dat$/.test(name)&&name.split('/').every(x=>x!=='.'&&x!=='..'));const k=name.toLowerCase();if(files.has(k))A.equal(files.get(k),contents,'Conflicting pinned dependency '+k);else files.set(k,contents);}
   bundleRows.push({model:id,root:b.root,sourceRootSha256:m.sourceRootSha256,sourceBundleSha256:m.sourceBundleSha256,dependencies:Object.keys(b.files).length});
  }
 }
 A.equal(seen.size,catalog.size);A.equal(roots.size,models.size);
 for(const [name,contents] of files){const base=name.slice(0,name.lastIndexOf('/')+1);for(const line of contents.split(/\r?\n/)){const t=line.trim().split(/\s+/);if(t[0]!=='1')continue;A(t.length>=15);const ref=t.slice(14).join(' ').toLowerCase().replaceAll('\\','/');A([base+ref,'parts/'+ref,'p/'+ref].some(k=>files.has(k)),'Unresolved pinned dependency '+name+' -> '+ref);}}
 fs.mkdirSync(path.join(lib,'parts'),{recursive:true});fs.mkdirSync(path.join(lib,'p'),{recursive:true});
 for(const [name,contents] of files){const target=path.join(lib,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,contents);A.equal(sha(fs.readFileSync(target)),sha(contents));}
 const ldconfig=fs.readFileSync(config),palette=JSON.parse(fs.readFileSync(path.join(root,'ldraw-palette.json'))),colourRows=new Map();
 for(const line of ldconfig.toString('utf8').split(/\r?\n/)){const m=line.match(/^0\s+!COLOUR\s+.+?\s+CODE\s+(\d+)\s+VALUE\s+#([0-9A-Fa-f]{6})\b/);if(m)colourRows.set(m[1],m[2].toUpperCase());}
 const usedColours=[...new Set(B.audit(d.placements).records.map(x=>String(x.colour)))];for(const k of usedColours){if(k==='16'||k==='24')continue;A(palette[k]&&colourRows.get(k)===palette[k].toUpperCase(),'Pinned used RGB colour differs: '+k);}
 fs.writeFileSync(path.join(lib,'LDConfig.ldr'),ldconfig);
 fs.writeFileSync(path.join(lib,'parts.lst'),[...roots].sort(([a],[b])=>a.localeCompare(b)).map(([id,name])=>id+'.dat '+files.get(name.toLowerCase()).split(/\r?\n/)[0].replace(/^0\s*/, '').replace(/[\r\n]/g,' ')).join('\n')+'\n');
 const report={schema:'technic-pinned-source-minimal-cad-library-v1',release:N.release,designHash:H.hash(JSON.stringify(d.placements)),models:models.size,dependencyFiles:files.size,bundles:bundleRows,files:[...files].sort(([a],[b])=>a.localeCompare(b)).map(([name,s])=>({name,sha256:sha(s)})),usedColours,paletteSha256:sha(ldconfig),pinnedUsedRGBVerified:true,fullArchiveHashVerified:false,independentEngineNotIndependentSource:true,physicalFitCertified:false,scope:'Only individually pinned official DAT dependency closures and verified used RGB palette values; independent LeoCAD engine; no full-catalogue archive match, material equivalence or physical fit.'};
 fs.writeFileSync(evidence,JSON.stringify(report));console.log('PINNED_SOURCE_LIBRARY '+JSON.stringify({models:models.size,dependencyFiles:files.size,usedColours,fullArchiveHashVerified:false,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
