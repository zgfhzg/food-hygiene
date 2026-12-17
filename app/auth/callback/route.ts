import {NextRequest,NextResponse} from 'next/server';
import {completeGoogle} from '../actions';
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get('code'),ok=code&&await completeGoogle(code);
 return NextResponse.redirect(new URL(ok?'/auth':'/auth?state=error',process.env.APP_ORIGIN??request.nextUrl.origin));
}
