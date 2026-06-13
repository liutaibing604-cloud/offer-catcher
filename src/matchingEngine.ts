import { Job, MatchReport, StudentProfile } from './types'

const vocabulary = [
  '工程管理', '土木工程', '人力资源', '招聘', '简历筛选', '校园招聘', '运营', '数据分析',
  'Excel', 'PPT', 'Python', 'CAD', 'Revit', 'BIM', '项目协同', '项目进度', '进度管理',
  '项目台账', '会议纪要', '流程优化', '复盘', '沟通协调', '团队协作', '客户沟通',
  '现场巡检', '图纸审核', '资料归档', '数据统计', '执行力', '责任心',
]

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, '')
const includes = (text: string, keyword: string) => normalize(text).includes(normalize(keyword))
const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)))

const keywordList = (job: Job) => {
  const text = `${job.title} ${job.tags} ${job.responsibilities} ${job.requirements}`
  const tags = job.tags.split(/[,，、]/).map((item) => item.trim()).filter(Boolean)
  return [...new Set([...tags, ...vocabulary.filter((word) => includes(text, word))])].slice(0, 12)
}

const levelInfo = (score: number) => {
  if (score >= 85) return ['高度匹配，建议优先投递', 'emerald']
  if (score >= 70) return ['中高匹配，建议优化后投递', 'blue']
  if (score >= 60) return ['一般匹配，可作为备选岗位', 'amber']
  return ['匹配度较低，不建议作为主投方向', 'rose']
}

