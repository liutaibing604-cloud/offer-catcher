import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, BarChart3, Bot, BriefcaseBusiness, Check, CheckCircle2, ChevronRight,
  ClipboardCheck, FileSearch, FileText, Home, LayoutDashboard, Menu, Plus,
  Radar, RotateCcw, Save, Search, Sparkles, Target, Trash2, UserRound, WandSparkles, X,
} from 'lucide-react'
import {
  PolarAngleAxis, PolarGrid, Radar as RadarShape, RadarChart, ResponsiveContainer, Tooltip,
} from 'recharts'
import { defaultProfile, sampleJobs } from './data'
import { analyzeMatch } from './matchingEngine'
import { loadStored, saveStored } from './storage'
import { Application, ApplicationStatus, Job, MatchReport, PageKey, StudentProfile } from './types'

const solutionSections = [
  ['问题诊断', '大学生求职信息分散，岗位筛选依赖主观判断；即使找到目标岗位，也常因简历表达与 JD 脱节而错失初筛机会。现有工具多聚焦单次润色，缺少从岗位判断到投递复盘的连续支持。'],
  ['方案设计', 'Offer 捕手构建“学生画像—岗位解析—六维评分—简历优化—推荐排序—投递追踪”闭环。系统先沉淀学生背景与偏好，再解析 JD 关键词，输出可解释的匹配报告和针对性改写，最后将目标岗位加入追踪看板。'],
  ['AI 工具选型理由', 'Demo 使用本地规则引擎模拟智能分析，优势是零 API 成本、响应稳定、可离线演示且结论可解释。关键词覆盖、专业关联、经历相关性和表达质量共同参与评分；未来可接入大模型增强语义理解与文本生成。'],
  ['关键配置', '前端采用 React、TypeScript、Vite 与 Tailwind CSS，Recharts 展示六维能力雷达图，localStorage 保存画像、岗位和投递记录。评分权重依次为专业 20%、技能 20%、经历 25%、门槛 15%、兴趣 10%、表达 10%。'],
  ['迭代记录', '第一版完成画像与单岗位评分；第二版增加四类示例岗位、关键词差距和经历改写；第三版加入多岗位排序、投递追踪、响应式界面及 Vercel/Netlify 部署配置。'],
  ['效果评估', '通过示例学生与四类岗位验证，系统能呈现差异化评分、优势短板和行动建议。评估重点包括评分区分度、建议可执行性、关键词覆盖提升和投递流程完整度。Offer 捕手不是单点式简历润色工具，而是帮助学生从盲目海投转向有依据筛选、有针对性优化、有节奏投递的求职智能体。'],
]

const navItems: { key: PageKey; label: string; icon: typeof Home }[] = [
  { key: 'home', label: '首页', icon: Home },
  { key: 'profile', label: '学生画像', icon: UserRound },
  { key: 'match', label: '岗位匹配', icon: FileSearch },
  { key: 'report', label: '匹配报告', icon: BarChart3 },
  { key: 'recommend', label: '岗位推荐', icon: Sparkles },
  { key: 'tracker', label: '投递追踪', icon: LayoutDashboard },
  { key: 'solution', label: '方案说明', icon: FileText },
]

const statusOptions: ApplicationStatus[] = ['待投递', '已投递', '笔试', '面试', '已通过', '已拒绝']

const emptyJob = (): Job => ({
  id: `custom-${Date.now()}`,
  company: '',
  title: '',
  city: '',
  type: '日常实习',
  responsibilities: '',
  requirements: '',
  link: '',
  tags: '',
})

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50'
const cardClass = 'rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft'

