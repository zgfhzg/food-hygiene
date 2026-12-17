import {NextRequest,NextResponse} from 'next/server';
import {findKoreanNews} from '../../../lib/korean-news';
import {findAreaNotices} from '../../../lib/area-notice-server';

export const runtime='nodejs';

export async function GET(request:NextRequest){
 const parts=request.nextUrl.searchParams.get('bbox')?.split(',');
 const bounds=parts?.map(Number);
 if(!parts||parts.length!==4||parts.some(value=>!value.trim())||!bounds||bounds.some(n=>!Number.isFinite(n))){
  return NextResponse.json({error:'Invalid bbox'},{status:400});
 }
 const [w,s,e,n]=bounds;
 if(w< -180||e>180||s< -90||n>90||w>=e||s>=n)return NextResponse.json({error:'Invalid bbox'},{status:400});
 const notices=await findAreaNotices([w,s,e,n]);
 if(notices.regions.length)notices.koreanNews=await findKoreanNews(notices.regions);
 return NextResponse.json(notices,{headers:{'Cache-Control':'private, no-store'}});
}
