import * as THREE from 'three';
function canvasTexture(draw:(c:CanvasRenderingContext2D,s:number)=>void,size=512){
 const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d')!;draw(ctx,size);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
export function createTextures(){
 const asphalt=canvasTexture((c,s)=>{c.fillStyle='#25282b';c.fillRect(0,0,s,s);for(let i=0;i<5000;i++){const v=30+Math.random()*40;c.fillStyle=`rgba(${v},${v+2},${v+4},${Math.random()*.22})`;c.fillRect(Math.random()*s,Math.random()*s,1+Math.random()*3,1+Math.random()*2);}});
 const wet=canvasTexture((c,s)=>{c.fillStyle='#141b20';c.fillRect(0,0,s,s);for(let i=0;i<2200;i++){c.fillStyle=`rgba(117,151,164,${Math.random()*.16})`;c.beginPath();c.ellipse(Math.random()*s,Math.random()*s,3+Math.random()*22,.5+Math.random()*2,-.25,0,Math.PI*2);c.fill();}});
 const brick=canvasTexture((c,s)=>{c.fillStyle='#713b2c';c.fillRect(0,0,s,s);for(let y=0;y<s;y+=22){c.fillStyle='#c39879';c.fillRect(0,y,s,2);const shift=(Math.floor(y/22)%2)*32;for(let x=shift;x<s;x+=64){c.fillStyle='#d2ad8c';c.fillRect(x,y,2,22);const a=.75+Math.random()*.45;c.fillStyle=`rgba(25,12,10,${1-a*.45})`;c.fillRect(x+4,y+4,55,14);}}});
 const facade=canvasTexture((c,s)=>{c.fillStyle='#393a3a';c.fillRect(0,0,s,s);for(let y=18;y<s;y+=72)for(let x=16;x<s;x+=64){c.fillStyle='#d6a858';c.fillRect(x,y,30,38);c.fillStyle='#18252a';c.fillRect(x+4,y+4,22,28);c.fillStyle='rgba(255,215,132,.35)';c.fillRect(x+5,y+5,3,26);}});
 const concrete=canvasTexture((c,s)=>{c.fillStyle='#73736c';c.fillRect(0,0,s,s);for(let i=0;i<1400;i++){c.fillStyle=`rgba(20,25,27,${Math.random()*.15})`;c.fillRect(Math.random()*s,Math.random()*s,2+Math.random()*12,2+Math.random()*7);}});
 const rail=canvasTexture((c,s)=>{c.fillStyle='#24282a';c.fillRect(0,0,s,s);c.fillStyle='#7e7770';for(let x=30;x<s;x+=115)c.fillRect(x,0,13,s);c.fillStyle='#baa75e';c.fillRect(48,0,4,s);c.fillRect(65,0,4,s);});
 return {asphalt,wet,brick,facade,concrete,rail};
}