function App() {
  const [page, setPage] = useState<PageKey>(() => loadStored('offer-page', 'home'))
  const [mobileNav, setMobileNav] = useState(false)
  const [profile, setProfile] = useState<StudentProfile>(() => loadStored('offer-profile', defaultProfile))
  const [jobs, setJobs] = useState<Job[]>(() => loadStored('offer-jobs', sampleJobs))
  const [selectedJobId, setSelectedJobId] = useState(() => loadStored('offer-selected-job', sampleJobs[2].id))
  const [draftJob, setDraftJob] = useState<Job>(() => jobs.find((job) => job.id === selectedJobId) || jobs[0])
  const [report, setReport] = useState<MatchReport | null>(() => loadStored('offer-report', null) || (() => {
    const job = jobs.find((item) => item.id === selectedJobId) || jobs[0]
    return analyzeMatch(profile, job)
  })())
  const [applications, setApplications] = useState<Application[]>(() => loadStored('offer-applications', []))
  const [toast, setToast] = useState('')
  const [analyzing, setAnalyzing] = useState(false)

  const reports = useMemo(
    () => jobs.map((job) => ({ job, report: analyzeMatch(profile, job) })).sort((a, b) => b.report.total - a.report.total),
    [jobs, profile],
  )

  const currentJob = jobs.find((job) => job.id === selectedJobId) || draftJob

  useEffect(() => saveStored('offer-profile', profile), [profile])
  useEffect(() => saveStored('offer-jobs', jobs), [jobs])
  useEffect(() => saveStored('offer-selected-job', selectedJobId), [selectedJobId])
  useEffect(() => saveStored('offer-report', report), [report])
  useEffect(() => saveStored('offer-applications', applications), [applications])
  useEffect(() => saveStored('offer-page', page), [page])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2200)
  }

  const navigate = (target: PageKey) => {
    setPage(target)
    setMobileNav(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const selectJob = (job: Job) => {
    setSelectedJobId(job.id)
    setDraftJob(job)
    setReport(analyzeMatch(profile, job))
  }

  const runAnalysis = () => {
    if (!draftJob.company || !draftJob.title || !draftJob.requirements) {
      notify('请先补全公司、岗位和任职要求')
      return
    }
    let target = draftJob
    const exists = jobs.some((job) => job.id === draftJob.id)
    if (exists) {
      setJobs((items) => items.map((item) => item.id === draftJob.id ? draftJob : item))
    } else {
      target = { ...draftJob, id: `custom-${Date.now()}` }
      setDraftJob(target)
      setJobs((items) => [...items, target])
    }
    setSelectedJobId(target.id)
    setAnalyzing(true)
    window.setTimeout(() => {
      setReport(analyzeMatch(profile, target))
      setAnalyzing(false)
      navigate('report')
      notify('AI 匹配报告已生成')
    }, 700)
  }

  const addToTracker = (job: Job, match: MatchReport) => {
    if (applications.some((item) => item.jobId === job.id)) {
      navigate('tracker')
      notify('该岗位已在投递追踪中')
      return
    }
    setApplications((items) => [
      ...items,
      {
        id: `application-${Date.now()}`,
        jobId: job.id,
        company: job.company,
        title: job.title,
        city: job.city,
        score: match.total,
        status: '待投递',
        date: '',
        nextAction: match.action,
        notes: '',
      },
    ])
    notify('已加入投递追踪')
  }

  const updateApplication = (id: string, changes: Partial<Application>) => {
    setApplications((items) => items.map((item) => item.id === id ? { ...item, ...changes } : item))
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-28 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
        <div className="absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-violet-200/25 blur-3xl" />
      </div>

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200/70 bg-slate-950 px-4 py-5 text-white transition-transform lg:translate-x-0 ${mobileNav ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <button className="flex items-center gap-3 text-left" onClick={() => navigate('home')}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 shadow-lg shadow-blue-500/20">
              <Target size={21} />
            </span>
            <span>
              <span className="block text-lg font-bold">Offer 捕手</span>
              <span className="block text-[11px] text-slate-400">AI 求职匹配智能体</span>
            </span>
          </button>
          <button className="rounded-lg p-1 text-slate-400 lg:hidden" onClick={() => setMobileNav(false)}><X size={20} /></button>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition ${page === item.key ? 'bg-white text-slate-950 shadow-lg' : 'text-slate-400 hover:bg-white/8 hover:text-white'}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {page === item.key && <ChevronRight className="ml-auto" size={16} />}
              </button>
            )
          })}
        </nav>

        <div className="absolute bottom-5 left-4 right-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-blue-300"><Bot size={15} /> 本地 AI 引擎</div>
          <p className="text-xs leading-5 text-slate-400">无需 API Key，即可完成岗位评分与简历建议生成。</p>
        </div>
      </aside>

      {mobileNav && <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setMobileNav(false)} />}

      <main className="relative min-h-screen lg:ml-64">
        <header className="glass sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/70 px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 lg:hidden" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
            <div>
              <h1 className="text-sm font-bold text-slate-900">{navItems.find((item) => item.key === page)?.label}</h1>
              <p className="hidden text-xs text-slate-500 sm:block">让每一次投递都有依据</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-2 pr-3 text-xs text-slate-600">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-blue-100 to-violet-100 font-bold text-blue-700">李</span>
            {profile.name}
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-7 sm:py-8">
          {page === 'home' && <HomePage onStart={() => navigate('profile')} reports={reports} applications={applications} />}
          {page === 'profile' && <ProfilePage profile={profile} setProfile={setProfile} onNext={() => { notify('学生画像已保存'); navigate('match') }} />}
          {page === 'match' && (
            <MatchPage
              jobs={jobs}
              selectedJobId={selectedJobId}
              draftJob={draftJob}
              setDraftJob={setDraftJob}
              onSelect={selectJob}
              onNew={() => { const job = emptyJob(); setDraftJob(job); setSelectedJobId(job.id) }}
              onAnalyze={runAnalysis}
              analyzing={analyzing}
            />
          )}
          {page === 'report' && report && currentJob && (
            <ReportPage report={report} job={currentJob} onTrack={() => addToTracker(currentJob, report)} onOptimize={() => document.getElementById('resume-optimization')?.scrollIntoView({ behavior: 'smooth' })} />
          )}
          {page === 'recommend' && <RecommendPage reports={reports} applications={applications} onView={(job, match) => { selectJob(job); setReport(match); navigate('report') }} onTrack={addToTracker} />}
          {page === 'tracker' && <TrackerPage applications={applications} updateApplication={updateApplication} removeApplication={(id) => setApplications((items) => items.filter((item) => item.id !== id))} onRecommend={() => navigate('recommend')} />}
          {page === 'solution' && <SolutionPage />}
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm text-white shadow-xl">
          <CheckCircle2 size={17} className="text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  )
}

