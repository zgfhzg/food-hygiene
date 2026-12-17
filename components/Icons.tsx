import {Bug, CircleHelp, Clock3, Droplets, Hand, Mouse, ShieldAlert, Snowflake, Sparkles, Worm, Ban, Biohazard, Puzzle, Wind, PackageX} from 'lucide-react';
import type {Category,Issue} from '../lib/catalog';
const ink='#23344a';
const drawings: Record<Category,React.ReactNode> = {
 sushi:<><rect x="3" y="10" width="18" height="10" rx="5" fill="#fff8e7"/><path d="M3 13c-1-4 2-7 6-8l7-2c3-1 6 2 5 6l-2 4Z" fill="#fb806b"/><path d="m8 7 3 5m3-7 3 5" stroke="#fff0e0"/></>,
 ramen:<><path d="M4 11a8 5 0 0 1 16 0" fill="#facc72"/><path d="m8 10 8-7m-3 7 8-5"/><path d="M2 12h20c-1 5-4 8-10 8S3 17 2 12Z" fill="#f28471"/><path d="M7 20h10m-8-5h6" stroke="#fff6e8"/></>,
 noodles:<><path d="M6 9c0-3 4-3 4 0s4 3 4 0 4-3 4 0" fill="none"/><path d="M2 12h20c-1 5-4 8-10 8S3 17 2 12Z" fill="#83c5de"/><path d="M8 20h8m-4-9 8-7"/></>,
 curry:<><ellipse cx="12" cy="13" rx="10" ry="7" fill="#ffd181"/><path d="M5 15c-4-4 2-8 8-7l2 7Z" fill="#fff9e7"/><path d="M16 11h1m0 4h2" stroke="#bd663c"/></>,
 bento:<><rect x="2" y="4" width="20" height="16" rx="3" fill="#f38c77"/><path d="M11 5v14m1-7h9"/><rect x="5" y="7" width="3" height="9" rx="1" fill="#fff8df"/><path d="M15 8h3m-3 7h3" stroke="#fff8df"/></>,
 rice:<><path d="m10 4-7 12a3 3 0 0 0 3 4h12a3 3 0 0 0 3-4L14 4a2.3 2.3 0 0 0-4 0Z" fill="#fff9e7"/><path d="M9 14h6v6H9Z" fill="#558b65"/></>,
 grill:<><path d="M7 20c-5-1-6-6-3-9l8-7c4-3 8 0 9 3 2 4-2 5-4 7s-4 8-10 6Z" fill="#e98282"/><path d="m8 16 7-8m-3 9 5-5" stroke="#fff3e4"/></>,
 skewers:<><path d="M4 21 20 3"/><circle cx="8" cy="17" r="3" fill="#f2a360"/><circle cx="12" cy="12" r="3" fill="#fbcd77"/><circle cx="16" cy="7" r="3" fill="#ea8b6b"/></>,
 fried:<><path d="M5 19C3 10 7 5 15 6c5 1 5 6 0 7-3 0-4 1-4 5Z" fill="#f9bf5e"/><path d="m9 18 4 4m-8-3-2 2m6-12 2 2"/></>,
 hotpot:<><path d="M3 13h18l-2 6H5Z" fill="#f39876"/><path d="M2 13h20M6 11c0-2 3-2 3-4m5 4c0-2 3-2 3-5M8 21h8"/></>,
 street:<><path d="m3 13 3 7h12l3-7" fill="#f6a986"/><circle cx="7" cy="11" r="4" fill="#f4c276"/><circle cx="16" cy="11" r="4" fill="#efae67"/><path d="M6 11h2m7 0h2"/></>,
 fish:<><path d="M3 12c4-7 10-8 15-2l4-3v10l-4-3c-6 6-11 4-15-2Z" fill="#7fc4de"/><circle cx="8" cy="11" r="1" fill={ink}/></>,
 pub:<><path d="M5 7h12v13H5Z" fill="#ffc95f"/><path d="M17 9h4v7h-4M9 11v5m4-5v5"/><path d="M4 8V5c1-2 4-3 6-1 3-2 7-1 8 1v3Z" fill="#fff7df"/></>,
 burger:<><path d="M3 10c1-8 17-8 18 0Z" fill="#f6bf73"/><path d="M3 14h18v5H3Z" fill="#f6bf73"/><path d="M3 12h18" stroke="#57a873"/><path d="M9 7h1m4 0h1"/></>,
 pizza:<><path d="M3 4q10-3 18 4L8 22Z" fill="#f7ca6e"/><path d="M3 4q10-3 18 4l-2 2Q11 5 4 7Z" fill="#ef965e"/><circle cx="10" cy="11" r="1.5" fill="#ec7771"/><circle cx="13" cy="14" r="1.5" fill="#ec7771"/></>,
 dumpling:<><path d="M3 15c0-4 5-2 8-9 2-3 3 3 5 4 9 4 6 10-4 10-5 0-9-2-9-5Z" fill="#ffe3ad"/><path d="m9 13 2 2m3-4 2 2"/></>,
 salad:<><path d="M4 12C1 7 8 4 10 7c0-5 7-4 7 1 4-1 6 2 3 5" fill="#90c991"/><path d="M3 13h18c-2 6-6 7-9 7s-7-1-9-7Z" fill="#eeb386"/></>,
 cafe:<><path d="M5 8h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" fill="#c9a6ed"/><path d="M17 9h2a2 2 0 0 1 0 4h-2M3 20h16M9 3v2m4-2v2"/></>,
 cake:<><path d="M4 13 17 6l3 5v9H4Z" fill="#f5a3bb"/><path d="M4 13h16m-16 4h16"/><circle cx="15" cy="6" r="2" fill="#ed6e7a"/></>,
 bread:<><path d="M3 15c0-6 9-13 14-10 6 3 3 9-2 12-5 4-12 4-12-2Z" fill="#f5ba72"/><path d="m8 10 3 4m1-7 3 4m1-5 2 2"/></>,
 ice:<><path d="m7 12 5 10 5-10Z" fill="#eab176"/><path d="M6 12V8a6 6 0 1 1 12 0v4Z" fill="#f1a3cb"/></>,
 store:<><path d="M4 10h16v10H4Z" fill="#a5cfad"/><path d="M3 5h18l1 5H2Z" fill="#f0b974"/><path d="M9 20v-6h5v6m3-6h1"/></>,
 market:<><path d="M2 5h3l3 11h11l3-8H6" fill="#9ecbdf"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></>,
 hotel:<><path d="M5 3h14v18H5Z" fill="#c3b4e5"/><path d="M9 7h1m4 0h1m-6 4h1m4 0h1m-5 10v-5h4v5"/></>,
 other:<><circle cx="12" cy="12" r="9" fill="#deebf3"/><circle cx="12" cy="12" r="5" fill="#fff"/><path d="M3 6v12m18-12v12"/></>,
};
const badges={roach:Bug,fly:Wind,pest:Bug,rodent:Mouse,parasite:Worm,poisoning:Biohazard,foreign:Puzzle,staff:Hand,cleanliness:Sparkles,expiration:Clock3,spoilage:PackageX,temperature:Snowflake,violation:ShieldAlert,suspension:Ban,other:CircleHelp};
export function FoodIcon({category,size=25}:{category:Category;size?:number}) {
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke={ink} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" fill="none">{drawings[category]??drawings.other}</svg>;
}
export function IssueIcon({type,size=15}:{type:Issue;size?:number}) {
 const Icon=badges[type]??Droplets;
 return <Icon aria-hidden="true" size={size} strokeWidth={2}/>;
}
