import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {administrator,db,isDemo} from '../../../lib/server';
export async function GET(req:NextRequest){
 if(!await administrator()||isDemo())return new Response(null,{status:403});
 const id=z.uuid().safeParse(req.nextUrl.searchParams.get('report'));
 if(!id.success)return new Response(null,{status:400});
 const client=db(true);
 if(!client)return new Response(null,{status:503});
 const {data}=await client.from('report_attachments').select('storage_path').eq('report_id',id.data).maybeSingle();
 if(!data)return new Response(null,{status:404});
 const {data:signed,error}=await client.storage.from('report-evidence').createSignedUrl(data.storage_path,60);
 if(error)return new Response(null,{status:503});
 return NextResponse.redirect(signed.signedUrl,{headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
