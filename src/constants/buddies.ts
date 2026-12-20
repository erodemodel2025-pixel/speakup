import type { StudentLevel } from '../types';

export interface BuddyDef {
  id: string;
  name: string;
  tagline: string;
  personality: string;
  catchphrase: string;
  primary: string;
  secondary: string;
  bgClass: string;
  textClass: string;
  voicePitch: number;
}

export const BUDDIES: BuddyDef[] = [
  {
    id: 'balu',
    name: 'Balu',
    tagline: 'Strong, kind village hero',
    personality: 'Warm, bold, loves laddoos and cheering loud',
    catchphrase: 'Full power! You have got this!',
    primary: '#ea580c',
    secondary: '#fbbf24',
    bgClass: 'bg-orange-50 dark:bg-orange-950/40',
    textClass: 'text-orange-700 dark:text-orange-300',
    voicePitch: 1.05,
  },
  {
    id: 'web-wing',
    name: 'Web Wing',
    tagline: 'Quick, witty masked hero',
    personality: 'Playful jokes, sharp thinking, fast comebacks',
    catchphrase: 'Sharp answers, zero tangles!',
    primary: '#dc2626',
    secondary: '#1d4ed8',
    bgClass: 'bg-red-50 dark:bg-red-950/40',
    textClass: 'text-red-700 dark:text-red-300',
    voicePitch: 1.12,
  },
  {
    id: 'shadow-kid',
    name: 'Shadow Kid',
    tagline: 'Calm, focused headband hero',
    personality: 'Steady breath, discipline, laser focus',
    catchphrase: 'Stay calm. Speak clearly.',
    primary: '#334155',
    secondary: '#0ea5e9',
    bgClass: 'bg-slate-100 dark:bg-slate-800/70',
    textClass: 'text-slate-700 dark:text-slate-200',
    voicePitch: 0.98,
  },
  {
    id: 'captain-shield',
    name: 'Captain Shield',
    tagline: 'Brave star-shield leader',
    personality: 'Courageous, polite, team-first confidence',
    catchphrase: 'Stand tall and answer with pride!',
    primary: '#1d4ed8',
    secondary: '#dc2626',
    bgClass: 'bg-blue-50 dark:bg-blue-950/40',
    textClass: 'text-blue-700 dark:text-blue-300',
    voicePitch: 0.96,
  },
  {
    id: 'iron-spark',
    name: 'Iron Spark',
    tagline: 'Clever inventor guide',
    personality: 'Smart structure tips, crisp logic, upbeat',
    catchphrase: 'Let us upgrade that answer!',
    primary: '#b91c1c',
    secondary: '#eab308',
    bgClass: 'bg-amber-50 dark:bg-amber-950/40',
    textClass: 'text-amber-800 dark:text-amber-300',
    voicePitch: 1.0,
  },
  {
    id: 'sorcerer-mia',
    name: 'Sorcerer Mia',
    tagline: 'Magic words wizard',
    personality: 'Vocabulary sparkle, gentle explanations',
    catchphrase: 'Every great word is a tiny spell!',
    primary: '#7c3aed',
    secondary: '#2dd4bf',
    bgClass: 'bg-violet-50 dark:bg-violet-950/40',
    textClass: 'text-violet-700 dark:text-violet-300',
    voicePitch: 1.18,
  },
  {
    id: 'robo-buddy',
    name: 'Robo-Buddy',
    tagline: 'Patient, funny robot',
    personality: 'Never rushes you, celebrates tiny wins',
    catchphrase: 'Beep-boop! Practice makes progress!',
    primary: '#0284c7',
    secondary: '#22c55e',
    bgClass: 'bg-sky-50 dark:bg-sky-950/40',
    textClass: 'text-sky-700 dark:text-sky-300',
    voicePitch: 1.1,
  },
  {
    id: 'dino-dash',
    name: 'Dino Dash',
    tagline: 'Cheerful little dino',
    personality: 'Extra friendly, simple words for young learners',
    catchphrase: 'Roar! That was awesome!',
    primary: '#16a34a',
    secondary: '#facc15',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    voicePitch: 1.22,
  },
];

export function getBuddyById(id?: string | null): BuddyDef {
  return BUDDIES.find((b) => b.id === id) ?? BUDDIES[0];
}

export const LEVELS: Array<{
  id: StudentLevel;
  title: string;
  subtitle: string;
  note: string;
}> = [
  {
    id: 'junior',
    title: 'Junior',
    subtitle: 'Kids (ages 8–12)',
    note: 'Simple words, friendly pacing, encouraging tips.',
  },
  {
    id: 'school',
    title: 'School',
    subtitle: 'Ages 13–17',
    note: 'School admissions, debates, and clear English.',
  },
  {
    id: 'college',
    title: 'College',
    subtitle: 'Applicants (18+)',
    note: 'Premier institutes, crisp reasoning, formal tone.',
  },
];

export const GOAL_INSTITUTES = [
  'IIT',
  'IIM',
  'NIT',
  'ISB',
  'Medical',
  'Top School',
  'Study Abroad',
] as const;

export const SUBJECTS = [
  'Maths',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Computer Science',
  'Commerce / Economics',
  'General Awareness',
] as const;

export const BADGE_DEFS: Array<{
  key: string;
  title: string;
  desc: string;
  accent: string;
}> = [
  { key: 'first_interview', title: 'First Interview', desc: 'Completed your first mock interview.', accent: 'text-indigo-600 dark:text-indigo-400' },
  { key: 'streak_7', title: '7-Day Streak', desc: 'Practised seven days in a row.', accent: 'text-orange-600 dark:text-orange-400' },
  { key: 'grammar_hero', title: 'Grammar Hero', desc: 'Fixed 10 of your own mistakes.', accent: 'text-teal-600 dark:text-teal-400' },
  { key: 'fluent_speaker', title: 'Fluent Speaker', desc: 'Scored 8+ in Fluency.', accent: 'text-sky-600 dark:text-sky-400' },
  { key: 'confidence_star', title: 'Confidence Star', desc: 'Scored 8+ in Confidence.', accent: 'text-amber-600 dark:text-amber-400' },
  { key: 'interview_ready', title: 'Interview Ready', desc: 'Scored 80+ overall in an interview.', accent: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'quiz_master', title: 'Quiz Master', desc: 'Scored 90% or higher on a quiz.', accent: 'text-violet-600 dark:text-violet-400' },
  { key: 'comeback_kid', title: 'Comeback Kid', desc: 'Improved your score by 10+ points.', accent: 'text-rose-600 dark:text-rose-400' },
  { key: 'marathon', title: 'Marathon', desc: 'Answered 20+ questions in Unlimited mode.', accent: 'text-blue-600 dark:text-blue-400' },
];

export const JUDGE_LOOKS = [
  { id: 'male-formal', title: 'Mr. Raghavan', role: 'Panel Chair', skin: '#c9936a', hair: '#27272a', suit: '#1e293b', tie: '#991b1b', glasses: true, gender: 'male' as const },
  { id: 'female-formal', title: 'Dr. Kavita Iyer', role: 'Senior Interviewer', skin: '#d19b72', hair: '#1c1917', suit: '#1e3a5f', tie: '#0f766e', glasses: false, gender: 'female' as const },
  { id: 'senior-prof', title: 'Prof. S. Deshmukh', role: 'Academic Dean', skin: '#bd8761', hair: '#94a3b8', suit: '#334155', tie: '#b45309', glasses: true, gender: 'male' as const },
];
