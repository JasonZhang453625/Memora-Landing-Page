import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import { prepareFilm } from './film/AppScreen'
import Experience, { DemoTools, hint, type View } from './film/Experience'
import { chapters, duration, scenes, type Memory } from './film/story'
import { Mark, MemoryLight, shots, StatusBar } from './film/Shots'

const format = (seconds: number) => '0:' + Math.floor(seconds).toString().padStart(2, '0')
const control = 'bg-white text-neutral-950 w-10 !px-0'


export default function Demo() {
  const stage = useRef<HTMLElement>(null)
  const sound = useRef<HTMLAudioElement>(null)
  const bar = useRef<HTMLInputElement>(null)
  const timer = useRef<HTMLTimeElement>(null)
  const clock = useRef(0)
  const [scene, setScene] = useState(0)
  const [paused, setPaused] = useState(true)
  const [visible, setVisible] = useState(false)
  const [audible, setAudible] = useState(false)
  const [scrubbing, setScrubbing] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [view, setView] = useState<View>('chat')
  const [notes, setNotes] = useState<Memory[]>([])
  const [changed, setChanged] = useState(false)
  const [revision, setRevision] = useState(0)
  const live = scene === scenes.length
  const playing = visible && !paused && !live && !scrubbing
  const shot = scenes[scene]
  const Screen = shots[scene]

  // The seek bar, visual cuts and optional score share one clock. Only a cut
  // rerenders the phone. Scrubbing can also reposition a paused shot.
  const position = useCallback((at: number, seek = false) => {
    const t = clock.current = Math.max(0, Math.min(at, duration))
    const next = t === duration ? scenes.length : scenes.filter(s => s.at <= t).length - 1
    setScene(next)
    if (seek) {
      if (t === duration) setScrubbing(false)
      setRevision(v => v + 1)
    }
    if (bar.current) {
      bar.current.value = String(t)
      bar.current.style.setProperty('--position', t / duration * 100 + '%')
    }
    if (timer.current && timer.current.textContent !== format(t)) {
      timer.current.textContent = format(t)
      bar.current?.setAttribute('aria-valuetext', format(t) + ' / ' + format(duration))
    }
  }, [])

  useEffect(() => {
    const root = stage.current!
    prepareFilm()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const follow = () => {
      const id = location.hash
      if (id === '#library' || id === '#chat') {
        setView(id.slice(1) as View)
        position(duration)
        root.scrollIntoView({block: 'center'})
      } else if (id === '#demo') {
        root.scrollIntoView({block: 'center'})
      }
    }
    if (motion.matches) position(duration)
    else setPaused(false)
    follow()
    let onscreen = false
    const update = () => setVisible(onscreen && !document.hidden)
    const watcher = new IntersectionObserver(([entry]) => {
      const height = Math.min(entry.boundingClientRect.height, window.innerHeight)
      onscreen = entry.intersectionRect.height >= height * .52
      update()
    }, {threshold: Array.from({length: 21}, (_, i) => i / 20)})
    watcher.observe(root)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('hashchange', follow)
    return () => {
      watcher.disconnect()
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('hashchange', follow)
    }
  }, [position])

  useLayoutEffect(() => {
    if (!playing) return
    let frame: number
    const start = performance.now() - clock.current * 1000
    function tick(now: number) {
      position((now - start) / 1000)
      if (clock.current < duration) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, position, revision])

  useLayoutEffect(() => {
    if (!shot) return
    const offset = (clock.current - shot.at) * 1000
    for (const animation of stage.current!.getAnimations({subtree:true})) {
      if (!('animationName' in animation) || !String(animation.animationName).startsWith('film-')) continue
      animation.currentTime = offset
      if (playing && offset < Number(animation.effect?.getComputedTiming().endTime)) animation.play()
      else animation.pause()
    }
  }, [shot, playing, revision])

  useEffect(() => {
    const player = sound.current!
    if (!playing || !audible) {
      player.pause()
      return
    }
    const sync = () => { player.currentTime = clock.current }
    if (player.readyState) sync()
    else player.addEventListener('loadedmetadata', sync, {once: true})
    player.play().catch(error => { if (error.name !== 'AbortError') setAudible(false) })
    return () => {
      player.removeEventListener('loadedmetadata', sync)
      player.pause()
    }
  }, [playing, audible, revision])

  useEffect(() => {
    if (!expanded) return
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !stage.current?.querySelector('[role="dialog"]')) setExpanded(false)
    }
    window.addEventListener('keydown', exit)
    return () => {
      document.body.style.overflow = scroll
      window.removeEventListener('keydown', exit)
    }
  }, [expanded])

  function replay(at = 0) {
    setView('chat')
    position(at, true)
    setPaused(false)
    if (!visible) stage.current?.scrollIntoView({block:'center'})
  }
  function enter() {
    setView((['article','summary-c','preference'] as const)[shot.chapter])
    position(duration, true)
  }
  function save(text: string) {
    setNotes(prev => [{title: text, text, kind: '笔记'}, ...prev])
  }

  return <section id="demo" ref={stage} aria-label="记忆海产品短片与互动演示" data-expanded={expanded}
    className="frame keynote" data-live={live} data-scene={scene}>
    <audio ref={sound} src="/images/undertow.mp3" preload="none" />
    <div className="theater">
      <div className="stage-light" key={'light'+scene} aria-hidden="true" />
      <div className="presentation">
        <div className="pitch" aria-live="polite">
          <div className="shot-tag"><Mark />{live ? '互动体验' : <>0{shot.chapter+1} / 03 <span>{chapters[shot.chapter].tag}</span></>}</div>
          <h2 key={'title'+scene}>
            <span>{live ? '现在，' : shot.title[0]}</span>
            <span>{live ? '换你试试。' : shot.title[1]}</span>
          </h2>
          <p key={'caption'+scene}>{live ? hint(view) + '\n离线示例，仅演示部分操作。' : shot.text}</p>
          {live ? <DemoTools view={view} navigate={setView} changed={changed} /> :
            <div className="chapter-picker" role="group" aria-label="跳到场景">
              {chapters.map((chapter,i) => <GlassButton size="sm" material="tinted" key={chapter.at}
                className={shot.chapter===i ? 'bg-sky-100 text-sky-900' : 'bg-white text-slate-600'}
                aria-current={shot.chapter===i?'step':undefined} onClick={()=>replay(chapter.at)}>
                {chapter.label}
              </GlassButton>)}
            </div>}
        </div>
        <div className="camera">
          {shot?.chapter === 2 && <MemoryLight key={'orbit'+scene} />}
          <div className="handset" key={scene} aria-hidden={!live}>
            <i className="side-switch" /><i className="side-volume" />
            <div className="display">
              <StatusBar />
              {live ? <Experience {...{view,notes,save,changed}} confirm={setChanged} navigate={setView} />
                : <div className="take" inert><Screen /></div>}
              <i className="gesture" />
            </div>
          </div>
        </div>
      </div>
      <div className="transport" role="group" aria-label="播放控制">
        {live ? <GlassButton material="tinted" className="bg-white text-neutral-950" icon={<RotateCcw />} iconPosition="start" onClick={()=>replay()}>重播短片</GlassButton> :
          <>
            <GlassButton material="tinted" className={control} icon={playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              aria-label={playing ? '暂停' : '播放'} onClick={() => {
                if (!visible) stage.current?.scrollIntoView({block: 'center'})
                setPaused(playing)
              }} />
            <GlassButton material="tinted" className={control} icon={audible ? <Volume2 /> : <VolumeX />}
              aria-label={audible ? '关闭音乐' : '开启音乐'} aria-pressed={audible} onClick={() => setAudible(!audible)} />
            <div className="timeline">
              <input type="range" aria-label="播放进度" min="0" max={duration} step="0.01" defaultValue="0" ref={bar}
                onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setScrubbing(true) }}
                onLostPointerCapture={() => setScrubbing(false)}
                onChange={e => position(e.currentTarget.valueAsNumber, true)}
                onKeyDown={e => {
                  if (['ArrowLeft','ArrowRight'].includes(e.key)) {
                    e.preventDefault()
                    position(clock.current + (e.key === 'ArrowRight' ? 1 : -1), true)
                  }
                }} />
              {chapters.slice(1).map(s => <i key={s.at} style={{left:s.at/duration*100+'%'}} />)}
            </div>
            <span className="timecode"><time ref={timer}>0:00</time> / {format(duration)}</span>
            <GlassButton material="tinted" className="bg-white text-neutral-950 !px-4" icon={<ArrowRight />} onClick={enter}>直接体验</GlassButton>
          </>}
        <GlassButton material="tinted" className={control} icon={expanded ? <Minimize /> : <Maximize />}
          aria-label={expanded ? '退出全屏' : '全屏播放'} onClick={() => setExpanded(!expanded)} />
      </div>
    </div>
  </section>
}
