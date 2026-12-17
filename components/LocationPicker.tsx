'use client';
import {useEffect,useRef,useState} from 'react';
import {setWorkerUrl, Map as GLMap,Marker,NavigationControl,type StyleSpecification} from 'maplibre-gl';

const style:StyleSpecification={version:8,sources:{
 land:{type:'geojson',data:'/prefectures.geojson'},
 ...(process.env.NEXT_PUBLIC_TILE_URL?{streets:{type:'raster' as const,tiles:[process.env.NEXT_PUBLIC_TILE_URL],tileSize:256}}:{}),
},layers:[
 {id:'sea',type:'background',paint:{'background-color':'#dfeaf0'}},
 {id:'land',type:'fill',source:'land',paint:{'fill-color':'#f6f7ee'}},
 ...(process.env.NEXT_PUBLIC_TILE_URL?[{id:'street',source:'streets',type:'raster' as const}]:[]),
 {id:'boundaries',source:'land',type:'line',paint:{'line-color':'#9aafa8','line-width':.65}},
]};

export default function LocationPicker({center,onPick,label}:{center?:[number,number];onPick:(v:[number,number])=>void;label:string}){
 const map=useRef<HTMLDivElement>(null);
 const start=useRef(center),callback=useRef(onPick);
 callback.current=onPick;
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  if(!map.current)return;
  setWorkerUrl('/map-worker/maplibre-gl-worker.mjs');
  let gl:GLMap;
  try{gl=new GLMap({container:map.current,style,center:start.current??[137,36],zoom:start.current?10:4.3,dragRotate:false,attributionControl:false});}
  catch{setUnavailable(true);return;}
  gl.addControl(new NavigationControl({showCompass:false}));
  const pin=new Marker({color:'#2563eb'});
  if(start.current)pin.setLngLat(start.current).addTo(gl);
  gl.on('click',({lngLat})=>{
   const p=lngLat.wrap(), coordinates:[number,number]=[Number(p.lng.toFixed(6)),Number(p.lat.toFixed(6))];
   pin.setLngLat(coordinates).addTo(gl);
   callback.current(coordinates);
  });
  return ()=>{gl.remove();};
 },[]);
 return <div><div className="location-picker" ref={map} aria-label={label}/>{unavailable&&<p>WebGL unavailable</p>}<small><a href="https://www.naturalearthdata.com/">Natural Earth</a>{process.env.NEXT_PUBLIC_TILE_URL&&' · '+(process.env.NEXT_PUBLIC_TILE_ATTRIBUTION||'© OpenStreetMap contributors')}</small></div>;
}
