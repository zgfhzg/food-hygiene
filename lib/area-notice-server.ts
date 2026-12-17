import {load} from 'cheerio';
import robotsParser from 'robots-parser';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {booleanIntersects} from '@turf/boolean-intersects';
import {polygon} from '@turf/helpers';
import type {FeatureCollection,MultiPolygon,Polygon} from 'geojson';
import {prefectures} from './catalog';
import type {AreaNotice, AreaNotices} from './area-notices';

type Bounds=[number,number,number,number];
type Source={name:string;url:string;region?:string};
type SourceResult={state:'ok'|'restricted'|'unavailable';checkedAt:string;items:AreaNotice[]};
const nationwide:Source[]=[
 {name:'厚生労働省',url:'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/index.html'},
 {name:'消費者庁',url:'https://www.caa.go.jp/policies/policy/consumer_safety/food_safety/'},
];
const defaultRegional:Source[]=[
 {name:'東京都保健医療局',region:'東京都',url:'https://www.hokeniryo.metro.tokyo.lg.jp/shokuhin/tyuudoku/'},
 {name:'大阪府',region:'大阪府',url:'https://www.pref.osaka.lg.jp/o100110/shokuhin/shokuchudoku/index.html'},
];
function regionalSources():Source[]{
 try{
  const config:unknown=JSON.parse(process.env.AREA_NOTICE_SOURCES??JSON.stringify(defaultRegional));
  if(!Array.isArray(config))return [];
  return config.slice(0,47).flatMap((value:Partial<Source>|null)=>{
   if(typeof value?.name!=='string'||typeof value.url!=='string'||typeof value.region!=='string'||!prefectures.includes(value.region))return [];
   try{
    const url=new URL(value.url);
    if(url.protocol!=='https:'||!url.hostname.endsWith('.lg.jp')||url.username||url.password||url.port)return [];
    return [{name:value.name,url:url.href,region:value.region}];
   }catch{return [];}
  });
 }catch{return [];}
}
const maxBytes=1_500_000;
const cache=new Map<string,{until:number;value:SourceResult}>();
const pending=new Map<string,Promise<SourceResult>>();
const agent='JapanFoodWatchCollector';
const topics=/食中毒|営業停止|行政処分|食品衛生法|異物混入|食品.*回収|消費期限/u;
const noticeLanguage=/発生|事案|事例|処分|発表|違反|混入|回収|一覧|公表|営業停止|調査結果/u;

type PrefectureShapes=FeatureCollection<Polygon|MultiPolygon,{name:string}>;
let prefectureShapes:Promise<PrefectureShapes>|undefined;
async function viewportMatches(bounds:Bounds){
 prefectureShapes??=readFile(join(process.cwd(),'public','prefectures.geojson'),'utf8').then(text=>JSON.parse(text) as PrefectureShapes);
 const shapes=await prefectureShapes;
 const [w,s,e,n]=bounds;
 const area=polygon([[[w,s],[e,s],[e,n],[w,n],[w,s]]]);
 return shapes.features.filter(feature=>booleanIntersects(feature,area));
}

export async function viewportRegions(bounds:Bounds){
 return (await viewportMatches(bounds)).map(feature=>feature.properties.name);
}

