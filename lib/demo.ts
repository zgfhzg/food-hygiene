import {cities, type Incident,type Category,type Issue, categories, issues} from './catalog';
const samples: [number, string, Category, Issue, 'active'|'ended'|'none', Incident['verification'], boolean][] = [
 [0,'東京都','ramen','foreign','none','government',false],
 [1,'大阪府','sushi','poisoning','active','government',false],
 [3,'福岡県','pub','cleanliness','none','media',false],
 [2,'京都府','cafe','staff','ended','government',true],
 [4,'北海道','fish','expiration','none','company',false],
 [5,'愛知県','grill','rodent','active','government',false],
 [6,'神奈川県','rice','foreign','none','media',false],
 [8,'広島県','curry','temperature','none','government',false],
 [9,'沖縄県','burger','cleanliness','none','media',false],
 [10,'宮城県','noodles','pest','none','government',false],
 [11,'新潟県','bento','poisoning','none','company',true],
 [7,'兵庫県','fried','suspension','ended','government',false],
];
export function demoIncidents():Incident[] {
 return samples.flatMap(([index,pref,cat,issue,action,verification,improved],n)=>{
  const [ko,ja,en,lng,lat]=cities[index];
  return Array.from({length:n<4?3:1},(_,j)=>{
   const days=n*2+j*13+1;
   const date=new Date(Date.now()-days*86400000).toISOString().slice(0,10);
   const published=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10);
   return {id:'demo-'+n+'-'+j,place:{id:'demo-'+n,name:[`샘플 ${categories[cat][0]} ${ko}점`,`サンプル${categories[cat][1]} ${ja}店`,`Sample ${categories[cat][2]} · ${en}`],category:cat,address:`${pref} ${ja}（架空の所在地）`,prefecture:pref,lng,lat,brand:'Sample',branch:ja},title:[`${issues[issue][0]} 관련 시연 사례`,`${issues[issue][1]}のデモ事例`,`${issues[issue][2]} demonstration`],summary:['검색과 지도 탐색을 보여주기 위한 가상 사건입니다.','地図と検索を確認するための架空の事案です。','This fictional incident demonstrates map and search features.'],types:[issue],date,published,created:published,verified:published,action,verification,improvement:improved?'verified':'unknown',historic:action==='ended'&&!improved,sources:[]};
  });
 });
}
