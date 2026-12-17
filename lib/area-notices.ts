import {prefectureKo} from './catalog';
export type AreaNotice = {title:string;url:string;source:string;date:string|null;regions:string[]};
export type AreaNotices = {
 regions:string[];
 uncovered:string[];
 items:AreaNotice[];
 koreanNews?:KoreanNews;
 sources:{name:string;url:string;state:'ok'|'restricted'|'unavailable';cached:boolean;checkedAt:string;region?:string}[];
};

export type KoreanNews={
 state:'ok'|'unavailable'|'unconfigured';
 items:{title:string;url:string;source:string;date:string|null;context?:{name:string;url:string}[]}[];
};

export function koreanNewsQuery(regions:string[]){
 const region=regions.length===1?prefectureKo(regions[0]):'';
 return ['일본',region,'음식점 식중독 이물질'].filter(Boolean).join(' ');
}
