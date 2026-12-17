import {copyFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const destination=new URL('../public/map-worker/',import.meta.url);
await mkdir(destination,{recursive:true});
for(const name of ['maplibre-gl-worker.mjs','maplibre-gl-shared.mjs']){
 const source=fileURLToPath(new URL('../node_modules/maplibre-gl/dist/'+name,import.meta.url));
 await copyFile(source,new URL(name,destination));
}
