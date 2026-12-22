/* Authenticated, deploy-scoped, best-effort temporary AI reference jobs.
 * No original photo is written to storage. A generated result is deleted
 * after acknowledgement; expired jobs are inaccessible and swept on new jobs. */
import { createHash } from 'node:crypto';
const cloudUrl='https://dydcaahcfmatnvlrdmgf.supabase.co';
const cloudKey='sb_publishable_7hxGDm6lEouLHbfKPgDzzA_hJPUgLTb'; // public, not privileged
export const MODEL=process.env.CAR_REFERENCE_MODEL||'gemini-3.1-flash-image';
export const TTL=60*60*1000, MAX_IMAGE=160000, MAX_RESULT=4_000_000, USER_LIMIT=2, GLOBAL_LIMIT=8;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validId=id=>typeof id==='string'&&uuid.test(id);
export const keyFor=(uid,id)=>'jobs/'+createHash('sha256').update(uid).digest('hex')+'/'+id;
const publicStatus=(state,error=null)=>({state,...(error?{error}:{})});
export function json(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
export async function user(req,fetcher=fetch){
 const auth=req.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._~-]{20,5000}$/.test(auth))return null;
 try{const r=await fetcher(cloudUrl+'/auth/v1/user',{headers:{authorization:auth,apikey:cloudKey},signal:AbortSignal.timeout(8000)});if(!r.ok)return null;const u=await r.json();return validId(u?.id)?u.id:null;}catch{return null;}
}
export function photoInput(body){
 if(!body||!validId(body.jobId)||typeof body.jpeg!=='string'||body.jpeg.length>Math.ceil(MAX_IMAGE/3)*4||!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(body.jpeg))throw Error('Invalid photo. Choose a supported image and try again.');
 const bytes=Buffer.from(body.jpeg,'base64');
 if(bytes.length>MAX_IMAGE||bytes.length<100||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error('Invalid JPEG.');
 return body.jpeg;
}
export const PROMPT=`Make one consistent, photographic automotive design reference sheet of EXACTLY the car in the supplied image. Preserve exterior body style, colour, stripes, wheel design, trim, proportions and visible custom details. Infer hidden surfaces conservatively, do not make a LEGO car. Isolate the same one vehicle against a perfectly uniform solid plain mid-grey background (choose an alternative contrasting solid background only if the car is grey). No floor shadows, reflections, gradients, other vehicles, people, text, labels or watermarks. Landscape 3:2 canvas, EXACT equal 3 by 3 grid, narrow straight white separators at exactly one-third and two-thirds of width and height, each complete car centred inside its own cell with ample background margin (8% minimum), no cropping, no perspective for orthographic cells. In this exact row-major order: row 1: straight-on front orthographic, front-left three-quarter, LEFT side true orthographic with front pointing LEFT; row 2: rear-left three-quarter, straight-on rear orthographic, rear-right three-quarter; row 3: RIGHT side true orthographic with front pointing RIGHT, front-right three-quarter, straight overhead top orthographic with front pointing LEFT. Same wheelbase, body length, roof height and styling in every cell. Nine distinct images in one coherent reference sheet. Never draw the original surroundings, never include the original photo as an extra tile.`;
export async function generateSheet(client,jpeg){
 const result=await client.models.generateContent({model:MODEL,contents:[{role:'user',parts:[{text:PROMPT},{inlineData:{mimeType:'image/jpeg',data:jpeg}}]}],config:{responseModalities:['IMAGE'],imageConfig:{aspectRatio:'3:2',imageSize:'1K'}}});
 const image=result.candidates?.flatMap(c=>c.content?.parts||[]).find(p=>!p.thought&&p.inlineData?.data)?.inlineData;
 if(!image||!['image/png','image/jpeg','image/webp'].includes(image.mimeType)||typeof image.data!=='string'||image.data.length>MAX_RESULT||!(/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)))throw Error('The AI service did not return a usable reference image.');
 return {mimeType:image.mimeType,data:image.data,model:MODEL};
}
async function allocate(store,day,uid){
 const hash=createHash('sha256').update(uid).digest('hex');
 const claim=async(prefix,limit)=>{for(let i=0;i<limit;i++){const r=await store.setJSON(prefix+i,{day},{onlyIfNew:true});if(r.modified)return true;}return false;};
 // Fixed unique slots, never a read-modify-write counter.
 if(!await claim('quota/'+day+'/user/'+hash+'/',USER_LIMIT))return 'Daily account limit reached (2 AI sheets). Import a sheet or use local photos instead.';
 if(!await claim('quota/'+day+'/global/',GLOBAL_LIMIT))return 'Daily preview generation limit reached. Import a sheet or use local photos instead.';
 return null;
}
async function sweep(store,now){
 try{const {blobs}=await store.list({prefix:'jobs/'});
   for(const b of blobs.slice(0,1000)){const meta=await store.getMetadata(b.key);if(meta?.metadata?.expiresAt&&meta.metadata.expiresAt<now)await store.delete(b.key);}
   const day=new Date(now).toISOString().slice(0,10);const old=await store.list({prefix:'quota/'});
   for(const b of old.blobs.slice(0,1000))if(b.key.split('/')[1]<day)await store.delete(b.key);
 }catch{} // cleanup failure cannot bypass the fixed daily slots or authorization
}
export async function runJob({uid,body,store,generate,now=Date.now()}){
 if(!validId(uid)||!validId(body?.jobId))return;
 const key=keyFor(uid,body.jobId),expiration=now+TTL,metadata={expiresAt:expiration};
 // Atomic claim avoids duplicate or replayed job execution.
 const claim=await store.setJSON(key,{state:'processing',createdAt:now,expiresAt:expiration},{onlyIfNew:true,metadata});if(!claim.modified)return;
 const fail=error=>store.setJSON(key,{state:'error',error,expiresAt:expiration},{metadata});
 try{
   const jpeg=photoInput(body);
   if(!generate)return await fail('AI image generation is not available on this preview. You can still import a reference sheet or use local photographs.');
   await sweep(store,now);
   const limit=await allocate(store,new Date(now).toISOString().slice(0,10),uid);if(limit)return await fail(limit);
   const result=await generate(jpeg);
   await store.setJSON(key,{state:'ready',...result,expiresAt:expiration},{metadata});
 }catch(e){await fail(e?.message?.startsWith('Invalid')?e.message:'AI generation did not complete. Please use an existing sheet or local photographs; no automatic retries.');}
}
export async function getJob({store,uid,id,remove=false,now=Date.now()}){
 const key=keyFor(uid,id),entry=await store.get(key,{type:'json'});
 if(!entry)return publicStatus('pending');
 if(entry.expiresAt<=now){await store.delete(key);return publicStatus('error','Reference sheet expired.');}
 // Do not delete a processing claim or it could permit a second paid run.
 if(remove){if(entry.state!=='processing')await store.setJSON(key,{state:'consumed',expiresAt:entry.expiresAt},{metadata:{expiresAt:entry.expiresAt}});return publicStatus('consumed');}
 if(entry.state==='ready')return {state:'ready',mimeType:entry.mimeType,data:entry.data,model:entry.model};
 return publicStatus(entry.state,entry.error);
}
