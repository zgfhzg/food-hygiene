'use client';
import {ExternalLink,Search} from 'lucide-react';
import {koreanNewsQuery,type AreaNotices} from '../lib/area-notices';
import type {Lang} from '../lib/catalog';

export default function AreaNoticeResults({lang,data,failed,retry}:{lang:Lang;data?:AreaNotices;failed:boolean;retry:()=>void}){
 const t=(ko:string,ja:string,en:string)=>[ko,ja,en][lang];
 if(failed)return <div className="area-results">
  <p role="alert">{t('공지를 불러오지 못했습니다.','公式情報を取得できませんでした。','Could not load notices.')}</p>
  <button className="subtle" onClick={retry}>{t('다시 시도','再試行','Retry')}</button>
 </div>;
 if(!data)return <p className="area-results muted" role="status">{t('공식 공지를 검색하고 있습니다…','公式情報を検索しています…','Searching official notices…')}</p>;
 if(!data.regions.length)return <p className="area-results muted" role="status">{t('이 지도 영역에 일본 도도부현이 없습니다.','この範囲に日本の都道府県がありません。','No Japanese prefectures overlap this map area.')}</p>;

 const partial=data.sources.some(s=>s.state!=='ok')||data.uncovered.length>0;
 const labels={
  ok:t('조회 성공','取得完了','Checked'),
  restricted:t('접근 제한','アクセス制限','Access restricted'),
  unavailable:t('응답 없음','応答なし','Source unavailable'),
 };
 const singleRegion=data.regions.length===1?data.regions[0]:'';
 const searchParams=new URLSearchParams({q:[singleRegion,'(食中毒 OR 営業停止)','(site:lg.jp OR site:go.jp)'].filter(Boolean).join(' ')});
 return <div className="area-results">
  <p className="muted"><strong>{t('검색 지역','検索地域','Search area')}</strong> {data.regions.join(' · ')}</p>
  {data.items.length?<ul className="notice-results">{data.items.map(item=><li key={item.url}>
   <a href={item.url} target="_blank" rel="noreferrer" lang="ja">{item.title} <ExternalLink size={13}/></a>
   <small>{[item.source,item.date,item.regions.join(' · ')].filter(Boolean).join(' · ')}</small>
  </li>)}</ul>:<p role="status"><strong>{data.sources.some(s=>s.state==='ok')
   ?t('조회된 공지 0건','該当する公式情報は0件','No matching notices found')
   :t('출처에 연결하지 못했습니다','情報源にアクセスできませんでした','Could not reach the sources')}</strong></p>}
  {partial&&<p className="muted">{t('접근이 제한되었거나 연결된 지역 출처가 없는 곳은 검색 범위에 제한이 있습니다.','アクセス制限や地域の情報源がない場合は検索範囲が限られます。','Coverage is limited in areas with blocked or unconfigured regional sources.')}</p>}
  {(!data.items.length||partial)&&<a className="subtle" href={'https://www.google.com/search?'+searchParams} target="_blank" rel="noreferrer"><Search size={14}/>{t('공식 사이트에서 더 검색','公式サイトをさらに検索','Search official sites')}<ExternalLink size={12}/></a>}
  <section className="area-news" aria-label={t('한국 뉴스','韓国のニュース','Korean news')}>
   <h3>{t('한국 뉴스','韓国のニュース','Korean news')}</h3>
   {!!data.koreanNews?.items.length&&<><p className="muted">{t('보도 검색 결과입니다. 지점과 사실관계가 확인된 사건만 지도에 등록합니다.','検索結果です。店舗と事実を確認した事案のみを地図に掲載します。','These are news results. Map records require venue and incident verification.')}</p><ul>{data.koreanNews.items.map(item=><li key={item.url}><a href={item.url} target="_blank" rel="noreferrer" lang="ko">{item.title} <ExternalLink size={13}/></a><small>{[item.source,item.date].filter(Boolean).join(' · ')}</small>{item.context?.map(link=><small key={link.url}><a href={link.url} target="_blank" rel="noreferrer">{link.name} <ExternalLink size={11}/></a></small>)}</li>)}</ul></>}
   <a className="subtle" href={'https://search.naver.com/search.naver?'+new URLSearchParams({where:'news',query:koreanNewsQuery(data.regions)})} target="_blank" rel="noreferrer"><Search size={14}/>{t('네이버 뉴스에서 검색','NAVERニュースで検索','Search on NAVER News')}<ExternalLink size={12}/></a>
  </section>
  {!!data.sources.length&&<details><summary>{t('검색한 출처','検索した情報源','Sources checked')}</summary><ul>{data.sources.map(s=><li key={s.name+'-'+s.region}><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a> · {labels[s.state]} {s.cached&&t('(임시 저장 결과)','（キャッシュ）','(cached)')}</li>)}</ul></details>}
 </div>;
}
