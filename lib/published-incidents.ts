import type {Incident} from './catalog';

// Each entry has a confirmed incident source and the brand's branch address and coordinates.
export const publishedIncidents:Incident[]=[
 {
  id:'sukiya-akishima-2025-03-28',
  place:{id:'sukiya-akishima-south',name:['스키야 아키시마역 남쪽점','すき家 昭島駅南店','Sukiya Akishima Station South'],brand:'Sukiya',branch:'昭島駅南店',category:'bento',address:'東京都昭島市昭和町5-14-17',prefecture:'東京都',lat:35.7128972117008,lng:139.35943929685},
  title:['제공 상품에 해충 혼입','提供商品への害虫混入','Pest found in a served item'],
  summary:[
   '스키야는 2025년 3월 28일 아키시마역 남쪽점에서 제공한 상품에 해충이 섞인 사실을 공지했습니다. 회사 발표에 따르면 지점은 당일 자발적으로 영업을 중단하고 원인 조사와 방제를 진행하기로 했습니다.',
   'すき家は2025年3月28日に昭島駅南店で提供した商品に害虫が混入したと発表しました。同社によると店舗は同日自主的に営業を停止し、調査と駆除を予定しました。',
   'Sukiya reported that a pest was found in an item served at its Akishima Station South branch on March 28, 2025. The company said the branch voluntarily suspended operations that day and planned an investigation and pest control.',
  ],
  types:['pest','foreign'],date:'2025-03-28',published:'2025-03-29',created:'2026-12-17',verified:'2026-12-17',verification:'company',
  action:'none',improvement:'unknown',historic:true,
  sources:[
   {name:'스키야 공식 발표 · 2025.03.29',url:'https://www.sukiya.jp/news/2025/03/20250329.html'},
   {name:'연합뉴스 · 2025.03.30',url:'https://www.yna.co.kr/view/AKR20250330025200073'},
   {name:'스키야 공식 지점 정보 · 주소 및 좌표',url:'https://maps.sukiya.jp/jp/detail/920.html'},
  ],
 },
 {
  id:'sukiya-tottori-2025-01-21',
  place:{id:'sukiya-tottori-minamiyoshikata',name:['스키야 돗토리 미나미요시카타점','すき家 鳥取南吉方店','Sukiya Tottori Minamiyoshikata'],brand:'Sukiya',branch:'鳥取南吉方店',category:'bento',address:'鳥取県鳥取市南吉方2-25',prefecture:'鳥取県',lat:35.4879561968817,lng:134.234491388036},
  title:['된장국에 설치류 혼입','みそ汁へのネズミ混入','Rodent found in miso soup'],
  summary:[
   '스키야는 2025년 1월 21일 돗토리 미나미요시카타점에서 제공한 된장국에 쥐가 섞인 사실을 확인했다고 발표했습니다. 회사는 지점이 당일 임시 휴점했고, 방제 후 1월 23일 돗토리시 보건소의 현장 확인을 거쳐 영업을 재개했다고 밝혔습니다.',
   'すき家は2025年1月21日に鳥取南吉方店で提供したみそ汁にネズミが混入したと発表しました。同社によると、一時閉店と駆除施工の後、1月23日に鳥取市保健所の現地確認を経て営業を再開しました。',
   'Sukiya confirmed a rodent was found in miso soup served at its Tottori Minamiyoshikata branch on January 21, 2025. The company said it temporarily closed the branch and reopened on January 23 after pest control and an on-site check by the local public health office.',
  ],
  types:['rodent','foreign'],date:'2025-01-21',published:'2025-03-22',created:'2026-12-17',verified:'2026-12-17',verification:'company',
  action:'none',improvement:'verified',improvementDetails:'2025년 1월 23일 보건소 현장 확인 후 영업 재개 (회사 후속 발표).',historic:true,
  sources:[
   {name:'스키야 공식 발표 · 2025.03.22',url:'https://www.sukiya.jp/news/2025/03/20250322.html'},
   {name:'스키야 후속 발표 · 2025.03.27',url:'https://www.sukiya.jp/news/2025/03/20250327-2.html'},
   {name:'연합뉴스 · 2025.03.30',url:'https://www.yna.co.kr/view/AKR20250330025200073'},
   {name:'스키야 공식 지점 정보 · 주소 및 좌표',url:'https://maps.sukiya.jp/jp/detail/938.html'},
  ],
 },
];
