import { GoogleGenAI } from '@google/genai';
import { getDeployStore } from '@netlify/blobs';
import { user,runJob,generateSheet } from '../lib/car-reference-service.mjs';
export default async function(req){
 if(req.method!=='POST')return;
 const uid=await user(req);if(!uid)return;
 const body=await req.json().catch(()=>null);
 const store=getDeployStore({name:'car-reference-preview',consistency:'strong'});
 const enabled=!!process.env.GEMINI_API_KEY&&!!process.env.GOOGLE_GEMINI_BASE_URL;
 await runJob({uid,body,store,generate:enabled?jpeg=>generateSheet(new GoogleGenAI({}),jpeg):null});
}
export const config={path:'/api/car-reference/generate',background:true,rateLimit:{windowLimit:3,windowSize:60,aggregateBy:['ip','domain']}};
