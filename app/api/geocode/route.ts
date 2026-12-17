import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';

const response=z.object({features:z.array(z.object({
 place_name:z.string(), center:z.tuple([z.number().min(-180).max(180),z.number().min(-90).max(90)]),
}))});

export async function GET(req:NextRequest){
 const q=(req.nextUrl.searchParams.get('q')??'').trim();
 const lang=req.nextUrl.searchParams.get('lang')??'ja';
 if(q.length<3||q.length>90||!['ko','ja','en'].includes(lang))return NextResponse.json({items:[]},{status:400});
 const key=process.env.MAPTILER_GEOCODING_KEY;
 if(!key)return NextResponse.json({items:[],configured:false});
 const url=new URL(`https://api.maptiler.com/geocoding/${encodeURIComponent(q)}.json`);
 url.search=new URLSearchParams({key,country:'jp',language:lang,limit:'5',autocomplete:'true'}).toString();
 try{
  const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!r.ok)return NextResponse.json({items:[]},{status:r.status===429?429:502});
  return NextResponse.json({items:response.parse(await r.json()).features},{headers:{'Cache-Control':'private, no-store'}});
 }catch{return NextResponse.json({items:[]},{status:502});}
}
