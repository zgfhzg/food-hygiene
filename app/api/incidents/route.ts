import {NextRequest,NextResponse} from 'next/server';
import {db,isDemo} from '../../../lib/server';
import {demoIncidents} from '../../../lib/demo';
import {z} from 'zod';
export async function GET(req:NextRequest){
 const p=req.nextUrl.searchParams,q=(p.get('q')??'').trim().slice(0,100);
 const raw=p.get('bbox'),b=raw?raw.split(',').map(Number):null;
 if(b&&(b.length!==4||b.some(n=>!Number.isFinite(n))||b[0]<-180||b[2]>180||b[1]<-90||b[3]>90||b[0]>=b[2]||b[1]>=b[3]))return NextResponse.json({error:'Invalid bbox'},{status:400});
 const ids=(p.get('place')??'').split(',').filter(id=>z.uuid().safeParse(id).success).slice(0,40);
 if(isDemo())return NextResponse.json({items:demoIncidents().filter(i=>(!b||(i.place.lng>=b[0]&&i.place.lat>=b[1]&&i.place.lng<=b[2]&&i.place.lat<=b[3]))&&(!q||[...i.place.name,i.place.address,i.place.brand].some(x=>x?.toLowerCase().includes(q.toLowerCase())))),truncated:false},{headers:{'Cache-Control':'no-store'}});
 const client=db();
 if(!client)return NextResponse.json({items:[],truncated:false,configured:false},{headers:{'Cache-Control':'no-store'}});
 const {data,error}=await client.rpc('public_incidents',{w:b?.[0]??null,s:b?.[1]??null,e:b?.[2]??null,n:b?.[3]??null,q,places:ids});
 if(error)return NextResponse.json({error:'Incident database unavailable'},{status:503});
 return NextResponse.json({items:data??[],truncated:(data?.length??0)>=1000},{headers:{'Cache-Control':'public, s-maxage=30, stale-while-revalidate=60'}});
}
