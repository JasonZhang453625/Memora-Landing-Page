import { useEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, ChevronRight, FileText, Globe, MessageCircle, Plus, RefreshCw, Sparkles } from 'lucide-react'
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'
import { GlassButton, GlassCard, GlassSwap } from '@/components/liquid-glass'
import { GlassDialog, GlassDialogTrigger, GlassDialogContent, GlassDialogTitle, GlassDialogDescription, GlassDialogFooter, GlassDialogClose } from '@/components/liquid-glass/glass-dialog'
import { GlassPopover, GlassPopoverTrigger, GlassPopoverContent, GlassPopoverTitle, GlassPopoverDescription, GlassPopoverClose } from '@/components/liquid-glass/glass-popover'
import { GlassSearch } from '@/components/liquid-glass/glass-search'
import { GlassInput } from '@/components/liquid-glass/glass-input'

type Memory = { title: string; text: string; image: number; kind: string }
const memories: Memory[] = [
  { title: '海边徒步攻略', kind: '网页', image: 0, text: '从渔港沿着海岸步道向北，走约 15 分钟能看到红顶白塔。继续沿着石阶上坡，山顶有一片能看到整个海湾的草地。' },
  { title: '日落拍摄笔记', kind: '笔记', image: 2, text: '上次在灯塔旁的草坡等日落，傍晚六点左右的光最柔和。下次提前半小时到，留点时间找角度，拍一张帆船经过灯塔的照片。' },
  { title: '出发前的清单', kind: '笔记', image: 1, text: '带上相机、备用电池和一块擦镜布。拍日落时记得带小三脚架。海边风大，包里放一件薄外套。' },
  { title: '海浪速写练习', kind: '网页', image: 3, text: '先用长线勾出浪的走向，再用短线画浪尖，给白色泡沫留出空白。远处的浪只要几笔就够了。' },
]
const examples = [
  { question: '上次收藏的那个看日落的地方在哪？', answer: '在红顶白塔旁的草坡上。从渔港沿海岸步道向北走约 15 分钟就能到灯塔。你在笔记里写道，傍晚六点左右的光最柔和。', sources: [0, 1] },
  { question: '去海边拍日落，记得带什么？', answer: '相机、备用电池、擦镜布，还有小三脚架。海边风大，别忘了薄外套。你还打算提前半小时到，等一艘帆船入镜。', sources: [2, 1] },
  { question: '之前看的教程里，海浪怎么画？', answer: '先用长线画出海浪的走向，再用短线勾出浪尖。把白色泡沫的地方留白，远处的浪只画几笔就好。', sources: [3] },
]

function Thumb({ image }: { image: number }) {
  return <span aria-hidden="true" className="thumb" style={{backgroundPosition: (image % 2 * 100) + '% ' + (image > 1 ? 100 : 0) + '%'}} />
}

function Citation({ memory }: { memory: Memory }) {
  return <GlassPopover>
    <GlassPopoverTrigger className="!pl-2 !pr-3 !text-sm">
      <Thumb image={memory.image} />{memory.title}<ArrowUpRight />
    </GlassPopoverTrigger>
    <GlassPopoverContent>
      <GlassPopoverTitle>{memory.title}</GlassPopoverTitle>
      <GlassPopoverDescription>{memory.text}</GlassPopoverDescription>
      <GlassPopoverClose className="mt-3 w-full">返回回答</GlassPopoverClose>
    </GlassPopoverContent>
  </GlassPopover>
}

function Recall() {
  const [index, setIndex] = useState(0)
  const example = examples[index]
  return <div className="conversation">
    <div className="dialogue" aria-live="polite" aria-atomic="true">
      <GlassCard tint={0.8} blur={7} className="question rounded-full px-5 py-3">
        <GlassSwap>{example.question}</GlassSwap>
      </GlassCard>
      <GlassCard tint={0.81} blur={10} className="answer rounded-[26px]">
        <div className="signature"><Sparkles aria-hidden="true" fill="currentColor" />Memora
          <small>引用了 {example.sources.length} 条记忆</small>
        </div>
        <p><GlassSwap>{example.answer}</GlassSwap></p>
        <div className="citations">{example.sources.map(id => <Citation key={id} memory={memories[id]} />)}</div>
      </GlassCard>
    </div>
    <GlassButton icon={<RefreshCw />} iconPosition="start" tint={0.82} onClick={() => setIndex((index + 1) % examples.length)}>换个问题</GlassButton>
  </div>
}

