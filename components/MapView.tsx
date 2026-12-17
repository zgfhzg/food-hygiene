'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {setWorkerUrl, Map as MapLibre, type Map as GLMap, type StyleSpecification} from 'maplibre-gl';
import Supercluster from 'supercluster';
import { Check, CircleAlert, Clock3, ChevronDown, Crosshair, Flame, Layers3, Minus, Plus, RotateCcw, ShieldCheck } from 'lucide-react';
import {cities,colors,notice,status,statuses,type Incident,type Lang} from '../lib/catalog';
import {FoodIcon,IssueIcon} from './Icons';
export type Bounds=[number,number,number,number];
export type View={lng:number;lat:number;zoom:number};
export type MapMode='food'|'issue'|'heat';
const initial:View={lng:136.3,lat:35.5,zoom:4.58};
const initialMobile:View={lng:136.3,lat:35.5,zoom:3.82};
function base(dark:boolean):StyleSpecification {
 const land=dark?'#253637':'#f4f5ef',water=dark?'#142637':'#dfeaf0';
 return {version:8,sources:{
  land:{type:'geojson',data:'/land.geojson'},
  prefectures:{type:'geojson',data:'/prefectures.geojson'},
  ...(process.env.NEXT_PUBLIC_TILE_URL?{streets:{type:'raster' as const,tiles:[process.env.NEXT_PUBLIC_TILE_URL],tileSize:256,attribution:process.env.NEXT_PUBLIC_TILE_ATTRIBUTION||'© OpenStreetMap contributors'}}:{})
 },layers:[
  {id:'sea',type:'background',paint:{'background-color':water}},
  {id:'land',type:'fill',source:'land',paint:{'fill-color':land}},
  {id:'coast',type:'line',source:'land',paint:{'line-color':dark?'#456065':'#c8d7d9','line-width':.7}},
  {id:'jp',type:'fill',source:'prefectures',paint:{'fill-color':dark?'#2d4040':'#f7f8f2'}},
  ...(process.env.NEXT_PUBLIC_TILE_URL?[{id:'street',type:'raster' as const,source:'streets',paint:{'raster-opacity':.86}}]:[]),
  {id:'pref-line',type:'line',source:'prefectures',paint:{'line-color':dark?'#526d72':'#bdc9c1','line-width':.65,'line-opacity':.83}},
 ]};
}
type Point={id:string;count:number};
function StatusIcon({value}:{value:ReturnType<typeof status>}){
 if(value==='active')return <CircleAlert size={12}/>;
 if(value==='improved')return <Check size={12}/>;
 if(value==='official')return <ShieldCheck size={12}/>;
 return <Clock3 size={11}/>;
}
export default function MapView({incidents,lang,dark,selected,focus,onSelect,onBounds,location,mode,setMode,onReset,onRefresh}:{
 incidents:Incident[];lang:Lang;dark:boolean;selected?:string;focus?:View & {key:number};onSelect:(id:string)=>void;
 onBounds:(b:Bounds,v:View)=>void;location?:[number,number];mode:MapMode;setMode:(m:MapMode)=>void;onReset:()=>void;onRefresh:(bounds:Bounds)=>void;
}){
 const ref=useRef<HTMLDivElement>(null), map=useRef<GLMap|null>(null), callback=useRef(onBounds), initialDark=useRef(dark);
 const currentStyle=useRef(dark);
 const [mapReady,setMapReady]=useState(false),[frame,setFrame]=useState(0),[error,setError]=useState(false),[legend,setLegend]=useState(true),[layers,setLayers]=useState(false);
 const [overlap,setOverlap]=useState<{x:number;y:number;ids:string[]}|null>(null);
 callback.current=onBounds;
 useEffect(()=>{
  if(!ref.current)return;
  const home=ref.current.clientWidth<580?initialMobile:initial;
  const url=new URLSearchParams(window.location.search);
  const view=url.has('z')?{lng:Number(url.get('lng')),lat:Number(url.get('lat')),zoom:Number(url.get('z'))}:home;
  const start=Object.values(view).every(Number.isFinite)&&Math.abs(view.lat)<=85&&Math.abs(view.lng)<=180&&view.zoom>=3&&view.zoom<=17?view:home;
  setWorkerUrl('/map-worker/maplibre-gl-worker.mjs');
  let gl:GLMap;
  try{
   gl=new MapLibre({container:ref.current,style:base(initialDark.current),center:[start.lng,start.lat],zoom:start.zoom,minZoom:3,maxZoom:17,attributionControl:false,dragRotate:false,pitchWithRotate:false,renderWorldCopies:false, maxBounds:[[113,19],[160,55]]});
  }catch{setError(true);return;}
  map.current=gl;
  gl.touchZoomRotate.disableRotation();
  const update=()=>setFrame(n=>n+1);
  const settled=()=>{
   const b=gl.getBounds(),c=gl.getCenter();
   callback.current([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],{lng:c.lng,lat:c.lat,zoom:gl.getZoom()});
   update();
  };
  gl.on('load',()=>{settled();setMapReady(true);});gl.on('move',update);gl.on('moveend',settled);gl.on('resize',settled);
  const resize=new ResizeObserver(()=>gl.resize());
  resize.observe(ref.current);
  update();
  return ()=>{resize.disconnect();gl.remove();map.current=null;};
 },[]);
 useEffect(()=>{if(map.current&&currentStyle.current!==dark){currentStyle.current=dark;map.current.setStyle(base(dark));}},[dark]);
 useEffect(()=>{if(focus&&map.current)map.current.flyTo({center:[focus.lng,focus.lat],zoom:focus.zoom,duration:750,essential:false});},[focus]);
 const groups=useMemo(()=>{
  const by=new Map<string,Incident[]>();
  for(const i of incidents){const rows=by.get(i.place.id);if(rows)rows.push(i);else by.set(i.place.id,[i]);}
  return by;
 },[incidents]);
 const index=useMemo(()=>new Supercluster<Point,{count:number}>({radius:37,maxZoom:16,map:p=>({count:p.count}),reduce:(p,q)=>{p.count+=q.count;}}).load(Array.from(groups,([id,rows])=>({type:'Feature',geometry:{type:'Point',coordinates:[rows[0].place.lng,rows[0].place.lat]},properties:{id,count:rows.length}}))),[groups]);
 const gl=map.current;
 const bounds=gl?.getBounds();
 const zoom=gl?.getZoom()??initial.zoom;
 const points=bounds?index.getClusters([bounds.getWest(),bounds.getSouth(),bounds.getEast(),bounds.getNorth()],Math.floor(zoom)):[];
 const labels=[
  ...cities.map(c=>[c[lang],c[3],c[4],false] as const),
  [(['동해','日本海','Sea of Japan'])[lang],134.9,39.9,true],
  [(['태평양','太平洋','Pacific Ocean'])[lang],144.1,32.4,true],
  [(['대한민국','韓国','South Korea'])[lang],127.7,36.5,false],
  [(['일본','日本','Japan'])[lang],138.1,37.25,true],
 ] as const;
 const text=(ko:string,ja:string,en:string)=>[ko,ja,en][lang];
 const pick=(id:string)=>onSelect(id);
 return <section className="map-view" aria-label={text('일본 전국 지도','日本全国地図','Map of Japan')} data-frame={frame} data-map-ready={mapReady}>
  <div className="map-canvas" ref={ref}/>
  <div className="map-graphics">
   {gl&&labels.filter((_,i)=>zoom>5.1||![2,6,7].includes(i)).map(([label,lng,lat,water],i)=>{
    const p=gl.project([lng,lat]);
    return <span key={i} className={water?'map-label water-label':'map-label city-label'} style={{left:p.x,top:p.y}}>{label}</span>;
   })}
   {gl&&mode==='heat'&&Array.from(groups,([id,rows])=>{const p=gl.project([rows[0].place.lng,rows[0].place.lat]);return <span className="heat" key={id} style={{left:p.x,top:p.y,opacity:Math.min(.83,.30+rows.length*.12)}}/>;})}
   {gl&&mode!=='heat'&&points.map(point=>{
    const [lng,lat]=point.geometry.coordinates;
    const p=gl.project([lng,lat]);
    const props=point.properties;
    if('cluster' in props&&props.cluster){
     const leaves=index.getLeaves(props.cluster_id,Infinity);
     return <button key={'c'+props.cluster_id} className="cluster" style={{left:p.x,top:p.y}} aria-label={`${props.count} ${text('건 확대','件を拡大','incidents, zoom in')}`} onClick={()=>{
      const next=index.getClusterExpansionZoom(props.cluster_id);
      if(next>16||leaves.every(leaf=>leaf.geometry.coordinates.join()===leaves[0].geometry.coordinates.join())){
       const ids=leaves.map(leaf=>leaf.properties.id);
       setOverlap({x:p.x,y:p.y,ids});
      }else gl.flyTo({center:[lng,lat],zoom:next+0.35,duration:600});
     }}>{props.count}</button>;
    }
    if(!('id' in props))return null;
    const rows=groups.get(props.id)!;
    const i=rows[0],s=status(i);
    return <button key={props.id} title={i.place.name[lang]} aria-label={`${i.place.name[lang]} · ${statuses[s][lang]}`} className={`marker ${selected===i.place.id?'selected':''}`} style={{left:p.x,top:p.y,'--state':colors[s]} as React.CSSProperties} onClick={()=>pick(i.place.id)}>
     {mode==='food'?<FoodIcon category={i.place.category}/>:<IssueIcon type={i.types[0]} size={22}/>}
     <span className="marker-badge">{mode==='food'?<IssueIcon type={i.types[0]} size={10}/>:<StatusIcon value={s}/>}</span>
     {rows.length>1&&<span className="marker-count">+{rows.length-1}</span>}
     <span className="marker-name">{i.place.name[lang]}{zoom>=12&&<small>{statuses[s][lang]} · {i.date||'—'}</small>}</span>
    </button>;
   })}
   {gl&&location&&(()=>{const p=gl.project(location);return <span className="user-dot" style={{left:p.x,top:p.y}}/>;})()}
   {overlap&&<div className="overlap" style={{left:overlap.x,top:overlap.y}}>{overlap.ids.map(id=><button key={id} onClick={()=>{setOverlap(null);pick(id);}}>{groups.get(id)?.[0].place.name[lang]}</button>)}<button onClick={()=>setOverlap(null)}>×</button></div>}
  </div>
  {error&&<div className="map-error">{text('지도를 표시하려면 브라우저의 WebGL을 활성화하세요.','地図表示には WebGL が必要です。','Enable WebGL to display the map.')}</div>}
  <div className="map-flag"><span className="flag-japan"/> <div><strong>{text('일본 전국','日本全国','All Japan')}</strong><small>{text('47개 도도부현','47都道府県','47 prefectures')}</small></div></div>
  <div className="map-tools">
   <button className="icon-button" aria-label={text('표시 모드','表示モード','Map layers')} onClick={()=>setLayers(!layers)}><Layers3 size={19}/></button>
   {layers&&<div className="layer-menu">{(['food','issue','heat'] as const).map((m,i)=><button key={m} className={mode===m?'chosen':''} onClick={()=>{setMode(m);setLayers(false);}}>{[[ '음식점 종류','위생 문제','히트맵'],['飲食店の種類','衛生問題','ヒートマップ'],['Restaurant type','Hygiene issue','Heatmap']][lang][i]}</button>)}</div>}
   <div className="zoom-buttons"><button aria-label={text('확대','拡大','Zoom in')} onClick={()=>gl?.zoomIn()}><Plus size={20}/></button><button aria-label={text('축소','縮小','Zoom out')} onClick={()=>gl?.zoomOut()}><Minus size={20}/></button></div>
   <button className="icon-button" aria-label={text('현재 위치','現在地','My location')} onClick={onReset}><Crosshair size={19}/></button>
   <button className="icon-button" title={text('일본 전국으로','日本全国へ','Reset to Japan')} aria-label={text('일본 전국으로','日本全国へ','Reset to Japan')} onClick={()=>{const home=(ref.current?.clientWidth??800)<580?initialMobile:initial;gl?.flyTo({center:[home.lng,home.lat],zoom:home.zoom});}}><RotateCcw size={17}/></button>
  </div>
  {<button className="requery" disabled={!gl||!mapReady} onClick={()=>{
    const b=gl?.getBounds();
    if(b)onRefresh([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()]);
   }}><RotateCcw size={13}/>{text('이 지역 공식 공지 검색','この地域の公式情報を検索','Search official notices here')}</button>}
  <div className="legend"><button aria-expanded={legend} onClick={()=>setLegend(!legend)}><span>{mode==='heat'?<Flame size={15}/>:<span className="legend-key"/>}{text('지도 범례','地図の凡例','Map legend')}</span><ChevronDown size={15}/></button>
   {legend&&(mode==='heat'?<p>{text('색상은 등록 사건 밀집도를 표시합니다. 색상이 없는 곳에는 필터에 맞는 등록 자료가 없습니다.','色は登録事案の密度を表します。無着色の地域には該当データがありません。','Color shows recorded incident density. Unshaded areas have no matching records.')}</p>:<ul>{(Object.keys(statuses) as (keyof typeof statuses)[]).map(s=><li key={s}><i style={{color:colors[s]}}><StatusIcon value={s}/></i>{statuses[s][lang]}</li>)}</ul>)}
  </div>
  <div className="map-attribution"><a href="https://www.naturalearthdata.com/">Natural Earth</a>{process.env.NEXT_PUBLIC_TILE_URL&&<> · {process.env.NEXT_PUBLIC_TILE_ATTRIBUTION||'© OpenStreetMap contributors'}</>}</div>
  <details className="map-notice"><summary>{text('데이터 안내','データについて','Data information')}</summary><p>{notice[lang]}</p></details>
 </section>;
}
