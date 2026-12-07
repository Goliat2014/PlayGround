const canvas=document.getElementById('world'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=960,H=640,T=32;
const keys={},player={x:13*T,y:11*T,dir:'down',step:0};
let started=false,battling=false,catchCount=0,wins=0,toastTimer;
const monsters=[
 {name:'BIBOR',base:'#78b54d',accent:'#d9cf72',x:7,y:5},
 {name:'KLEINPI',base:'#b8d9d6',accent:'#e89c43',x:22,y:4},
 {name:'FANTORNI',base:'#c98fbc',accent:'#7f5da1',x:23,y:14},
 {name:'GLUMANDA',base:'#ed9a50',accent:'#7b5a2e',x:5,y:15}
];
const props=[
 {x:1,y:2,w:5,h:4,t:'house'},{x:19,y:2,w:6,h:5,t:'shop'},
 {x:14,y:13,w:5,h:4,t:'lab'},{x:1,y:13,w:4,h:4,t:'fence'},
 {x:27,y:8,w:3,h:7,t:'gym'}
];
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function drawWorld(){
 rect(0,0,W,H,'#79ad5e');
 // meadow texture
 for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){if((x*y/1024)%3<1)rect(x+8,y+9,3,3,'#90bd70')}
 // paths
 rect(0,180,W,150,'#c9bd91');rect(270,0,150,H,'#c9bd91');rect(420,300,540,80,'#c9bd91');
 // ponds
 rect(80,390,180,130,'#78b8b0');rect(96,406,148,98,'#98cbc1');rect(112,422,116,64,'#77b6ab');
 drawProps();drawPlayer();
}
function drawProps(){
 props.forEach(p=>{
  let x=p.x*T,y=p.y*T,w=p.w*T,h=p.h*T;
  if(p.t==='gym'){rect(x,y,w,h,'#6e7d58');rect(x+12,y+18,w-24,h-18,'#b0a56d');rect(x+38,y+76,52,62,'#453e33');rect(x+18,y+30,32,32,'#9dc9bd');rect(x+80,y+30,32,32,'#9dc9bd');rect(x+8,y-10,w-16,18,'#4e5f48');return}
  if(p.t==='fence'){for(let i=0;i<p.w;i++){rect(x+i*T+4,y+40,8,60,'#bba777');rect(x+i*T+4,y+56,24,7,'#e1d6a8')}return}
  rect(x,y+28,w,h-28,p.t==='lab'?'#d8cc9b':'#d7a65e');rect(x+12,y+18,w-24,h-18,p.t==='lab'?'#d8cc9b':'#d7a65e');
  rect(x+18,y+46,48,44,'#75aeca');rect(x+w-66,y+46,48,44,'#75aeca');rect(x+w/2-26,y+h-58,52,58,'#704c37');
  rect(x-8,y+8,w+16,20,p.t==='lab'?'#a6bd65':'#c66b4f');
  for(let i=0;i<w;i+=32){ctx.fillStyle='#eee2a9';ctx.beginPath();ctx.moveTo(x+i,y+8);ctx.lineTo(x+i+16,y-12);ctx.lineTo(x+i+32,y+8);ctx.fill()}
 });
 // trees around edges
 for(let i=0;i<30;i++){let x=(i*73)%W,y=(i*137)%H;if(x<100||y<90||x>860||y>560){drawTree(x,y)}}
 // sign
 rect(500,250,54,38,'#d0b66d');rect(520,288,14,24,'#74553b');ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.fillText('ARENA',508,273);
}
function drawTree(x,y){rect(x+12,y+20,12,24,'#79543a');ctx.fillStyle='#4d7d43';ctx.beginPath();ctx.arc(x+18,y+20,22,0,7);ctx.fill();ctx.fillStyle='#62924f';ctx.beginPath();ctx.arc(x+12,y+10,13,0,7);ctx.fill()}
function drawPlayer(){
 let x=player.x,y=player.y;ctx.save();ctx.translate(x,y);rect(-14,-12,28,18,'#e4ae71');rect(-16,6,32,18,'#d68b62');rect(-18,-2,36,10,'#4e78a1');rect(-22,-17,44,8,'#e44d43');rect(-22,-9,44,9,'#f4eee0');rect(-10,24,7,10,'#5b4b3e');rect(4,24,7,10,'#5b4b3e');
 ctx.fillStyle='#263a31';ctx.fillRect(-20,-16,5,5);ctx.fillRect(15,-16,5,5);ctx.restore();
}
function openBattle(mon){
 battling=true;const battle=document.getElementById('battleScreen');battle.classList.remove('hidden');
 document.getElementById('enemyName').textContent='Wildes '+mon.name;document.getElementById('playerName').textContent='GLUMANDA';
 document.getElementById('battleText').textContent='Ein wildes '+mon.name+' erscheint!';
 document.getElementById('enemyHp').style.width='100%';document.getElementById('playerHp').style.width='100%';
 drawMonster(document.getElementById('enemySprite'),mon,false);drawMonster(document.getElementById('playerSprite'),monsters[3],true);
 battle.dataset.hp=100;battle.dataset.name=mon.name;
}
function drawMonster(el,mon,back){
 el.innerHTML='';el.style.position='absolute';
 el.innerHTML=`<svg width="150" height="150" viewBox="0 0 150 150"><ellipse cx="75" cy="132" rx="48" ry="8" fill="#66894d" opacity=".5"/><g ${back?'transform="translate(150,0) scale(-1,1)"':''}><ellipse cx="75" cy="82" rx="42" ry="52" fill="${mon.base}"/><circle cx="52" cy="58" rx="7" fill="#fff"/><circle cx="98" cy="58" rx="7" fill="#fff"/><circle cx="54" cy="60" rx="3" fill="#263a31"/><circle cx="100" cy="60" rx="3" fill="#263a31"/><path d="M42 92 Q75 118 108 92 Q100 130 75 132 Q50 130 42 92" fill="${mon.accent}"/><ellipse cx="75" cy="82" rx="25" ry="30" fill="#fff" opacity=".22"/><rect x="53" y="74" width="44" height="8" rx="4" fill="#263a31"/></g></svg>`;
}
function closeBattle(){document.getElementById('battleScreen').classList.add('hidden');battling=false}
function showToast(text){const t=document.getElementById('toast');t.textContent=text;t.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),1800)}
function tryMove(dx,dy){if(!started||battling)return;const nx=Math.max(16,Math.min(W-16,player.x+dx)),ny=Math.max(16,Math.min(H-16,player.y+dy));
 // collision with solid building blocks
 let blocked=false;props.forEach(p=>{let x=p.x*T,y=p.y*T,w=p.w*T,h=p.h*T;if(p.t!=='fence'&&nx>x-10&&nx<x+w+10&&ny>y+20&&ny<y+h+10)blocked=true});
 if(!blocked){player.x=nx;player.y=ny}
 player.step++;
 // random-ish encounter on tall grass or near pond
 if(Math.random()<0.018 && (player.x<260&&player.y>350||player.y<240||player.x>700))openBattle(monsters[(player.step+Math.floor(Math.random()*3))%monsters.length]);
}
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('pointerdown',()=>{const d=b.dataset.dir;tryMove(d==='left'||d==='right'?(d==='left'?-16:16):0,d==='up'||d==='down'?(d==='up'?-16:16):0)}));
window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(key))e.preventDefault();if(e.key==='ArrowUp'||key==='w')tryMove(0,-16);if(e.key==='ArrowDown'||key==='s')tryMove(0,16);if(e.key==='ArrowLeft'||key==='a')tryMove(-16,0);if(e.key==='ArrowRight'||key==='d')tryMove(16,0);if((key==='e'||key==='enter')&&!battling)interact()});
document.getElementById('startBtn').addEventListener('click',()=>{started=true;document.getElementById('titleScreen').classList.add('hidden');showToast('Finde wilde Pokémon!')});
document.getElementById('mobileA').addEventListener('click',()=>interact());
function interact(){if(!started||battling)return;if(player.x>760&&player.y>220&&player.y<470){openBattle(monsters[0]);showToast('Arenaleiter fordert dich heraus!')}else showToast('Hier sieht es friedlich aus.')}
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{
 const battle=document.getElementById('battleScreen'),text=document.getElementById('battleText');if(!battling)return;
 if(b.dataset.action==='attack'){let hp=Math.max(0,(+battle.dataset.hp)-Math.floor(24+Math.random()*20));battle.dataset.hp=hp;document.getElementById('enemyHp').style.width=hp+'%';text.textContent=hp===0?'Das gegnerische Pokémon ist besiegt!':'Ein kräftiger Angriff trifft!';if(hp===0){wins++;document.getElementById('winCount').textContent=wins;setTimeout(closeBattle,900)}}
 else{let chance=25+(100-(+battle.dataset.hp))/2;if(Math.random()*100<chance){catchCount++;document.getElementById('caughtCount').textContent=catchCount;text.textContent=battle.dataset.name+' wurde gefangen!';setTimeout(closeBattle,900)}else{text.textContent=battle.dataset.name+' ist ausgebrochen!'}}
 if(battling&&battle.dataset.hp>0&&Math.random()<.25){document.getElementById('playerHp').style.width=Math.max(20,Math.random()*75)+'%'}
}));
function loop(){drawWorld();requestAnimationFrame(loop)}loop();
