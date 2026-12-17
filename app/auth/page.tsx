import {db,isDemo,viewer} from '../../lib/server';
import {googleLogin,sendCode,signOut,verifyCode} from './actions';
export default async function AuthPage({searchParams}:{searchParams:Promise<{state?:string}>}){
 const [{state},user]=await Promise.all([searchParams,viewer()]);
 const available=!!db()&&!isDemo();
 const {data:reports}=user&&db(true)?await db(true)!.from('reports').select('id,status,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50):{data:[]};
 return <main className="info-page"><a href="/">← Japan Food Watch</a><h1>{user?'마이페이지':'로그인'}</h1>
  {state&&<p role="status">{state==='sent'?'이메일로 인증 코드를 발송했습니다.':state==='unavailable'?'이 환경에서는 로그인 설정이 필요합니다.':'로그인 요청을 완료하지 못했습니다.'}</p>}
  {user?<><p>{user.email}</p>{user.app_metadata.role==='admin'&&<a href="/admin">관리자 페이지</a>}<h2>내 제보 내역</h2>{reports?.length?<ul>{reports.map(r=><li key={r.id}>{r.created_at.slice(0,10)} · {r.status} · {r.id}</li>)}</ul>:<p>등록된 제보가 없습니다.</p>}<form action={signOut}><button className="subtle">로그아웃</button></form></>:available?<>
   <form action={sendCode} className="admin-form"><label>이메일 <input type="email" name="email" required/></label><button className="report-button">인증 코드 받기</button></form>
   <form action={verifyCode} className="admin-form"><label>이메일 <input type="email" name="email" required/></label><label>인증 코드 <input name="code" inputMode="numeric" autoComplete="one-time-code" required/></label><button className="report-button">로그인</button></form>
   {process.env.GOOGLE_LOGIN_ENABLED==='true'&&<form action={googleLogin}><button className="subtle">Google로 로그인</button></form>}
  </>:<p>이 환경에서는 Supabase 인증 설정이 필요합니다. 지도와 브라우저 즐겨찾기는 바로 이용할 수 있습니다.</p>}
 </main>;
}
