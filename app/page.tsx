'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  FiClipboard,
  FiCheck,
  FiRefreshCw,
  FiX,
  FiChevronDown,
  FiChevronUp,
  FiAlertTriangle,
  FiTarget,
  FiTrendingUp,
  FiFileText,
  FiBriefcase,
  FiZap,
  FiActivity,
  FiLoader,
} from 'react-icons/fi'

// ── Constants ──
const AGENT_ID = '699950b8711ecaca449d055e'
const AGENT_NAME = 'Resume Match Agent'
const AGENT_DESC = 'Analyzes resume against job description for match scoring, gap analysis, and recommendations'

// ── Types ──
interface GapAnalysis {
  missing_skills: string[]
  experience_gaps: string[]
  missing_qualifications: string[]
}

interface Recommendation {
  priority: number
  title: string
  description: string
}

interface ResumeMatchResult {
  match_score: number
  score_summary: string
  match_level: string
  gap_analysis: GapAnalysis
  recommendations: Recommendation[]
}

// ── Sample Data ──
const SAMPLE_RESUME = `John Doe
Senior Software Engineer | 5+ years experience

SKILLS: JavaScript, TypeScript, React, Node.js, Python, SQL, Git, AWS, Docker

EXPERIENCE:
- Senior Software Engineer at TechCorp (2021-Present)
  Led frontend team of 4 engineers. Built React dashboards used by 10K+ users.
  Implemented CI/CD pipelines using GitHub Actions.

- Software Engineer at StartupXYZ (2019-2021)
  Full-stack development with React and Node.js.
  Designed RESTful APIs serving 50K requests/day.

EDUCATION:
- B.S. Computer Science, State University (2019)

CERTIFICATIONS:
- AWS Cloud Practitioner`

const SAMPLE_JOB = `Staff Software Engineer - Frontend Platform

Requirements:
- 7+ years of professional software engineering experience
- Expert-level proficiency in React, TypeScript, and modern frontend tooling
- Experience with micro-frontend architectures and design systems
- Strong understanding of web performance optimization (Core Web Vitals)
- Experience with GraphQL and state management solutions (Redux, Zustand)
- Knowledge of accessibility standards (WCAG 2.1 AA)
- Experience mentoring and leading engineering teams

Nice to Have:
- Experience with Next.js or similar SSR frameworks
- Kubernetes and cloud infrastructure (GCP preferred)
- Master's degree in Computer Science or related field

Responsibilities:
- Architect and lead the frontend platform strategy
- Define and enforce coding standards across 5+ product teams
- Drive performance improvements and technical debt reduction
- Mentor senior engineers and conduct architecture reviews`

const SAMPLE_RESULTS: ResumeMatchResult = {
  match_score: 58,
  score_summary: "The candidate shows solid foundational skills in React and TypeScript with meaningful production experience, but falls short of the staff-level expectations. Key gaps include the required 7+ years of experience (candidate has 5+), absence of GraphQL and micro-frontend architecture experience, and no demonstrated knowledge of accessibility standards or web performance optimization.",
  match_level: "moderate",
  gap_analysis: {
    missing_skills: [
      "GraphQL",
      "Micro-frontend architecture",
      "Design systems",
      "Web performance optimization (Core Web Vitals)",
      "State management (Redux/Zustand)",
      "Accessibility standards (WCAG 2.1 AA)",
    ],
    experience_gaps: [
      "2 years short of the 7+ years required experience",
      "No demonstrated experience architecting platform-level frontend solutions",
      "No evidence of cross-team technical leadership or architecture reviews",
      "Missing experience with SSR frameworks like Next.js in a production setting",
    ],
    missing_qualifications: [
      "Master's degree in Computer Science (nice to have)",
      "GCP cloud infrastructure experience (has AWS instead)",
      "Kubernetes experience",
    ],
  },
  recommendations: [
    {
      priority: 1,
      title: "Gain GraphQL and State Management Experience",
      description: "Start contributing to open-source projects using GraphQL with Apollo or Relay. Build side projects incorporating Redux or Zustand for complex state management to demonstrate proficiency.",
    },
    {
      priority: 2,
      title: "Learn Micro-Frontend Architecture",
      description: "Study Module Federation with Webpack 5 or Single-SPA. Propose a micro-frontend proof of concept at your current role to gain practical experience.",
    },
    {
      priority: 3,
      title: "Develop Accessibility Expertise",
      description: "Complete the W3C Web Accessibility course and pursue IAAP certification. Conduct an accessibility audit of your current projects and document improvements made.",
    },
    {
      priority: 4,
      title: "Focus on Web Performance Optimization",
      description: "Study Core Web Vitals deeply. Implement Lighthouse CI in your current projects and document measurable performance improvements you achieved.",
    },
    {
      priority: 5,
      title: "Expand Leadership Visibility",
      description: "Volunteer to lead cross-team initiatives, conduct code reviews for other teams, and present architecture decisions in engineering-wide forums to build staff-level leadership evidence.",
    },
  ],
}

