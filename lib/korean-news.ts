import {load} from 'cheerio';
import {prefectureKo} from './catalog';
import {koreanNewsQuery,type KoreanNews} from './area-notices';

const cache=new Map<string,{until:number;request:Promise<KoreanNews>}>();
const subject=/식중독|위생|영업\s*정지|이물질|혼입|바퀴벌레|해충|설치류|집단\s*감염/;
const ttl=15*60*1000;
const trustedPublishers:Record<string,string>={
 'yna.co.kr':'연합뉴스','ytn.co.kr':'YTN','kbs.co.kr':'KBS','imbc.com':'MBC','sbs.co.kr':'SBS',
 'chosun.com':'조선일보','hani.co.kr':'한겨레','khan.co.kr':'경향신문','joongang.co.kr':'중앙일보',
 'hankyung.com':'한국경제','donga.com':'동아일보','newsis.com':'뉴시스','news1.kr':'뉴스1',
};

const reviewedStories:{regions:string[];item:KoreanNews['items'][number]}[]=[
 {
  regions:['東京都','鳥取県'],
  item:{title:'일본 덮밥 체인 스키야의 두 지점 이물 혼입 사례',url:'https://www.yna.co.kr/view/AKR20250330025200073',source:'연합뉴스',date:'2025-03-30'},
 },
 {
  regions:['石川県'],
  item:{title:'이시카와현 쓰바타초 음식점 집단 식중독',url:'https://www.ytn.co.kr/_ln/0104_202310100845016835',source:'YTN',date:'2023-10-10',context:[
   {name:'아사히신문 후속 보도',url:'https://smbiz.asahi.com/article/15002091'},
   {name:'Instagram 장소 페이지 · 참고',url:'https://www.instagram.com/explore/locations/340893068/da-long-liushisoumen/'},
  ]},
 },
];

function text(html:string){return load(html).text().trim();}

async function lookup(query:string,region:string,id:string,secret:string):Promise<KoreanNews>{
 try{
  const url=new URL('https://openapi.naver.com/v1/search/news.json');
  url.search=new URLSearchParams({query,display:'20',sort:'sim'}).toString();
  const r=await fetch(url,{signal:AbortSignal.timeout(5500),redirect:'error',cache:'no-store',headers:{'X-Naver-Client-Id':id,'X-Naver-Client-Secret':secret}});
  if(!r.ok)return {state:'unavailable',items:[]};
  const {items}=await r.json() as {items:{title:string;description:string;originallink:string;pubDate:string}[]};
  const verifiedLinks=new Map<string,KoreanNews['items'][number]>();
  for(const item of items??[]){
   try{
    const link=new URL(item.originallink);
    if(link.protocol!=='https:'||link.username||link.password||link.port)continue;
    const publisher=Object.entries(trustedPublishers).find(([host])=>link.hostname===host||link.hostname.endsWith('.'+host))?.[1];
    if(!publisher)continue;
    const title=text(item.title), combined=title+' '+text(item.description??'');
    if(!subject.test(title)||!combined.includes('일본')||(region&&!combined.includes(region)))continue;
    const date=Date.parse(item.pubDate);
    verifiedLinks.set(link.href,{title,url:link.href,source:publisher,date:Number.isFinite(date)?new Date(date).toISOString().slice(0,10):null});
   }catch{}
  }
  return {state:'ok',items:[...verifiedLinks.values()].slice(0,10)};
 }catch{return {state:'unavailable',items:[]};}
}

async function searchKoreanNews(regions:string[]):Promise<KoreanNews>{
 const id=process.env.NAVER_NEWS_CLIENT_ID,secret=process.env.NAVER_NEWS_CLIENT_SECRET;
 if(!id||!secret)return {state:'unconfigured',items:[]};
 const query=koreanNewsQuery(regions);
 const hit=cache.get(query);
 if(hit&&hit.until>Date.now())return hit.request;
 const region=regions.length===1?prefectureKo(regions[0]):'';
 const request=lookup(query,region,id,secret);
 cache.delete(query);
 cache.set(query,{until:Date.now()+ttl,request});
 if(cache.size>64)cache.delete(cache.keys().next().value!);
 const result=await request;
 if(result.state==='unavailable'&&cache.get(query)?.request===request)cache.set(query,{until:Date.now()+60000,request});
 return result;
}

export async function findKoreanNews(regions:string[]):Promise<KoreanNews>{
 const articles=reviewedStories.filter(story=>story.regions.some(region=>regions.includes(region))).map(story=>story.item);
 const search=await searchKoreanNews(regions);
 const items=[...new Map([...search.items,...articles].map(item=>[item.url,item])).values()];
 return {...search,items};
}
