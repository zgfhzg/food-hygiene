'use client';
import {useEffect,useRef} from 'react';
import {ExternalLink,X} from 'lucide-react';
import type {AreaNotices} from '../lib/area-notices';
import type {Lang} from '../lib/catalog';

export default function AreaNoticeDialog({lang,data,failed,onClose}:{lang:Lang;data?:AreaNotices;failed:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const t=(ko:string,ja:string,en:string)=>[ko,ja,en][lang];
 useEffect(()=>{dialog.current?.showModal();},[]);
 const labels={
  ok:t('조회 성공','取得完了','Checked'),
  restricted:t('접근 제한','アクセス制限','Access restricted'),
  unavailable:t('응답을 확인할 수 없음','応答を確認できません','Source unavailable'),
 };
 return <dialog ref={dialog} className="intake area-notices" aria-labelledby="area-notice-title" onCancel={onClose}>
  <button aria-label={t('닫기','閉じる','Close')} className="square close-detail" onClick={onClose}><X size={19}/></button>
  <h2 id="area-notice-title">{t('지도 영역의 공식 공지','地図範囲の公式情報','Official notices in this area')}</h2>
  <p>{t('지역과 관련된 공식 공지 링크입니다. 지도 사건 등록에는 지점 및 위치 검증이 필요합니다.','地域に関連する公式情報へのリンクです。地図への掲載には店舗と位置の確認が必要です。','These links lead to official notices covering the area. A venue and location check is required before map listing.')}</p>
  {failed?<p role="alert">{t('검색 요청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.','検索を完了できませんでした。しばらくしてからお試しください。','The search could not be completed. Try again shortly.')}</p>:!data?<p role="status">{t('공식 출처를 조회하고 있습니다…','公式情報を取得しています…','Checking official sources…')}</p>:<>
   <p><strong>{t('조회 지역','対象地域','Areas checked')}</strong> {data.regions.join(' · ')||'—'}</p>
   {!data.regions.length?<p role="status">{t('이 지도 영역에 일본 도도부현이 없습니다.','この範囲に日本の都道府県がありません。','No Japanese prefectures overlap this map area.')}</p>:
    data.items.length?<ul className="notice-results">{data.items.map(item=><li key={item.url}>
     <a href={item.url} target="_blank" rel="noreferrer" lang="ja">{item.title} <ExternalLink size={13}/></a>
     <small>{[item.source,item.date,item.regions.join(' · ')].filter(Boolean).join(' · ')}</small>
    </li>)}</ul>:<p role="status">{data.sources.some(s=>s.state==='ok')
      ?t('조회에 성공한 출처에서 해당 지역의 공지 링크를 찾지 못했습니다.','取得できた情報源に対象地域のリンクがありませんでした。','No matching notice links were found in the sources that responded.')
      :t('조회에 성공한 출처가 없습니다. 아래 출처 상태를 확인해 주세요.','取得に成功した情報源がありません。下記の状況をご確認ください。','No sources could be checked. See their status below.')}</p>}
   {!!data.sources.length&&<details open><summary>{t('출처 상태','情報源の状況','Source status')}</summary><ul>{data.sources.map(s=><li key={s.name+'-'+s.region}>{s.name} · {labels[s.state]} {s.cached&&t('(임시 저장 결과)','（キャッシュ）','(cached)')}</li>)}</ul></details>}
   {!!data.uncovered.length&&<p>{t('일부 지역은 중앙기관 공지만 조회합니다.','一部の地域は中央機関の情報のみを確認します。','Some areas are checked through national agencies only.')}</p>}
  </>}
 </dialog>;
}
