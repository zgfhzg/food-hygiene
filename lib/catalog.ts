export const categories = {
 sushi:['스시','寿司','Sushi'], ramen:['라멘','ラーメン','Ramen'], noodles:['우동·소바','うどん・そば','Udon / soba'],
 curry:['카레','カレー','Curry'], bento:['정식·도시락','定食・弁当','Bento'], rice:['오니기리','おにぎり','Onigiri'],
 grill:['고기','焼肉','Grill'], skewers:['꼬치구이','焼き鳥','Skewers'], fried:['튀김','揚げ物','Fried food'],
 hotpot:['나베','鍋','Hot pot'], street:['타코야키','たこ焼き','Takoyaki'], fish:['해산물','海鮮','Seafood'],
 pub:['이자카야','居酒屋','Izakaya'], burger:['패스트푸드','ファストフード','Fast food'], pizza:['피자','ピザ','Pizza'],
 dumpling:['중화요리','中華料理','Chinese'], salad:['건강식','サラダ','Salad'], cafe:['카페','カフェ','Café'],
 cake:['디저트','デザート','Dessert'], bread:['베이커리','パン屋','Bakery'], ice:['아이스크림','アイス','Ice cream'],
 store:['편의점','コンビニ','Convenience store'], market:['슈퍼마켓','スーパー','Supermarket'],
 hotel:['호텔·뷔페','ホテル・ビュッフェ','Hotel / buffet'], other:['기타','その他','Other'],
} as const;
export const issues = {
 roach:['바퀴벌레','ゴキブリ','Cockroach'], fly:['날벌레','飛ぶ虫','Flying insects'], pest:['기타 해충','害虫','Pests'],
 rodent:['설치류','ネズミ','Rodents'], parasite:['기생충','寄生虫','Parasite'], poisoning:['식중독','食中毒','Food poisoning'],
 foreign:['이물질 혼입','異物混入','Foreign material'], staff:['직원 위생','従業員衛生','Staff hygiene'],
 cleanliness:['위생 불량','清掃不良','Cleanliness'], expiration:['소비기한','期限切れ','Expiration'],
 spoilage:['식재료 변질','食品の腐敗','Spoilage'], temperature:['보관 온도','保管温度','Storage temperature'],
 violation:['법령 위반','法令違反','Violation'], suspension:['영업정지','営業停止','Suspension'], other:['기타','その他','Other']
} as const;
export const statuses = {
 active:['행정처분 진행 중','行政処分中','Active action'], official:['공식 확인','公式確認','Officially confirmed'],
 media:['언론 보도','報道確認','Media report'], improved:['개선 확인','改善確認','Improvement verified'], historic:['현재 상태 미확인','現状不明','Current status unknown'],
} as const;
export const colors = { active:'#ef4444',official:'#f97316',media:'#eab308',improved:'#22c55e',historic:'#94a3b8' };
export type Category = keyof typeof categories;
export type Issue = keyof typeof issues;
export type Lang = 0|1|2;
export type Place = {id:string; name:[string,string,string]; category:Category; address:string; prefecture:string; brand?:string; branch?:string; lat:number; lng:number};
export type Incident = {id:string; place:Place; title:[string,string,string]; summary:[string,string,string]; types:Issue[]; date:string|null; published:string|null; created:string; verified:string|null; verification:'government'|'company'|'media'; action:'active'|'ended'|'none'; actionDetails?:string; actionStart?:string; actionEnd?:string; improvement:'verified'|'unknown'; improvementDetails?:string; historic:boolean; sources:{name:string;url:string}[]};
export function status(i:Incident):keyof typeof statuses {
 if(i.action==='active' && (!i.actionEnd || i.actionEnd>=new Date().toISOString().slice(0,10))) return 'active';
 if(i.improvement==='verified') return 'improved';
 if(i.historic) return 'historic';
 return i.verification==='media'?'media':'official';
}
export const cities = [
 ['도쿄','東京','Tokyo',139.6917,35.6895],['오사카','大阪','Osaka',135.5023,34.6937],['교토','京都','Kyoto',135.7681,35.0116],
 ['후쿠오카','福岡','Fukuoka',130.4017,33.5902],['삿포로','札幌','Sapporo',141.3544,43.0618],['나고야','名古屋','Nagoya',136.9066,35.1815],
 ['요코하마','横浜','Yokohama',139.638,35.4437],['고베','神戸','Kobe',135.1955,34.6901],['히로시마','広島','Hiroshima',132.4553,34.3853],
 ['나하','那覇','Naha',127.6809,26.2124],['센다이','仙台','Sendai',140.8719,38.2682],['니가타','新潟','Niigata',139.0232,37.9161],
] as const;
export const prefectures = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const prefectureKorean=['홋카이도','아오모리','이와테','미야기','아키타','야마가타','후쿠시마','이바라키','도치기','군마','사이타마','지바','도쿄','가나가와','니가타','도야마','이시카와','후쿠이','야마나시','나가노','기후','시즈오카','아이치','미에','시가','교토','오사카','효고','나라','와카야마','돗토리','시마네','오카야마','히로시마','야마구치','도쿠시마','가가와','에히메','고치','후쿠오카','사가','나가사키','구마모토','오이타','미야자키','가고시마','오키나와'];
export const prefectureKo=(name:string)=>prefectureKorean[prefectures.indexOf(name)]??name;

export const notice = [
 '본 서비스는 정부기관의 공개 자료, 기업 공식 발표 및 언론 보도를 기반으로 과거 위생 관련 사건 정보를 제공합니다. 등록된 사건이 해당 음식점의 현재 위생 상태를 의미하지 않으며, 개선 조치 및 최신 정보는 원본 출처를 확인하시기 바랍니다.',
 '本サービスは、行政機関の公開資料、企業発表、報道に基づき過去の食品衛生事案を掲載します。掲載内容は店舗の現在の衛生状態を示すものではありません。改善措置と最新情報は原典をご確認ください。',
 'This service provides historical food hygiene incidents from government notices, company statements, and news reports. Published incidents do not reflect current conditions. Consult the original sources for updates and remediation.'
];
export function km(a:[number,number],b:[number,number]) {
 const rad=Math.PI/180;
 const value=Math.sin((a[1]-b[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((a[0]-b[0])*rad/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,value)));
}
