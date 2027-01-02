import * as THREE from 'three';

export type ShopKind = 'garage'|'kiosk'|'food'|'fuel'|'bank'|'market';
export interface Shop { name:string; kind:ShopKind; x:number; z:number; }
export interface Building { x:number; z:number; w:number; d:number; h:number; kind?:string; }
export interface SectorData { name:string; buildings:Building[]; shops:Shop[]; roads:THREE.Vector3[][]; water?:{x:number;z:number;w:number;d:number}[]; }
export interface GameSnapshot {
  started:boolean; x:number; z:number; heading:number; inCar:boolean; speed:number; carHealth:number;
  money:number; hp:number; wanted:number; mission:number; missionText:string; missionTime:number;
  checkpoint:number; totalCheckpoints:number; prompt:string; zone:string; wet:boolean; night:boolean; muted:boolean;
  toast:string; toastAt:number; lockpick:boolean; lockProgress:number; police:Array<{x:number;z:number}>; running:boolean;
}
export interface GameActions { start():void; togglePhone():void; startMission(n:number):void; cancelMission():void; toggleWet():void; toggleNight():void; toggleMute():void; resetPosition():void; spawnCar():void; loadOSM(lat:number,lon:number):Promise<void>; interact():void; lockpick():void; }
