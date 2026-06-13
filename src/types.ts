export type StudentProfile = {
  name: string
  school: string
  major: string
  education: string
  grade: string
  directions: string
  cities: string
  skills: string
  certificates: string
  internships: string
  projects: string
  resume: string
}

export type Job = {
  id: string
  company: string
  title: string
  city: string
  type: string
  responsibilities: string
  requirements: string
  link: string
  tags: string
}

export type DimensionScore = {
  key: string
  name: string
  score: number
  weight: number
  insight: string
}

export type MatchReport = {
  jobId: string
  total: number
  level: string
  levelColor: string
  dimensions: DimensionScore[]
  strengths: string[]
  risks: string[]
  suggestions: string[]
  jobKeywords: string[]
  coveredKeywords: string[]
  missingKeywords: string[]
  rewriteExample: string
  selfEvaluation: string
  checklist: string[]
  reason: string
  action: string
}

export type ApplicationStatus = '待投递' | '已投递' | '笔试' | '面试' | '已通过' | '已拒绝'

export type Application = {
  id: string
  jobId: string
  company: string
  title: string
  city: string
  score: number
  status: ApplicationStatus
  date: string
  nextAction: string
  notes: string
}

export type PageKey = 'home' | 'profile' | 'match' | 'report' | 'recommend' | 'tracker' | 'solution'