// ── Markdown Renderer ──
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Parse Agent Response ──
function parseAgentResponse(result: Record<string, unknown>): ResumeMatchResult | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const resp = result as any
  let parsed: unknown = resp?.response?.result
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed) } catch { /* use as-is */ }
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>
    if (typeof obj?.text === 'string') {
      try { parsed = JSON.parse(obj.text as string) } catch { /* use as-is */ }
    }
    if (typeof (parsed as Record<string, unknown>)?.message === 'string' && !(parsed as Record<string, unknown>)?.match_score) {
      try { parsed = JSON.parse((parsed as Record<string, unknown>).message as string) } catch { /* use as-is */ }
    }
  }
  if (!parsed || typeof parsed !== 'object') return null
  const p = parsed as Record<string, unknown>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ga = (p.gap_analysis ?? {}) as any
  return {
    match_score: typeof p.match_score === 'number' ? p.match_score : 0,
    score_summary: typeof p.score_summary === 'string' ? p.score_summary : '',
    match_level: typeof p.match_level === 'string' ? p.match_level : 'weak',
    gap_analysis: {
      missing_skills: Array.isArray(ga?.missing_skills) ? ga.missing_skills : [],
      experience_gaps: Array.isArray(ga?.experience_gaps) ? ga.experience_gaps : [],
      missing_qualifications: Array.isArray(ga?.missing_qualifications) ? ga.missing_qualifications : [],
    },
    recommendations: Array.isArray(p.recommendations) ? (p.recommendations as Recommendation[]) : [],
  }
}

// ── Circular Score Component ──
function CircularScore({ score, matchLevel }: { score: number; matchLevel: string }) {
  const radius = 70
  const circumference = 2 * Math.PI * radius
  const progress = (score / 100) * circumference
  const colorMap: Record<string, string> = {
    strong: 'hsl(160, 85%, 35%)',
    moderate: 'hsl(45, 95%, 45%)',
    weak: 'hsl(0, 84%, 60%)',
  }
  const trailColorMap: Record<string, string> = {
    strong: 'hsla(160, 85%, 35%, 0.15)',
    moderate: 'hsla(45, 95%, 45%, 0.15)',
    weak: 'hsla(0, 84%, 60%, 0.15)',
  }
  const strokeColor = colorMap[matchLevel] ?? colorMap.weak
  const trailColor = trailColorMap[matchLevel] ?? trailColorMap.weak

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="180" height="180" viewBox="0 0 180 180">
        <circle cx="90" cy="90" r={radius} fill="none" stroke={trailColor} strokeWidth="12" />
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          transform="rotate(-90 90 90)"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tracking-tight text-foreground">{score}%</span>
        <span className="text-xs text-muted-foreground mt-1 uppercase tracking-wider font-medium">Match</span>
      </div>
    </div>
  )
}