function AddNote({ save }: {save: (text: string) => void}) {
  const [text, setText] = useState('')
  return <GlassDialog onOpenChange={open => { if (open) setText('') }}>
    <GlassDialogTrigger icon={<Plus />} iconPosition="start" size="lg" tint={0.88}>添加</GlassDialogTrigger>
    <GlassDialogContent>
      <form method="dialog" className="flex flex-col gap-4" onSubmit={event => {
        if (!text.trim()) return event.preventDefault()
        save(text.trim())
      }}>
        <GlassDialogTitle>记下一个想法</GlassDialogTitle>
        <GlassDialogDescription>仅保留在当前演示中，刷新后清空。</GlassDialogDescription>
        <GlassInput aria-label="笔记内容" value={text} onValueChange={setText} required maxLength={120} placeholder="下次去海边，记得……" clearLabel="清空" />
        <GlassDialogFooter>
          <GlassDialogClose type="button">取消</GlassDialogClose>
          <GlassDialogClose variant="solid" type="submit" disabled={!text.trim()}>保存</GlassDialogClose>
        </GlassDialogFooter>
      </form>
    </GlassDialogContent>
  </GlassDialog>
}

function Library({ items, save }: { items: Memory[]; save: (text: string) => void }) {
  const [selected, select] = useState<Memory | null>(null)
  const layers = ['网页', '笔记'].map(kind => ({
    value: kind, label: kind, icon: kind === '网页' ? <Globe /> : <FileText />,
    items: items.flatMap((item, i) => item.kind === kind
      ? [{ value: String(i), label: item.title, keywords: [item.text] }] : []),
  }))
  return <div className="library">
    <div className="library-tools">
      <GlassSearch className="w-full" label="搜索记忆" placeholder="搜索记忆" empty="没有匹配的记忆" layers={layers}
        onAction={item => select(items[Number(item.value)])} />
      <AddNote save={save} />
    </div>
    <div className="library-list">
      {items.map((item, i) =>
        <GlassButton key={items.length - i} size="lg" className="w-full" tint={0.87} onClick={() => select(item)}>
          <span className="memory-row"><Thumb image={item.image} /><strong>{item.title}</strong><small>{item.kind}</small><ChevronRight /></span>
        </GlassButton>
      )}
    </div>
    <GlassDialog open={!!selected} onOpenChange={open => { if (!open) select(null) }}>
      <GlassDialogContent>
        <GlassDialogTitle>{selected && memories.includes(selected) ? selected.title : '我的笔记'}</GlassDialogTitle>
        <GlassDialogDescription className="break-all">{selected?.text}</GlassDialogDescription>
        <GlassDialogFooter><GlassDialogClose>返回记忆库</GlassDialogClose></GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  </div>
}

const tabs = [
  { value: 'chat', label: '回忆', icon: <MessageCircle /> },
  { value: 'library', label: '记忆库', icon: <BookOpen /> },
] as const

export default function Demo() {
  const [tab, setTab] = useState<'chat' | 'library'>('chat')
  const [items, setItems] = useState(memories)
  useEffect(() => {
    function followHash() {
      if (location.hash === '#library' || location.hash === '#chat') {
        setTab(location.hash === '#library' ? 'library' : 'chat')
        document.getElementById('demo')?.scrollIntoView()
      }
    }
    followHash()
    window.addEventListener('hashchange', followHash)
    return () => window.removeEventListener('hashchange', followHash)
  }, [])
  function save(text: string) {
    setItems(prev => [{title: text, text, kind: '笔记', image: 3}, ...prev])
  }
  return <section className="frame" id="demo" aria-label="记忆海互动演示">
    <picture><source media="(max-width: 780px)" srcSet="/images/coast-mobile.webp" /><img className="coast" alt="" fetchPriority="high" width="1920" height="819" src="/images/coast.webp" /></picture>
    <div className="preview">
      {tab === 'chat' ? <Recall /> : <Library items={items} save={save} />}
      <GlassCard className="rounded-full p-1">
        <SegmentedControl aria-label="体验记忆海" value={tab} onValueChange={next => next && setTab(next)}
          className="flex gap-1">
          {tabs.map(({value, label, icon}) =>
            <SegmentedControlItem key={value} value={value}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold text-neutral-600 aria-checked:bg-white aria-checked:text-neutral-950 focus-visible:ring-2 focus-visible:ring-blue-500 [&_svg]:size-4">
              {icon}{label}
            </SegmentedControlItem>
          )}
        </SegmentedControl>
      </GlassCard>
    </div>
    <small className="caption">示例体验</small>
  </section>
}
