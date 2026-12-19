import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const names=['Mossprig','Embercub','Flintail','Aquora','Zephyx','Glimmew','Duskfang','Thornox','Voltkit','Lumibee','Stonegleam','Frostling','Voidrin','Petalisk','Cinderbun','Shellune','Mirawisp','Mireclaw','Soltail','Nebulyn'];
const types=['Pflanze','Feuer','Wasser','Elektro','Fels','Eis','Finsternis','Luft','Geist','Natur'];
const rosters=Array.from({length:3000},(_,i)=>({id:i+1,name:names[i%names.length]+(i>=20?' '+(i+1):''),type:types[i%types.length],rarity:i%97===0?'Legendär':i%11===0?'Episch':i%4===0?'Selten':'Gewöhnlich'}));
const WORLD=420;
const rng=(s=1)=>{let x=Math.sin(s*999)*10000;return x-Math.floor(x)};

function Icon({n,s=22}){const p={width:s,height:s,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:'1.9',strokeLinecap:'round',strokeLinejoin:'round'};const paths={map:['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6z','M9 3v15','M15 6v15'],bag:['M6 8h12l2 13H4L6 8z','M9 8V6a3 3 0 016 0v2'],users:['M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2','M9 11a4 4 0 100-8 4 4 0 000 8','M22 21v-2a4 4 0 00-3-3.87','M16 3.13a4 4 0 010 7.75'],spark:['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],paw:['M12 13c-3 0-5 2-5 5 0 3 2 4 5 4s5-1 5-4c0-3-2-5-5-5z','M5 10c-2 0-3-3-2-5s4-1 5 2c1 3-1 3-3 3z','M19 10c2 0 3-3 2-5s-4-1-5 2c-1 3 1 3 3 3z']};return <svg {...p}>{paths[n]?.map((d,i)=><path d={d} key={i}/>)}</svg>}

function Monster({type='Pflanze',enemy=false,small=false}){const colors={Pflanze:'#79b95d',Feuer:'#ee6b43',Wasser:'#57b7d8',Elektro:'#e7c84d',Fels:'#a48d72',Eis:'#87dbe1',Finsternis:'#7b668d',Luft:'#a9c9d6',Geist:'#c48dca',Natur:'#75bd73'};const c=colors[type]||colors.Pflanze;return <div className={'monster '+(enemy?'enemy':'')+(small?' small':'')} style={{'--c':c}}><div className="ears"><i/><i/></div><div className="body"><div className="eyes"><i/><i/></div><div className="nose"/><div className="tail"/></div></div>}

function World({pos,setPos,paused,setPaused,encounter,setEncounter,setToast,day}){const keys=useRef({});const [facing,setFacing]=useState('down');
useEffect(()=>{const down=e=>keys.current[e.key.toLower?e.key.toLowerCase():e.key]=true;const up=e=>keys.current[e.key.toLower?e.key.toLowerCase():e.key]=false;addEventListener('keydown',down);addEventListener('keyup',up);return()=>{removeEventListener('keydown',down);removeEventListener('keyup',up)}},[]);
useEffect(()=>{let raf,last=0,count=0;const loop=t=>{if(t-last>16&&!paused){let dx=0,dy=0;if(keys.current.w||keys.current.arrowup)dy=-1;if(keys.current.s||keys.current.arrowdown)dy=1;if(keys.current.a||keys.current.arrowleft)dx=-1;if(keys.current.d||keys.current.arrowright)dx=1;if(dx||dy){const len=Math.hypot(dx,dy);dx/=len;dy/=len;setPos(p=>{let nx=Math.max(-WORLD/2,Math.min(WORLD/2,p.x+dx*1.7));let ny=Math.max(-WORLD/2,Math.min(WORLD/2,p.y+dy*1.7));if(Math.abs(nx)>70&&Math.abs(nx)<95&&ny>10&&ny<40)nx=p.x;if(Math.abs(ny)>72&&ny<95&&nx>-70&&nx<70)ny=p.y;count++;if(count%260===0&&rng(Math.floor((nx+210)*10+ny)).toFixed(3)<'0.50')setEncounter(true);return{x:nx,y:ny}});if(Math.abs(dy)>Math.abs(dx))setFacing(dy<0?'up':'down');else setFacing(dx<0?'left':'right');last=t}}raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)},[paused,setPos,setEncounter]);
const buildings=[[-118,-95,'SMITH','shop'],[118,-105,'HAFEN','shop'],[-70,95,'BIBLIOTHEK','home'],[75,55,'ARENA','arena']];
const move=(dx,dy)=>setPos(p=>({x:Math.max(-200,Math.min(200,p.x+dx)),y:Math.max(-200,Math.min(200,p.y+dy))}));
return <><div className="world" style={{filter:day<6||day>20?'brightness(.55) saturate(.85)':undefined}}><div className="ground"><div className="grid"/><div className="river"/><div className="road road-a"/><div className="road road-b"/><div className="road road-c"/>
{Array.from({length:70},(_,i)=>{const x=rng(i)*380-190,y=rng(i+33)*380-190;const special=i%11===0;return <div key={i} className={'tree '+(special?'big':'')} style={{left:`calc(50% + ${x}px)`,top:`calc(50% + ${y}px)`,transform:`scale(${.65+rng(i+2)*.7})`}}><i/><b/></div>})}
{buildings.map(([x,y,name,kind])=>{const c=['#e18a5a','#b7a2c5','#e4b85e','#58a68c'][buildings.findIndex(b=>b[0]==x)];return <div key={name} className="building" style={{left:`calc(50% + ${x}px)`,top:`calc(50% + ${y}px)`}}><div className="roof" style={{background:c}}/><div className="house"><b>{name}</b><i/></div></div>})}
<div className="npc npc1"/><div className="npc npc2"/><div className="npc npc3"/><div className="campfire"><i/><b/><span/></div>
<div className="player" style={{left:'50%',top:'50%',['--flip']:facing==='left'?'-1':1}}><div className={'coat '+facing}/><div className="head"/><div className="legs"/></div></div></div>
<div className="touch"><button onClick={()=>move(0,-18)}>▲</button><div><button onClick={()=>move(-18,0)}>◀</button><button onClick={()=>move(18,0)}>▶</button></div><button onClick={()=>move(0,18)}>▼</button></div></>
}

function App(){const [pos,setPos]=useState({x:-10,y:130});const [paused,setPaused]=useState(false);const [menu,setMenu]=useState(null);const [encounter,setEncounter]=useState(false);const [toast,setToast]=useState('Das Abenteuer beginnt');const [team,setTeam]=useState([{...rosters[0],lv:12,hp:42,max:42},{...rosters[101],lv:9,hp:36,max:36}]);const [bag,setBag]=useState(5);const [coins,setCoins]=useState(1240);const [quest,setQuest]=useState(1);const [day,setDay]=useState(9);
useEffect(()=>{const id=setInterval(()=>setDay(d=>(d+.25)%24),5000);return()=>clearInterval(id)},[]);
useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(''),3000);return()=>clearTimeout(t)}},[toast]);
const wild=rosters[Math.floor(rng(Date.now()%1000)*3000)];
function catchWild(){if(bag<1)return setToast('Keine Fangkapseln mehr');setBag(b=>b-1);if(Math.random()<.72){setTeam(t=>[...t,{...wild,lv:7,hp:31,max:31}]);setToast(`${wild.name} ist deinem Team beigetreten!`)}else setToast(`${wild.name} ist entkommen!`);setEncounter(false)}
function fightWin(){setCoins(c=>c+85);setTeam(t=>t.map((m,i)=>i===0?{...m,hp:Math.min(m.max,m.hp+8),lv:m.lv+ (Math.random()<.3?1:0)}:m));setToast('Sieg! +85 Kronen');setEncounter(false);if(quest===1)setQuest(2)}
return <main>
<header><div className="brand"><div className="sigil"><Icon n="paw"/></div><div><strong>WILDBOUND</strong><span>ÄONEIA</span></div></div><div className="hud"><div className="weather"><span className="sun">☀</span><b>{day.toFixed(1).padStart(4,'0')}:00</b><small>{day<6||day>20?'Nacht':'Tag'} · Klar</small></div><div className="coins"><span>⬡</span>{coins}</div></div></header>
<World pos={pos} setPos={setPos} paused={paused||encounter||!!menu} setPaused={setPaused} encounter={encounter} setEncounter={setEncounter} setToast={setToast} day={day}/>
<div className="location"><span>01</span><div><small>REGION ÄONEIA</small><strong>Waldweg von Luma</strong></div></div>
<div className="quest"><span><i/>HAUPTQUEST</span><b>{quest===1?'Die Stimme im Nebel':'Die flüsternden Ruinen'}</b><small>{quest===1?'Sprich mit Mira am Lagerfeuer':'Finde die verschlossene Arena'}</small></div>
<nav>{[['map','Karte'],['bag','Taschen'],['paw','Team'],['users','Quest']].map(([ic,lab])=>{const key=ic==='bag'?'bag':ic==='paw'?'team':ic==='users'?'quests':'map';return <button key={lab} onClick={()=>setMenu(key)}><Icon n={ic}/><span>{lab}</span>{lab==='Taschen'&&<em>{bag}</em>}</button>})}</nav>
{toast&&<div className="toast">{toast}</div>}
{encounter&&<div className="battle"><div className="battle-bg"><div className="battle-sun"/><div className="battle-ground"/></div><div className="enemy-name"><b>{wild.name}</b><span>{wild.rarity} · LV. 7</span></div><Monster type={wild.type} enemy/><Monster type={team[0].type}/><div className="player-name"><b>{team[0].name}</b><span>LV. {team[0].lv}</span><div><i style={{width:team[0].hp/team[0].max*100+'%'}}/></div></div><div className="battle-menu"><button onClick={fightWin}><Icon n="spark"/><span><b>ANGREIFEN</b><small>Elementangriff</small></span></button><button onClick={catchWild}><Icon n="paw"/><span><b>FANGEN</b><small>{bag} Kapseln</small></span></button><button onClick={()=>setEncounter(false)}><b>FLIEHEN</b></button></div></div>}
{menu&&<div className="overlay" onClick={()=>setMenu(null)}><section onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setMenu(null)}>×</button>
{menu==='map'&&<><h2>Weltkarte <small>REGION 01</small></h2><div className="mapview"><div className="maproad"/><div className="maplake"/><div className="mapplace lum"><i/>Luma</div><div className="mapplace arena"><i/>Arena</div><div className="mapplace ruin"><i/>Ruinen</div><div className="you"/></div></>}
{menu==='bag'&&<><h2>Arsenzimmer <small>{bag} Gegenstände</small></h2><div className="items"><div><Icon n="paw"/><span><b>Fangkapsel</b><small>Fängt wilde Kreaturen</small></span><em>{bag}</em></div><div><Icon n="spark"/><span><b>Wächtertrank</b><small>Heilt 30 Lebenspunkte</small></span><em>3</em></div></div></>}
{menu==='team'&&<><h2>Team <small>{team.length}/6</small></h2><div className="teamlist">{team.map((m,i)=><div key={i}><Monster type={m.type} small/><span><b>{m.name}</b><small>{m.type} · LV. {m.lv}</small></span><em>{m.hp}/{m.max} HP</em></div>)}</div></>}
{menu==='quests'&&<><h2>Aufgaben <small>1 aktiv</small></h2><div className="quests"><b>Die Stimme im Nebel</b><p>Sprich mit Mira am Lagerfeuer und finde heraus, warum die Kreaturen unruhig sind.</p><hr/><b>NEBENQUEST · Vergessene Kräuter</b><p>Sammle 3 Mondblatt-Pflanzen im Wald.</p></div></>}
</section></div>}
</main>}
createRoot(document.getElementById('root')).render(<App/>);
