import {test,expect} from '@playwright/test';
import {findAreaNotices,parseNotices,viewportRegions} from '../lib/area-notice-server';

test('finds viewport prefectures and keeps only regional official links',async()=>{
 expect(await viewportRegions([139.68,35.66,139.76,35.72])).toEqual(['東京都']);
 expect(await viewportRegions([10,10,11,11])).toEqual([]);
 const rows=parseNotices('<ul><li>2025年2月5日 <a href="/notice">東京都の食中毒発生</a></li><li><a href="https://unrelated.invalid/notice">東京都の食中毒発生</a></li><li><a href="/elsewhere">食中毒発生</a></li></ul>','https://www.mhlw.go.jp/index',{name:'Fixture',url:'https://www.mhlw.go.jp/index'});
 expect(rows).toEqual([{title:'東京都の食中毒発生',url:'https://www.mhlw.go.jp/notice',source:'Fixture',date:'2025-02-05',regions:['東京都']}]);
});

test('deduplicates concurrent source lookups and returns cached and restricted results',async()=>{
 const original=globalThis.fetch;
 const requested:string[]=[];
 globalThis.fetch=async input=>{
  const url=new URL(String(input));
  requested.push(url.href);
  if(url.pathname==='/robots.txt')return new Response(url.host==='www.caa.go.jp'?'User-agent: *\nDisallow: /':'User-agent: *\nAllow: /');
  return new Response('<a href="/fixture">東京都の食中毒発生のお知らせ</a>');
 };
 try{
  const tokyo:[number,number,number,number]=[139.68,35.66,139.76,35.72];
  const [result]=await Promise.all([findAreaNotices(tokyo),findAreaNotices(tokyo)]);
  expect(result.items.length).toBeGreaterThan(0);
  expect(result.sources.find(s=>s.name==='消費者庁')?.state).toBe('restricted');
  expect(requested.filter(url=>url.endsWith('/robots.txt'))).toHaveLength(3);
  const calls=requested.length;
  expect((await findAreaNotices(tokyo)).sources.every(s=>s.cached)).toBe(true);
  expect(requested).toHaveLength(calls);
 }finally{globalThis.fetch=original;}
});

test('search button sends current map bounds and opens separately labeled official links',async({page,request})=>{
 expect((await request.get('/api/area-notices?bbox=139,,140,36')).status()).toBe(400);
 expect((await request.get('/api/area-notices?bbox=10,10,11,11')).ok()).toBe(true);
 let requestedArea='';
 await page.route('**/api/area-notices?*',route=>{
  requestedArea=new URL(route.request().url()).searchParams.get('bbox')??'';
  return route.fulfill({json:{regions:['東京都'],uncovered:[],items:[{title:'テスト用の公式情報リンク',source:'テスト',url:'https://example.invalid/fixture',regions:['東京都'],date:null}],sources:[{name:'テスト',url:'https://example.invalid/source',state:'ok',cached:true,checkedAt:'2025-02-05T00:00:00Z'}]}});
 });
 await page.goto('/?lng=139.70&lat=35.68&z=10');
 await page.getByRole('button',{name:'이 지역 공식 공지 검색'}).click({timeout:18000});
 const results=page.getByRole('region',{name:'이 지역 공식 공지'});
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(results.getByRole('link',{name:'テスト用の公式情報リンク'})).toBeVisible();
 await results.getByText('검색한 출처').click();
 await expect(results.getByText(/임시 저장 결과/)).toBeVisible();
 const [west,south,east,north]=requestedArea.split(',').map(Number);
 expect(west).toBeLessThan(139.7);
 expect(east).toBeGreaterThan(139.7);
 expect(south).toBeLessThan(35.68);
 expect(north).toBeGreaterThan(35.68);
 await results.getByRole('button',{name:'공지 검색 닫기'}).click();
 await expect(results).toHaveCount(0);
});

test('mobile shows an external source search when the area has no notices',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/area-notices?*',route=>route.fulfill({json:{
  regions:['東京都'],uncovered:[],items:[],
  sources:[{name:'Fixture',url:'https://example.invalid/source',state:'restricted',cached:false,checkedAt:'2025-02-05T00:00:00Z'}],
 }}));
 await page.goto('/?lng=139.70&lat=35.68&z=10');
 await page.getByRole('button',{name:'이 지역 공식 공지 검색'}).click({timeout:18000});
 const results=page.getByRole('region',{name:'이 지역 공식 공지'});
 await expect(results.getByRole('status')).toHaveText('출처에 연결하지 못했습니다');
 const fallback=results.getByRole('link',{name:'공식 사이트에서 더 검색'});
 await expect(fallback).toBeVisible();
 expect(new URL((await fallback.getAttribute('href'))!).searchParams.get('q')).toContain('東京都');
 await expect(page.getByRole('dialog')).toHaveCount(0);

 await page.getByRole('textbox',{name:'통합 검색'}).fill('도쿄');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(results).toHaveCount(0);
 await expect(page.locator('.incident-list').getByText('샘플 라멘 도쿄점')).toBeVisible();
});