function HomePage({ onStart, reports, applications }: { onStart: () => void; reports: { job: Job; report: MatchReport }[]; applications: Application[] }) {
  const capabilities = [
    { icon: Radar, title: '岗位匹配评分', text: '六维加权分析，快速判断岗位是否值得投递。', color: 'from-blue-500 to-cyan-500' },
    { icon: WandSparkles, title: '简历优化建议', text: '对齐 JD 关键词，给出真实可用的经历改写。', color: 'from-violet-500 to-fuchsia-500' },
    { icon: ClipboardCheck, title: '投递进度追踪', text: '集中管理投递状态、下一步动作和复盘记录。', color: 'from-cyan-500 to-emerald-500' },
  ]
  const steps = ['填写学生画像', '输入岗位 JD', '生成匹配报告', '优化简历表达', '加入投递追踪']
  const best = reports[0]

  return (
    <div className="page-enter space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-10 text-white shadow-2xl sm:px-10 sm:py-14">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(99,102,241,.45),transparent_35%),radial-gradient(circle_at_90%_90%,rgba(6,182,212,.25),transparent_30%)]" />
        <div className="relative max-w-3xl">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs text-blue-200"><Sparkles size={14} /> AI-HR 线上实战营作品</span>
          <h2 className="text-4xl font-black tracking-tight sm:text-6xl">Offer <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-cyan-300 bg-clip-text text-transparent">捕手</span></h2>
          <p className="mt-4 text-xl font-semibold text-slate-200 sm:text-2xl">让大学生从盲目海投，转向精准投递</p>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">根据学生简历、求职偏好和目标岗位 JD，自动分析匹配度，识别简历短板，并生成针对性的优化建议。</p>
          <button onClick={onStart} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5 hover:shadow-xl">
            开始匹配 <ArrowRight size={17} />
          </button>
        </div>
        <div className="relative mt-10 grid gap-3 sm:grid-cols-3 lg:absolute lg:bottom-10 lg:right-10 lg:mt-0 lg:w-[390px]">
          <Stat label="示例岗位" value="4" suffix="个" />
          <Stat label="最高匹配" value={String(best?.report.total || 0)} suffix="分" />
          <Stat label="追踪岗位" value={String(applications.length)} suffix="个" />
        </div>
      </section>

      <section>
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Core capabilities</p>
          <h3 className="mt-1 text-2xl font-bold text-slate-900">从筛选到复盘，一站式完成</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {capabilities.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className={`${cardClass} group transition hover:-translate-y-1`}>
                <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${item.color} text-white shadow-lg`}><Icon size={21} /></span>
                <h4 className="mt-5 font-bold text-slate-900">{item.title}</h4>
                <p className="mt-2 text-sm leading-6 text-slate-500">{item.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section className={`${cardClass} overflow-hidden`}>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Workflow</p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">五步完成精准投递</h3>
          </div>
          <Bot className="text-violet-500" size={28} />
        </div>
        <div className="grid gap-4 sm:grid-cols-5">
          {steps.map((step, index) => (
            <div key={step} className="relative rounded-xl bg-slate-50 p-4">
              <span className="mb-5 grid h-7 w-7 place-items-center rounded-lg bg-slate-950 text-xs font-bold text-white">{index + 1}</span>
              <p className="text-sm font-semibold text-slate-700">{step}</p>
              {index < steps.length - 1 && <ChevronRight className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-slate-300 sm:block" size={18} />}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Stat({ label, value, suffix }: { label: string; value: string; suffix: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}<span className="ml-1 text-xs font-normal text-slate-400">{suffix}</span></p>
    </div>
  )
}

function ProfilePage({ profile, setProfile, onNext }: { profile: StudentProfile; setProfile: (profile: StudentProfile) => void; onNext: () => void }) {
  const update = (key: keyof StudentProfile, value: string) => setProfile({ ...profile, [key]: value })
  const fields: { key: keyof StudentProfile; label: string; placeholder: string; wide?: boolean; rows?: number }[] = [
    { key: 'name', label: '姓名', placeholder: '请输入姓名' },
    { key: 'school', label: '学校', placeholder: '请输入学校' },
    { key: 'major', label: '专业', placeholder: '例如：工程管理' },
    { key: 'education', label: '学历', placeholder: '例如：本科' },
    { key: 'grade', label: '年级', placeholder: '例如：大三' },
    { key: 'directions', label: '求职方向', placeholder: '用顿号分隔多个方向' },
    { key: 'cities', label: '意向城市', placeholder: '例如：上海、杭州' },
    { key: 'skills', label: '核心技能', placeholder: '例如：Excel、Python、数据分析', wide: true },
    { key: 'certificates', label: '证书', placeholder: '例如：英语六级、计算机二级', wide: true },
    { key: 'internships', label: '实习经历', placeholder: '描述职责、工具和结果', wide: true, rows: 4 },
    { key: 'projects', label: '项目经历', placeholder: '描述项目角色、行动和成果', wide: true, rows: 4 },
    { key: 'resume', label: '简历原文', placeholder: '粘贴完整简历文本', wide: true, rows: 8 },
  ]
  const completion = Math.round(Object.values(profile).filter(Boolean).length / Object.values(profile).length * 100)

  return (
    <div className="page-enter grid gap-6 xl:grid-cols-[1fr_300px]">
      <section className={cardClass}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Student profile</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">建立你的求职画像</h2>
            <p className="mt-1 text-sm text-slate-500">信息越完整，岗位匹配和优化建议越准确。</p>
          </div>
          <button onClick={() => setProfile(defaultProfile)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><RotateCcw size={15} /> 恢复示例</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className={field.wide ? 'md:col-span-2' : ''}>
              <span className="mb-2 block text-sm font-semibold text-slate-700">{field.label}</span>
              {field.rows ? (
                <textarea className={`${fieldClass} resize-y`} rows={field.rows} value={profile[field.key]} placeholder={field.placeholder} onChange={(event) => update(field.key, event.target.value)} />
              ) : (
                <input className={fieldClass} value={profile[field.key]} placeholder={field.placeholder} onChange={(event) => update(field.key, event.target.value)} />
              )}
            </label>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={onNext} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"><Save size={17} /> 保存并选择岗位</button>
        </div>
      </section>

      <aside className="space-y-4">
        <div className={`${cardClass} sticky top-24`}>
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800">画像完整度</span>
            <span className="text-lg font-black text-blue-600">{completion}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${completion}%` }} /></div>
          <div className="mt-5 space-y-3">
            {['基础信息完整', '求职方向清晰', '经历包含量化结果', '简历原文已录入'].map((item, index) => (
              <div key={item} className="flex items-center gap-2 text-xs text-slate-600"><span className={`grid h-5 w-5 place-items-center rounded-full ${index < 3 ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}><Check size={12} /></span>{item}</div>
            ))}
          </div>
          <div className="mt-6 rounded-xl bg-blue-50 p-4">
            <p className="text-xs font-bold text-blue-800">填写建议</p>
            <p className="mt-1 text-xs leading-5 text-blue-700/75">经历描述尽量包含行动、工具、任务规模和真实结果，评分引擎会识别这些信号。</p>
          </div>
        </div>
      </aside>
    </div>
  )
}

function MatchPage({ jobs, selectedJobId, draftJob, setDraftJob, onSelect, onNew, onAnalyze, analyzing }: {
  jobs: Job[]
  selectedJobId: string
  draftJob: Job
  setDraftJob: (job: Job) => void
  onSelect: (job: Job) => void
  onNew: () => void
  onAnalyze: () => void
  analyzing: boolean
}) {
  const update = (key: keyof Job, value: string) => setDraftJob({ ...draftJob, [key]: value })
  return (
    <div className="page-enter grid gap-6 xl:grid-cols-[330px_1fr]">
      <aside className={cardClass}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Job library</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">示例岗位库</h2>
          </div>
          <button onClick={onNew} className="grid h-9 w-9 place-items-center rounded-xl bg-slate-950 text-white hover:bg-blue-700" title="新建岗位"><Plus size={18} /></button>
        </div>
        <div className="space-y-3">
          {jobs.map((job) => (
            <button key={job.id} onClick={() => onSelect(job)} className={`w-full rounded-xl border p-4 text-left transition ${selectedJobId === job.id ? 'border-blue-400 bg-blue-50 shadow-sm' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-blue-600 shadow-sm"><BriefcaseBusiness size={17} /></span>
                <span className="rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-slate-500">{job.type}</span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-800">{job.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{job.company} · {job.city}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.tags.split(/[,，、]/).slice(0, 3).map((tag) => <span key={tag} className="rounded-md bg-white px-2 py-1 text-[10px] text-slate-500">{tag}</span>)}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className={cardClass}>
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">JD analyzer</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">录入目标岗位</h2>
          <p className="mt-1 text-sm text-slate-500">选择示例岗位或粘贴新的岗位 JD，智能体将自动提取关键信息。</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <JobField label="公司名称" value={draftJob.company} onChange={(value) => update('company', value)} placeholder="例如：星云科技" />
          <JobField label="岗位名称" value={draftJob.title} onChange={(value) => update('title', value)} placeholder="例如：运营实习生" />
          <JobField label="工作城市" value={draftJob.city} onChange={(value) => update('city', value)} placeholder="例如：上海" />
          <JobField label="岗位类型" value={draftJob.type} onChange={(value) => update('type', value)} placeholder="例如：日常实习" />
          <JobField label="岗位职责" value={draftJob.responsibilities} onChange={(value) => update('responsibilities', value)} placeholder="粘贴岗位职责" rows={5} wide />
          <JobField label="任职要求" value={draftJob.requirements} onChange={(value) => update('requirements', value)} placeholder="粘贴任职要求" rows={5} wide />
          <JobField label="投递链接" value={draftJob.link} onChange={(value) => update('link', value)} placeholder="https://" wide />
          <JobField label="岗位标签" value={draftJob.tags} onChange={(value) => update('tags', value)} placeholder="用逗号分隔，例如：Excel,数据分析,项目协同" wide />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950 p-4 text-white">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Bot size={20} /></span>
            <div><p className="text-sm font-bold">准备启动本地 AI 匹配引擎</p><p className="text-xs text-slate-400">解析画像、JD、关键词与经历相关性</p></div>
          </div>
          <button disabled={analyzing} onClick={onAnalyze} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-3 text-sm font-bold shadow-lg disabled:opacity-70">
            {analyzing ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> 分析中</> : <><Sparkles size={17} /> 生成匹配报告</>}
          </button>
        </div>
      </section>
    </div>
  )
}

function JobField({ label, value, onChange, placeholder, rows, wide }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; rows?: number; wide?: boolean }) {
  return (
    <label className={wide ? 'md:col-span-2' : ''}>
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      {rows ? <textarea rows={rows} className={`${fieldClass} resize-y`} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /> : <input className={fieldClass} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />}
    </label>
  )
}

function ReportPage({ report, job, onTrack, onOptimize }: { report: MatchReport; job: Job; onTrack: () => void; onOptimize: () => void }) {
  const radarData = report.dimensions.map((item) => ({ subject: item.name.replace('匹配度', '').replace('满足度', ''), value: item.score, fullMark: 100 }))
  return (
    <div className="page-enter space-y-6">
      <section className="overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-2xl sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_260px]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400"><span>{job.company}</span><span>·</span><span>{job.title}</span><span>·</span><span>{job.city}</span></div>
            <div className="mt-4 flex flex-wrap items-end gap-4">
              <div>
                <span className="text-6xl font-black tracking-tight">{report.total}</span>
                <span className="ml-1 text-lg text-slate-400">/ 100</span>
              </div>
              <span className="mb-2 rounded-full bg-blue-500/15 px-3 py-1.5 text-xs font-bold text-blue-300">{report.level}</span>
            </div>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-400">{report.reason}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={onOptimize} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950"><WandSparkles size={16} /> 查看优化建议</button>
              <button onClick={onTrack} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10"><Plus size={16} /> 加入投递追踪</button>
            </div>
          </div>
          <div className="h-56 min-h-0 min-w-0 rounded-2xl bg-white/5 p-2">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} initialDimension={{ width: 240, height: 208 }}>
              <RadarChart data={radarData} outerRadius="70%">
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12, color: '#fff', fontSize: 12 }} />
                <RadarShape dataKey="value" stroke="#818cf8" fill="#6366f1" fillOpacity={0.45} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.dimensions.map((item) => (
          <div key={item.key} className={cardClass}>
            <div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-700">{item.name}</span><span className="text-lg font-black text-slate-900">{item.score}</span></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${item.score >= 80 ? 'bg-emerald-500' : item.score >= 65 ? 'bg-blue-500' : 'bg-amber-500'}`} style={{ width: `${item.score}%` }} /></div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500"><span>{item.insight}</span><span>权重 {item.weight}%</span></div>
          </div>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <InsightCard title="匹配优势" icon={CheckCircle2} color="emerald" items={report.strengths} />
        <InsightCard title="风险短板" icon={Target} color="amber" items={report.risks} />
      </section>

      <section id="resume-optimization" className={`${cardClass} scroll-mt-24`}>
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white"><WandSparkles size={21} /></span>
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Resume copilot</p><h2 className="text-xl font-bold text-slate-900">结构化简历优化建议</h2></div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-5">
            <AdviceBlock title="当前简历存在的问题" items={report.risks} />
            <AdviceBlock title="经历改写建议" items={report.suggestions} />
          </div>
          <div className="space-y-5">
            <KeywordBlock title="JD 高频关键词" words={report.jobKeywords} tone="slate" />
            <KeywordBlock title="已覆盖关键词" words={report.coveredKeywords} tone="emerald" />
            <KeywordBlock title="建议补充关键词" words={report.missingKeywords} tone="violet" />
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <RewriteBlock title="经历改写示例" text={report.rewriteExample} />
          <RewriteBlock title="自我评价改写示例" text={report.selfEvaluation} />
        </div>

        <div className="mt-6 rounded-2xl bg-slate-50 p-5">
          <h3 className="font-bold text-slate-800">投递前检查清单</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {report.checklist.map((item) => <div key={item} className="flex items-start gap-2 text-sm text-slate-600"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-white text-emerald-600 shadow-sm"><Check size={13} /></span>{item}</div>)}
          </div>
        </div>
      </section>
    </div>
  )
}

function InsightCard({ title, icon: Icon, color, items }: { title: string; icon: typeof Target; color: 'emerald' | 'amber'; items: string[] }) {
  const styles = color === 'emerald' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
  return (
    <div className={cardClass}>
      <div className="flex items-center gap-2"><span className={`grid h-9 w-9 place-items-center rounded-xl ${styles}`}><Icon size={18} /></span><h3 className="font-bold text-slate-900">{title}</h3></div>
      <div className="mt-4 space-y-3">{items.map((item) => <div key={item} className="flex gap-3 text-sm leading-6 text-slate-600"><span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${color === 'emerald' ? 'bg-emerald-500' : 'bg-amber-500'}`} />{item}</div>)}</div>
    </div>
  )
}

function AdviceBlock({ title, items }: { title: string; items: string[] }) {
  return <div><h3 className="mb-3 text-sm font-bold text-slate-800">{title}</h3><div className="space-y-2">{items.map((item, index) => <div key={item} className="flex gap-3 rounded-xl border border-slate-200 p-3 text-sm leading-6 text-slate-600"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-slate-950 text-[10px] font-bold text-white">{index + 1}</span>{item}</div>)}</div></div>
}

function KeywordBlock({ title, words, tone }: { title: string; words: string[]; tone: 'slate' | 'emerald' | 'violet' }) {
  const tones = { slate: 'bg-slate-100 text-slate-600', emerald: 'bg-emerald-50 text-emerald-700', violet: 'bg-violet-50 text-violet-700' }
  return <div><h3 className="mb-3 text-sm font-bold text-slate-800">{title}</h3><div className="flex min-h-12 flex-wrap gap-2">{words.length ? words.map((word) => <span key={word} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${tones[tone]}`}>{word}</span>) : <span className="text-sm text-slate-400">暂无</span>}</div></div>
}

function RewriteBlock({ title, text }: { title: string; text: string }) {
  return <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5"><div className="mb-3 flex items-center gap-2 text-sm font-bold text-violet-800"><Sparkles size={16} />{title}</div><p className="text-sm leading-7 text-slate-700">{text}</p></div>
}

function RecommendPage({ reports, applications, onView, onTrack }: { reports: { job: Job; report: MatchReport }[]; applications: Application[]; onView: (job: Job, report: MatchReport) => void; onTrack: (job: Job, report: MatchReport) => void }) {
  return (
    <div className="page-enter space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Smart ranking</p><h2 className="mt-1 text-2xl font-bold text-slate-900">岗位推荐排序</h2><p className="mt-1 text-sm text-slate-500">已根据当前学生画像对 {reports.length} 个岗位完成统一评分。</p></div>
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-xs text-blue-700"><Sparkles className="mr-2 inline" size={15} />排序会随画像和岗位内容自动更新</div>
      </section>

      <div className="space-y-4">
        {reports.map(({ job, report }, index) => {
          const tracked = applications.some((item) => item.jobId === job.id)
          return (
            <article key={job.id} className={`${cardClass} overflow-hidden transition hover:border-blue-200`}>
              <div className="grid items-center gap-5 lg:grid-cols-[55px_1.2fr_120px_1fr_auto]">
                <div className={`grid h-11 w-11 place-items-center rounded-xl text-lg font-black ${index === 0 ? 'bg-gradient-to-br from-amber-300 to-orange-400 text-white' : 'bg-slate-100 text-slate-500'}`}>#{index + 1}</div>
                <div><h3 className="font-bold text-slate-900">{job.title}</h3><p className="mt-1 text-sm text-slate-500">{job.company} · {job.city} · {job.type}</p><div className="mt-2 flex flex-wrap gap-1.5">{job.tags.split(/[,，、]/).slice(0, 4).map((tag) => <span key={tag} className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{tag}</span>)}</div></div>
                <div><span className="text-3xl font-black text-slate-900">{report.total}</span><span className="text-xs text-slate-400"> / 100</span><p className="mt-1 text-[11px] font-semibold text-blue-600">{report.level.split('，')[0]}</p></div>
                <div><p className="text-xs font-bold text-slate-700">推荐理由</p><p className="mt-1 text-xs leading-5 text-slate-500">{report.reason}</p><p className="mt-2 text-xs font-semibold text-violet-600">建议动作：{report.action}</p></div>
                <div className="flex gap-2 lg:flex-col">
                  <button onClick={() => onView(job, report)} className="rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700">查看报告</button>
                  <button onClick={() => onTrack(job, report)} className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${tracked ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{tracked ? '已追踪' : '加入追踪'}</button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function TrackerPage({ applications, updateApplication, removeApplication, onRecommend }: { applications: Application[]; updateApplication: (id: string, changes: Partial<Application>) => void; removeApplication: (id: string) => void; onRecommend: () => void }) {
  const statusCounts = statusOptions.map((status) => ({ status, count: applications.filter((item) => item.status === status).length }))
  return (
    <div className="page-enter space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-600">Application tracker</p><h2 className="mt-1 text-2xl font-bold text-slate-900">投递追踪看板</h2><p className="mt-1 text-sm text-slate-500">记录状态、下一步动作与复盘，让求职过程保持节奏。</p></div>
        <button onClick={onRecommend} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white"><Plus size={16} /> 添加推荐岗位</button>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {statusCounts.map(({ status, count }) => <div key={status} className={cardClass}><p className="text-xs text-slate-500">{status}</p><p className="mt-2 text-2xl font-black text-slate-900">{count}</p></div>)}
      </section>

      {applications.length === 0 ? (
        <section className={`${cardClass} grid min-h-80 place-items-center text-center`}>
          <div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600"><ClipboardCheck size={25} /></span><h3 className="mt-4 font-bold text-slate-900">还没有追踪岗位</h3><p className="mt-2 text-sm text-slate-500">从岗位推荐或匹配报告中加入第一个目标岗位。</p><button onClick={onRecommend} className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white">查看岗位推荐</button></div>
        </section>
      ) : (
        <section className={`${cardClass} overflow-x-auto p-0`}>
          <table className="min-w-[1050px] w-full text-left">
            <thead><tr className="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-500">{['公司与岗位', '城市', '匹配分', '投递状态', '投递日期', '下一步动作', '复盘备注', ''].map((title) => <th key={title} className="px-4 py-3.5 font-semibold">{title}</th>)}</tr></thead>
            <tbody>
              {applications.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top last:border-0 hover:bg-slate-50/60">
                  <td className="px-4 py-4"><p className="text-sm font-bold text-slate-800">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.company}</p></td>
                  <td className="px-4 py-4 text-sm text-slate-600">{item.city}</td>
                  <td className="px-4 py-4"><span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-sm font-black text-blue-700">{item.score}</span></td>
                  <td className="px-4 py-4"><select className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-blue-400" value={item.status} onChange={(event) => updateApplication(item.id, { status: event.target.value as ApplicationStatus })}>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select></td>
                  <td className="px-4 py-4"><input type="date" className="w-32 rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-600 outline-none focus:border-blue-400" value={item.date} onChange={(event) => updateApplication(item.id, { date: event.target.value })} onInput={(event) => updateApplication(item.id, { date: event.currentTarget.value })} /></td>
                  <td className="px-4 py-4"><textarea rows={2} className="w-44 resize-none rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-600 outline-none focus:border-blue-400" value={item.nextAction} onChange={(event) => updateApplication(item.id, { nextAction: event.target.value })} /></td>
                  <td className="px-4 py-4"><textarea rows={2} className="w-44 resize-none rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-600 outline-none focus:border-blue-400" placeholder="记录反馈与复盘" value={item.notes} onChange={(event) => updateApplication(item.id, { notes: event.target.value })} /></td>
                  <td className="px-4 py-4"><button onClick={() => removeApplication(item.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="删除"><Trash2 size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}

function SolutionPage() {
  return (
    <div className="page-enter mx-auto max-w-4xl">
      <section className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-violet-700 p-7 text-white shadow-xl sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs"><FileText size={14} /> 作业方案说明</span>
        <h2 className="mt-5 text-3xl font-black">Offer 捕手</h2>
        <p className="mt-2 text-lg text-blue-100">大学生岗位匹配与简历优化智能体</p>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-blue-100/80">围绕大学生求职全过程设计的 AI 匹配闭环系统，帮助学生从盲目海投转向精准投递。</p>
      </section>
      <section className={`${cardClass} divide-y divide-slate-100`}>
        {solutionSections.map(([title, content], index) => (
          <article key={title} className="grid gap-3 py-6 first:pt-0 last:pb-0 sm:grid-cols-[130px_1fr]">
            <div className="flex items-center gap-2 self-start"><span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-950 text-xs font-bold text-white">{index + 1}</span><h3 className="text-sm font-bold text-slate-900">{title}</h3></div>
            <p className="text-sm leading-7 text-slate-600">{content}</p>
          </article>
        ))}
      </section>
    </div>
  )
}

export default App
