import { useEffect, useRef, useState } from 'react';
import Game, { type GameSnapshot } from '../game/Game';

type View = 'home' | 'characters' | 'shop' | 'leaderboard' | 'stats' | 'settings';
type PlayerRecord = { wins: number; gold: number; xp: number; bestHeight: number; survived: number; level: number };
const defaultRecord: PlayerRecord = { wins: 0, gold: 320, xp: 0, bestHeight: 0, survived: 0, level: 1 };
const skins = [
  { name: 'FIELD TESTER', color: '#d9e3df', price: 0, type: 'STANDARD ISSUE' },
  { name: 'EMBER RUNNER', color: '#e98955', price: 250, type: 'INDUSTRIAL' },
  { name: 'NIGHT SHIFT', color: '#777ad0', price: 450, type: 'URBAN' },
  { name: 'FROSTLINE', color: '#94cad1', price: 650, type: 'ARCTIC' },
];

function readRecord(): PlayerRecord {
  try { return { ...defaultRecord, ...JSON.parse(localStorage.getItem('rise-profile') || '{}') }; } catch { return defaultRecord; }
}
function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = { play: 'M8 5v14l11-7z', arrow: 'M5 12h14M13 6l6 6-6 6', users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m10 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75', trophy: 'M8 21h8m-4-4v4m-7-17h14v5a7 7 0 0 1-14 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4', back: 'm15 18-6-6 6-6', close: 'M18 6 6 18M6 6l12 12', settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-6v2m0 16v2m10-10h-2M4 12H2m17.07-7.07-1.42 1.42M6.35 17.65l-1.42 1.42m14.14 0-1.42-1.42M6.35 6.35 4.93 4.93' };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name] || paths.arrow} /></svg>;
}