export function parseNotices(html:string,base:string,source:Source){
 const $=load(html);
 const origin=new URL(base).origin;
 const items=new Map<string,AreaNotice>();
 $('main a[href], #content a[href], #contents a[href], article a[href], a[href]').each((_,link)=>{
  if(items.size>=120)return false;
  const title=$(link).text().replace(/\s+/g,' ').trim();
  if(title.length<5||!topics.test(title)||!noticeLanguage.test(title))return;
  try{
   const url=new URL($(link).attr('href')!,base);
   if(url.origin!==origin||url.username||url.password)return;
   url.hash='';
   if(url.href===base)return;
   const regions=source.region?[source.region]:prefectures.filter(name=>title.includes(name));
   if(!regions.length)return;
   const line=$(link).closest('li,tr,dd').first().text().trim().slice(0,250);
   const date=/((?:19|20)\d{2})[年/.-]\s*(\d{1,2})[月/.-]\s*(\d{1,2})/.exec(line||title);
   let dateText:string|null=null;
   if(date){
    const iso=[date[1],date[2].padStart(2,'0'),date[3].padStart(2,'0')].join('-');
    const time=Date.parse(iso);
    if(Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===iso)dateText=iso;
   }
   items.set(url.href,{title:title.slice(0,280),url:url.href,source:source.name,regions,date:dateText});
  }catch{}
 });
 return [...items.values()];
}
class SourceRestricted extends Error{}
async function getDocument(url:URL,signal:AbortSignal,allowed?:(url:string)=>boolean){
 const origin=url.origin;
 for(let i=0;i<4;i++){
  if(url.origin!==origin||url.username||url.password||allowed?.(url.href)===false)throw new SourceRestricted();
  let response:Response;
  try{response=await fetch(url,{cache:'no-store',redirect:'manual',signal,headers:{'User-Agent':agent}});}
  catch(error){
   if(/403|proxy/i.test(String(error instanceof Error?error.cause??'':'')))throw new SourceRestricted();
   throw error;
  }
  if([301,302,303,307,308].includes(response.status)){
   await response.body?.cancel();
   const next=response.headers.get('location');
   if(!next)throw new Error('Missing redirect');
   url=new URL(next,url);
   continue;
  }
  if(!response.ok){
   await response.body?.cancel();
   if([401,403,429].includes(response.status))throw new SourceRestricted();
   return {url,status:response.status,text:''};
  }
  const reader=response.body?.getReader();
  if(!reader)return {url,status:response.status,text:''};
  const pieces:Uint8Array[]=[];
  let length=0;
  try{
   for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    length+=value.byteLength;
    if(length>maxBytes)throw new Error('Source response too large');
    pieces.push(value);
   }
  }finally{await reader.cancel();}
  const buffer=Buffer.concat(pieces);
  const charset=/charset\s*=\s*["']?([\w-]+)/i.exec(response.headers.get('content-type')??'')?.[1]??/charset\s*=\s*["']?([\w-]+)/i.exec(buffer.subarray(0,4096).toString('ascii'))?.[1];
  return {url,status:response.status,text:new TextDecoder(charset??'utf-8').decode(buffer)};
 }
 throw new Error('Source redirected too many times');
}
async function loadSource(source:Source):Promise<SourceResult>{
 const signal=AbortSignal.timeout(6500);
 const url=new URL(source.url);
 try{
  const rulesUrl=new URL('/robots.txt',url);
  const rules=await getDocument(rulesUrl,signal);
  if(rules.status!==200&&rules.status!==404&&rules.status!==410)throw new Error('Robots rules unavailable');
  const robots=robotsParser(rulesUrl.href,rules.text);
  // This interactive lookup cannot honor crawl delays longer than its request deadline.
  const delay=robots.getCrawlDelay(agent)??0;
  if(delay>1)throw new SourceRestricted();
  if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay*1000));
  const page=await getDocument(url,signal,u=>robots.isAllowed(u,agent)!==false);
  if(page.status!==200||!page.text.trim())throw new Error('Source page unavailable');
  return {state:'ok',checkedAt:new Date().toISOString(),items:parseNotices(page.text,page.url.href,source)};
 }catch(error){
  return {state:error instanceof SourceRestricted?'restricted':'unavailable',checkedAt:new Date().toISOString(),items:[]};
 }
}
async function getSource(source:Source){
 const key=JSON.stringify(source);
 const hit=cache.get(key);
 if(hit&&hit.until>Date.now())return {...hit.value,cached:true};
 const inFlight=pending.get(key);
 if(inFlight)return {...await inFlight,cached:true};
 const promise=loadSource(source);
 pending.set(key,promise);
 try{
  const value=await promise;
  cache.delete(key);
  cache.set(key,{value,until:Date.now()+(value.state==='ok'?15*60000:60000)});
  if(cache.size>64)cache.delete(cache.keys().next().value!);
  return {...value,cached:false};
 }finally{pending.delete(key);}
}

export async function findAreaNotices(bounds:Bounds):Promise<AreaNotices>{
 const shapes=await viewportMatches(bounds);
 const regions=shapes.map(feature=>feature.properties.name);
 if(!regions.length)return {regions,uncovered:[],items:[],sources:[]};
 // Keep nationwide lookups bounded even when several regional sources are configured.
 const cx=(bounds[0]+bounds[2])/2,cy=(bounds[1]+bounds[3])/2;
 const distance=(region:string)=>{
  const geometry=shapes.find(feature=>feature.properties.name===region)!.geometry;
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  return polygons.reduce((nearest,[outer])=>outer.reduce((d,[x,y])=>Math.min(d,Math.hypot(cx-x,cy-y)),nearest),Infinity);
 };
 const regional=regionalSources().filter(source=>regions.includes(source.region!)).sort((a,b)=>distance(a.region!)-distance(b.region!));
 const selected=[...regional.slice(0,4),...nationwide];
 const sources=await Promise.all(selected.map(async source=>({source,...await getSource(source)})));
 const items=new Map<string,AreaNotice>();
 for(const result of sources){
  for(const item of result.items){
   if(item.regions.some(region=>regions.includes(region)))items.set(item.url,item);
  }
 }
 return {regions,uncovered:regions.filter(region=>!selected.some(source=>source.region===region)),
  items:[...items.values()].sort((a,b)=>(b.date??'').localeCompare(a.date??'')).slice(0,25),
  sources:sources.map(({source,state,cached,checkedAt})=>({name:source.name,url:source.url,region:source.region,state,cached,checkedAt}))};
}
