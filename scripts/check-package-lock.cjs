// Guard releases against accidental app-version replacements in dependency metadata.
const assert=require('node:assert/strict'),pkg=require('../package.json'),lock=require('../package-lock.json'),all=lock.packages;
assert.equal(lock.version,pkg.version);assert.equal(all[''].version,pkg.version);assert.deepEqual(all[''].dependencies,pkg.dependencies);
const exact=/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/,resolve=(p,name)=>{let base=p;for(;;){const k=(base?base+'/':'')+'node_modules/'+name;if(all[k])return all[k];if(!base)return null;const n=base.lastIndexOf('/node_modules/');base=n<0?'':base.slice(0,n);}};
for(const [p,m] of Object.entries(all)){if(m.resolved?.startsWith('https://registry.npmjs.org/')&&exact.test(m.version))assert(m.resolved.endsWith('-'+m.version+'.tgz'),'Lockfile version and pinned registry tarball disagree: '+p);for(const [name,version] of Object.entries(m.dependencies||{}))if(exact.test(version)){const target=resolve(p,name);assert(target&&target.version===version,'Exact package dependency mismatch: '+p+' → '+name+' '+version);}}
console.log('Project root version, direct dependency declarations, exact pinned dependencies and registry tarball metadata match.');
