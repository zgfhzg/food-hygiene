export type AreaNotice = {title:string;url:string;source:string;date:string|null;regions:string[]};
export type AreaNotices = {
 regions:string[];
 uncovered:string[];
 items:AreaNotice[];
 sources:{name:string;url:string;state:'ok'|'restricted'|'unavailable';cached:boolean;checkedAt:string;region?:string}[];
};
