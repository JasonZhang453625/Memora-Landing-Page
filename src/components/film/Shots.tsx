import { ArrowLeft, BatteryFull, Bookmark, Heart, MessageCircle, Repeat2, Share2, Signal, Wifi } from 'lucide-react'
import { article } from './story'
import { AppScreen } from './AppScreen'

export function StatusBar() {
  return <div className="phone-status" aria-hidden="true">
    <strong>17:15</strong><i /><span><Signal fill="currentColor" /><Wifi /><BatteryFull /></span>
  </div>
}

export function Mark() {
  return <img className="memora-mark" src="/images/ocean/wave.webp" alt="" />
}

export function Cover() {
  return <img className="film-photo" src="/images/lighthouse.webp" alt="" />
}

// Example X post and system share menu. App views are rendered from the
// release widgets. The original post never leaves this offline demo.
export function Share({ choose, onShare, onPick, onBack }: {
  choose?: boolean; onShare?: () => void; onPick?: () => void; onBack?: () => void
} = {}) {
  const film = choose === undefined
  return <div className="post-shot">
    <div className="post-header">
      <button type="button" aria-label="返回" onClick={choose ? onShare : onBack}><ArrowLeft /></button>
      <strong>帖子</strong><span>示例</span>
    </div>
    <div className="post-author">
      <Cover />
      <div><b>海岸手记</b><small>@memora_example</small></div>
      <svg viewBox="0 0 24 24" role="img" aria-label="X" fill="currentColor">
        <path d="M18.9 2H22l-7.2 8.25L23.3 22h-6.7l-5.25-6.87L5.3 22H2.2l7.68-8.77L1.7 2h6.88l4.75 6.28L18.9 2Zm-1.14 18h1.84L7.6 3.9H5.64Z" />
      </svg>
    </div>
    <p>{article}</p>
    <Cover />
    <div className="post-meta">下午 4:36 · 周五</div>
    <div className="post-actions">
      <MessageCircle /><Repeat2 /><Heart /><Bookmark />
      <button className={film ? 'tap share-pulse' : ''} type="button" aria-label="分享帖子" onClick={onShare}><Share2 /></button>
    </div>
    <div className="post-reply">发布你的回复</div>
    {(film || choose) && <div className="share-overlay">
      <button type="button" className="share-scrim" aria-label="取消分享" onClick={onShare} />
      <div className="share-tray">
        <i className="drag-handle" />
        <div className="link-snippet"><Cover /><div>海岸手记在 X 上的帖子<small>x.com/memora_example/…</small></div></div>
        <div className="share-targets">
          <button type="button" onClick={onPick} className={film ? 'tap target-pulse' : ''}><span><Mark /></span>记忆海</button>
          <div><span><MessageCircle /></span>消息</div>
          <div><span><Bookmark /></span>收藏</div>
        </div>
      </div>
    </div>}
    {film && <>
      <AppScreen name="save" className="save-sheet" />
      <i className="tap screen-tap save-pulse" />
    </>}
  </div>
}

function SavedPost() {
  return <div>
    <AppScreen name="library" />
    <i className="tap screen-tap article-pulse" />
    <AppScreen name="summary-a" className="detail-in" />
  </div>
}

function SummarizeNote() {
  return <div className="note-shot">
    <AppScreen name="summary-c" />
    <AppScreen name="asknote" className="ask-in" />
    <AppScreen name="gear" className="reply-in" />
  </div>
}


function Preference() {
  return <div className="preference-shot">
    <AppScreen name="askpref" />
    <AppScreen name="preference" className="reply-in" />
    <AppScreen name="about" className="profile-in" />
  </div>
}

function Connect() {
  return <div className="connect-shot">
    <AppScreen name="composed" />
    <i className="tap screen-tap send-pulse" />
    <AppScreen name="question" className="question-in" />
    <AppScreen name="chat" className="reply-in" />
  </div>
}

function Edit() {
  return <div className="edit-shot">
    <AppScreen name="edit" />
    <i className="tap screen-tap confirm-pulse" />
    <AppScreen name="done" className="done-in" />
    <i className="tap screen-tap open-note-pulse" />
    <AppScreen name="updated" className="note-in" />
  </div>
}
export const shots = [Share, SavedPost, SummarizeNote, Edit, Preference, Connect]


// Lines enter from three directions as the assistant brings the sources together.
export function MemoryLight() {
  return <svg className="memory-light" viewBox="0 0 800 800" aria-hidden="true">
    <g fill="none">
      {Array.from({length: 22}, (_, i) => (
        <ellipse key={i} cx="400" cy="400" rx={304+i*3} ry={165+i*5}
          transform={'rotate(' + (-51+i*1.65) + ' 400 400)'}
          stroke={i%3 === 0 ? '#fff' : '#4eb7f3'} strokeWidth={i%6 ? .65 : 1.5}
          pathLength="100" strokeDasharray="14 5 2 17 9 53" strokeDashoffset={i * 1.45} />
      ))}
    </g>
    {Array.from({length: 56}, (_, i) => {
      const a = i * 2.4
      const r = 230 + (i * 137 % 155)
      return <circle key={i} fill={i%3 ? '#ffffff' : '#62bded'} opacity={.25+i%4*.18}
        cx={400+Math.cos(a)*r} cy={400+Math.sin(a)*r} r={.72 + i%5*.32} />
    })}
  </svg>
}
