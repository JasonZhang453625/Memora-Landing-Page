import { useState } from 'react'
import { FileText, Globe } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import { AppScreen, type Page } from './AppScreen'
import { Share } from './Shots'
import { plan, preference, questions, sources, type Memory } from './story'

const chatPages = ['chat', 'gear', 'draw'] as const
const history = ['chat', 'preference', 'gear', 'draw', 'edit'] as const
const historyLabels = ['灯塔日落拍摄计划','我的拍摄习惯','总结拍摄备忘','海浪速写练习','改写拍摄备忘']
const details = ['summary-a', 'summary-b', 'summary-c', 'summary-d'] as const
export type View = Page | 'web' | 'original' | 'note' | 'article' | 'choose'

export function hint(view: View) {
  switch (view) {
    case 'article': return '点 X 帖子下方最右侧的分享图标。'
    case 'choose': return '在分享菜单里选择「记忆海」。'
    case 'composed': return '点发送按钮，查看示例回答。'
    case 'original': return '点帖子左上角的箭头返回记忆详情。'
    case 'save': return '在「保存到记忆海」里点保存，查看总结。'
    case 'library': case 'x': case 'web': case 'local': return '搜一搜「灯塔」，或点「添加」试写笔记。'
    case 'edit': case 'compare': return '查看修改前后对比，再决定是否确认。'
    case 'done': return '点「打开笔记」查看改写后的拍摄备忘。'
    case 'settings': return '这是设置页预览，点底部导航返回。'
    case 'about': return '在「关于我」里查看已记住的拍摄习惯。'
    case 'add': return '写下笔记，点「保存记忆」试试。'
    case 'history': return '点选一段对话，看看当时的回答。'
    case 'summary-a': return '点 x.com 查看刚才分享的示例原帖。'
    case 'preference': return '点「关于我」查看偏好，再换个对话试试。'
    case 'summary-c': return '点「总结笔记」，让 AI 提炼行前清单。'
    case 'gear': return '看看总结，再点「改写笔记」核对改动。'
    case 'chat': case 'draw': return '点回答里的引用，或在输入栏换个问题。'
    default: return '点左上角返回，继续体验其他功能。'
  }
}

export function nextChat(view: View) {
  return chatPages[(chatPages.findIndex(v => v === view) + 1) % chatPages.length]
}

// Hit targets use Flutter logical pixels, independent of the frame's CSS size.
function box(x: number, y: number, w: number, h: number) {
  return { left: x/390*100+'%', top: y/8+'%', width: w/390*100+'%', height: h/8+'%' }
}
function hit(label: string, x: number, y: number, w: number, h: number, onClick: () => void) {
  return <button key={label} type="button" className="phone-action" style={box(x,y,w,h)}
    aria-label={label} title={label} onClick={onClick} />
}

