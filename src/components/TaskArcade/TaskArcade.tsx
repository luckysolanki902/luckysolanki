"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, BookOpen, HelpCircle, Music, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ARENA, createGame, stepGame, type Input, type State } from './engine';
import type { RoomAudio } from '../GamePortfolio/audio';
import styles from './TaskArcade.module.css';
// Render control hints with the movement/action keys as distinct keycaps.
const KEY_SPLIT=/(\{ \}|Space|Enter|←|→|↑|↓|◀|▶|▲|\b[ADWS]\b)/g;
const isKeyToken=(s:string)=>/^(\{ \}|Space|Enter|←|→|↑|↓|◀|▶|▲|[ADWS])$/.test(s);
const renderTip=(text:string)=>text.split(KEY_SPLIT).map((part,i)=>part===''?null:isKeyToken(part)?<kbd key={i} className={styles.key}>{part}</kbd>:<span key={i}>{part}</span>);
const names=['Backlog','This week','Today','Done'];
const controls='Press Space or Enter to start. Move with ← → or A D. Hold Space to fire code and clear tasks.';
const mobileControls='Drag the slider to move. Hold { } to fire code and clear tasks.';
export function TaskArcade({audio,onExit}:{audio:RoomAudio|null;onExit:()=>void}) {
 const game=useRef<State>(createGame());
 const [view,setView]=useState<State>(()=>createGame(1));
 const [mode,setMode]=useState<'playing'|'paused'|'dead'>('playing');
 const modeRef=useRef(mode);
 const [tip,setTip]=useState(0),[best,setBest]=useState(0),[sound,setSound]=useState(audio?.sound??true),[music,setMusic]=useState(audio?.music??true),[showHelp,setShowHelp]=useState(false);
 const tutorial=useRef(0);
 const acknowledge=useCallback(()=>{
  tutorial.current=-1;
  setTip(-1);
  audio?.configure({paused:false});
  document.getElementById('task-arena')?.focus({preventScroll:true});
 },[audio]);
 const input=useRef<Input>({move:0,jump:false,fire:false});
 const keys=useRef(new Set<string>()),touch=useRef(new Set<string>());
 const touchMove=useRef(0);
 const sliderRef=useRef<HTMLDivElement>(null),slidePointer=useRef<number|null>(null);
 const [moveVal,setMoveVal]=useState(0);
 const resetSlider=useCallback(()=>{slidePointer.current=null;touchMove.current=0;setMoveVal(0);},[]);
 const applySlide=(clientX:number)=>{const el=sliderRef.current;if(!el)return;const r=el.getBoundingClientRect();const usable=Math.max(1,(r.width-r.height)/2);let v=(clientX-(r.left+r.width/2))/usable;v=Math.max(-1,Math.min(1,v));setMoveVal(v);const a=Math.abs(v);touchMove.current=a>0.1?Math.sign(v)*Math.min(1,(a-0.1)/0.75):0;};
 const panelPrimary=useRef<HTMLButtonElement>(null);
 const ended=mode==='dead';
 const panelOpen=mode==='paused'||(ended&&view.deathTime>.85);
 useEffect(()=>{
  if(panelOpen)panelPrimary.current?.focus({preventScroll:true});
 },[panelOpen]);
 const setStatus=useCallback((next:typeof mode)=>{modeRef.current=next;setMode(next);input.current={move:0,jump:false,fire:false};keys.current.clear();touch.current.clear();resetSlider();if(audio){audio.configure({paused:next!=='playing'||tutorial.current>=0});}},[audio,resetSlider]);
 const begin=()=>{tutorial.current=-1;setTip(-1);game.current=createGame();setView({...game.current});audio?.unlock();audio?.cue('restart');setStatus('playing');};
 const toggle=(kind:'sound'|'music')=>{if(!audio)return;audio.configure({[kind]:!audio[kind]});setSound(audio.sound);setMusic(audio.music);try{localStorage.setItem('lucky-audio',JSON.stringify({sound:audio.sound,music:audio.music}));}catch{}audio.unlock();audio.sync();};
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;
  const scroll=document.body.style.overflow;document.body.style.overflow='hidden';document.getElementById('task-arena')?.focus({preventScroll:true});
  if(audio){audio.configure({arcade:true,paused:tutorial.current>=0});}
  const readBest=requestAnimationFrame(()=>{try{setBest(Number(localStorage.getItem('lucky-arcade-best'))||0);}catch{}});
  const pause=()=>{if(modeRef.current==='playing')setStatus('paused');};
  const gameKey=(e:KeyboardEvent)=>(e.code==='Space'||e.key===' ') ? 'space' : e.key.toLowerCase();
  const down=(e:KeyboardEvent)=>{
   if(e.key==='Tab')return;
   if(e.key==='Escape'){e.preventDefault();pause();return;}
   if(modeRef.current!=='playing'||e.defaultPrevented||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.target instanceof Element&&e.target.closest('button'))return;
   const key=gameKey(e);
   if(tutorial.current>=0){
    if(key==='space'||key==='enter'){
     e.preventDefault();
     if(!e.repeat)acknowledge();
    }
    return;
   }
   if(['arrowleft','arrowright','a','d','space'].includes(key)){
    e.preventDefault();
    // A held start key must be released before it can fire.
    if(!e.repeat)keys.current.add(key);
   }
  };
  const up=(e:KeyboardEvent)=>{keys.current.delete(gameKey(e));};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',pause);document.addEventListener('visibilitychange',pause);
  let raf=0,previousTime=0,paintTime=0;
  const animate=(now:number)=>{
   const dt=Math.min((now-(previousTime||now))/1000,.033);previousTime=now;
   if((modeRef.current==='playing'&&tutorial.current<0)||modeRef.current==='dead'){
    const active=(...values:string[])=>values.some(k=>keys.current.has(k)||touch.current.has(k));
    const km=Number(active('arrowright','d'))-Number(active('arrowleft','a'));
    input.current={move:km!==0?km:touchMove.current,jump:false,fire:active('space','fire'),drop:false};
    stepGame(game.current,input.current,dt);
    for(const event of game.current.events)audio?.cue(event);
    if(game.current.dead&&modeRef.current!=='dead'){
      setStatus('dead');const score=game.current.score;
      try{const high=Math.max(score,Number(localStorage.getItem('lucky-arcade-best'))||0);localStorage.setItem('lucky-arcade-best',String(high));setBest(high);}catch{setBest(v=>Math.max(v,score));}
    }
    if(now-paintTime>30){setView({...game.current});paintTime=now;}
   }
   raf=requestAnimationFrame(animate);
  };
  raf=requestAnimationFrame(animate);
  return()=>{cancelAnimationFrame(raf);cancelAnimationFrame(readBest);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',pause);document.body.style.overflow=scroll;try{localStorage.setItem('lucky-arcade-best',String(Math.max(game.current.score,Number(localStorage.getItem('lucky-arcade-best'))||0)));}catch{}if(audio){audio.configure({arcade:false,paused:false});}previous?.focus({preventScroll:true});};
 },[audio,setStatus,resetSlider,acknowledge]);
 // Keep focus inside the game while it is open, and make Space belong to the arena after Start.
 const focusArena=()=>requestAnimationFrame(()=>document.getElementById('task-arena')?.focus({preventScroll:true}));
 const frame=view.dead?12+Math.min(5,Math.floor(view.deathTime/.15)):view.time-view.player.shotAt<.25?8+Math.min(3,Math.floor((view.time-view.player.shotAt)/.065)):view.time-view.player.celebrateAt<.52?20+Math.min(3,Math.floor((view.time-view.player.celebrateAt)/.13)):Math.floor(view.time/.14)%8;
 const manager=view.manager;
 const managerFrame=manager?manager.leaving?(manager.hp===0?6:7):manager.hit>0?5:manager.nextThrow-view.time<.25?3:manager.nextThrow-view.time<.55?2:manager.nextThrow-view.time<.9?1:Math.floor(manager.age*2)%5===4?4:0:0;
 const styleAt=(x:number,y:number)=>({left:`${x/10}%`,top:`${y/6.2}%`});
 const touchControl=(id:string,label:string,symbol:string,className='')=><button key={id} className={className} aria-label={label} onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);touch.current.add(id);}} onPointerUp={()=>touch.current.delete(id)} onPointerCancel={()=>touch.current.delete(id)} onLostPointerCapture={()=>touch.current.delete(id)}><span aria-hidden="true">{symbol}</span></button>;
 return createPortal(<div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Ship it task arcade" onKeyDown={e=>{if(e.key!=='Tab')return;const nodes=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled):not([inert] *),[tabindex="0"]:not([inert] *)'));const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}>
  <header className={styles.header} aria-label="Arcade HUD" inert={panelOpen} aria-hidden={panelOpen}>
   <button className={styles.exitControl} onClick={onExit} aria-label="Back to portfolio" title="Back to portfolio"><ArrowLeft size={20} aria-hidden="true"/></button>
   <div className={styles.gameTitle}><span className={styles.titleMark} aria-hidden="true">{`{ }`}</span><div><strong>SHIP IT<span>!</span></strong><small>SURVIVE THE BACKLOG</small></div></div>
   <div className={styles.scores}><span><small>SCORE</small><b>{view.score.toLocaleString('en-US')}</b></span><span><small>BEST</small><b>{Math.max(best,view.score).toLocaleString('en-US')}</b></span><span><small>COINS</small><b>{view.coins}</b></span><span className={styles.levelStat}><small>LEVEL</small><b>{view.level}</b><i aria-hidden="true">{Array.from({length:10},(_,i)=><em key={i} className={i<view.level?styles.levelFilled:''}/>)}</i></span></div>
   <button className={styles.pauseControl} aria-label="Game menu" title="Pause game (Esc)" onClick={()=>setStatus('paused')} disabled={mode==='dead'}>
    <Pause size={17} fill="currentColor" aria-hidden="true"/>
   </button>
  </header>
  <div className={styles.gameLayout} inert={panelOpen}>
    <div className={styles.boardShell}>
     <div className={styles.pressureHud} data-pressure={view.pressure >= 70 ? "critical" : view.pressure >= 35 ? "rising" : "steady"}><label title="Occupied task slots across Backlog, This week and Today, including incoming tasks.">BACKLOG PRESSURE <b>{Math.round(view.pressure)}%</b><meter min={0} max={100} low={35} high={70} optimum={0} value={view.pressure}/></label>{view.combo>1&&<span>×{view.combo} COLUMN COMBO</span>}</div>
     <div className={styles.columns}>{names.map((name,i)=><div key={name}><span className={styles.dot} style={{background:['#e0bc91','#c9b5ed','#b6c5fb','#8fd9ad'][i]}}/>{name}<small>{i===3?view.completed:view.tasks.filter(t=>t.lane===i).length}</small></div>)}</div>
     <div id="task-arena" tabIndex={0} className={`${styles.arena} ${mode==='dead'?styles.dead:''}`} data-mode={mode} data-score={view.score} style={{aspectRatio:`${ARENA.width}/${ARENA.height}`}} aria-label="Game area. Left/right or A/D to move, Space to fire code at tasks.">
       <div className={styles.laneLines}/>
       {view.deadline&&<div className={styles.deadlineMarker} style={{left:`${view.deadline.x/10}%`}} aria-label="Manager deadline attack: move away"><span>{view.time<view.deadline.releaseAt?'! MOVE !':'↓ DEADLINE'}</span>{view.time>=view.deadline.releaseAt&&<b style={{top:`${view.deadline.y/6.2}%`}}>!</b>}</div>}<div className={styles.floor}/>
       {view.warning&&<div className={styles.warning} style={{left:`${view.warning.lane*25}%`}}>↓ incoming task</div>}
       {view.tasks.map(t=><div key={t.id} aria-label={`${t.title}, ${t.total-t.left} of ${t.total} subtasks done${(t.settled||t.overdue) ? ", overdue" : ""}`} className={`${styles.task} ${(t.settled||t.overdue)?styles.overdue:''} ${t.flash>0?styles.hit:''} ${(t.collapseAt??0)>view.time?styles.unstable:''}`} style={{...styleAt(t.x,t.y),width:`${t.w/10}%`,height:`${t.h/6.2}%`}}><div className={styles.taskTitle}><i>{t.left===0?'·':''}</i><span>{t.title}</span></div><div className={styles.taskMeta}><span>{(t.settled||t.overdue)?'Overdue':t.left===0?'One more hit!':'In progress'}</span><span>{t.total-t.left}/{t.total}</span></div><div className={styles.subtasks}>{Array.from({length:t.total},(_,i)=><b key={i} className={i<t.total-t.left?styles.checked:''}>{i<t.total-t.left?'✓':'·'}</b>)}</div></div>)}
       {manager&&<div className={styles.manager} style={{...styleAt(manager.x,manager.y),opacity:manager.leaving?Math.max(0,1-manager.leaving/.8):1}} aria-label={`Recurring manager, ${manager.hp} hits remaining`}><span className={styles.managerSprite} style={{backgroundPosition:`${managerFrame%4/3*100}% ${Math.floor(managerFrame/4)*100}%`}}/><span className={styles.managerCaption}>{manager.leaving?(manager.hp===0?'Meeting cancelled! +100':'Back in a minute…'):manager.nextThrow-view.time<.9?'One quick task…':'Recurring manager'}<small>{'●'.repeat(manager.hp)}{'○'.repeat(manager.maxHp-manager.hp)}</small></span></div>}
       {view.shots.map(s=><span key={s.id} className={styles.shot} style={styleAt(s.x,s.y)}>{'{ }'}</span>)}
       {view.rewards.map(r=>{const t=Math.min(1,r.age/.45),x=r.fromX+(r.x-r.fromX)*t,y=r.fromY+(r.y-r.fromY)*t;return <span key={r.id} className={styles.coin} style={styleAt(x,y)} aria-label="Gold coin, collect for 25 points"/>;})}
       {view.particles.map((p,i)=><i key={i} className={styles.particle} style={{...styleAt(p.x,p.y),background:p.color,opacity:Math.min(1,p.life*2)}}/>)}
       <div className={styles.player} style={{...styleAt(view.player.x,view.player.y),transform:`translate(-50%,-95.8%) scaleX(${view.player.facing})`,backgroundPosition:`${frame%8/7*100}% ${Math.floor(frame/8)/2*100}%`}} aria-label="Lucky coding with a laptop"/>
    {mode==='playing'&&tip>=0&&<aside className={styles.tutorialDialogue} aria-label="Play tip"><div className={styles.tutorialPortrait} aria-hidden="true"/><div className={styles.tutorialWords}><span>LUCKY <small>· CONTROLS</small></span><p key={tip}><span className={styles.desktopTip}>{renderTip(controls)}</span><span className={styles.mobileTip}>{renderTip(mobileControls)}</span></p><button onClick={()=>{acknowledge();}}>Got it ▸</button></div><button className={styles.tutorialClose} aria-label="Dismiss play tip" onClick={()=>{acknowledge();}}>×</button></aside>}
       {mode==='dead'&&view.deathTime<.8&&<div className={styles.impactWord}>STACK OVERFLOW.</div>}
     </div>
    </div>

  </div>
  <div className={styles.touchControls} aria-label="Touch controls" inert={panelOpen}>
   <div ref={sliderRef} className={styles.moveSlider} role="slider" tabIndex={-1} aria-label="Slide to move left or right" aria-valuemin={-1} aria-valuemax={1} aria-valuenow={Number(moveVal.toFixed(2))} onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}slidePointer.current=e.pointerId;applySlide(e.clientX);}} onPointerMove={e=>{if(slidePointer.current===e.pointerId)applySlide(e.clientX);}} onPointerUp={e=>{if(slidePointer.current===e.pointerId)resetSlider();}} onPointerCancel={resetSlider} onLostPointerCapture={resetSlider}>
    <span className={styles.sliderHint} data-side="l" aria-hidden="true">◀</span>
    <span className={styles.sliderHint} data-side="r" aria-hidden="true">▶</span>
    <span className={`${styles.sliderThumb} ${moveVal!==0?styles.sliderThumbActive:''}`} style={{left:`${50+moveVal*38}%`}} aria-hidden="true"><i/><i/></span>
   </div>
   <div className={styles.actionCluster}>{touchControl('fire','Send code','{ }',styles.fireBtn)}</div>
  </div>

  {panelOpen&&<div className={styles.scrim}><section className={`${styles.gamePanel} ${ended?styles.defeatPanel:''}`} aria-label={ended?'Run complete':'Game paused'}>
   <div className={styles.panelScene} aria-hidden="true">
    <div className={styles.sceneFloor}/>
    {ended&&<><span className={styles.fallenTask}>TASK</span><span className={styles.ghost}>✧</span></>}
    <div className={`${styles.sceneBoy} ${ended?styles.sceneDefeat:styles.sceneIdle}`}/>
   </div>
   <div className={styles.panelContent}>
    <span className={styles.panelEyebrow}>{ended?'Run ended':'Run on hold'}</span>
    <h2>{ended?'Too much on your plate.':'Paused.'}</h2>
    {ended&&<p>{view.deathReason==='pressure'
     ?'Backlog pressure hit 100%. Clear tasks across lanes to make room.'
     :'A falling task ended the run. Watch the lane warnings and move early.'}</p>}
    <dl className={styles.runStats}>
     <div><dt>Score</dt><dd>{view.score.toLocaleString('en-US')}</dd></div>
     <div><dt>Shipped</dt><dd>{view.completed.toLocaleString('en-US')}</dd></div>
     <div><dt>Best</dt><dd>{Math.max(best,view.score).toLocaleString('en-US')}</dd></div>
    </dl>
    <button type="button" className={styles.primaryAction} ref={panelPrimary}
     onClick={()=>{if(ended)begin();else setStatus('playing');focusArena();}}>
     {ended?<RotateCcw size={18} aria-hidden="true"/>:<Play size={16} fill="currentColor" aria-hidden="true"/>}
     {ended?'Play again':'Resume'}
    </button>
    <div className={styles.panelActions}>
     <button type="button" onClick={onExit} aria-label="Back to portfolio">
      <ArrowLeft size={16} aria-hidden="true"/> Portfolio
     </button>
     {!ended&&<div className={styles.iconControls} role="group" aria-label="Game settings">
      <button type="button" aria-pressed={sound} onClick={()=>toggle('sound')} aria-label={sound?'Sound on':'Sound off'} title={sound?'Mute sound':'Enable sound'}>
       {sound?<Volume2 size={18} aria-hidden="true"/>:<VolumeX size={18} aria-hidden="true"/>}
      </button>
      <button type="button" className={styles.musicToggle} aria-pressed={music} onClick={()=>toggle('music')} aria-label={music?'Music on':'Music off'} title={music?'Mute music':'Enable music'}>
       <Music size={17} aria-hidden="true"/>
      </button>
      <button type="button" onClick={()=>{tutorial.current=0;setTip(0);setStatus('playing');focusArena();}} aria-label="Replay guide" title="Replay guide">
       <BookOpen size={17} aria-hidden="true"/>
      </button>
      <button type="button" aria-expanded={showHelp} onClick={()=>setShowHelp(v=>!v)} aria-label="Controls help" title="Controls help">
       <HelpCircle size={17} aria-hidden="true"/>
      </button>
     </div>}
    </div>
    {!ended&&showHelp&&<div className={styles.controlsHelp}>
     <div className={styles.helpDesktop}><span>{renderTip('← →')} / {renderTip('A D')} move</span><span>{renderTip('Space')} fire code</span></div>
     <div className={styles.helpMobile}><span>drag slider — move</span><span>hold {renderTip('{ }')} fire code</span></div>
    </div>}
   </div>
  </section></div>}


 </div>,document.body);
}
