import {administrator,db,isDemo} from '../../lib/server';
import {administer} from './actions';
const sections=['restaurants','incidents','incident_types','incident_type_links','sources','collection_candidates','reports','correction_requests','collection_sources','collection_logs','audit_logs'] as const;
export default async function Admin({searchParams}:{searchParams:Promise<{state?:string;table?:string}>}){
 const [params,user]=await Promise.all([searchParams,administrator()]);
 const client=db(true);
 if(!user||!client||isDemo())return <main className="info-page"><a href="/">← 지도</a><h1>관리자</h1><p>운영 모드의 관리자 계정이 필요합니다.</p><a href="/auth">로그인</a></main>;
 const table=sections.find(t=>t===params.table)??'collection_candidates';
 const [{data,error},...counts]=await Promise.all([client.from(table).select('*').limit(30),...['restaurants','incidents','collection_candidates','reports','correction_requests'].map(name=>client.from(name).select('id',{count:'exact',head:true}))]);
 return <main className="info-page"><a href="/">← 지도</a><h1>관리자 대시보드</h1><div className="stat-grid">{['음식점','사건','수집 후보','제보','정정 요청'].map((label,i)=><div className="stat-card" key={label}>{label}<b>{counts[i].count??'—'}</b></div>)}</div>
  {params.state&&<p role="status">{{ok:'저장되었습니다.',invalid:'필드 또는 작업 값을 확인하세요.',error:'저장에 실패했습니다. 제약 조건과 대상 ID를 확인하세요.'}[params.state]}</p>}
  <details><summary>등록 및 검수 작업</summary><form action={administer} className="admin-form">
   <label>테이블<select name="table" defaultValue={table}>{sections.filter(t=>!['collection_logs','audit_logs'].includes(t)).map(t=><option key={t}>{t}</option>)}</select></label>
   <label>작업<select name="operation"><option value="update">수정 / 검수 상태 변경</option><option value="create">등록</option><option value="withdraw">사건 철회 및 비공개</option><option value="merge">중복 사건 병합</option></select></label>
   <label>대상 ID<input name="id" maxLength={100}/></label>
   <label>입력 JSON<textarea name="payload" defaultValue={'{}'} maxLength={18000}/></label>
   <p>출처 유형과 검증 상태가 일치해야 하며, 확인된 위치와 최종 검증 일자가 있는 공개 사건만 지도에 반영됩니다. 병합 시 입력 JSON의 id는 철회할 사건입니다.</p>
   <button className="report-button">저장</button>
  </form></details>
  <nav aria-label="관리 항목">{sections.map(t=><a key={t} href={'/admin?table='+t} className="subtle" style={{marginRight:10}}>{t}</a>)}</nav>
  <h2>{table}</h2>{error?<p>조회 실패</p>:<ul>{data?.map((row,i)=><li key={String(row.id??i)}><details><summary>{String(row.id??row.incident_id)} · {String(row.status??row.state??row.title??row.name_ja??row.operation??'')}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(row,null,2)}</pre>{table==='reports'&&<a href={'/admin/evidence?report='+row.id} target="_blank" rel="noreferrer">첨부 사진 확인</a>}</details></li>)}</ul>}
  {['incidents','restaurants','sources'].includes(table)&&<p><a href={`/admin/export?table=${table}&format=json`}>JSON 내보내기</a> · <a href={`/admin/export?table=${table}&format=csv`}>CSV 내보내기</a></p>}
 </main>;
}
