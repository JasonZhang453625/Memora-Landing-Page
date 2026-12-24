import { useEffect, useState } from 'react'
import { ArrowDownToLine, ArrowUpRight, CirclePlay, Menu } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuTrigger } from '@/components/liquid-glass/glass-menu'
import { GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent } from '@/components/liquid-glass/glass-accordion'
import Demo from './Demo'

const links = [
  ['产品体验', '#demo'], ['使用指南', '#guide'], ['常见问题', '#faq'], ['隐私政策', '/privacy/'],
]

const steps = [
  ['随手收藏', '在分享菜单里选「记忆海」保存网页，或点「添加」写笔记、导入文件。'],
  ['让 AI 帮你整理', '登录后，让 AI 提炼文章要点、推荐标签和文件夹。你可以随时调整分类。'],
  ['用自己的话提问', '同步后，在「回忆」里问起读过的内容。点开答案里的引用，就能回到原文。'],
]

const questions = [
  ['不登录也能用吗？', '可以。你可以在本机保存、阅读和搜索记忆。云同步和 AI 摘要、对话等功能需要登录。'],
  ['记忆会上传到云端吗？', '记忆默认保存在设备上。开启同步后，记忆会同步到账号。使用 AI 功能时，即使关闭了同步，处理任务所需的内容也会发送到后端。'],
  ['忘了标题，怎么找回收藏？', '在「记忆」里试试关键词或标签。如果只记得一个细节，可以到「回忆」里描述它，AI 会从已同步的记忆中查找相关内容。'],
  ['换手机后怎么找回记忆？', '先在旧设备登录并开启云同步，确认同步完成后，再在新设备登录同一账号并开启同步。旧设备的数据请保留到核对完成。'],
  ['支持哪些设备？', '安卓版使用 APK 安装。Windows 预览版面向 Windows 10 和 11 的 x64 电脑，提供安装包和解压后可运行的便携版。'],
]

function Brand() {
  return <a href="#top" className="brand" aria-label="记忆海 Memora 首页">
    <img src="/images/ocean/wave.webp" alt="" width="48" height="48" />Memora
  </a>
}

function Header() {
  return <header id="top" className="frame">
    <Brand />
    <nav aria-label="主导航">{links.map(([label, href]) => <a href={href} key={href}>{label}</a>)}</nav>
    <div className="header-actions">
      <GlassButton asChild material="tinted" className="bg-neutral-100 text-neutral-950" icon={<ArrowUpRight />}>
        <a href="#download">获取记忆海</a>
      </GlassButton>
      <div className="mobile-menu">
        <GlassMenu>
          <GlassMenuTrigger aria-label="打开导航" className="w-12 px-0"><Menu /></GlassMenuTrigger>
          <GlassMenuContent align="end">
            {links.map(([label, href]) => <GlassMenuItem key={href} onSelect={() => location.assign(href)}>{label}</GlassMenuItem>)}
          </GlassMenuContent>
        </GlassMenu>
      </div>
    </div>
  </header>
}

const manifest = 'https://api.memora.wang/downloads/android/latest.json'
const domestic = 'https://api.memora.wang/downloads/android/'
const cdnReleases = 'https://dl.memora.wang/downloads/android/releases/'
const github = 'https://github.com/JasonZhang453625/memora/releases/'
const windowsManifest = '/downloads/windows/latest.json'

type WindowsRelease = {
  version: string
  installer: { size: number }
  portable: { size: number }
}

function WindowsDownloads() {
  const [release, setRelease] = useState<WindowsRelease | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const controller = new AbortController()
    fetch(windowsManifest, {
      cache: 'no-store',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5500)]),
    })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (
          data?.schemaVersion === 1 && data.platform === 'windows' && data.arch === 'x64' &&
          typeof data.version === 'string' && /^\d+\.\d+\.\d+$/.test(data.version) &&
          Number.isSafeInteger(data.installer?.size) && data.installer.size > 0 &&
          Number.isSafeInteger(data.portable?.size) && data.portable.size > 0
        ) {
          setRelease(data)
        }
      })
      .catch(() => { /* A release may not have been published yet. */ })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  const releasePath = release && `/downloads/windows/releases/v${release.version}/`
  return <div className="windows-downloads" data-windows-manifest-url={windowsManifest}>
    <h3>Windows 预览版</h3>
    {release ? <>
      <p>Windows 10 / 11 · x64 · v{release.version}</p>
      <div className="action-row">
        <GlassButton asChild size="lg" material="tinted" className="bg-neutral-950 text-white" icon={<ArrowDownToLine />} iconPosition="start">
          <a id="windows-installer-download" download href={`${releasePath}Memora-Setup-${release.version}-win64.exe`}>
            安装包 · {(release.installer.size / 1048576).toFixed(1)} MB
          </a>
        </GlassButton>
        <GlassButton asChild size="lg" material="tinted" className="bg-neutral-100 text-black">
          <a id="windows-portable-download" download href={`${releasePath}Memora-${release.version}-win64-portable.zip`}>
            便携 ZIP · {(release.portable.size / 1048576).toFixed(1)} MB
          </a>
        </GlassButton>
      </div>
    </> : <p role="status">{loading ? '正在查询 Windows 版本…' : 'Windows 下载暂不可用。'}</p>}
  </div>
}

