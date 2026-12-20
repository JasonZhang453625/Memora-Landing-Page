export const chapters = [
  { at: 0, label: 'X 帖子', tag: '分享与收藏' },
  { at: 12, label: '整理笔记', tag: '总结与修改' },
  { at: 24, label: '个人记忆', tag: 'Personal Memory Agent' },
] as const

// Two shots per chapter, with a single playback clock for scrubbing and music.
export const scenes = [
  {
    at: chapters[0].at, chapter: 0,
    title: ['刷到好帖子，', '分享给记忆海。'],
    text: '在 X 点分享，选择记忆海。\n确认保存，留住这条灯塔拍摄攻略。',
  },
  {
    at: 7, chapter: 0,
    title: ['下次找机位，', '不用翻时间线。'],
    text: '登录后，AI 会为可读取的帖子生成总结。\n路线、机位和原帖链接都在这里。',
  },
  {
    at: chapters[1].at, chapter: 1,
    title: ['随手记的笔记，', '整理成清单。'],
    text: '在「回忆」里说出笔记名。\n让 AI 读完已同步的备忘，列出行前要点。',
  },
  {
    at: 17.5, chapter: 1,
    title: ['改了哪里，', '一眼看清。'],
    text: '再说一句「用这份清单改写原笔记」。\n对照修改前后，确认后才会写入。',
  },
  {
    at: chapters[2].at, chapter: 2,
    title: ['你的拍摄习惯，', '它记得。'],
    text: '告诉它「拍日落时，我习惯提前半小时到」。\n这条偏好可以在「关于我」里查看。',
  },
  {
    at: 29.5, chapter: 2,
    title: ['换个对话，', '也不用重说。'],
    text: '日落是 18:00，你想提前 30 分钟到。\n再算上帖子里的 15 分钟路程，17:15 出发。',
  },
] as const
export const duration = 36
export const preference = '拍日落时，我习惯提前半小时到。'
export const plan = '拍摄前：给相机充电\n器材：备用电池、小三脚架\n衣物：薄外套'
export const article = '从渔港往北走 15 分钟，就能到红顶灯塔。别急着下到海滩，旁边的草坡才是看日落的好位置。往西拍，灯塔和落日刚好同框。'
export const sources = [
  { title: '灯塔日落机位', kind: 'X', text: article },
  { title: '日落拍摄笔记', kind: '笔记', text: '周六的日落时间是 18:00。去灯塔旁边的草坡，等帆船经过时按下快门。' },
  { title: '海边拍摄备忘', kind: '笔记', text: '周六去海边拍照。相机充好电，别像上次那样忘了备用电池。拍日落要带小三脚架，海风有点大，记得拿薄外套。' },
  { title: '海浪速写练习', kind: '笔记', text: '先用长线画出海浪的走向，再用短线勾出浪尖。把白色泡沫的地方留白，远处的浪只画几笔就好。' },
]
export type Memory = (typeof sources)[number]
export const questions = [
  { question: '周六去灯塔拍日落，几点从渔港走？', answer: '17:15 出发。日落是 18:00，你习惯提前半小时到。再留出 15 分钟走到灯塔，时间刚好。', refs: [0, 1] },
  { question: '帮我把《海边拍摄备忘》总结成清单。', answer: plan, refs: [2] },
  { question: '之前看的教程里，浪花怎么画？', answer: '先用长线画走向，短线勾浪尖。白色泡沫记得留白，远处的浪只画几笔。', refs: [3] },
]
