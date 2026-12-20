// Rendered with the Flutter v2.9.11 routes, Chinese locale, 390 × 800 viewport.
// Keep the literals here so the single-file exporter can embed every frame.
const pages = {
  'library': '/images/app/library.webp',
  'x': '/images/app/x.webp',
  'local': '/images/app/local.webp',
  'save': '/images/app/save.webp',
  'summary-a': '/images/app/summary-a.webp',
  'summary-b': '/images/app/summary-b.webp',
  'summary-c': '/images/app/summary-c.webp',
  'summary-d': '/images/app/summary-d.webp',
  'askpref': '/images/app/askpref.webp',
  'preference': '/images/app/preference.webp',
  'about': '/images/app/about.webp',
  'composed': '/images/app/composed.webp',
  'question': '/images/app/question.webp',
  'chat': '/images/app/chat.webp',
  'asknote': '/images/app/asknote.webp',
  'gear': '/images/app/gear.webp',
  'draw': '/images/app/draw.webp',
  'edit': '/images/app/edit.webp',
  'compare': '/images/app/compare.webp',
  'done': '/images/app/done.webp',
  'updated': '/images/app/updated.webp',
  'settings': '/images/app/settings.webp',
  'history': '/images/app/history.webp',
  'add': '/images/app/add.webp',
} as const

export type Page = keyof typeof pages

export function AppScreen({ name, className = '', alt = '' }: {name: Page; className?: string; alt?: string}) {
  return <img className={'app-frame ' + className} src={pages[name]} alt={alt}
    draggable={false} width={780} height={1600} />
}

// Avoid loading the interactive-only pages until someone opens them.
export function prepareFilm() {
  const sequence: Page[] = ['save', 'library', 'summary-a', 'summary-c', 'asknote', 'gear',
    'edit', 'done', 'updated', 'askpref', 'preference', 'about', 'composed', 'question', 'chat']
  for (const name of sequence) {
    const image = new Image()
    image.src = pages[name]
  }
}
