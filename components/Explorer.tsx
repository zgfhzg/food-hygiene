'use client';
import dynamic from 'next/dynamic';
import {useEffect,useMemo,useState} from 'react';
import {keepPreviousData,QueryClient,QueryClientProvider,useQuery} from '@tanstack/react-query';
import {AnimatePresence,motion} from 'framer-motion';
import {ArrowDownUp, ArrowRight, ArrowUpRight, BarChart3, Bookmark, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Compass, ExternalLink, FlaskConical, Globe2, Info, List, LocateFixed, Map as MapIcon, MapPin, Moon, Navigation, Plus, Search, Settings, Share2, ShieldCheck, SlidersHorizontal, Sun, UserRound, Utensils, X} from 'lucide-react';
import {categories,issues,cities,colors,notice,prefectures,prefectureKo,status,statuses,km,type Incident,type Lang} from '../lib/catalog';
import {FoodIcon,IssueIcon} from './Icons';
import type {Bounds,View,MapMode} from './MapView';
import Intake from './Intake';
import AreaNoticeResults from './AreaNoticeResults';
import type {AreaNotices} from '../lib/area-notices';
import Insights from './Insights';
const MapView=dynamic(()=>import('./MapView'),{ssr:false,loading:()=> <div className="map-view map-loading"/>});
const quick=['sushi','ramen','pub','cafe','grill','burger','store','cake'] as const;
const names=['ko','ja','en'];
const periods=[['전체 기간','全期間','All time'],['최근 24시간','過去24時間','Last 24 hours'],['최근 7일','過去7日','Last 7 days'],['최근 30일','過去30日','Last 30 days'],['최근 3개월','過去3か月','Last 3 months'],['최근 6개월','過去6か月','Last 6 months'],['최근 1년','過去1年','Last year'],['직접 선택','期間を指定','Custom dates']];
const days=[0,1,7,30,90,180,365];
type Tab='map'|'feed'|'stats'|'saved'|'settings';
const client=new QueryClient({defaultOptions:{queries:{staleTime:30000,retry:1}}});
export default function Explorer(props:{demo:boolean;initial:Incident[];configured:boolean;geocoder:boolean}){
 return <QueryClientProvider client={client}><Dashboard {...props}/></QueryClientProvider>;
}
function Dashboard({demo,initial,configured,geocoder}:{demo:boolean;initial:Incident[];configured:boolean;geocoder:boolean}){
 const [lang,setLang]=useState<Lang>(0),[dark,setDark]=useState(false),[tab,setTab]=useState<Tab>('map');
 const [query,setQuery]=useState(''),[debounced,setDebounced]=useState(''),[suggest,setSuggest]=useState(false),[history,setHistory]=useState<string[]>([]);
 const [cat,setCat]=useState<string[]>([]),[tags,setTags]=useState<string[]>([]),[period,setPeriod]=useState(0),[from,setFrom]=useState(''),[to,setTo]=useState('');
 const [pref,setPref]=useState(''),[range,setRange]=useState(0),[sort,setSort]=useState('latest'),[onlyOfficial,setOfficial]=useState(false),[onlyAction,setAction]=useState(false),[media,setMedia]=useState(true),[hideImproved,setHide]=useState(false),[repeat,setRepeat]=useState(false);
 const [position,setPosition]=useState<[number,number]>(),[bounds,setBounds]=useState<Bounds>(),[focus,setFocus]=useState<View&{key:number}>();
 const [mode,setMode]=useState<MapMode>('food'),[selected,setSelected]=useState<string>(),[bookmarks,setBookmarks]=useState<string[]>([]),[filters,setFilters]=useState(false),[sheet,setSheet]=useState(false),[collapsed,setCollapsed]=useState(false);
 const [noticeArea,setNoticeArea]=useState<string>();
 const [dialog,setDialog]=useState<'report'|'correction'|undefined>(),[message,setMessage]=useState(''),[ready,setReady]=useState(false);
 const t=(ko:string,ja:string,en:string)=>[ko,ja,en][lang];
 useEffect(()=>{
  try{
   const saved=JSON.parse(localStorage.getItem('jfw-settings')||'{}');
   if([0,1,2].includes(saved.lang))setLang(saved.lang);
   setDark(saved.dark===true);setBookmarks(Array.isArray(saved.bookmarks)?saved.bookmarks:[]);setHistory(Array.isArray(saved.history)?saved.history:[]);
  }catch{}
  const id=new URLSearchParams(location.search).get('place');
  if(id)setSelected(id);
  setReady(true);
 },[]);
 useEffect(()=>{if(ready){document.documentElement.lang=names[lang];document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('jfw-settings',JSON.stringify({lang,dark,bookmarks,history}));}},[ready,lang,dark,bookmarks,history]);
 useEffect(()=>{const timer=setTimeout(()=>setDebounced(query.trim()),260);return ()=>clearTimeout(timer);},[query]);
 useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setMessage(''),4500);return ()=>clearTimeout(timer);},[message]);
 const bbox=tab==='map'&&bounds&&!debounced?bounds.map((n,i)=>Math.max(i%2?-90:-180,Math.min(i%2?90:180,n)).toFixed(3)).join(','):'';
 const api=useQuery({queryKey:['incidents',bbox,debounced,selected,tab==='saved'?bookmarks.join(','):''],enabled:!demo&&configured,placeholderData:keepPreviousData,queryFn:async({signal})=>{
  const params=new URLSearchParams({bbox,q:debounced,place:tab==='saved'?bookmarks.join(','):selected??''});
  const r=await fetch('/api/incidents?'+params,{signal});
  if(!r.ok)throw new Error('Data unavailable');
  return await r.json() as {items:Incident[];truncated:boolean};
 }});
 const areaNotices=useQuery({
  queryKey:['area-notices',noticeArea],enabled:noticeArea!==undefined,retry:false,
  staleTime:0,gcTime:0,
  queryFn:async({signal})=>{
   const response=await fetch('/api/area-notices?'+new URLSearchParams({bbox:noticeArea!}),{signal});
   if(!response.ok)throw new Error('Notice lookup failed');
   return await response.json() as AreaNotices;
  },
 });
 const geo=useQuery({queryKey:['geocode',debounced,lang],enabled:geocoder&&suggest&&debounced.length>=3,staleTime:0,retry:false,queryFn:async({signal})=>{
  const response=await fetch('/api/geocode?'+new URLSearchParams({q:debounced,lang:names[lang]}),{signal});
  if(!response.ok)return [];
  return (await response.json()).items as {place_name:string;center:[number,number]}[];
 }});
 const all=api.data?.items??initial;
 const locationResults=cities.filter(c=>debounced&&c.slice(0,3).some(n=>String(n).toLowerCase().includes(debounced.toLowerCase())));
 const matching=useMemo(()=>{
  const counts=new Map<string,number>();
  for(const i of all)counts.set(i.place.id,(counts.get(i.place.id)??0)+1);
  return all.filter(i=>{
   const p=i.place,term=debounced.toLowerCase();
   const hay=[...p.name,p.address,p.prefecture,prefectureKo(p.prefecture),p.brand,p.branch,...i.title].join(' ').toLowerCase();
   if(term&&!hay.includes(term)&&!cities.some(c=>c.slice(0,3).some(n=>String(n).toLowerCase().includes(term))&&km([p.lng,p.lat],[c[3],c[4]])<25))return false;
   if(cat.length&&!cat.includes(p.category)||tags.length&&!i.types.some(x=>tags.includes(x)))return false;
   if(pref&&p.prefecture!==pref)return false;
   if(period&&period!==7&&(!i.date||Date.parse(i.date)<Date.now()-days[period]*86400000))return false;
   if(period===7&&(!i.date||(from&&i.date<from)||(to&&i.date>to)))return false;
   if(range&&position&&km(position,[p.lng,p.lat])>range)return false;
   if(onlyOfficial&&i.verification==='media'||onlyAction&&i.action==='none'||!media&&i.verification==='media'||hideImproved&&i.improvement==='verified'||repeat&&(counts.get(p.id)??0)<2)return false;
   return true;
  }).sort((a,b)=>{
   if(sort==='distance'&&position)return km(position,[a.place.lng,a.place.lat])-km(position,[b.place.lng,b.place.lat]);
   if(sort==='count')return (counts.get(b.place.id)??0)-(counts.get(a.place.id)??0);
   return (b.date??'').localeCompare(a.date??'')||b.created.localeCompare(a.created);
  });
 },[all,debounced,cat,tags,pref,period,from,to,range,position,onlyOfficial,onlyAction,media,hideImproved,repeat,sort]);
 const visible=matching.filter(i=>!bounds||(i.place.lng>=bounds[0]&&i.place.lng<=bounds[2]&&i.place.lat>=bounds[1]&&i.place.lat<=bounds[3]));
 const detail=all.filter(i=>i.place.id===selected).sort((a,b)=>(b.date??'').localeCompare(a.date??''));
 const [primary]=detail;
 const byPlace=Array.from(visible.reduce((map,i)=>{if(!map.has(i.place.id))map.set(i.place.id,i);return map;},new Map<string,Incident>()).values());
 const active=cat.length+tags.length+Number(!!pref)+Number(!!period)+Number(!!range)+Number(onlyOfficial)+Number(onlyAction)+Number(!media)+Number(hideImproved)+Number(repeat);
 function toggle(value:string,values:string[],setter:(values:string[])=>void){setter(values.includes(value)?values.filter(v=>v!==value):[...values,value]);}
 function clear(){setCat([]);setTags([]);setPeriod(0);setFrom('');setTo('');setPref('');setRange(0);setOfficial(false);setAction(false);setMedia(true);setHide(false);setRepeat(false);setQuery('');}
 function fly(lng:number,lat:number,zoom:number){setTab('map');setFocus({lng,lat,zoom,key:Date.now()});}
 function choose(id:string,pan=false){setSelected(id);setSuggest(false);if(pan){const p=all.find(i=>i.place.id===id)?.place;if(p)fly(p.lng,p.lat,Math.max(8,focus?.zoom??0));}}
 function search(value=query){
  const term=value.trim();setSuggest(false);setNoticeArea(undefined);
  if(!term)return;
  setQuery(term);setHistory(h=>[term,...h.filter(x=>x!==term)].slice(0,6));
  const exact=cities.find(c=>c.slice(0,3).some(n=>String(n).toLowerCase()===term.toLowerCase()));
  const partial=cities.filter(c=>c.slice(0,3).some(n=>String(n).toLowerCase().startsWith(term.toLowerCase())));
  const city=exact??(partial.length===1?partial[0]:undefined);
  if(city){setQuery(city[lang]);fly(city[3],city[4],8);}
  setCollapsed(false);setSheet(true);
 }
 function locate(){
  if(!navigator.geolocation){setMessage(t('위치 기능을 사용할 수 없습니다.','位置情報を利用できません。','Geolocation is unavailable.'));return;}
  navigator.geolocation.getCurrentPosition(({coords})=>{setPosition([coords.longitude,coords.latitude]);fly(coords.longitude,coords.latitude,11);},()=>setMessage(t('현재 위치를 확인할 수 없습니다. 브라우저 권한을 확인해 주세요.','位置情報の権限を確認してください。','Check your browser location permissions.')),{timeout:9000,maximumAge:60000});
 }
 function updateBounds(b:Bounds,v:View){
  setBounds(b);
  const url=new URL(location.href);
  url.searchParams.set('lng',v.lng.toFixed(5));url.searchParams.set('lat',v.lat.toFixed(5));url.searchParams.set('z',v.zoom.toFixed(2));
  window.history.replaceState(null,'',url);
 }
 function changeTab(value:Tab){setTab(value);setSelected(undefined);setSuggest(false);setNoticeArea(undefined);}
 async function share(id:string){
  const url=new URL(location.href);url.searchParams.set('place',id);
  try{await navigator.clipboard.writeText(url.toString());setMessage(t('링크를 복사했습니다.','リンクをコピーしました。','Link copied.'));}
  catch{setMessage(url.toString());}
 }
 const tabs=[['map',MapIcon,t('지도','地図','Map')],['feed',List,t('최근 사건','最近の事案','Recent incidents')],['stats',BarChart3,t('통계','統計','Statistics')],['saved',Bookmark,t('즐겨찾기','保存済み','Bookmarks')],['settings',Settings,t('설정','設定','Settings')]] as const;
 const empty=t('현재 확인된 등록 사건이 없습니다','確認済みの登録事案はありません','No verified incidents are currently registered');
 const filterPanel=<div className="filters-body">
  <div className="form-grid">
   <label>{t('도도부현','都道府県','Prefecture')}<select value={pref} onChange={e=>setPref(e.target.value)}><option value="">{t('전국','全国','All Japan')}</option>{prefectures.map(p=><option key={p}>{p}</option>)}</select></label>
   <label>{t('기간','期間','Period')}<select value={period} onChange={e=>setPeriod(+e.target.value)}>{periods.map((p,i)=><option key={i} value={i}>{p[lang]}</option>)}</select></label>
   {period===7&&<><label>{t('시작일','開始日','From')}<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>{t('종료일','終了日','To')}<input type="date" min={from} value={to} onChange={e=>setTo(e.target.value)}/></label></>}
   <label>{t('거리','距離','Distance')}<select value={range} onChange={e=>{setRange(+e.target.value);if(+e.target.value&&!position)locate();}}>{[0,.5,1,3,5,10].map(n=><option key={n} value={n}>{n?n+' km':t('제한 없음','制限なし','Any distance')}</option>)}</select></label>
  </div>
  <fieldset><legend>{t('음식점 종류','飲食店の種類','Restaurant types')}</legend><div className="filter-tags">{Object.entries(categories).map(([k,v])=><button key={k} aria-pressed={cat.includes(k)} onClick={()=>toggle(k,cat,setCat)}>{v[lang]}</button>)}</div></fieldset>
  <fieldset><legend>{t('위생 문제','衛生問題','Hygiene issues')}</legend><div className="filter-tags">{Object.entries(issues).map(([k,v])=><button key={k} aria-pressed={tags.includes(k)} onClick={()=>toggle(k,tags,setTags)}><IssueIcon type={k as keyof typeof issues}/>{v[lang]}</button>)}</div></fieldset>
  <div className="checks">{([
   [onlyOfficial,setOfficial,t('공식 확인만','公式確認のみ','Official only')],[onlyAction,setAction,t('행정처분만','行政処分のみ','Administrative actions only')],
   [media,setMedia,t('언론 보도 포함','報道を含む','Include media')],[hideImproved,setHide,t('개선 확인 숨기기','改善確認を非表示','Hide verified improvements')],
   [repeat,setRepeat,t('반복 발생 음식점','複数事案の店舗','Multiple incidents per venue')]
  ] as const).map(([v,set,label])=><label key={label}><input type="checkbox" checked={v} onChange={e=>set(e.target.checked)}/>{label}</label>)}</div>
  <button className="subtle" onClick={clear}>{t('필터 초기화','条件をリセット','Reset filters')}</button>
 </div>;
 function card(i:Incident,feed=false){
  const s=status(i),count=all.filter(x=>x.place.id===i.place.id).length;
  const city=cities.find(c=>km([c[3],c[4]],[i.place.lng,i.place.lat])<3);
  return <article key={i.id} className={`incident-card ${selected===i.place.id?'current':''}`}>
   <button className="card-main" onClick={()=>choose(i.place.id,true)}>
    <span className={`food-tile ${i.place.category}`}><FoodIcon category={i.place.category} size={29}/></span>
    <span className="card-copy"><strong>{i.place.name[lang]}</strong><span className="card-location"><MapPin size={12}/>{city?.[lang]||i.place.prefecture}{position&&' · '+km(position,[i.place.lng,i.place.lat]).toFixed(1)+' km'}</span></span>
    <ChevronRight className="card-arrow" size={15}/>
   </button>
   <div className="card-meta"><span className="badge" style={{'--badge':colors[s]} as React.CSSProperties}><IssueIcon type={i.types[0]} size={12}/>{issues[i.types[0]]?.[lang]}</span><span>{i.date??'—'}</span>{count>1&&!feed&&<span className="card-count">{t('이력','履歴','History')} {count}</span>}</div>
   {feed&&<div className="feed-copy"><h3>{i.title[lang]}</h3><p>{i.summary[lang]}</p><small>{t('발표','発表','Published')} {i.published??'—'} · {statuses[s][lang]} · {i.sources.map(x=>x.name).join(', ')||t('시연 데이터','デモデータ','Demo data')}</small><button className="subtle" onClick={()=>choose(i.place.id,true)}>{t('지도에서 보기','地図で見る','View on map')} <ArrowRight size={13}/></button></div>}
  </article>;
 }
 return <div className="app">
  <header className="header">
   <button className="brand" onClick={()=>changeTab('map')} aria-label="Japan Food Watch"><span className="brand-icon"><Utensils size={21}/></span><span><b>Japan Food <em>Watch</em></b><small>{t('일본 음식점 위생지도','日本食品衛生マップ','Japan food hygiene map')}</small></span></button>
   <div className="search-box"><form role="search" onSubmit={e=>{e.preventDefault();search();}}><Search size={19}/><input aria-label={t('통합 검색','検索','Search')} placeholder={t('음식점, 지역, 주소 검색','店舗・地域・住所を検索','Search restaurants, cities, addresses')} value={query} onChange={e=>{setQuery(e.target.value);setNoticeArea(undefined);setSuggest(true);}} onFocus={()=>setSuggest(true)} onKeyDown={e=>{if(e.key==='Escape')setSuggest(false);}} onBlur={e=>{if(!e.currentTarget.form?.parentElement?.contains(e.relatedTarget))setSuggest(false);}}/>{query&&<button type="button" aria-label={t('검색 지우기','検索をクリア','Clear search')} onClick={()=>{setQuery('');setSuggest(false);}}><X size={15}/></button>}<button className="search-submit" type="submit" aria-label={t('검색','検索','Search')}><Search size={16}/></button></form>
    {suggest&&<div className="suggestions">
     {debounced? <>{locationResults.map(c=><button key={c[2]} onClick={()=>search(c[lang])}><MapPin size={16}/>{c[lang]}<small>{c[1]}</small></button>)}{Array.from(new Map(matching.map(i=>[i.place.id,i])).values()).slice(0,5).map(i=><button key={i.id} onClick={()=>choose(i.place.id,true)}><FoodIcon category={i.place.category} size={18}/>{i.place.name[lang]}</button>)}{(geo.data??[]).map(hit=><button key={hit.place_name} onClick={()=>{setHistory(h=>[hit.place_name,...h.filter(x=>x!==hit.place_name)].slice(0,6));setQuery('');setSuggest(false);fly(hit.center[0],hit.center[1],13);}}><MapPin size={15}/>{hit.place_name}</button>)}{!locationResults.length&&!matching.length&&!geo.data?.length&&<p>{empty}</p>}</>:<><p>{history.length?t('최근 검색','検索履歴','Recent searches'):t('주요 도시','主要都市','Popular cities')}</p>{(history.length?history:cities.slice(0,5).map(c=>c[lang])).map(name=><button key={name} onClick={()=>search(name)}><MapPin size={15}/>{name}</button>)}</>}
    </div>}
   </div>
   <nav className="desktop-nav" aria-label={t('주 메뉴','メニュー','Main navigation')}>{tabs.slice(0,3).map(([id,Icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>changeTab(id)}><Icon size={16}/>{label}</button>)}</nav>
   <div className="header-actions"><button className="report-button" onClick={()=>setDialog('report')}><Plus size={17}/><span>{t('제보하기','情報提供','Submit report')}</span></button><span className="divider"/><label className="language"><Globe2 size={17}/><select aria-label="Language" value={lang} onChange={e=>setLang(+e.target.value as Lang)}><option value={0}>한국어</option><option value={1}>日本語</option><option value={2}>English</option></select><ChevronDown size={12}/></label><button className="square" onClick={()=>setDark(!dark)} aria-label={t('테마 전환','テーマ切替','Toggle theme')}>{dark?<Sun size={19}/>:<Moon size={18}/>}</button><button className="square account" onClick={()=>changeTab('settings')} aria-label={t('마이페이지','マイページ','My page')}><UserRound size={18}/></button></div>
  </header>
  {demo&&<div className="demo-banner"><FlaskConical size={15}/><strong>{t('시연용 가상 데이터','デモ用の架空データ','Fictional demo data')}</strong><span>{t('아래 사건은 기능 체험을 위한 예시입니다.','掲載事案は機能確認用のサンプルです。','The incidents shown are examples for exploring the app.')}</span><span className="demo-pill">DEMO</span></div>}
  <main className="workspace">
   {tab==='map'&&<>
    <aside className={`sidebar ${collapsed?'collapsed':''} ${sheet?'expanded':''}`}>
     <button className="sheet-handle" aria-label={t('사건 목록 펼치기','事案一覧を展開','Expand incident list')} aria-expanded={sheet} onClick={()=>setSheet(!sheet)} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.y=String(e.clientY);}} onPointerUp={e=>{const diff=e.clientY-Number(e.currentTarget.dataset.y);if(Math.abs(diff)>20)setSheet(diff<0);}}><span/></button>
     {collapsed?<button className="collapse-button" onClick={()=>setCollapsed(false)} aria-label={t('사이드바 펼치기','一覧を展開','Expand sidebar')}><ChevronRight size={17}/></button>:<>
      <div className="side-intro"><div className="eyebrow"><span/> FOOD SAFETY MAP</div><button className="collapse-button" onClick={()=>setCollapsed(true)} aria-label={t('사이드바 접기','一覧を格納','Collapse sidebar')}><ChevronLeft size={17}/></button><h1>{t('일본 음식점 위생지도','日本食品衛生マップ','Japan food hygiene map')}</h1><p>{t('일본 여행, 식사 전 확인하는 위생 정보','日本旅行の食事前に確認できる衛生情報','Check food hygiene before you dine in Japan')}</p></div>
      {noticeArea===undefined&&<><div className="scope"><span className="scope-icon"><Compass size={19}/></span><span><small>{t('현재 지도 영역','現在の地図範囲','Current map area')}</small><strong>{t('등록 사건','登録事案','Recorded incidents')}</strong></span><b>{visible.length}<small>{t('건','件','')}</small></b></div>
      <div className="side-controls"><div className="side-row"><h2>{t('음식점 종류','飲食店の種類','Restaurant types')}</h2><button className={`filter-button ${filters?'on':''}`} onClick={()=>setFilters(!filters)} aria-expanded={filters}><SlidersHorizontal size={15}/>{t('필터','絞り込み','Filters')}{active>0&&<b>{active}</b>}</button></div>
       <div className="chips"><button className={!cat.length?'picked':''} onClick={()=>setCat([])}>{t('전체','すべて','All')}</button>{quick.map(k=><button key={k} className={cat.includes(k)?'picked':''} aria-pressed={cat.includes(k)} onClick={()=>toggle(k,cat,setCat)}><FoodIcon category={k} size={16}/>{categories[k][lang]}</button>)}</div>
       {filters&&filterPanel}
      </div>
      <div className="list-heading"><div><h2>{t('최근 사건','最近の事案','Recent incidents')}</h2><span>{byPlace.length}</span></div><label><ArrowDownUp size={13}/><select aria-label={t('정렬','並べ替え','Sort')} value={sort} onChange={e=>{setSort(e.target.value);if(e.target.value==='distance'&&!position)locate();}}><option value="latest">{t('최신순','新着順','Latest')}</option><option value="distance">{t('거리순','距離順','Distance')}</option><option value="count">{t('사건 수순','事案件数順','Incident count')}</option></select></label></div>
      <div className="incident-list">{api.isFetching&&!all.length?<><div className="skeleton"/><div className="skeleton"/></>:api.isError?<div className="empty"><p>{t('사건 정보를 불러오지 못했습니다.','事案情報を取得できませんでした。','Incidents could not be loaded.')}</p><button className="subtle" onClick={()=>api.refetch()}>{t('다시 시도','再試行','Retry')}</button></div>:byPlace.length?byPlace.map(i=>card(i)):<div className="empty"><ShieldCheck size={26}/><p>{empty}</p>{active>0&&<button className="subtle" onClick={clear}>{t('필터 초기화','条件をリセット','Reset filters')}</button>}</div>}{api.data?.truncated&&<p className="muted">{t('결과 일부가 표시됩니다. 지도 범위를 좁혀 주세요.','一部の結果を表示しています。地図の範囲を狭めてください。','Partial results. Narrow the map extent.')}</p>}</div>
      </>}
      {noticeArea!==undefined&&<section id="area-notice-results" className="notice-panel" aria-labelledby="area-notice-title">
       <div className="list-heading"><h2 id="area-notice-title">{t('이 지역 공식 공지','この地域の公式情報','Official notices in this area')}</h2><button className="square" aria-label={t('공지 검색 닫기','公式情報の検索を閉じる','Close notice search')} onClick={()=>setNoticeArea(undefined)}><X size={16}/></button></div>
       <div className="incident-list"><AreaNoticeResults lang={lang} data={areaNotices.data} failed={areaNotices.isError} retry={()=>void areaNotices.refetch()}/></div>
      </section>}
      <div className="side-footer"><Info size={15}/><a href="/information">{t('데이터 출처 및 등록 기준','データ出典と掲載基準','Sources and publication criteria')}</a><ArrowUpRight size={13}/></div>
     </>}
    </aside>
    <div className="map-shell"><MapView incidents={matching} lang={lang} dark={dark} selected={selected} onSelect={choose} focus={focus} onBounds={updateBounds} location={position} mode={mode} setMode={setMode} onReset={locate} onRefresh={area=>{setCollapsed(false);setSheet(true);setSelected(undefined);setSuggest(false);
      const box=area.map(n=>n.toFixed(6)).join(',');
      if(box===noticeArea){void areaNotices.refetch();}else{setNoticeArea(box);}}}/>
     <div className="map-top"><div className="mode-switch">{(['food','issue','heat'] as const).map((m,i)=>{const Icon=[Utensils,ShieldCheck,BarChart3][i];return <button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}><Icon size={15}/>{i===0?t('음식점별','店舗別','By restaurant'):i===1?t('위생 문제별','問題別','By issue'):t('히트맵','ヒートマップ','Heatmap')}</button>;})}</div></div>
     <div className="city-links"><span><LocateFixed size={14}/>{t('주요 도시','主要都市','Popular cities')}</span>{cities.slice(0,10).map(([ko,ja,en,lng,lat])=><button key={en} onClick={()=>{setQuery('');fly(lng,lat,8.6);}}>{[ko,ja,en][lang]}</button>)}</div>
     <div className="mobile-quick">{quick.map(k=><button key={k} aria-pressed={cat.includes(k)} onClick={()=>toggle(k,cat,setCat)}><FoodIcon category={k} size={17}/>{categories[k][lang]}</button>)}<button onClick={()=>{setSheet(true);setFilters(true);}}><SlidersHorizontal size={16}/>{t('필터','絞り込み','Filters')}</button></div>
    </div>
   </>}
   {(tab==='feed'||tab==='saved'||tab==='stats')&&<section className="page-content"><div className="page-title"><div><div className="eyebrow"><span/> JAPAN FOOD WATCH</div><h1>{tabs.find(x=>x[0]===tab)?.[2]}</h1></div><button className="filter-button" onClick={()=>setFilters(!filters)}><SlidersHorizontal size={16}/>{t('필터','絞り込み','Filters')}{active>0&&` (${active})`}</button></div>{filters&&filterPanel}
    {tab==='stats'?<Insights incidents={matching} lang={lang} demo={demo} truncated={api.data?.truncated}/>:<div className="feed-grid">{(tab==='saved'?Array.from(new Map(matching.filter(i=>bookmarks.includes(i.place.id)).map(i=>[i.place.id,i])).values()):matching).map(i=>card(i,true))}{!(tab==='saved'?matching.some(i=>bookmarks.includes(i.place.id)):matching.length)&&<p>{tab==='saved'?t('저장한 음식점이 없습니다.','保存済みの店舗はありません。','No saved restaurants.'):empty}</p>}</div>}
   </section>}
   {tab==='settings'&&<section className="page-content"><h1>{t('설정','設定','Settings')}</h1><div className="settings-list"><button onClick={()=>changeTab('saved')}><Bookmark size={19}/>{t('즐겨찾기','保存済み','Bookmarks')}<ChevronRight size={15}/></button><button onClick={()=>setDark(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>} {t('테마 전환','テーマ切替','Toggle theme')}<ChevronRight size={15}/></button><label><Globe2 size={19}/>{t('언어','言語','Language')} <select value={lang} onChange={e=>setLang(+e.target.value as Lang)}><option value={0}>한국어</option><option value={1}>日本語</option><option value={2}>English</option></select></label><a href="/auth"><UserRound size={19}/>{t('로그인','ログイン','Sign in')}<ChevronRight size={15}/></a><button onClick={()=>setDialog('report')}><Plus size={19}/>{t('제보하기','情報提供','Submit report')}<ChevronRight size={15}/></button><button onClick={()=>setDialog('correction')}><ShieldCheck size={19}/>{t('정정 및 삭제 요청','訂正・削除依頼','Request a correction')}<ChevronRight size={15}/></button><a href="/information"><CircleHelp size={19}/>{t('서비스 안내','サービス情報','Service information')}<ChevronRight size={15}/></a></div></section>}
   <AnimatePresence>{primary&&<motion.aside initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} exit={{opacity:0,x:24}} className="detail" aria-label={t('음식점 상세','店舗詳細','Restaurant details')}>
     <button className="square close-detail" aria-label={t('닫기','閉じる','Close')} onClick={()=>setSelected(undefined)}><X size={21}/></button><span className={`food-tile ${primary.place.category}`}><FoodIcon category={primary.place.category} size={33}/></span>
     <h2>{primary.place.name[lang]}</h2><p>{primary.place.name[1]} · {categories[primary.place.category]?.[lang]}</p><p><MapPin size={15}/> {primary.place.address}{position&&` · ${km(position,[primary.place.lng,primary.place.lat]).toFixed(1)} km`}</p>
     {(primary.place.brand||primary.place.branch)&&<p>{[primary.place.brand,primary.place.branch].filter(Boolean).join(' · ')}</p>}
     <div className="detail-actions"><a href={`https://www.google.com/maps/dir/?api=1&destination=${primary.place.lat},${primary.place.lng}`} rel="noreferrer" target="_blank"><Navigation size={15}/>{t('길찾기','経路','Directions')}</a><button onClick={()=>share(primary.place.id)}><Share2 size={15}/>{t('공유','共有','Share')}</button><button aria-pressed={bookmarks.includes(primary.place.id)} onClick={()=>toggle(primary.place.id,bookmarks,setBookmarks)}><Bookmark size={15}/>{t('저장','保存','Save')}</button></div>
     <h3>{t('사건 타임라인','事案タイムライン','Incident timeline')}</h3>
     <ol className="timeline">{detail.map(i=><li key={i.id}><b>{i.title[lang]}</b><p>{t('발생','発生','Occurred')} {i.date??'—'} · {t('발표','発表','Published')} {i.published??'—'}</p><span className="badge" style={{'--badge':colors[status(i)]} as React.CSSProperties}>{statuses[status(i)][lang]}</span><p>{i.summary[lang]}</p><details><summary>{t('일본어 원문','日本語原文','Japanese text')}</summary><p lang="ja">{i.summary[1]}</p></details><p>{t('확인','確認','Verification')} · {{government:t('정부·지자체','行政機関','Government'),company:t('기업 발표','企業発表','Company statement'),media:t('언론','報道','Media')}[i.verification]}</p><p>{t('행정처분','行政処分','Administrative action')} · {i.actionDetails||i.action}{(i.actionStart||i.actionEnd)&&` (${i.actionStart??'—'} – ${i.actionEnd??'—'})`}</p><p>{t('개선 조치','改善措置','Remediation')} · {i.improvement==='verified'?t('확인됨','確認済み','Verified'):t('미확인','未確認','Unverified')}{i.improvementDetails&&` · ${i.improvementDetails}`}</p><p>{t('최종 확인','最終確認','Last verified')} {i.verified??'—'}</p>{i.sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.name}<ExternalLink size={13}/></a>)}</li>)}</ol>
     <p className="detail-notice">{notice[lang]}</p><button className="subtle" onClick={()=>setDialog('correction')}>{t('정정 및 삭제 요청','訂正・削除依頼','Request correction')}</button>
    </motion.aside>}</AnimatePresence>
  </main>
  <nav className="mobile-nav" aria-label={t('하단 메뉴','下部メニュー','Bottom navigation')}>{tabs.map(([id,Icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>changeTab(id)}><Icon size={19}/>{label}</button>)}</nav>
  {dialog&&<Intake kind={dialog} demo={demo} lang={lang} selected={primary?.place} onClose={()=>setDialog(undefined)}/>}
  {message&&<div className="toast" role="status">{message}</div>}
 </div>;
}