function Download({ fallbackVersion }: { fallbackVersion: string }) {
  const [release, setRelease] = useState({
    version: fallbackVersion, size: '', primary: domestic + 'latest.apk', backup: github + 'latest/download/app-release.apk',
  })
  useEffect(() => {
    if (location.protocol === 'file:') return
    fetch(manifest, {cache: 'no-store', signal: AbortSignal.timeout(5500)})
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!data || !/^\d+\.\d+\.\d+$/.test(data.version)) return
        setRelease(prev => ({
          version: data.version,
          size: Number.isFinite(data.size) ? ' · ' + (data.size / 1048576).toFixed(1) + ' MB' : '',
          primary:
            data.serverUrl?.startsWith(cdnReleases) ||
            data.serverUrl?.startsWith(domestic + 'releases/')
              ? data.serverUrl
              : prev.primary,
          backup: data.githubUrl?.startsWith(github + 'download/') ? data.githubUrl : prev.backup,
        }))
      })
      .catch(() => { /* Static links also work without the manifest. */ })
  }, [])

  return <section id="download" className="frame" data-release-manifest-url={manifest} aria-labelledby="download-title">
    <div>
      <h2 id="download-title">带上你的记忆海。</h2>
      <p>Android · v{release.version}{release.size} · APK</p>
      <div className="action-row">
        <GlassButton asChild size="lg" material="tinted" className="bg-neutral-950 text-white" icon={<ArrowDownToLine />} iconPosition="start">
          <a id="server-download" data-fallback-version={fallbackVersion} href={release.primary}>下载安卓版</a>
        </GlassButton>
        <GlassButton asChild size="lg" material="tinted" className="bg-neutral-100 text-black" icon={<ArrowUpRight />}>
          <a id="github-download" data-fallback-version={fallbackVersion} href={release.backup}>GitHub 备用下载</a>
        </GlassButton>
      </div>
      <WindowsDownloads />
    </div>
    <figure>
      <img src="/images/ocean/scan.svg" width="152" height="152" alt="扫码打开官方下载页" loading="lazy" />
      <figcaption>用手机扫码下载</figcaption>
    </figure>
  </section>
}

export default function Landing({ fallbackVersion }: { fallbackVersion: string }) {
  return <>
    <Header />
    <main>
      <section className="hero">
        <h1>把收藏变成<span>记忆<svg viewBox="0 0 198 20" aria-hidden="true">
          <path fill="#169df5" d="M2 15C38 2 122-4 189 6Q199 8 196 12C124 5 59 12 7 19Q0 20 2 15Z"/>
          <path fill="#169df5" d="M47 18Q142 5 181 13Q187 16 179 16Q137 13 47 20Z"/>
        </svg></span>。</h1>
        <p>记忆海帮你整理网页、笔记和文件。<span>想找回来时，问 AI 一句就好。</span></p>
        <div className="action-row">
          <GlassButton asChild size="lg" material="tinted" className="bg-neutral-950 text-white" icon={<ArrowDownToLine />} iconPosition="start">
            <a href="#download">下载记忆海</a>
          </GlassButton>
          <GlassButton asChild size="lg" material="tinted" className="bg-neutral-100 text-neutral-950" icon={<CirclePlay />} iconPosition="start">
            <a href="#demo">体验演示</a>
          </GlassButton>
        </div>
      </section>
      <Demo />
      <section id="guide" className="frame" aria-labelledby="guide-title">
        <h2 id="guide-title">从随手一存，到随时能用。</h2>
        <ol>{steps.map(([title, body], i) =>
          <li key={title}>
            <div className="art" aria-hidden="true" style={{backgroundPosition: (i * 50) + '% center'}} />
            <div><h3>{title}</h3><p>{body}</p></div>
          </li>
        )}</ol>
      </section>
      <section id="faq" className="frame" aria-labelledby="faq-title">
        <h2 id="faq-title">常见问题</h2>
        <GlassAccordion variant="tiles" tint={0.76}>
          {questions.map(([title, answer]) =>
            <GlassAccordionItem value={title} key={title}>
              <GlassAccordionTrigger>{title}</GlassAccordionTrigger>
              <GlassAccordionContent>{answer}</GlassAccordionContent>
            </GlassAccordionItem>
          )}
        </GlassAccordion>
      </section>
      <Download fallbackVersion={fallbackVersion} />
    </main>
    <footer className="frame">
      <Brand />
      <a href="#guide">使用指南</a><a href="/privacy/">隐私政策</a><a href="/terms/">用户协议</a>
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">粤ICP备2026029201号</a>
    </footer>
  </>
}
