'use strict';const fs=require('node:fs'),cp=require('node:child_process');
const files=cp.execFileSync('git',['ls-files','-z','--','*.cjs','*.js','*.json','*.yml'],{encoding:'utf8'}).split('\0').filter(Boolean);
for(const f of files){if(/(?:observations|source-profile|gear-profile)\.js$/.test(f)||!fs.statSync(f).isFile())continue;const lines=fs.readFileSync(f,'utf8').split('\n');for(const [idx,l] of lines.entries()){
 for(const m of l.matchAll(/\b(?:95|17|source-16\.json\.gz)\b/g)){
   const x=l.slice(Math.max(0,m.index-80),Math.min(l.length,m.index+m[0].length+70));
   if(/(?:\.size|\.models|\.length|meshes|chunks|source[- .]|catalog|pinned|asset)/i.test(x)&&(/(?:assert|A\.equal|throw|if\(|expect|assertion|PASS|mesh.size|source-16\.json\.gz|manifest)/i.test(x)))console.log(f+':'+(idx+1)+': '+x);
 }
}}