export default function App() {
  const [view, setView] = useState<View>('home');
  const [active, setActive] = useState(false);
  const [snapshot, setSnapshot] = useState<GameSnapshot>({ height: 0, lava: -7.5, elapsed: 0, alive: true, stamina: 100, power: '', powerTime: 0, biome: 'INDUSTRIAL' });
  const [record, setRecord] = useState(readRecord);
  const [selectedSkin, setSelectedSkin] = useState(() => localStorage.getItem('rise-skin') || 'FIELD TESTER');
  const [owned, setOwned] = useState<string[]>(() => JSON.parse(localStorage.getItem('rise-owned') || '["FIELD TESTER"]'));
  const [status, setStatus] = useState('READY TO CLIMB');
  const [toast, setToast] = useState('');
  const [touchMode, setTouchMode] = useState(false);
  const [sensitivity, setSensitivity] = useState(Number(localStorage.getItem('rise-sensitivity') || 1));
  const [muted, setMuted] = useState(false);
  const [lobbyCode, setLobbyCode] = useState('');
  const [modal, setModal] = useState(false);
  const toastTimer = useRef<number>();
  const matchStart = useRef(0);

  useEffect(() => { const touch = matchMedia('(pointer: coarse)').matches; setTouchMode(touch); }, []);
  useEffect(() => { localStorage.setItem('rise-profile', JSON.stringify(record)); }, [record]);
  useEffect(() => { localStorage.setItem('rise-owned', JSON.stringify(owned)); }, [owned]);
  useEffect(() => { localStorage.setItem('rise-skin', selectedSkin); }, [selectedSkin]);
  const currentSkin = skins.find((s) => s.name === selectedSkin)?.color || '#d9e3df';
  const notify = (text: string) => { setToast(text); window.clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 2800); };
  const startGame = (label = 'SOLO RUN') => { setStatus(label); matchStart.current = Date.now(); setSnapshot({ height: 0, lava: -7.5, elapsed: 0, alive: true, stamina: 100, power: '', powerTime: 0, biome: 'INDUSTRIAL' }); setActive(true); setView('home'); setModal(false); };
  const joinQuick = async () => {
    setStatus('FINDING MATCH');
    try {
      const { Client } = await import('@colyseus/sdk');
      const client = new Client(import.meta.env.VITE_MATCH_SERVER || 'ws://localhost:2567');
      const room = await client.joinOrCreate('lava_survival', { mode: 'public' });
      setStatus(`LIVE MATCH · ${room.sessionId.slice(0, 5).toUpperCase()}`);
      notify('MATCH FOUND · YOU ARE CONNECTED');
      room.onLeave(() => setStatus('CONNECTION LOST'));
      roomRef.current = room;
      startGame('LIVE MATCH');
    } catch { setStatus('OFFLINE · SOLO RUN'); notify('NO MATCH SERVER FOUND — STARTING SOLO RUN'); startGame('SOLO RUN'); }
  };
  const roomRef = useRef<any>(null);
  const onUpdate = (next: GameSnapshot) => {
    setSnapshot(next);
    if (roomRef.current && next.elapsed - Math.floor(next.elapsed / .2) * .2 < .04) roomRef.current.send('player:update', { x: 0, y: next.height * 4.1, z: 0, alive: next.alive });
  };
  const finish = (won: boolean) => {
    if (!active) return;
    setActive(false);
    roomRef.current?.leave(); roomRef.current = null;
    const survival = Math.max(0, Math.floor((Date.now() - matchStart.current) / 1000));
    setRecord((r) => ({ ...r, wins: r.wins + Number(won), gold: r.gold + (won ? 180 : 35 + snapshot.height * 4), xp: r.xp + 60 + snapshot.height * 8, bestHeight: Math.max(r.bestHeight, snapshot.height), survived: r.survived + survival, level: Math.floor((r.xp + 60 + snapshot.height * 8) / 500) + 1 }));
    setModal(true);
    if (won) notify('YOU MADE IT ABOVE THE CALDERA');
  };
  const exitMatch = () => { setActive(false); roomRef.current?.leave(); roomRef.current = null; setModal(false); setView('home'); setStatus('READY TO CLIMB'); };
  const chooseSkin = (skin: typeof skins[number]) => {
    if (owned.includes(skin.name)) { setSelectedSkin(skin.name); notify(`${skin.name} EQUIPPED`); }
    else if (record.gold >= skin.price) { setRecord((r) => ({ ...r, gold: r.gold - skin.price })); setOwned((o) => [...o, skin.name]); setSelectedSkin(skin.name); notify(`${skin.name} UNLOCKED`); }
    else notify('NOT ENOUGH GOLD');
  };
  const mins = String(Math.floor(snapshot.elapsed / 60)).padStart(2, '0');
  const secs = String(Math.floor(snapshot.elapsed % 60)).padStart(2, '0');
  const touchUpdate = (partial: object) => window.dispatchEvent(new CustomEvent('rise-input', { detail: partial }));

  return <main className="app-shell">
    <div className="world-layer"><Game active={active} skin={currentSkin} onUpdate={onUpdate} onEnd={(won) => finish(won)} sensitivity={sensitivity} /></div>
    {!active && <div className="scene-vignette" />}
    <div className="grain" />
    <header className={`topbar ${active ? 'topbar--game' : ''}`}>
      <button className="brand" onClick={exitMatch} aria-label="Rise Above home"><span className="brand-mark">RA<span>↗</span></span><span className="brand-name">RISE<span>ABOVE</span></span></button>
      <div className="top-center"><span className="live-dot" /> {active ? status : 'SEASON 04  /  THE CALDERA'}</div>
      <div className="profile-chip"><div className="profile-avatar" style={{ background: `linear-gradient(145deg, ${currentSkin}, #30434a)` }}>RA</div><div className="profile-copy"><b>ROOFTOP RUNNER</b><span>LEVEL {record.level} <i>·</i> {record.xp % 500} / 500 XP</span></div><div className="gold-chip"><span>✦</span> {record.gold}</div></div>
    </header>

    {!active && <>
      <aside className="left-rail">
        <div className="rail-kicker">SURVIVAL PROTOCOL <span>04 / 10</span></div>
        <h1>THE FLOOR<br />IS <em>LAVA.</em></h1>
        <p className="hero-desc">The ground won’t wait. Climb, adapt, and outlast everyone still below.</p>
        <div className="hero-meta"><span className="meta-line" /><div><b>ENDLESS VERTICAL WORLD</b><small>NO TWO ASCENTS ALIKE</small></div></div>
        <div className="action-stack">
          <button className="primary-action" onClick={() => startGame()}><span className="button-icon"><Icon name="play" /></span><span><b>PLAY NOW</b><small>ENTER THE ASCENT</small></span><Icon name="arrow" /></button>
          <button className="secondary-action" onClick={joinQuick}><span className="quick-indicator"><i /></span><span><b>QUICK MATCH</b><small>UP TO 50 RUNNERS</small></span><span className="queue-pill">QUEUE <strong>OPEN</strong></span></button>
          <button className="secondary-action" onClick={() => setView('characters')}><span className="outline-icon">◈</span><span><b>LOADOUT</b><small>CHARACTER & COSMETICS</small></span><Icon name="arrow" /></button>
        </div>
        <div className="world-note"><span>01 — 09</span><span className="note-rule" /><span>THIS WEEK’S BIOME</span><b>INDUSTRIAL RISE</b></div>
      </aside>

      <section className="right-rail">
        <div className="rail-heading"><span>THE CLIMB</span><span className="tiny-cross">✳</span></div>
        <div className="climb-card"><div className="card-image industrial"><span className="image-label">BIOME 01</span><span className="image-symbol">⌁</span><span className="image-title">INDUSTRIAL<br />RISE</span><span className="image-temp">CORE TEMP <b>1,240°</b></span></div><div className="card-info"><span>UP NEXT</span><b>SKYLINE DISTRICT</b><span className="card-arrow">↗</span></div></div>
        <div className="survivors-block"><div className="rail-heading"><span>RUNNERS ONLINE</span><span className="online-count">{status.startsWith('LIVE') ? '01' : '48'} <i>ACTIVE</i></span></div><div className="runner-avatars"><span className="runner-avatar av1">K</span><span className="runner-avatar av2">M</span><span className="runner-avatar av3">A</span><span className="runner-avatar av4">J</span><span className="avatar-more">+44</span><span className="status-live"><i /> LIVE</span></div></div>
        <div className="leader-mini"><div className="rail-heading"><span>WEEKLY SURVIVORS</span><button className="text-button" onClick={() => setView('leaderboard')}>VIEW ALL <Icon name="arrow" /></button></div><div className="leader-row"><span className="rank gold-rank">01</span><div className="mini-avatar">NX</div><div className="leader-name"><b>neon_ghost</b><small>SKYLINE · LEVEL 42</small></div><b className="record-score">08:42</b></div><div className="leader-row"><span className="rank">02</span><div className="mini-avatar purple">VX</div><div className="leader-name"><b>voidwalker</b><small>CALDERA · LEVEL 38</small></div><b className="record-score">07:16</b></div><div className="leader-row"><span className="rank">03</span><div className="mini-avatar orange">RC</div><div className="leader-name"><b>roof_climber</b><small>FROSTLINE · LEVEL 31</small></div><b className="record-score">06:58</b></div></div>
      </section>

      <nav className="bottom-nav"><button className="nav-item nav-active" onClick={() => setView('home')}><span>⌂</span>OVERVIEW</button><button className="nav-item" onClick={() => setView('characters')}><span>◈</span>CHARACTER</button><button className="nav-item" onClick={() => setView('shop')}><span>✦</span>THE VAULT</button><button className="nav-item" onClick={() => setView('leaderboard')}><span>♜</span>LEADERBOARD</button><button className="nav-item" onClick={() => setView('stats')}><span>▤</span>CAREER</button><span className="nav-divider" /><button className="nav-item settings-nav" onClick={() => setView('settings')}><span>⚙</span>SETTINGS</button><button className="sound-button" onClick={() => setMuted(!muted)}>{muted ? '◖̸' : '◖'} <span>{muted ? 'SOUND OFF' : 'SOUND ON'}</span></button></nav>
    </>}

    {active && <>
      <div className="game-top-left"><div className="match-tag"><i /> LIVE SURVIVAL</div><div className="game-biome">{snapshot.biome}<span>·</span> SECTOR {String(snapshot.height + 1).padStart(2, '0')}</div><div className="game-height">{String(snapshot.height).padStart(2, '0')}<small>FLOORS</small></div></div>
      <div className="game-top-right"><div className="game-timer"><small>TIME ALIVE</small><b>{mins}:{secs}</b></div><div className="alive-stat"><span className="alive-icon"><Icon name="users" /></span><b>48</b><small>RUNNERS</small></div><div className="mini-radar"><span className="radar-sweep" /><span className="radar-player" /><span className="radar-dot dot-a" /><span className="radar-dot dot-b" /><small>RADAR</small></div></div>
      <div className="lava-alert"><div className="lava-alert-icon">▲</div><div><small>LAVA LEVEL</small><b>{Math.max(0, Math.round((snapshot.lava + 8) * 2.4))}m <i>RISING</i></b></div><div className="lava-meter"><span style={{ height: `${Math.min(96, Math.max(9, (snapshot.lava + 8) * 4))}%` }} /></div></div>
      <div className="game-bottom"><div className="vitals"><div className="vital-head"><span>VITALS</span><b>100%</b></div><div className="health-bar"><i /></div><div className="vital-head stamina-head"><span>STAMINA</span><b>{Math.round(snapshot.stamina)}%</b></div><div className="stamina-bar"><i style={{ width: `${snapshot.stamina}%` }} /></div></div><div className="power-slots">{['SPD', 'DBL', 'SHD', 'GRP', 'LAV', 'MAG', 'ANC'].map((p, i) => <button key={p} className={`power-slot ${snapshot.power.includes(['SPEED', 'DOUBLE', 'SHIELD', 'GRAPPLE', 'LAVA', 'MAG-', 'ANCHOR'][i]) ? 'slot-active' : ''}`} onClick={() => window.dispatchEvent(new CustomEvent('rise-power', { detail: i + 1 }))}><span>{['↯', 'Ⅱ', '◇', '↗', '♨', '⌁', '⚑'][i]}</span><small>{p}</small><kbd>{i + 1}</kbd></button>)}</div><div className="height-readout"><small>ALTITUDE</small><b>{(snapshot.height * 4.1).toFixed(0)}<i>m</i></b><span>↗ CLIMBING</span></div></div>
      <div className="control-hint"><span>W A S D</span> MOVE <i>·</i> <span>SPACE</span> JUMP <i>·</i> <span>SHIFT</span> SPRINT <i>·</i> DRAG TO LOOK <button onClick={exitMatch}>LEAVE MATCH <Icon name="close" /></button></div>
      {touchMode && <div className="touch-controls"><div className="joy-pad" onPointerMove={(e) => { if (e.buttons) { const r = e.currentTarget.getBoundingClientRect(); touchUpdate({ x: Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 38)), y: Math.max(-1, Math.min(1, -(e.clientY - r.top - r.height / 2) / 38)) }); } }} onPointerUp={() => touchUpdate({ x: 0, y: 0 })}><span /></div><button className="touch-sprint" onTouchStart={() => touchUpdate({ sprint: true })} onTouchEnd={() => touchUpdate({ sprint: false })}>SPRINT</button><button className="touch-jump" onTouchStart={() => touchUpdate({ jump: true })} onTouchEnd={() => touchUpdate({ jump: false })}>JUMP</button></div>}
      {toast && <div className="toast game-toast">{toast}</div>}
    </>}

    {!active && view !== 'home' && <div className="modal-backdrop" onClick={() => setView('home')}><section className="content-panel" onClick={(e) => e.stopPropagation()}><button className="panel-close" onClick={() => setView('home')}><Icon name="close" /></button>
      {view === 'characters' && <><div className="panel-eyebrow">PERSONALIZE YOUR ASCENT</div><h2>YOUR <em>RUNNER.</em></h2><p className="panel-intro">Every climb is personal. Choose your look — every runner starts on equal ground.</p><div className="skin-grid">{skins.map((skin) => <button key={skin.name} className={`skin-card ${selectedSkin === skin.name ? 'skin-selected' : ''}`} onClick={() => chooseSkin(skin)}><div className="skin-preview" style={{ '--skin': skin.color } as React.CSSProperties}><span className="skin-body" /><span className="skin-head" /></div><span className="skin-type">{skin.type}</span><b>{skin.name}</b><span className="skin-price">{owned.includes(skin.name) ? selectedSkin === skin.name ? 'EQUIPPED' : 'OWNED' : `✦ ${skin.price}`}</span></button>)}</div><div className="panel-footer"><span>4 COSMETICS · NO GAMEPLAY ADVANTAGE</span><button className="small-cta" onClick={() => startGame()}>START ASCENT <Icon name="arrow" /></button></div></>}
      {view === 'shop' && <><div className="panel-eyebrow">THE VAULT · COSMETICS ONLY</div><h2>MAKE IT <em>YOURS.</em></h2><p className="panel-intro">Spend earned credits on field-tested cosmetics. No pay-to-win. Ever.</p><div className="vault-feature"><div className="vault-art"><span>✦</span><b>EMBER<br />RUNNER</b><small>LIMITED DROP · 02</small></div><div><div className="panel-eyebrow">FEATURED SKIN</div><h3>Built for the burn.</h3><p>Heat-reactive field gear inspired by the first industrial crews who climbed above the flow.</p><button className="small-cta" onClick={() => chooseSkin(skins[1])}>{owned.includes(skins[1].name) ? 'OWNED' : `UNLOCK · ✦ ${skins[1].price}`}</button></div></div><div className="vault-balance"><span>YOUR BALANCE</span><b>✦ {record.gold}</b><small>Earn gold by surviving each run.</small></div></>}
      {view === 'leaderboard' && <><div className="panel-eyebrow">SEASON 04 · GLOBAL RANKINGS</div><h2>LAST ONE <em>UP.</em></h2><p className="panel-intro">The runners who stayed above the heat the longest this week.</p><div className="leader-table"><div className="table-head"><span>RANK / RUNNER</span><span>BIOME</span><span>SURVIVAL</span></div>{[['01','neon_ghost','SKYLINE','08:42'],['02','voidwalker','CALDERA','07:16'],['03','roof_climber','FROSTLINE','06:58'],['04','mika.moves','OVERGROWN','06:21'],['05','your_shadow','INDUSTRIAL','05:47']].map((r, i) => <div className="table-row" key={r[0]}><span><b className={i === 0 ? 'top-rank' : ''}>{r[0]}</b><span className="table-avatar">{r[1].slice(0, 2).toUpperCase()}</span><strong>{r[1]}</strong></span><span>{r[2]}</span><b>{r[3]}</b></div>)}</div><div className="panel-footer"><span>YOUR BEST · FLOOR {record.bestHeight} · {record.wins} WINS</span><button className="small-cta" onClick={() => startGame()}>CHALLENGE THEM <Icon name="arrow" /></button></div></>}
      {view === 'stats' && <><div className="panel-eyebrow">YOUR ASCENT HISTORY</div><h2>RUNNER <em>PROFILE.</em></h2><p className="panel-intro">Every fall is data. Every climb gets you closer.</p><div className="stat-grid"><div><small>RUNS COMPLETED</small><b>{record.wins + (record.bestHeight ? 1 : 0)}</b><span>ALL TIME</span></div><div><small>BEST ALTITUDE</small><b>{record.bestHeight}<i>F</i></b><span>PERSONAL BEST</span></div><div><small>TIME ABOVE</small><b>{Math.floor(record.survived / 60)}<i>m</i> {record.survived % 60}<i>s</i></b><span>TOTAL SURVIVAL</span></div><div><small>VICTORIES</small><b>{record.wins}</b><span>LAST RUNNER STANDING</span></div></div><div className="mission-card"><span className="mission-icon">✳</span><div><small>DAILY MISSION · 18H 24M</small><b>Get above floor 5 in a single run</b><div className="mission-progress"><i style={{ width: `${Math.min(100, record.bestHeight * 18)}%` }} /></div></div><strong>{Math.min(5, record.bestHeight)} / 5 <small>+100 XP</small></strong></div></>}
      {view === 'settings' && <><div className="panel-eyebrow">TUNE YOUR EXPERIENCE</div><h2>FIELD <em>SETTINGS.</em></h2><p className="panel-intro">Adjust your controls before dropping into the heat.</p><div className="setting-row"><div><b>CAMERA SENSITIVITY</b><small>How quickly the camera follows your mouse</small></div><input type="range" min="0.4" max="2" step="0.1" value={sensitivity} onChange={(e) => { const v = Number(e.target.value); setSensitivity(v); localStorage.setItem('rise-sensitivity', String(v)); }} /><b className="setting-value">{sensitivity.toFixed(1)}×</b></div><div className="setting-row"><div><b>GAME AUDIO</b><small>Environmental sound and match cues</small></div><button className={`toggle ${!muted ? 'toggle-on' : ''}`} onClick={() => setMuted(!muted)}><i /></button><b className="setting-value">{muted ? 'OFF' : 'ON'}</b></div><div className="setting-row"><div><b>TOUCH CONTROLS</b><small>On-screen joystick and action buttons</small></div><button className={`toggle ${touchMode ? 'toggle-on' : ''}`} onClick={() => setTouchMode(!touchMode)}><i /></button><b className="setting-value">{touchMode ? 'ON' : 'OFF'}</b></div><div className="settings-note">CONTROLS · WASD MOVE · SPACE JUMP · SHIFT SPRINT · MOUSE DRAG CAMERA · 1–7 POWER-UPS</div></>}
    </section></div>}

    {modal && <div className="modal-backdrop result-backdrop"><section className="result-card"><div className="result-stamp">{snapshot.alive ? 'ASCENT COMPLETE' : 'RUN OVER'}</div><div className="result-icon">{snapshot.alive ? '✦' : '↟'}</div><div className="panel-eyebrow">{snapshot.alive ? 'ABOVE THE CALDERA' : 'THE HEAT CAUGHT UP'}</div><h2>{snapshot.alive ? 'YOU MADE IT.' : 'RISE AGAIN.'}</h2><p className="panel-intro">{snapshot.alive ? 'A rare view from the top. The world is yours.' : 'The climb is never wasted. Your next run starts now.'}</p><div className="result-stats"><div><small>ALTITUDE</small><b>{snapshot.height} <i>FLOORS</i></b></div><div><small>SURVIVED</small><b>{mins}:{secs}</b></div><div><small>REWARD</small><b>✦ {snapshot.alive ? 180 : 35 + snapshot.height * 4}</b></div></div><button className="primary-action result-play" onClick={() => startGame()}><span className="button-icon"><Icon name="play" /></span><span><b>RUN IT BACK</b><small>YOUR NEXT ASCENT</small></span><Icon name="arrow" /></button><button className="result-exit" onClick={exitMatch}>BACK TO OVERVIEW</button></section></div>}
    {toast && !active && <div className="toast">{toast}</div>}
    {modal && <div className="result-corner" />}
    {!active && view === 'home' && <div className="version-tag">RA // 0.4.0 <span>·</span> BUILD 2406</div>}
    {modal === false && !active && view === 'home' && <button className="private-lobby" onClick={() => setModal(true)}><span>+</span> PRIVATE LOBBY</button>}
    {modal && !active && view === 'home' && <div className="modal-backdrop lobby-backdrop" onClick={() => setModal(false)}><section className="lobby-card" onClick={(e) => e.stopPropagation()}><button className="panel-close" onClick={() => setModal(false)}><Icon name="close" /></button><div className="panel-eyebrow">PLAY WITH YOUR CREW</div><h2>PRIVATE <em>LOBBY.</em></h2><p className="panel-intro">Create a private room or enter a code. Invite up to 49 friends.</p><label className="lobby-input-label">ROOM CODE</label><input className="lobby-input" placeholder="ENTER INVITE CODE" value={lobbyCode} onChange={(e) => setLobbyCode(e.target.value.toUpperCase().slice(0, 6))} /><div className="lobby-actions"><button className="small-cta" onClick={() => { notify('PRIVATE LOBBY CREATED · INVITE CODE RISE04'); setModal(false); startGame('PRIVATE LOBBY'); }}>CREATE LOBBY <Icon name="arrow" /></button><button className="lobby-join" onClick={() => { if (lobbyCode.length > 3) { notify(`JOINING ${lobbyCode}…`); setModal(false); startGame('PRIVATE LOBBY'); } else notify('ENTER A VALID ROOM CODE'); }}>JOIN WITH CODE</button></div></section></div>}
  </main>;
}
