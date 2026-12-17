import {expect,test} from '@playwright/test';
import {findKoreanNews} from '../lib/korean-news';
import {publishedIncidents} from '../lib/published-incidents';

test('the public archive requires sources and includes Korean coverage',async()=>{
 expect(publishedIncidents.length).toBeGreaterThan(0);
 for(const item of publishedIncidents){
  expect(item.id).not.toContain('demo');
  expect(item.sources.some(s=>s.url.startsWith('https://www.yna.co.kr/'))).toBe(true);
  expect(item.sources.some(s=>s.url.startsWith('https://maps.sukiya.jp/'))).toBe(true);
 }
 const news=await findKoreanNews(['石川県']);
 expect(news.items.some(item=>item.source==='YTN'&&item.context?.some(link=>link.url.startsWith('https://www.instagram.com/')))).toBe(true);
 expect((await findKoreanNews(['高知県'])).items).toHaveLength(0);
});

test('production without Supabase loads sourced incidents and excludes demo rows',async({page,request})=>{
 test.skip(process.env.VERIFY_PUBLIC_MODE!=='1','Use a production-mode build without Supabase credentials.');
 const response=await request.get('/api/incidents?q=도쿄');
 expect(response.ok()).toBe(true);
 const {items}=await response.json();
 expect(items.map((i:{id:string})=>i.id)).toEqual(['sukiya-akishima-2025-03-28']);
 await page.goto('/?lng=139.35944&lat=35.71290&z=10');
 await expect(page.getByText('시연용 가상 데이터')).toHaveCount(0);
 await page.locator('.incident-list').getByRole('button',{name:/스키야 아키시마역 남쪽점/}).click();
 await expect(page.getByRole('link',{name:/연합뉴스/})).toHaveAttribute('href','https://www.yna.co.kr/view/AKR20250330025200073');
});
