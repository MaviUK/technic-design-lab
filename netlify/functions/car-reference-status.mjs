import { getDeployStore } from '@netlify/blobs';
import { user,validId,getJob,json } from '../lib/car-reference-service.mjs';
export default async function(req){
 if(!['GET','DELETE'].includes(req.method))return json({error:'Method not allowed'},405);
 const uid=await user(req);if(!uid)return json({error:'Sign in to use AI reference sheets.'},401);
 const id=new URL(req.url).searchParams.get('id');if(!validId(id))return json({error:'Invalid job ID.'},400);
 try{return json(await getJob({store:getDeployStore({name:'car-reference-preview',consistency:'strong'}),uid,id,remove:req.method==='DELETE'}));}
 catch{return json({error:'Reference service unavailable. Use local sheet import.'},503);}
}
export const config={path:'/api/car-reference/status',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
