import {NextRequest,NextResponse} from 'next/server';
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
 return NextResponse.json(await findAreaNotices([w,s,e,n]),{headers:{'Cache-Control':'private, no-store'}});
}
