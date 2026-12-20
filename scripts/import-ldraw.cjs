/* Resume validated LDraw geometry imports without involving Netlify builds.
 * Dry-run by default. Never put a privileged Supabase key in client code.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9._-]*$/.test(id) && !id.includes('..');
function localBundles(directory) {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'available.json'), 'utf8'));
  if (!/^20\d\d-\d\d$/.test(manifest.release) || !Array.isArray(manifest.models)) throw Error('Invalid validated LDraw manifest');
  const ids = [...new Set(manifest.models)];
  if (ids.length !== manifest.models.length || ids.some(id => !validId(id))) throw Error('Invalid or duplicate model IDs');
  return {release: manifest.release, models: ids};
}
function record(directory, release, id) {
  if (!validId(id)) throw Error('Invalid model ID');
  const bytes = fs.readFileSync(path.join(directory, id + '.json.gz'));
  if (bytes.length > 3000000 || bytes.length === 0) throw Error('Invalid compressed model size: ' + id);
  const model = JSON.parse(zlib.gunzipSync(bytes, {maxOutputLength: 12000000}).toString('utf8'));
  const root = 'parts/' + id + '.dat';
  if (model.root !== root || !model.files || typeof model.files[root] !== 'string') throw Error('Invalid model bundle: ' + id);
  return {model_id:id, release, bundle_base64:bytes.toString('base64'), compressed_bytes:bytes.length, sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}
async function importBundles(directory, {apply=false, url, key, fetcher=fetch, log=console.log}={}) {
  const {release, models} = localBundles(directory);
  if (!apply) {
    for (const id of models) record(directory, release, id);
    log('DRY RUN: validated ' + models.length + ' bundles for ' + release + '; no database changes.');
    return {validated: models.length, imported: 0, skipped: 0};
  }
  if (!url || !/^https:\/\//.test(url) || !key) throw Error('SUPABASE_URL and privileged SUPABASE_SERVICE_ROLE_KEY required for --apply');
  const base = new URL(url);
  const endpoint = new URL('/rest/v1/part_ldraw_assets', base);
  const headers = {apikey:key, 'Content-Type':'application/json'};
  // Legacy service-role keys are JWTs; modern Supabase secret keys use apikey only.
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
  async function request(target, init) {
    for (let attempt=0;attempt<3;attempt++) {
      const response = await fetcher(target.toString(), {...init,headers:{...headers,...init.headers}});
      if (response.ok) return response;
      const message=(await response.text()).slice(0,300);
      if (![429,502,503,504].includes(response.status) || attempt === 2) throw Error('Supabase HTTP '+response.status+': '+message);
      await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)));
    }
  }
  const existing = new Set();let last='';
  for (let page=0;page<100;page++) {
    const read = new URL(endpoint);
    read.searchParams.set('select','model_id');read.searchParams.set('release','eq.'+release);
    read.searchParams.set('order','model_id.asc');read.searchParams.set('limit','1000');
    if (last) read.searchParams.set('model_id','gt.'+last);
    const rows=await (await request(read,{method:'GET'})).json();
    if (!Array.isArray(rows)) throw Error('Invalid Supabase response');
    for (const row of rows) existing.add(row.model_id);
    if (rows.length < 1000) break;
    const next=rows.at(-1)?.model_id;
    if (!validId(next) || next <= last) throw Error('Supabase listing did not advance');
    last=next;
    if (page===99) throw Error('Supabase model listing exceeded safety limit');
  }
  let imported=0,skipped=0;
  for (const id of models) {
    if (existing.has(id)) {skipped++;continue;}
    const item=record(directory,release,id);
    const write=new URL(endpoint);write.searchParams.set('on_conflict','model_id');
    await request(write,{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(item)});
    imported++;
    if (imported % 100 === 0) log('Imported '+imported+' models ('+skipped+' already stored).');
  }
  log('DONE: imported '+imported+', skipped '+skipped+' existing, release '+release+'.');
  return {validated:models.length,imported,skipped};
}
if (require.main === module) {
  const directory=process.argv[2],options=process.argv.slice(3);
  if (!directory || options.some(option=>option!=='--apply')) {
    console.error('Usage: node scripts/import-ldraw.cjs /path/to/validated/geometry [--apply]');
    process.exitCode=2;
  } else importBundles(directory,{apply:options.includes('--apply'),url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SERVICE_ROLE_KEY}).catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports={validId,localBundles,record,importBundles};