export default function Experience({view, navigate, notes, save, changed, confirm}: {
  view: View; navigate: (v: View) => void; notes: Memory[]; save: (text: string) => void
  changed: boolean; confirm: (saved: boolean) => void
}) {
  const [previous, setPrevious] = useState<View>('chat')
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [selected, setSelected] = useState<Memory>()
  const [remark, setRemark] = useState('')

  function open(page: View) {
    setPrevious(view)
    navigate(page)
  }
  function read(index: number) {
    open(index === 2 && changed ? 'updated' : details[index])
  }
  function back(to: View = previous) {
    return hit('返回',0,32,64,66,()=>navigate(to))
  }
  function dock(active: 'chat' | 'library' | 'settings') {
    return <div role="group" aria-label="底部导航">
      {(['chat','library','settings'] as const).map((v, i) =>
        <button type="button" className="phone-action" key={v} style={box(14+i*121,709,119,72)}
          aria-label={['回忆','记忆','设置'][i]} aria-pressed={active===v}
          onClick={()=>{setSearch('');navigate(v)}} />)}
    </div>
  }

  if (view === 'original' || view === 'article' || view === 'choose') {
    return <Share onBack={()=>navigate(view==='original'?'summary-a':'chat')} choose={view === 'choose'} onShare={()=>navigate(view==='choose'?'article':'choose')}
      onPick={()=>{setDraft(remark);navigate('save')}} />
  }
  if (view === 'add' || view === 'save') {
    const adding = view === 'add'
    const cancel = () => { setDraft(''); navigate(adding ? 'library' : 'chat') }
    function submit() {
      if (adding) {
        if (!draft.trim()) return
        save(draft.trim())
        setSearch('')
        navigate('library')
      } else {
        setRemark(draft.trim())
        setPrevious('library')
        navigate('summary-a')
      }
      setDraft('')
    }
    return <>
      <AppScreen name={view} alt={adding ? '添加记忆' : '保存到记忆海，AI 自动总结分享的内容。'} />
      {adding ? hit('返回',0,35,72,70,cancel) : hit('取消',18,718,173,67,cancel)}
      <textarea key={view} aria-label="笔记内容" placeholder=" " maxLength={120} className="phone-editor"
        style={adding ? box(32,202,326,161) : box(32,644,326,54)}
        value={draft} onChange={e=>setDraft(e.target.value)} />
      {adding ? hit('保存记忆',13,702,364,66,submit) : hit('保存',195,718,178,67,submit)}
    </>
  }

  if (view === 'library' || view === 'local' || view === 'web' || view === 'x') {
    const query = search.trim().toLowerCase()
    const filtered = sources.map((item,i) => ({item,i})).filter(({i}) =>
      view === 'library' || (view === 'x' ? i === 0 : view === 'local' && i !== 0))
    const matchesNotes = view === 'library' || view === 'local'
    const results = [...(matchesNotes ? notes.map(item=>({item,i:-1})) : []), ...filtered]
      .filter(({item,i}) => [item.title,item.text, i===0 ? remark : '', i===2 && changed ? plan : '']
        .some(s=>s.toLowerCase().includes(query)))
    const dynamic = !!search || view==='web' || (matchesNotes && notes.length>0)
    const start = view === 'library' && !search ? 234 : 152
    return <>
      <AppScreen name={view === 'web' ? 'library' : view} alt="记忆列表" />
      <input type="search" className="phone-search" aria-label="搜索记忆" placeholder=" " style={box(117,44,243,40)}
        value={search} onChange={e=>setSearch(e.target.value)} />
      {hit('全部',12,90,78,52,()=>{setSearch('');navigate('library')})}
      {hit('Web',91,90,80,52,()=>navigate('web'))}
      {hit('Local',172,90,87,52,()=>navigate('local'))}
      {hit('X',260,90,66,52,()=>navigate('x'))}
      {view==='library' && !search && hit('关于我',15,154,360,78,()=>open('about'))}
      {dynamic ? <div className="phone-results" style={{top:start/8+'%'}}>
        {results.map(({item,i},k) =>
          <button type="button" key={k} onClick={()=>{
            if(i>=0) read(i)
            else { setSelected(item); open('note') }
          }}>
            {i===0 ? <Globe /> : <FileText />}<span>{item.title}<small>{i<0?'刚刚':item.kind}</small></span>
          </button>)}
        {!results.length && <p>没有匹配的记忆</p>}
      </div> : filtered.map(({item,i},k)=>hit(item.title,16,start+72*k,358,70,()=>read(i)))}
      {hit('添加',277,627,104,73,()=>{setDraft('');navigate('add')})}
      {dock('library')}
    </>
  }

  if (view==='note') {
    return <>
      <AppScreen name="summary-b" />
      {back()}
      <div className="phone-copy"><h3>{selected?.title}</h3><p>{selected?.text}</p></div>
    </>
  }
  if (view==='about' || view==='updated' || details.some(v=>v===view)) {
    const detail = details.findIndex(v=>v===view)
    return <>
      <AppScreen name={view} alt={view==='about' ? preference : view==='updated' ? plan : sources[detail].text} />
      {back()}
      {view==='summary-a' && <>
        {hit('打开原文',16,130,188,46,()=>navigate('original'))}
        {hit('添加笔记',16,174,135,48,()=>{setDraft(remark);navigate('save')})}
        {remark && <div className="share-remark">笔记 · {remark}</div>}
      </>}
    </>
  }
  if (view==='settings') return <><AppScreen name={view} alt="设置预览" />{dock('settings')}</>
  if (view==='history') return <>
    <AppScreen name="history" alt="对话历史" />
    {history.map((target,i)=>hit(historyLabels[i],8,102+i*50,314,49,()=>navigate(target==='edit' && changed ? 'done' : target)))}
    {hit('关闭',276,38,60,62,()=>navigate('chat'))}
    {hit('新建对话',12,646,134,58,()=>navigate('composed'))}
    {dock('chat')}
  </>

  const index = chatPages.findIndex(v=>v===view)
  const example = questions[index]
  const expanded = view === 'compare'
  const chipOrigin = [[14,377],[72,347],[14,241]][index]
  return <>
    <AppScreen name={view} alt={example ? example.question+' '+example.answer : hint(view)} />
    {hit('对话历史',7,36,69,66,()=>navigate('history'))}
    {example?.refs.map((id,i)=>hit(sources[id].title,chipOrigin[0]+118*i,chipOrigin[1],117,52,()=>read(id)))}
    {(view==='edit' || expanded) && <>
      {hit(expanded?'收起对比':'查看完整对比',28,415,163,49,()=>navigate(expanded?'edit':'compare'))}
      {hit('拒绝',170,475,78,49,()=>navigate('chat'))}
      {hit('确认修改',250,475,110,49,()=>{confirm(true);navigate('done')})}
    </>}
    {view==='done' && <>
      {hit('撤销',194,347,78,52,()=>{confirm(false);navigate('chat')})}
      {hit('打开笔记',275,347,91,52,()=>open('updated'))}
    </>}
    {hit(view==='composed'?'发送示例问题':'换个问题',67,639,313,70,()=>navigate(nextChat(view)))}
    {dock('chat')}
  </>
}

export function DemoTools({view,navigate,changed}: {view: View; navigate: (v: View)=>void; changed:boolean}) {
  const button = (label: string, target: View) =>
    <GlassButton material="tinted" className="bg-white text-neutral-950" onClick={()=>navigate(target)}>{label}</GlassButton>
  const home = view === 'chat' || view === 'draw'
  return <div className="demo-tools">
    {home ? <>
      {button('X 帖子','article')}
      {button('整理笔记',changed?'updated':'summary-c')}
      {button('个人记忆','preference')}
    </> : <>
      {view==='summary-c' && button('总结笔记','gear')}
      {view==='gear' && button(changed?'查看清单':'改写笔记',changed?'done':'edit')}
      {view==='preference' && button('关于我','about')}
      {(view==='about' || view==='preference') && button('新对话提问','composed')}
      {button('返回回忆','chat')}
    </>}
  </div>
}