// ── Match Level Badge ──
function MatchLevelBadge({ level }: { level: string }) {
  const config: Record<string, { label: string; classes: string }> = {
    strong: { label: 'Strong Match', classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    moderate: { label: 'Moderate Match', classes: 'bg-amber-100 text-amber-700 border-amber-200' },
    weak: { label: 'Weak Match', classes: 'bg-red-100 text-red-700 border-red-200' },
  }
  const c = config[level] ?? config.weak
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${c.classes}`}>
      <FiTarget className="w-3 h-3" />
      {c.label}
    </span>
  )
}

// ── Copy Button ──
function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard not available */
    }
  }, [text])

  return (
    <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground">
      {copied ? <FiCheck className="w-3.5 h-3.5 text-emerald-600" /> : <FiClipboard className="w-3.5 h-3.5" />}
      {label && <span>{copied ? 'Copied' : label}</span>}
    </Button>
  )
}

// ── Gap Section ──
function GapSection({ title, items, icon, variant }: { title: string; items: string[]; icon: React.ReactNode; variant: 'pills' | 'bullets' }) {
  const [expanded, setExpanded] = useState(true)
  const safeItems = Array.isArray(items) ? items : []
  if (safeItems.length === 0) return null
  return (
    <div className="space-y-2">
      <button onClick={() => setExpanded(!expanded)} className="flex items-center justify-between w-full group">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm font-medium text-foreground">{title}</span>
          <Badge variant="secondary" className="text-xs">{safeItems.length}</Badge>
        </div>
        {expanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {expanded && (
        <div className={variant === 'pills' ? 'flex flex-wrap gap-2 pt-1' : 'space-y-2 pt-1 pl-6'}>
          {variant === 'pills'
            ? safeItems.map((item, i) => (
                <Badge key={i} variant="outline" className="bg-red-50 text-red-700 border-red-200 font-normal text-xs px-2.5 py-1">
                  {item}
                </Badge>
              ))
            : safeItems.map((item, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-muted-foreground/40 flex-shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
        </div>
      )}
    </div>
  )
}

// ── Loading Skeleton ──
function AnalysisLoadingSkeleton() {
  return (
    <div className="space-y-6 mt-8">
      <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
        <CardContent className="p-8">
          <div className="flex flex-col items-center gap-4">
            <FiLoader className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-muted-foreground">Analyzing your resume against this role...</p>
            <div className="w-full max-w-md space-y-3 mt-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-2/3" />
          </CardContent>
        </Card>
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-2/3" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ── Error Boundary ──
class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Main Page ──
export default function Page() {
  const [resumeText, setResumeText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<ResumeMatchResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [copiedAll, setCopiedAll] = useState(false)

  const displayResults = showSample && !results ? SAMPLE_RESULTS : results
  const displayResume = showSample && !resumeText ? SAMPLE_RESUME : resumeText
  const displayJob = showSample && !jobDescription ? SAMPLE_JOB : jobDescription

  const handleAnalyze = useCallback(async () => {
    const rText = resumeText || (showSample ? SAMPLE_RESUME : '')
    const jText = jobDescription || (showSample ? SAMPLE_JOB : '')
    if (!rText.trim() || !jText.trim()) {
      setError('Please provide both your resume and the job description.')
      return
    }
    setLoading(true)
    setError(null)
    setResults(null)
    setActiveAgentId(AGENT_ID)
    try {
      const message = `RESUME:\n${rText}\n\nJOB DESCRIPTION:\n${jText}`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result as unknown as Record<string, unknown>)
        if (parsed) {
          setResults(parsed)
        } else {
          setError('Unable to parse the analysis results. Please try again.')
        }
      } else {
        setError(result.error ?? 'Analysis failed. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [resumeText, jobDescription, showSample])

  const handleNewAnalysis = useCallback(() => {
    setResumeText('')
    setJobDescription('')
    setResults(null)
    setError(null)
    setLoading(false)
    setShowSample(false)
  }, [])

  const handleCopyAll = useCallback(async () => {
    if (!displayResults) return
    const text = [
      `Match Score: ${displayResults.match_score}% (${displayResults.match_level})`,
      '',
      `Summary: ${displayResults.score_summary}`,
      '',
      '--- Gap Analysis ---',
      '',
      `Missing Skills: ${Array.isArray(displayResults.gap_analysis?.missing_skills) ? displayResults.gap_analysis.missing_skills.join(', ') : 'None'}`,
      `Experience Gaps: ${Array.isArray(displayResults.gap_analysis?.experience_gaps) ? displayResults.gap_analysis.experience_gaps.join('; ') : 'None'}`,
      `Missing Qualifications: ${Array.isArray(displayResults.gap_analysis?.missing_qualifications) ? displayResults.gap_analysis.missing_qualifications.join('; ') : 'None'}`,
      '',
      '--- Recommendations ---',
      ...(Array.isArray(displayResults.recommendations) ? displayResults.recommendations.map((r) => `${r?.priority ?? '-'}. ${r?.title ?? ''}: ${r?.description ?? ''}`) : []),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 2000)
    } catch {
      /* clipboard not available */
    }
  }, [displayResults])

  const canAnalyze = (resumeText.trim().length > 0 || (showSample && !resumeText)) && (jobDescription.trim().length > 0 || (showSample && !jobDescription))

  return (
    <InlineErrorBoundary>
      <div className="min-h-screen flex flex-col font-sans">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-white/20 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/20">
                <FiTarget className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">ResumeMatch AI</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
              </div>
              {(results || loading) && (
                <Button variant="ghost" size="sm" onClick={handleNewAnalysis} className="gap-1.5 text-muted-foreground hover:text-foreground">
                  <FiRefreshCw className="w-4 h-4" />
                  <span className="hidden sm:inline">New Analysis</span>
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">

          {/* Input Section */}
          {!displayResults && !loading && (
            <div className="space-y-6">
              <div className="text-center space-y-2 mb-2">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">Analyze Your Resume Match</h2>
                <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">Paste your resume and the target job description below. Our AI will score the match, identify gaps, and provide actionable recommendations.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Resume Input */}
                <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FiFileText className="w-4 h-4 text-primary" />
                        <CardTitle className="text-sm font-medium">Your Resume</CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{displayResume.length} chars</span>
                        {displayResume.length > 0 && !showSample && (
                          <button onClick={() => setResumeText('')} className="text-muted-foreground hover:text-foreground transition-colors">
                            <FiX className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Textarea
                      placeholder="Paste your resume here..."
                      value={displayResume}
                      onChange={(e) => setResumeText(e.target.value)}
                      className="min-h-[260px] resize-none text-sm leading-relaxed bg-white/50 border-border/50 focus:border-primary/40 focus:ring-primary/20"
                    />
                  </CardContent>
                </Card>

                {/* Job Description Input */}
                <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FiBriefcase className="w-4 h-4 text-primary" />
                        <CardTitle className="text-sm font-medium">Job Description</CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{displayJob.length} chars</span>
                        {displayJob.length > 0 && !showSample && (
                          <button onClick={() => setJobDescription('')} className="text-muted-foreground hover:text-foreground transition-colors">
                            <FiX className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Textarea
                      placeholder="Paste the job description here..."
                      value={displayJob}
                      onChange={(e) => setJobDescription(e.target.value)}
                      className="min-h-[260px] resize-none text-sm leading-relaxed bg-white/50 border-border/50 focus:border-primary/40 focus:ring-primary/20"
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Error Inline */}
              {error && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  <FiAlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <p className="text-sm flex-1">{error}</p>
                  <Button variant="outline" size="sm" onClick={() => setError(null)} className="border-red-200 text-red-700 hover:bg-red-100">
                    Dismiss
                  </Button>
                </div>
              )}

              {/* Analyze Button */}
              <Button
                onClick={handleAnalyze}
                disabled={!canAnalyze || loading}
                className="w-full h-12 text-sm font-medium gap-2 shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-xl hover:shadow-primary/30"
              >
                <FiZap className="w-4 h-4" />
                Analyze Match
              </Button>
            </div>
          )}

          {/* Loading State */}
          {loading && <AnalysisLoadingSkeleton />}

          {/* Results Section */}
          {displayResults && !loading && (
            <div className="space-y-6">
              {/* Action Bar */}
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">Analysis Results</h2>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopyAll} className="gap-1.5 text-xs bg-white/60 backdrop-blur-sm">
                    {copiedAll ? <FiCheck className="w-3.5 h-3.5 text-emerald-600" /> : <FiClipboard className="w-3.5 h-3.5" />}
                    {copiedAll ? 'Copied' : 'Copy All'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleNewAnalysis} className="gap-1.5 text-xs bg-white/60 backdrop-blur-sm">
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    New Analysis
                  </Button>
                </div>
              </div>

              {/* Match Score Hero */}
              <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg overflow-hidden">
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="flex-shrink-0">
                      <CircularScore score={displayResults.match_score ?? 0} matchLevel={displayResults.match_level ?? 'weak'} />
                    </div>
                    <div className="flex-1 space-y-4 text-center md:text-left">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 justify-center md:justify-start">
                          <h3 className="text-lg font-semibold text-foreground">Match Score</h3>
                          <MatchLevelBadge level={displayResults.match_level ?? 'weak'} />
                        </div>
                        <div className="text-sm text-foreground/80 leading-relaxed max-w-2xl">
                          {renderMarkdown(displayResults.score_summary ?? '')}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Gap Analysis */}
              <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2">
                    <FiAlertTriangle className="w-4 h-4 text-amber-600" />
                    <CardTitle className="text-base font-semibold">Gap Analysis</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-5">
                  <GapSection
                    title="Missing Skills"
                    items={displayResults.gap_analysis?.missing_skills ?? []}
                    icon={<FiZap className="w-4 h-4 text-red-500" />}
                    variant="pills"
                  />
                  {(displayResults.gap_analysis?.missing_skills?.length ?? 0) > 0 && (displayResults.gap_analysis?.experience_gaps?.length ?? 0) > 0 && (
                    <Separator className="bg-border/50" />
                  )}
                  <GapSection
                    title="Experience Gaps"
                    items={displayResults.gap_analysis?.experience_gaps ?? []}
                    icon={<FiTrendingUp className="w-4 h-4 text-amber-500" />}
                    variant="bullets"
                  />
                  {(displayResults.gap_analysis?.experience_gaps?.length ?? 0) > 0 && (displayResults.gap_analysis?.missing_qualifications?.length ?? 0) > 0 && (
                    <Separator className="bg-border/50" />
                  )}
                  <GapSection
                    title="Missing Qualifications"
                    items={displayResults.gap_analysis?.missing_qualifications ?? []}
                    icon={<FiFileText className="w-4 h-4 text-blue-500" />}
                    variant="bullets"
                  />
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-lg">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2">
                    <FiTrendingUp className="w-4 h-4 text-primary" />
                    <CardTitle className="text-base font-semibold">Recommendations</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <ScrollArea className="max-h-[500px]">
                    <div className="space-y-4">
                      {Array.isArray(displayResults.recommendations) && displayResults.recommendations.length > 0 ? (
                        displayResults.recommendations
                          .sort((a, b) => (a?.priority ?? 99) - (b?.priority ?? 99))
                          .map((rec, i) => (
                            <div key={i} className="flex gap-4 p-4 rounded-xl bg-white/50 border border-border/30 hover:shadow-md transition-all duration-200">
                              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-semibold text-primary">{rec?.priority ?? i + 1}</span>
                              </div>
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-sm font-medium text-foreground">{rec?.title ?? 'Recommendation'}</h4>
                                  <CopyButton text={`${rec?.title ?? ''}: ${rec?.description ?? ''}`} />
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed">{rec?.description ?? ''}</p>
                              </div>
                            </div>
                          ))
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">No recommendations available.</p>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Error if present after results */}
              {error && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  <FiAlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <p className="text-sm flex-1">{error}</p>
                  <Button variant="outline" size="sm" onClick={handleAnalyze} className="border-red-200 text-red-700 hover:bg-red-100 gap-1.5">
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Agent Info Section */}
          <Card className="bg-white/50 backdrop-blur-sm border border-white/15 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
                  <div>
                    <span className="text-xs font-medium text-foreground">{AGENT_NAME}</span>
                    <p className="text-xs text-muted-foreground leading-snug mt-0.5 max-w-md">{AGENT_DESC}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activeAgentId ? (
                    <Badge variant="secondary" className="text-xs gap-1">
                      <FiActivity className="w-3 h-3 animate-pulse" />
                      Processing
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs text-muted-foreground">Ready</Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

        </main>
      </div>
    </InlineErrorBoundary>
  )
}
