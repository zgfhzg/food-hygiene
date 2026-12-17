import {NextRequest,NextResponse} from 'next/server';
import {createHmac,randomUUID} from 'node:crypto';
import {z} from 'zod';
import sharp from 'sharp';
import {db,isDemo,viewer} from '../../../lib/server';
import {issues} from '../../../lib/catalog';
export const runtime='nodejs';
const schema=z.object({
 kind:z.enum(['report','correction']),restaurant:z.string().trim().min(2).max(200),branch:z.string().trim().max(160),
 address:z.string().trim().max(300),date:z.union([z.iso.date(),z.literal('')]),issue:z.string().refine(s=>Object.hasOwn(issues,s)),
 details:z.string().trim().min(12).max(4000),evidence:z.string().trim().max(1000).refine(s=>!s||z.url({protocol:/^https$/}).safeParse(s).success),
 contact:z.string().trim().max(200),consent:z.literal('on'),lat:z.string().max(24),lng:z.string().max(24),
}).refine(v=>v.kind==='correction'||Boolean(v.address&&v.date),'Address and date required').refine(v=>!v.date||v.date<=new Date().toISOString().slice(0,10),'Date in future').refine(v=>(!v.lat&&!v.lng)||Boolean(v.lat&&v.lng&&Number.isFinite(+v.lat)&&Number.isFinite(+v.lng)&&Math.abs(+v.lat)<=90&&Math.abs(+v.lng)<=180),'Invalid coordinates');
export async function POST(req:NextRequest){
 const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
 if(isDemo())return reply(409,{error:'demo'});
 const client=db(true),secret=process.env.INTAKE_RATE_SECRET;
 if(!client||!secret)return reply(503,{error:'unconfigured'});
 const origin=req.headers.get('origin'),expected=process.env.APP_ORIGIN??req.nextUrl.origin;
 if(origin!==expected)return reply(403,{error:'origin'});
 const length=Number(req.headers.get('content-length'));
 if(!length||length>3500000)return reply(413,{error:'size'});
 let form:FormData;
 try{form=await req.formData();}catch{return reply(400,{error:'invalid'});}
 if(form.get('website'))return reply(400,{error:'invalid'});
 const parsed=schema.safeParse(Object.fromEntries(form));
 if(!parsed.success)return reply(400,{error:'invalid'});
 const {kind,consent,...payload}=parsed.data;
 const hash=(value:string)=>createHmac('sha256',secret).update(value).digest('hex');
 const user=await viewer();
 const identity=user?.id||req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||'local';
 const {data:allowed,error:limitError}=await client.rpc('reserve_intake',{token:hash(identity)});
 if(limitError)return reply(503,{error:'unavailable'});
 if(!allowed)return reply(429,{error:'rate'});
 const id=randomUUID(),fingerprint=hash(JSON.stringify([kind,payload.restaurant.toLowerCase(),payload.branch.toLowerCase(),payload.address.toLowerCase(),payload.date,payload.issue,payload.details.toLowerCase()]));
 const table=kind==='report'?'reports':'correction_requests';
 const file=form.get('photo');
 let attachment:string|undefined;
 if(kind==='report'&&file instanceof File&&file.size){
  if(file.size>3000000||!['image/png','image/webp','image/jpeg'].includes(file.type))return reply(400,{error:'photo'});
  let bytes:Buffer;
  try{bytes=await sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:20000000}).rotate().resize({width:1400,height:1400,fit:'inside',withoutEnlargement:true}).jpeg({quality:80}).toBuffer();}
  catch{return reply(400,{error:'photo'});}
  attachment=id+'/evidence.jpg';
  const {error}=await client.storage.from('report-evidence').upload(attachment,bytes,{contentType:'image/jpeg'});
  if(error)return reply(503,{error:'unavailable'});
 }
 const {error}=await client.from(table).insert({id,payload:{...payload,consented_at:new Date().toISOString()},fingerprint,...(kind==='report'?{user_id:user?.id??null}:{})});
 if(error){
  if(attachment)await client.storage.from('report-evidence').remove([attachment]);
  return reply(error.code==='23505'?409:503,{error:error.code==='23505'?'duplicate':'unavailable'});
 }
 if(attachment){
  const {error:linked}=await client.from('report_attachments').insert({report_id:id,storage_path:attachment});
  if(linked){await client.from('reports').delete().eq('id',id);await client.storage.from('report-evidence').remove([attachment]);return reply(503,{error:'unavailable'});}
 }
 return reply(201,{id,status:'received'});
}
