export type LanguageCode = 'hi' | 'de' | 'ja'

export interface User {
  id: number
  name: string
  email: string
  role: 'learner' | 'researcher'
  is_guest: boolean
  email_verified: boolean
  proficiency: string
  cefr_level: string
  placement_score: number | null
  learning_goal: string
  selected_language: LanguageCode
  anonymous_id: string
  research_consent: boolean
  xp: number
  streak: number
}

export interface Language {
  code: LanguageCode
  name: string
  native: string
  script: string
  description: string
}

export interface Lesson {
  id: string
  kind: string
  title: string
  xp: number
  tags: string[]
  objective: string
  explanation: string
  examples: { target: string; romanization: string; meaning: string }[]
  vocabulary: { term: string; romanization: string; meaning: string }[]
  prerequisite: string | null
  completed?: boolean
}

export interface CurriculumLevel {
  level: number
  cefr: string
  title: string
  description: string
  lessons: Lesson[]
  completed_count: number
}

export interface Mastery {
  skill: string
  mastery: number
  attempts: number
}

export interface Dashboard {
  metrics: {
    total_interactions: number
    scored_activities: number
    accuracy: number
    average_score: number
    completed_lessons: number
    total_lessons: number
    due_reviews: number
  }
  level: string
  language: Language
  mastery: Mastery[]
  daily_word: { word: string; romanization: string; meaning: string }
  daily_goal: { target: number; done: number }
  adaptive_recommendation: { action: { type: 'review' | 'practice' | 'lesson'; target: string; title: string }; reason: string }
}

export interface Exercise {
  id: string
  type: 'mcq' | 'fill'
  prompt: string
  options?: string[]
  skill: string
}

export interface ReviewItem {
  id: number
  term: string
  translation: string
  interval_days: number
  next_review_at: string
  due: boolean
}

export interface Analytics {
  metrics: Dashboard['metrics']
  correct: number
  incorrect: number
  includes_sample_data: boolean
  daily_activity: { date: string; activities: number; average_score: number | null }[]
  skill_scores: { skill: string; score: number; n: number }[]
  mastery: Mastery[]
}
