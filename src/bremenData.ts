import * as THREE from 'three';
import type { Building, SectorData, Shop, ShopKind } from './types';

export const presets = [
  {name:'Bremen Zentrum · Marktplatz',lat:53.0758,lon:8.8072},
  {name:'Weserstadion',lat:53.0664,lon:8.8376},
  {name:'Oslebshausen',lat:53.1379,lon:8.7344},
];

const shops:Shop[]=[
 {name:'Rost & Chrom Garage',kind:'garage',x:-154,z:132},{name:'Ecke Nord',kind:'kiosk',x:42,z:-24},
 {name:'Hansa-Spieß 24',kind:'food',x:193,z:42},{name:'NordSprit',kind:'fuel',x:-116,z:-147},
 {name:'Hanse-Tresor',kind:'bank',x:18,z:163},{name:'Küsten-Markt',kind:'market',x:260,z:-145},
];
const buildings:Building[]=[];
for(let row=0;row<8;row++) for(let col=0;col<9;col++) {
 const x=-330+col*82+(row%2)*7,z=-320+row*88;
 if((Math.abs(x)<60&&Math.abs(z)<60)||(z>98&&z<195&&x>-80&&x<80)|| (x>105&&z>100)) continue;
 if((x<-220&&z<40)||(x>205&&z>220)) continue;
 buildings.push({x,z,w:44+(col%3)*7,d:38+(row%2)*9,h:14+((row*7+col*3)%5)*3});
}
export const fallbackSector:SectorData={name:'Überseestadt · Bremen',buildings,shops,
 water:[{x:0,z:-408,w:940,d:164},{x:360,z:-250,w:210,d:170}],
 roads:[
  [new THREE.Vector3(-420,0,-255),new THREE.Vector3(420,0,-255)],
  [new THREE.Vector3(-420,0,-100),new THREE.Vector3(420,0,-100)],
  [new THREE.Vector3(-420,0,45),new THREE.Vector3(420,0,45)],
  [new THREE.Vector3(-420,0,200),new THREE.Vector3(420,0,200)],
  [new THREE.Vector3(-300,0,-340),new THREE.Vector3(-300,0,340)],
  [new THREE.Vector3(-145,0,-340),new THREE.Vector3(-145,0,340)],
  [new THREE.Vector3(20,0,-340),new THREE.Vector3(20,0,340)],
  [new THREE.Vector3(180,0,-340),new THREE.Vector3(180,0,340)],
  [new THREE.Vector3(340,0,-340),new THREE.Vector3(340,0,340)],
 ]};

export function projectWgs84(lat:number,lon:number,centerLat:number,centerLon:number){
 const mLat=111320, mLon=111320*Math.cos(centerLat*Math.PI/180);
 return {x:(lon-centerLon)*mLon,z:-(lat-centerLat)*mLat};
}
function classify(tags:Record<string,string>):{name:string;kind:ShopKind}|null {
 const v=(tags.shop||tags.amenity||tags.craft||'').toLowerCase();
 if(v==='kiosk'||v==='convenience') return {name:'Ecke Nord',kind:'kiosk'};
 if(v==='fast_food'||v==='restaurant'||v==='cafe') return {name:'Hansa-Spieß 24',kind:'food'};
 if(v==='car_repair'||tags.shop==='car_repair') return {name:'Rost & Chrom Garage',kind:'garage'};
 if(v==='fuel') return {name:'NordSprit',kind:'fuel'};
 if(v==='bank'||v==='atm') return {name:'Hanse-Tresor',kind:'bank'};
 if(v==='supermarket') return {name:'Küsten-Markt',kind:'market'};
 return null;
}
export async function fetchOsmSector(lat:number,lon:number):Promise<SectorData>{
 const deltaLat=300/111320, deltaLon=300/(111320*Math.cos(lat*Math.PI/180));
 const box=[lat-deltaLat,lon-deltaLon,lat+deltaLat,lon+deltaLon];
 const query=`[out:json][timeout:10];(way[building](${box.join(',')});way[highway](${box.join(',')});way[natural=water](${box.join(',')});way[waterway](${box.join(',')});node[shop](${box.join(',')});node[amenity](${box.join(',')}););out center tags geom;`;
 const controller=new AbortController(); const timer=window.setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:`data=${encodeURIComponent(query)}`,signal:controller.signal});
  if(!response.ok) throw new Error(response.status===429?'Der OSM-Dienst ist gerade ausgelastet.':'OSM-Anfrage fehlgeschlagen.');
  const data=await response.json(); const b:Building[]=[], roadLines:THREE.Vector3[][]=[], water:{x:number;z:number;w:number;d:number}[]=[], found:Shop[]=[];
  for(const el of data.elements||[]){
   const tags=el.tags||{}; const coords=el.geometry?.map((p:any)=>projectWgs84(p.lat,p.lon,lat,lon))||[];
   if(tags.building&&coords.length>2){const xs=coords.map((p:any)=>p.x),zs=coords.map((p:any)=>p.z); const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs); if(w>3&&d>3)b.push({x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w,d,h:Math.max(9,Number(tags['building:levels']||3)*3.2)});}
   if(tags.highway&&coords.length>1) roadLines.push(coords.map((p:any)=>new THREE.Vector3(p.x,0,p.z)));
   if((tags.natural==='water'||tags.waterway)&&coords.length>2){const xs=coords.map((p:any)=>p.x),zs=coords.map((p:any)=>p.z); water.push({x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(12,Math.max(...xs)-Math.min(...xs)),d:Math.max(12,Math.max(...zs)-Math.min(...zs))});}
   const shop=classify(tags); if(shop){const pt=el.lat?projectWgs84(el.lat,el.lon,lat,lon):projectWgs84(el.center?.lat||lat,el.center?.lon||lon,lat,lon); found.push({...shop,x:pt.x,z:pt.z});}
  }
  if(!b.length&&!roadLines.length)throw new Error('Für diesen Ausschnitt wurden keine nutzbaren Kartendaten gefunden.');
  return {name:'OSM-Sektor · Live-Daten',buildings:b.length?b:fallbackSector.buildings,shops:found.length?found:shops,roads:roadLines.length?roadLines:fallbackSector.roads,water};
 }catch(e){if(e instanceof DOMException&&e.name==='AbortError')throw new Error('Zeitüberschreitung: Der OSM-Dienst antwortet nicht.');throw e;}finally{clearTimeout(timer);}
}
