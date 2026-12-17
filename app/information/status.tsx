import {db,isDemo} from '../../lib/server';
export default async function CollectionStatus(){
 const client=!isDemo()&&db(true);
 const {data}=client?await client.from('collection_sources').select('id,name,state,last_success,enabled').order('id'):{data:null};
 const statuses:Record<string,string>={connected:'연동 성공',restricted:'접근 제한',failed:'수집 실패',unconfigured:'미연동'};
 return <section><h2>수집 출처 상태</h2><ul>{data?.length?data.map(s=><li key={s.id}>{s.name} · {s.enabled?statuses[s.state]??s.state:statuses[s.state]+' · 수집 중지'} · 마지막 성공 {s.last_success??'—'}</li>):<><li>厚生労働省 · 환경의 외부 요청 접근 제한</li><li>消費者庁 · 환경의 외부 요청 접근 제한</li></>}</ul></section>;
}
