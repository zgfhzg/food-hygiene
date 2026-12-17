import {expect,test} from '@playwright/test';

test('demo map, search, timeline and bookmark',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await expect(page.getByText('시연용 가상 데이터')).toBeVisible();
 await expect(page.locator('[data-map-ready=true]')).toBeVisible({timeout:18000});
 await expect(page.locator('.marker,.cluster').first()).toBeVisible();
 await expect(page.locator('.incident-card').first()).toBeVisible();
 if(process.env.CAPTURE_SCREENSHOT)await page.screenshot({path:process.env.CAPTURE_SCREENSHOT,animations:'disabled'});
 const q=page.getByRole('searchbox').or(page.getByRole('textbox',{name:'통합 검색'}));
 await q.fill('도쿄');
 await q.press('Enter');
 await expect(page.locator('.incident-card')).toHaveCount(1);
 await page.locator('.incident-card .card-main').click();
 await expect(page.getByRole('heading',{name:'사건 타임라인'})).toBeVisible();
 await expect(page.locator('.timeline li')).toHaveCount(3);
 await page.getByRole('button',{name:'저장',exact:true}).click();
 await page.getByRole('button',{name:'닫기',exact:true}).click();
 await page.getByRole('button',{name:'마이페이지'}).click();
 await page.getByRole('button',{name:'즐겨찾기'}).click();
 await expect(page.locator('.feed-grid .incident-card')).toHaveCount(1);
 expect(errors).toEqual([]);
});

test('filters, heatmap, statistics, and clear search',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'히트맵',exact:true}).click();
 await expect(page.locator('.heat').first()).toBeVisible();
 await page.getByRole('button',{name:'필터',exact:true}).click();
 await page.getByRole('checkbox',{name:'공식 확인만'}).check();
 await page.getByRole('button',{name:'통계',exact:true}).click();
 await expect(page.getByRole('heading',{name:'월별 발생 추이'})).toBeVisible();
 await expect(page.locator('.stat-card')).toHaveCount(6);
 await page.getByRole('button',{name:'Japan Food Watch'}).click();
 await page.getByRole('textbox',{name:'통합 검색'}).fill('no matches 857733');
 await expect(page.locator('.incident-list').getByText('현재 확인된 등록 사건이 없습니다')).toBeVisible();
});

test('mobile bottom sheet, navigation, theme, and demo intake',async({page})=>{
 await page.setViewportSize({width:393,height:852});
 await page.goto('/');
 const handle=page.getByRole('button',{name:'사건 목록 펼치기'});
 await expect(handle).toBeVisible();
 if(process.env.CAPTURE_MOBILE){await expect(page.locator('[data-map-ready=true]')).toBeVisible({timeout:18000});await page.screenshot({path:process.env.CAPTURE_MOBILE,animations:'disabled'});}
 await handle.click();
 await expect(page.locator('.sidebar.expanded')).toBeVisible();
 await page.getByRole('button',{name:'테마 전환'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'제보하기'}).click();
 const dialog=page.getByRole('dialog');
 await expect(dialog).toBeVisible();
 await dialog.getByLabel('음식점 이름').fill('가상 테스트 음식점');
 await dialog.getByLabel('주소').fill('시연용 가상 주소');
 await dialog.getByLabel('발생 날짜').fill('2026-01-01');
 await dialog.getByLabel('상세 내용').fill('시연 접수 양식을 점검하는 입력입니다.');
 await dialog.getByRole('checkbox').check();
 await dialog.getByRole('button',{name:'접수하기'}).click();
 await expect(dialog.getByRole('status')).toHaveText('시연 입력을 확인했습니다.');
 await dialog.getByRole('button',{name:'닫기'}).click();
 await page.getByRole('navigation',{name:'하단 메뉴'}).getByRole('button',{name:'최근 사건'}).click();
 await expect(page.locator('.feed-grid .incident-card').first()).toBeVisible();
});

test('demo API validation and protected routes',async({request})=>{
 const res=await request.get('/api/incidents?bbox=139,35,140,36');
 expect(res.ok()).toBeTruthy();
 expect((await res.json()).items.every((i:{id:string})=>i.id.startsWith('demo-'))).toBeTruthy();
 expect((await request.get('/api/incidents?bbox=bad')).status()).toBe(400);
 expect((await request.get('/admin/export?table=incidents&format=json')).status()).toBe(403);
 expect((await request.post('/api/intake')).status()).toBe(409);
});