export const analyzeMatch = (profile: StudentProfile, job: Job): MatchReport => {
  const profileText = `${profile.major} ${profile.education} ${profile.grade} ${profile.directions} ${profile.cities} ${profile.skills} ${profile.certificates} ${profile.internships} ${profile.projects} ${profile.resume}`
  const experienceText = `${profile.internships} ${profile.projects} ${profile.resume}`
  const jobText = `${job.title} ${job.tags} ${job.responsibilities} ${job.requirements}`
  const keywords = keywordList(job)
  const covered = keywords.filter((word) => includes(profileText, word))
  const missing = keywords.filter((word) => !includes(profileText, word))
  const coverage = keywords.length ? covered.length / keywords.length : 0.5

  const majorSignals = ['工程', '管理', '土木', '人力', '运营'].filter((word) => includes(jobText, word))
  const majorHits = majorSignals.filter((word) => includes(`${profile.major} ${profile.directions}`, word)).length
  const majorScore = clamp(58 + majorHits * 14 + (includes(job.requirements, profile.major) ? 20 : 0))
  const skillScore = clamp(42 + coverage * 58)
  const experienceHits = keywords.filter((word) => includes(experienceText, word)).length
  const experienceScore = clamp(48 + experienceHits * 7 + (includes(experienceText, '项目') ? 8 : 0))

  let thresholdScore = 65
  if (includes(job.requirements, '本科') && includes(profile.education, '本科')) thresholdScore += 12
  if (includes(job.requirements, '大三') && includes(profile.grade, '大三')) thresholdScore += 10
  if (includes(job.requirements, '相关专业') && majorHits > 0) thresholdScore += 10
  if (includes(job.requirements, '每周实习4天') && !includes(profile.resume, '每周')) thresholdScore -= 10
  thresholdScore = clamp(thresholdScore)

  const interestSignals = [job.title, ...job.tags.split(/[,，、]/)].filter((word) => includes(profile.directions, word) || includes(word, profile.directions))
  const directionTerms = profile.directions.split(/[,，、]/).filter(Boolean)
  const interestHit = directionTerms.some((term) => includes(jobText, term.replace('实习', '').replace('生', '')))
  const interestScore = clamp(60 + interestSignals.length * 8 + (interestHit ? 18 : 0))

  const actionWords = ['负责', '协助', '使用', '参与', '提出', '维护', '协调']
  const actionCount = actionWords.filter((word) => includes(profile.resume, word)).length
  const numberSignal = /\d/.test(profile.resume)
  const expressionScore = clamp(54 + actionCount * 5 + (numberSignal ? 15 : 0) + (profile.resume.length > 120 ? 8 : 0))

  const dimensions = [
    { key: 'major', name: '专业背景匹配度', score: majorScore, weight: 20, insight: majorScore >= 75 ? '专业背景与岗位场景关联明确' : '需要补充专业能力迁移说明' },
    { key: 'skill', name: '技能关键词覆盖度', score: skillScore, weight: 20, insight: `已覆盖 ${covered.length}/${keywords.length} 个核心关键词` },
    { key: 'experience', name: '实习/项目经历相关性', score: experienceScore, weight: 25, insight: experienceScore >= 75 ? '已有可直接迁移的项目经历' : '经历与岗位任务的连接需要加强' },
    { key: 'threshold', name: '岗位硬性门槛满足度', score: thresholdScore, weight: 15, insight: thresholdScore >= 75 ? '学历与基础条件基本满足' : '需确认到岗时间等硬性条件' },
    { key: 'interest', name: '职业兴趣与方向', score: interestScore, weight: 10, insight: interestScore >= 75 ? '岗位方向符合当前求职偏好' : '职业方向关联度一般' },
    { key: 'expression', name: '简历表达质量', score: expressionScore, weight: 10, insight: expressionScore >= 75 ? '已有行动与结果表达' : '量化成果和行动动词不足' },
  ]

  const total = clamp(dimensions.reduce((sum, item) => sum + item.score * item.weight / 100, 0))
  const [level, levelColor] = levelInfo(total)
  const strongest = [...dimensions].sort((a, b) => b.score - a.score).slice(0, 2)
  const weakest = [...dimensions].sort((a, b) => a.score - b.score).slice(0, 2)
  const strengths = strongest.map((item) => `${item.name}达到 ${item.score} 分：${item.insight}`)
  const risks = weakest.map((item) => `${item.name}仅 ${item.score} 分：${item.insight}`)
  if (missing.length) risks.push(`简历尚未直接呈现“${missing.slice(0, 3).join('、')}”等岗位关键词`)

  const suggestions = [
    `在简历开头加入 2 行求职摘要，明确“${job.title}”方向及可迁移能力。`,
    `将现有经历按“行动 + 工具 + 任务 + 结果”改写，优先补充 ${missing.slice(0, 3).join('、') || '岗位成果'}。`,
    `把与岗位最相关的项目移到前部，并用数据说明工作规模、效率或协作结果。`,
    `投递前确认 ${job.city} 到岗安排、实习周期及岗位要求中的硬性条件。`,
  ]

  const focusKeyword = missing[0] || covered[0] || '项目协同'
  const rewriteExample = job.id === 'job-hr'
    ? '协助维护 200 余条项目与人员协作信息，使用 Excel 进行数据整理和进度更新；负责会议安排、纪要输出与跨部门沟通，形成结构化跟进清单，提升信息同步效率。'
    : `使用 Excel 维护 200 余条项目台账，持续跟踪进度与异常事项；结合 ${covered.slice(0, 2).join('、') || '数据分析工具'} 完成数据整理和成果汇报，并协调 5 人团队按节点交付，体现${focusKeyword}能力。`

  const selfEvaluation = `工程管理专业本科在读，具备 ${covered.slice(0, 3).join('、') || '数据分析、项目协同'} 能力。能够使用 Excel、PPT 等工具完成信息整理、进度跟进与成果表达，有实际项目协作经验，希望在${job.title}岗位中持续提升业务理解与执行能力。`

  return {
    jobId: job.id,
    total,
    level,
    levelColor,
    dimensions,
    strengths,
    risks,
    suggestions,
    jobKeywords: keywords,
    coveredKeywords: covered,
    missingKeywords: missing,
    rewriteExample,
    selfEvaluation,
    checklist: [
      '岗位名称与求职目标保持一致',
      '最相关经历放在简历前半页',
      '每段经历至少包含一个行动动词',
      '成果数据真实且可在面试中解释',
      `补充 ${missing.slice(0, 3).join('、') || '岗位核心'}关键词`,
      '检查错别字、日期与格式一致性',
      '确认投递链接、到岗时间与附件命名',
    ],
    reason: `${strongest[0].name}表现突出，${covered.slice(0, 2).join('、') || '基础能力'}与岗位需求形成有效连接。`,
    action: total >= 85 ? '24 小时内优先投递' : total >= 70 ? '优化关键词后投递' : total >= 60 ? '补强经历后作为备选' : '暂缓投递，优先提升核心能力',
  }
}
