'use strict';
const fs=require('node:fs'),O=require('node:os'),P=require('node:path'),Z=require('node:zlib'),H=require('node:crypto'),A=require('node:assert/strict'),{check}=require('./scripts/check-native-bundle-rebuild.cjs');
const dir=fs.mkdtempSync(P.join(O.tmpdir(),'native-rebuild-test-')),name='source-00.json.gz',payload={x:{root:'parts/x.dat',files:{'parts/x.dat':'0 original\n1 exact','p/sub.dat':'0 source'}}},a=P.join(dir,'a'),b=P.join(dir,'b'),quiet={log:()=>{}};
function write(to,data,spacing,overrides={}){fs.mkdirSync(to,{recursive:true});const bytes=Z.gzipSync(JSON.stringify(data,null,spacing)),c={file:name,models:['x'],compressedBytes:bytes.length,sha256:H.createHash('sha256').update(bytes).digest('hex')};fs.writeFileSync(P.join(to,name),bytes);fs.writeFileSync(P.join(to,'manifest.json'),JSON.stringify({schema:'technic-browser-native-assets-v1',release:'fixture',credit:'source authors',models:1,chunks:[c],...overrides}));}
const {groupsFor}=require('./scripts/build-browser-native-assets.cjs');
const pinnedLayout={schema:'technic-browser-native-assets-v1',models:3,chunks:[{file:'source-00.json.gz',models:['z']},{file:'source-01.json.gz',models:['b','a']}]};
A.deepEqual(groupsFor(['a','b','z'],pinnedLayout),[['z'],['b','a']]);
for(const bad of [[{file:'source-00.json.gz',models:['a','b','b']}],[{file:'source-00.json.gz',models:['a','b','q']}],[{file:'source-01.json.gz',models:['a','b','z']}],[{file:'source-00.json.gz',models:['a','b']}],[{file:'source-00.json.gz',models:[]}]])A.throws(()=>groupsFor(['a','b','z'],{...pinnedLayout,chunks:bad}),/Pinned native/);
try{write(a,payload,0);write(b,payload,2);const result=check(a,b,quiet);A(result.allDATExact&&!result.rows[0].rawExact&&!result.rows[0].compressedExact);const clone=()=>JSON.parse(JSON.stringify(payload));
 let p=clone();p.x.files['p/sub.dat']='changed';write(b,p,2);A.throws(()=>check(a,b,quiet),/source DAT/);
 p=clone();p.x.files['p/extra.dat']='extra';write(b,p,2);A.throws(()=>check(a,b,quiet),/dependency names/);
 p=clone();p.x.root='parts/other.dat';write(b,p,2);A.throws(()=>check(a,b,quiet),/root/);
 write(b,payload,2,{models:2});A.throws(()=>check(a,b,quiet));
 write(b,payload,2);fs.appendFileSync(P.join(b,name),'tampered');A.throws(()=>check(a,b,quiet),/byte hash/);
 write(b,payload,2);fs.appendFileSync(P.join(a,name),'tampered');A.throws(()=>check(a,b,quiet),/byte hash/);
 console.log('PASS semantic source payload parity retains both manifest byte pins and rejects data, dependency, root, catalogue and compressed-byte tampering.');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
