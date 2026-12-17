import {NextRequest,NextResponse} from 'next/server';
import {db,isDemo} from '../../../lib/server';
import {demoIncidents} from '../../../lib/demo';
import {z} from 'zod';
import {publishedIncidents} from '../../../lib/published-incidents';
import {prefectureKo,type Incident} from '../../../lib/catalog';
export async function GET(req:NextRequest){
 const p=req.nextUrl.searchParams,q=(p.get('q')??'').trim().slice(0,100);
 const raw=p.get('bbox'),b=raw?raw.split(',').map(Number):null;
 if(b&&(b.length!==4||b.some(n=>!Number.isFinite(n))||b[0]<-180||b[2]>180||b[1]<-90||b[3]>90||b[0]>=b[2]||b[1]>=b[3]))return NextResponse.json({error:'Invalid bbox'},{status:400});
 const ids=(p.get('place')??'').split(',').filter(Boolean).slice(0,40);
 const demo=isDemo();
 const client=demo?null:db();
 if(!client){
  const matches=(i:Incident)=>{
   const {lng,lat}=i.place;
   const inArea=!b||(lng>=b[0]&&lat>=b[1]&&lng<=b[2]&&lat<=b[3]);
   const words=[...i.place.name,i.place.address,i.place.brand,i.place.prefecture,prefectureKo(i.place.prefecture),...i.title];
   return ids.includes(i.place.id)||(inArea&&(!q||words.some(word=>word?.toLowerCase().includes(q.toLowerCase()))));
  };
  return NextResponse.json({items:(demo?demoIncidents():publishedIncidents).filter(matches),truncated:false},{headers:{'Cache-Control':'no-store'}});
 }
 const {data,error}=await client.rpc('public_incidents',{w:b?.[0]??null,s:b?.[1]??null,e:b?.[2]??null,n:b?.[3]??null,q,places:ids.filter(id=>z.uuid().safeParse(id).success)});
 if(error)return NextResponse.json({error:'Incident database unavailable'},{status:503});
 return NextResponse.json({items:data??[],truncated:(data?.length??0)>=1000},{headers:{'Cache-Control':'public, s-maxage=30, stale-while-revalidate=60'}});
}
