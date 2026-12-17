'use client';
import {useEffect,useState} from 'react';
import {Bar,BarChart,CartesianGrid,Cell,Line,LineChart,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {categories,issues,type Incident,type Lang} from '../lib/catalog';
const palette=['#2563eb','#0ea5e9','#22c55e','#f97316','#eab308','#8b5cf6','#ec4899'];
const tally=(items:string[])=>Array.from(items.reduce((map,value)=>map.set(value,(map.get(value)??0)+1),new Map<string,number>()),([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
export default function Insights({incidents,lang,demo,truncated}:{incidents:Incident[];lang:Lang;demo:boolean;truncated?:boolean}){
 const [geo,setGeo]=useState<{features:{properties:{name:string};geometry:{coordinates:number[][][][]}}[]}|null>(null);
 useEffect(()=>{fetch('/prefectures.geojson').then(r=>r.json()).then(setGeo).catch(()=>{});},[]);
 const t=(ko:string,ja:string,en:string)=>[ko,ja,en][lang];
 const now=new Date(), day=86400000;
 const metrics=[
  [t('전체 등록','登録件数','Total records'),incidents.length],
  [t('최근 7일 신규','過去7日間の新規','New in 7 days'),incidents.filter(i=>Date.parse(i.created)>=now.getTime()-7*day).length],
  [t('최근 30일 신규','過去30日間の新規','New in 30 days'),incidents.filter(i=>Date.parse(i.created)>=now.getTime()-30*day).length],
  [t('공식 확인','公式確認','Officially confirmed'),incidents.filter(i=>i.verification!=='media').length],
  [t('행정처분','行政処分','Administrative action'),incidents.filter(i=>i.action!=='none').length],
  [t('개선 확인','改善確認','Improvement verified'),incidents.filter(i=>i.improvement==='verified').length],
 ];
 const monthly=Array.from({length:12},(_,i)=>{const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-11+i,1));const name=d.toISOString().slice(0,7);return {name,value:incidents.filter(row=>row.date?.startsWith(name)).length};});
 const previous=monthly.at(-2)?.value??0,current=monthly.at(-1)?.value??0;
 const issueData=tally(incidents.flatMap(i=>i.types.map(k=>issues[k][lang])));
 const catData=tally(incidents.map(i=>categories[i.place.category][lang]));
 const regional=tally(incidents.map(i=>i.place.prefecture));
 const last=incidents.map(i=>i.verified??i.created).sort().at(-1)?.slice(0,10)??'—';
 return <>
  <p className="muted">{demo?t('시연 자료','デモデータ','Demo data'):t('공개 검증 자료','公開検証資料','Publicly verified records')} · {t('현재 필터 적용, 사건 건수 기준','現在の条件・事案件数ベース','Current filters, counted by incident')} · {t('최종 확인','最終確認','Last verified')} {last}</p>
  {truncated&&<p role="status">{t('조회 상한으로 일부 사건만 집계했습니다.','取得上限のため一部のみ集計しました。','The dataset reached the query limit. These counts are partial.')}</p>}
  <div className="stat-grid">{metrics.map(([label,n])=><div className="stat-card" key={label}>{label}<b>{n}</b></div>)}</div>
  <div className="chart-grid">
   <section className="chart-card"><h2>{t('월별 발생 추이','月別発生推移','Monthly occurrence trend')}</h2><p className="muted">{t('발생일 기준 · 전월 대비','発生日ベース・前月比','Occurrence date · vs. prior month')} {previous?((current-previous)/previous*100).toFixed(1)+'%':'—'}</p><ResponsiveContainer width="100%" height={220}><LineChart data={monthly}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name" tick={{fontSize:10}}/><YAxis allowDecimals={false}/><Tooltip/><Line dataKey="value" stroke="#2563eb" strokeWidth={2}/></LineChart></ResponsiveContainer></section>
   <section className="chart-card"><h2>{t('위생 문제 유형','衛生問題の種類','Hygiene issue types')}</h2><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={issueData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={76}>{issueData.map((x,i)=><Cell key={x.name} fill={palette[i%palette.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>{issueData.map((row,i)=><small key={row.name} style={{marginRight:8}}><span style={{color:palette[i%palette.length]}}>●</span> {row.name} {row.value}</small>)}</section>
   <section className="chart-card"><h2>{t('음식점 종류별','飲食店の種類別','By restaurant type')}</h2><ResponsiveContainer width="100%" height={220}><BarChart data={catData}><XAxis dataKey="name" tick={{fontSize:10}}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="value" fill="#2563eb" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></section>
   <section className="chart-card"><h2>{t('도도부현별 등록 사건','都道府県別登録事案','Records by prefecture')}</h2><svg viewBox="0 0 310 255" width="100%" height={215} role="img" aria-label={t('도도부현별 등록 사건 지도','都道府県別の地図','Prefecture record map')}>
    {geo?.features.map(f=>{const row=regional.find(r=>r.name===f.properties.name);return <path key={f.properties.name} stroke="#fff" strokeWidth=".35" fill={row?`rgba(37,99,235,${Math.min(1,.25+row.value*.13)})`:'#dce5ef'} d={f.geometry.coordinates.map(p=>p.map(r=>r.map(([x,y],i)=>`${i?'L':'M'}${((x-124)*12).toFixed(1)},${((46-y)*12).toFixed(1)}`).join(' ')+'Z').join(' ')).join(' ')}><title>{f.properties.name}: {row?.value??0}</title></path>;})}
   </svg><p className="muted">{regional.map(r=>`${r.name} ${r.value}`).join(' · ')||'—'}</p></section>
  </div>
 </>;
}
